import { alarmLabel, demoRadius, flightLabels, releaseInfo, type DemoState } from './alertAgent';
import { eventTime } from './eventDetails';
import dayjs from 'dayjs';

export type TaskAction = 'pause' | 'resume' | 'cancel';
export type ChannelStatus =
  '等待调度' | '解析中' | '已结束' | '重试中' | '异常' | '未解析' | '等待解析' | '停止中';
export const sections = ['需要我处理', '进行中', '已完成'] as const;
export interface WorkTask {
  id: string;
  kind: string;
  title: string;
  category: (typeof sections)[number];
  status: string;
  summary: string;
  primary: string;
  percent?: number;
  startedAt?: string;
  result?: string;
  sourceId?: string;
  targetId?: string;
  related: { id: string; label: string; at?: string; action?: string }[];
  channels?: string[];
  channelStates?: { name: string; status: ChannelStatus; reason?: string }[];
  resource?: string;
  logs: { at: string; text: string }[];
  actions: TaskAction[];
}

export function sampleTasks(): WorkTask[] {
  return [];
}

export function updateTask(t: WorkTask, action: TaskAction | 'tick'): WorkTask {
  const tick = action === 'tick';
  if (tick ? t.kind !== '设备巡检' || t.category !== '进行中' : !t.actions.includes(action))
    return t;
  const percent = Math.min(100, (t.percent ?? 0) + (tick ? 10 : 0));
  const done = percent === 100,
    stop = action === 'cancel',
    pause = action === 'pause';
  const summary = '已检查 ' + Math.round(percent * 0.3) + ' / 30 台设备';
  const text = done ? '巡检完成' : stop ? '取消巡检' : pause ? '暂停巡检' : '继续巡检';
  return {
    ...t,
    percent,
    summary,
    status: done ? '已完成' : stop ? '已取消' : pause ? '已暂停' : '巡检中',
    category: done || stop ? '已完成' : pause ? '需要我处理' : '进行中',
    primary: pause ? '继续巡检' : done ? '查看结果' : stop ? '查看记录' : '查看进度',
    result: done
      ? '30 台设备均在线，未发现异常。'
      : stop
        ? summary + '，剩余设备未检查。'
        : undefined,
    actions: done || stop ? [] : [pause ? 'resume' : 'pause', 'cancel'],
    logs:
      tick && !done ? t.logs : [{ at: new Date().toLocaleTimeString('zh-CN'), text }, ...t.logs],
  };
}

export function groupedTasks(state: DemoState): WorkTask[] {
  const other = (state.workTasks ?? sampleTasks()).filter((task) => task.kind !== '设备巡检');
  const legacy: WorkTask[] = (state.entries ?? [])
    .filter((e) => e.id.startsWith('MT-'))
    .map((e) => ({
      id: e.id,
      title: e.name,
      summary: e.note,
      category: '需要我处理',
      status: '待查看',
      kind: '历史任务',
      primary: '查看详情',
      actions: [],
      related: [],
      logs: [],
    }));
  return [...alarmTasks(state), ...other, ...legacy];
}

type AlarmTaskType = 'analysis' | 'retro' | 'flight' | 'release';
function alarmTasks(state: DemoState): WorkTask[] {
  const alarms = Object.values(state.alarms).filter((a) => !a.hidden);
  const records: { id: string; type: AlarmTaskType }[] = [
    ...new Set(alarms.filter((a) => a.taskId).map((a) => a.taskId!)),
  ].map((id) => ({ id, type: 'analysis' }));
  [...new Set(alarms.filter((a) => a.retro).map((a) => a.retro!.id))].map((id) =>
    records.push({ id, type: 'retro' }),
  );
  alarms
    .filter((a) => a.flight !== 'idle')
    .forEach((a) => records.push({ id: 'flight:' + a.id, type: 'flight' }));
  [
    ...new Set(
      alarms.filter((a) => a.taskId && (a.completed || a.releaseStarted)).map((a) => a.taskId!),
    ),
  ].forEach((id) => {
    const sample = alarms.find((a) => a.taskId === id);
    if (sample && !releaseInfo(state, sample).done)
      records.push({ id: 'release:' + id, type: 'release' });
  });

  return records.map(({ id, type }) => {
    const taskId = type === 'flight' ? '' : id.replace('release:', '');
    const group = alarms.filter((a) =>
      type === 'analysis'
        ? a.taskId === taskId
        : type === 'retro'
          ? a.retro?.id === taskId
          : type === 'flight'
            ? id === 'flight:' + a.id
            : a.taskId === taskId && (!!a.completed || !!a.releaseStarted),
    );
    const alarm = group[0];
    const release = type === 'release' ? releaseInfo(state, alarm) : undefined;
    const failed =
      type === 'flight'
        ? !!alarm.flightError
        : type === 'retro'
          ? false
          : !!alarm.refreshError || alarm.analysis === 'failed';
    const running =
      type === 'release'
        ? !release?.done
        : type === 'flight'
          ? !['task_finish', 'wayline_cancel', 'wayline_failed'].includes(
              alarm.flightTaskStatus ?? '',
            ) && ['pending', 'accepted', 'unknown', 'onsite'].includes(alarm.flight)
          : type === 'retro'
            ? !alarm.completed && alarm.retro?.status === 'running'
            : !alarm.completed && alarm.analysis === 'running';
    const paused = type !== 'release' && alarm.paused && running;
    const status = failed
      ? '执行失败'
      : paused
        ? '已暂停'
        : running
          ? '运行中'
          : type === 'retro' && alarm.retro?.status === 'stopped'
            ? '已提前终止'
            : '已完成';
    const category = failed || paused ? '需要我处理' : running ? '进行中' : '已完成';
    const kind =
      type === 'analysis'
        ? '实时算法分析'
        : type === 'retro'
          ? '回溯任务'
          : type === 'flight'
            ? '无人机飞行'
            : '资源释放';
    const related = group.map((item) => ({
      id: item.id,
      label: alarmLabel(item),
      at: eventTime(item),
      action: failed ? '处理异常' : type === 'flight' ? '查看现场' : '查看告警',
    }));
    const source = state.chats.find(
      (c) => c.alarmId === alarm.id && c.messages.some((m) => m.submission?.alarmId === alarm.id),
    );
    const actions: TaskAction[] =
      type === 'analysis' ? (paused ? ['resume'] : running ? ['pause'] : []) : [];
    const percent =
      type === 'release' && release?.names.length
        ? Math.round((100 * release.count) / release.names.length)
        : status === '已完成'
          ? 100
          : undefined;
    const channels =
      type === 'analysis' || type === 'retro' || type === 'release'
        ? alarm.taskId
          ? releaseInfo(state, alarm).names
          : []
        : [];
    return {
      id,
      kind,
      title: alarmLabel(alarm),
      startedAt:
        type === 'retro' && alarm.retro
          ? dayjs(alarm.retro.startedAt).format('YYYY-MM-DD HH:mm:ss')
          : type === 'release' && alarm.releaseStarted
            ? dayjs(alarm.releaseStarted).format('YYYY-MM-DD HH:mm:ss')
            : (alarm.activity?.find((event) =>
                type === 'analysis'
                  ? /启动分析|关联分析/.test(event.title)
                  : /指派无人机/.test(event.title),
              )?.at ??
              {
                'AL-002': '2026-12-16 14:13:00',
                'AL-004': '2026-12-16 13:55:00',
                'AL-005': '2026-12-16 12:30:00',
                'AL-006': '2026-12-16 10:23:00',
              }[alarm.id] ??
              '2026-12-16 14:06:00'),
      status,
      category,
      summary: failed
        ? alarm.flightError || alarm.refreshError || '任务执行失败'
        : paused
          ? '已暂停，等待继续执行'
          : type === 'release'
            ? `已释放 ${release?.count ?? 0} / ${release?.names.length ?? 0} 路资源`
            : type === 'flight'
              ? alarm.flightTaskStatus
                ? {
                    sent: '指令已下发',
                    task_ready: '准备起飞',
                    wayline_progress: '飞往目标点',
                    wayline_ok: '已到达目标点',
                    task_finish: '任务已结束',
                    wayline_failed: '飞行失败',
                    wayline_cancel: '已取消',
                    timeout: '回执超时',
                  }[alarm.flightTaskStatus]
                : flightLabels[alarm.flight]
              : type === 'retro'
                ? alarm.retro?.status === 'stopped'
                  ? `随告警结束提前终止，回溯 ${alarm.retro.from}～${alarm.retro.to}`
                  : alarm.retro?.status === 'completed'
                    ? `回溯 ${alarm.retro.from}～${alarm.retro.to} 完成，发现 ${alarm.retro.clueCount} 条历史线索`
                    : `回溯 ${alarm.retro?.from}～${alarm.retro?.to}，已发现 ${alarm.retro?.clueCount ?? 0} 条历史线索`
                : alarm.analysisStopReason === 'early'
                  ? '随告警结束提前终止'
                  : alarm.analysisStopReason === 'timeout'
                    ? '已运行 30 分钟到期停止'
                    : '候选线索持续更新中',
      percent:
        type === 'flight'
          ? alarm.flightTaskStatus === 'task_finish'
            ? 100
            : alarm.flightTaskPercent
          : percent,
      related,
      actions,
      sourceId: source?.id,
      primary: failed ? '处理异常' : (related[0]?.action ?? '查看告警'),
      targetId: alarm.id,
      channels,
      channelStates:
        type === 'analysis' || type === 'retro'
          ? channels.map((name, index) => ({
              name,
              status: (alarm.completed || (type === 'retro' && alarm.retro?.status !== 'running')
                ? '已结束'
                : paused
                  ? index === 0
                    ? '停止中'
                    : '未解析'
                  : failed
                    ? '异常'
                    : alarm.id === 'AL-002'
                      ? (
                          [
                            '等待调度',
                            '解析中',
                            '已结束',
                            '重试中',
                            '异常',
                            '未解析',
                            '等待解析',
                            '停止中',
                          ] as ChannelStatus[]
                        )[index % 8]
                      : index === 1
                        ? '等待解析'
                        : index === 2
                          ? '重试中'
                          : '解析中') as ChannelStatus,
              reason:
                failed || (alarm.id === 'AL-002' && index === 4)
                  ? '画面获取失败，请检查摄像头连接后重试'
                  : index === 2 && !paused && !alarm.completed
                    ? '连接中断，正在自动重试；其他通道继续解析'
                    : undefined,
            }))
          : undefined,
      resource:
        type === 'analysis' || type === 'retro'
          ? `周边 ${alarm.radius ?? demoRadius} 米，${channels.length} 路摄像头` +
            (type === 'retro' && alarm.retro ? `；回溯 ${alarm.retro.from}～${alarm.retro.to}` : '')
          : type === 'flight'
            ? (alarm.drone ?? '无人机待确认')
            : release
              ? `已释放 ${release.count} / ${release.names.length} 路`
              : undefined,
      result:
        status === '已完成'
          ? type === 'retro'
            ? `回溯发现 ${alarm.retro?.clueCount ?? 0} 条历史线索`
            : type === 'analysis'
              ? `已生成 ${group.reduce((count, item) => count + (item.suspiciousTargets?.length ?? 0), 0)} 条候选线索`
              : type === 'flight'
                ? '现场画面已回传'
                : undefined
          : undefined,
      logs: group
        .flatMap((item) =>
          (item.activity ?? [])
            .filter((event) => type !== 'flight' || /指派无人机|飞行回执/.test(event.title))
            .map((event) => ({
              at: event.at,
              text: event.title + ' ' + event.detail,
            })),
        )
        .reverse(),
    } satisfies WorkTask;
  });
}
