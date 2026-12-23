import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, FormEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import {
  AimOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  AuditOutlined,
  BellOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CommentOutlined,
  CopyOutlined,
  DatabaseOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  DownOutlined,
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  EnvironmentOutlined,
  FileSearchOutlined,
  HistoryOutlined,
  LoadingOutlined,
  PlusOutlined,
  RadarChartOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined,
  SendOutlined,
  StopOutlined,
  VideoCameraOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import {
  App,
  Alert,
  Button,
  Checkbox,
  Dropdown,
  Input,
  InputNumber,
  Modal,
  Progress,
  Radio,
  Select,
  Tabs,
} from 'antd';
import AlarmOverview, { LowAltitudeTargetInfo } from './AlarmOverview';
import { alarmPresentation } from './alarmPresentation';
import AccountMenu from '../layout/AccountMenu';
import { AlarmInbox } from './StructuralPage';
import TaskCenter from './TaskCenter';
import DeviceInfo from '../components/ui/DeviceInfo';
import { groupedTasks, updateTask, sampleTasks } from '../mock/tasks';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  alarmLabel,
  analysisLabels,
  analysisMinutes,
  retroMinutes,
  clockOf,
  disposalHistory,
  cancel,
  choose,
  confirm,
  deleteChat,
  demoRadius,
  tickTasks,
  patchThread,
  processTurn,
  refreshTargets,
  cameras,
  drones,
  demoStateStorageKey,
  flightLabels,
  restore,
  initialState,
  taskFor,
  pauseTask,
  openAlarmChat,
  inboxStatus,
  newChat,
  receipt,
  renameChat,
  releaseInfo,
  logActivity,
  submit,
  startFromInbox,
} from '../mock/alertAgent';
import type { Alarm, AnalysisWindow, DemoState, Message } from '../mock/alertAgent';
import './alert-agent.css';
import './chat-alert-card.css';
import SidebarToggleIcon from '../components/SidebarToggleIcon';
import CopyValue from '../components/CopyValue';
import StatusTag from '../components/ui/StatusTag';
import OperationTimeline from '../components/ui/OperationTimeline';

import EvidenceWorkspace, { type EvidenceFocus, type EvidenceKind } from './EvidenceWorkspace';
import { events, eventTime, remoteCoordinatesFor, deviceDetailsFor } from '../mock/eventDetails';
import AgentLogo from '../components/AgentLogo';
import { defaultAgentConfig, getAgentConfigs, subscribeAgentConfigs } from '../mock/agentConfig';

const storageKey = demoStateStorageKey;
const sidebarStorageKey = 'a01-alert-agent-sidebar-collapsed';
const narrowSidebarQuery = '(max-width: 800px)';

function subscribeNarrowSidebar(onChange: () => void) {
  const query = window.matchMedia(narrowSidebarQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isNarrowSidebar() {
  return window.matchMedia(narrowSidebarQuery).matches;
}

function restoreSidebar() {
  try {
    return localStorage.getItem(sidebarStorageKey) === 'true';
  } catch {
    return false;
  }
}

const userPrompts = {
  lookup: '查一下体育馆刚才的无人机告警',
  today: '查看今天有哪些低空目标告警？',
  status: '告警 AL-001 核验了吗？',
  missing: '查看告警 AL-003',
  analysis: '继续核查，启动周边摄像头实时分析',
  flight: '指派无人机到现场',
  verify: '提交人工核验',
  end: '结束这条告警',
};

function getPrimaryAgent() {
  return getAgentConfigs() ?? defaultAgentConfig;
}

function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
  return (
    <StatusTag
      className={`agent-badge tone-${tone}`}
      tone={tone === 'good' ? 'success' : tone === 'info' ? 'processing' : 'default'}
    >
      {children}
    </StatusTag>
  );
}

function RadarMark({ large = false }: { large?: boolean }) {
  return (
    <span className={`radar-mark${large ? ' radar-mark-large' : ''}`} aria-hidden="true">
      <RadarChartOutlined />
    </span>
  );
}

function taskLabel(a: Alarm, state: DemoState) {
  if (a.completed && a.taskId) {
    const r = releaseInfo(state, a);
    return r.active ? '已解除关联' : r.done ? '已释放' : '释放中 ' + r.count + '/' + r.names.length;
  }
  if (a.completed) return '已结束';
  if (a.paused) return '任务已暂停';
  if (a.verification) return '已核验';
  if (a.suspiciousTargets?.length || a.flight === 'onsite') return '待人工核验';
  if (a.taskId || a.flight !== 'idle') return '任务执行中';
  return '执行记录';
}
function TaskProgress({
  alarm: a,
  state,
  onHistory,
  onRetry,
  onTask,
  onEvidence,
  onFlight,
  onLive,
}: {
  onTask: (action: 'pause' | 'resume') => void;
  onEvidence: () => void;
  onFlight: () => void;
  onLive: () => void;
  alarm: Alarm;
  state: DemoState;
  onHistory: () => void;
  onRetry: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  const active = a.flight !== 'idle' && (!a.completed || a.flight !== 'onsite');
  const title = a.completed ? '处置总结' : '处置过程';
  const chat = state.chats.find((c) => c.id === state.active);
  const pending = chat?.messages.find((m) => m.id === chat.pending)?.proposal;
  const draft = pending?.alarmId === a.id ? pending : undefined;
  const latest = (pattern: RegExp) =>
    [...(a.activity ?? [])].reverse().find((x) => pattern.test(x.title));
  const time = (pattern: RegExp) => {
    const x = latest(pattern);
    return x ? x.actor + '，' + x.at : '暂无执行时间记录';
  };
  const steps: {
    name: string;
    value: string;
    detail: string;
    at?: string;
    action?: string;
    run?: () => void;
  }[] = [{ name: '接收告警', value: '已接收', detail: a.source, at: a.at + '，告警上报时间' }];
  if (draft?.intent === 'analysis')
    steps.push({
      name: '配置回溯与实时分析',
      value: '等待确认',
      detail:
        (draft.window
          ? `回溯 ${draft.window.retroFrom}～${draft.window.retroTo}，实时 ${draft.window.retroTo}～${draft.window.realtimeTo}；`
          : '') +
        '周边半径 ' +
        (draft.radius ?? demoRadius) +
        ' 米，' +
        (cameras({ ...a, radius: Number(draft.radius ?? demoRadius) }).length + ' 路可用摄像头'),
    });
  if (a.retro)
    steps.push({
      name: '回溯分析',
      value:
        a.retro.status === 'running'
          ? '运行中'
          : a.retro.status === 'stopped'
            ? '已提前终止'
            : '已完成',
      detail:
        a.retro.id +
        '，回溯 ' +
        a.retro.from +
        '～' +
        a.retro.to +
        '，发现 ' +
        a.retro.clueCount +
        ' 条历史线索',
      at: a.retro.stoppedAt
        ? '停止于 ' + a.retro.stoppedAt
        : '启动于 ' + clockOf(a.retro.startedAt, true),
    });
  if (a.taskId || a.analysis === 'failed')
    steps.push({
      name: '实时分析',
      value: a.completed
        ? taskLabel(a, state)
        : a.paused
          ? '已暂停'
          : a.analysisStopReason === 'early'
            ? '已提前终止'
            : a.analysisStopReason === 'timeout'
              ? '已到期停止'
              : analysisLabels[a.analysis],
      detail:
        (a.taskId ?? '启动失败') +
        '，半径 ' +
        (a.radius ?? demoRadius) +
        ' 米，' +
        cameras(a).length +
        ' 路摄像头' +
        (a.analysisEndsAt && !a.completed ? '，' + clockOf(a.analysisEndsAt) + ' 到期' : '') +
        (a.analysisStopReason === 'early'
          ? '，随告警结束提前终止'
          : a.analysisStopReason === 'timeout'
            ? '，已按时长自动停止'
            : ''),
      at: time(/启动分析|关联分析/),
      action: a.paused && !a.completed ? '恢复分析' : '查看现场画面',
      run: a.paused && !a.completed ? () => onTask('resume') : onLive,
    });
  if (a.taskId)
    steps.push({
      name: '分析结果',
      value: a.refreshError
        ? '更新失败'
        : a.suspiciousTargets?.length
          ? '发现 ' + a.suspiciousTargets.length + ' 条候选线索'
          : '等待分析结果',
      detail: a.refreshError || '候选线索需人工核验，未发现线索不代表现场无异常',
      at: a.refreshedAt ? '最近更新 ' + a.refreshedAt : '尚无结果更新时间',
      action: '查看候选线索',
      run: onEvidence,
    });
  if (a.flight !== 'idle')
    steps.push({
      name: '无人机现场查看',
      value: flightLabels[a.flight],
      detail:
        (a.drone ?? '设备未记录') +
        '，' +
        (a.flightHeight ?? '未记录') +
        ' 米，目标 ' +
        a.coordinates +
        (a.paused ? '，进度刷新已暂停' : ''),
      at: time(/指派无人机/),
      action:
        a.paused && !a.completed
          ? '恢复任务'
          : a.flight === 'onsite'
            ? '查看无人机画面'
            : '查看飞行进度',
      run: a.paused && !a.completed ? () => onTask('resume') : onFlight,
    });
  if (draft?.intent === 'flight')
    steps.push({
      name: '无人机现场查看',
      value: '等待确认',
      detail: '请在指派卡中选择无人机并核对目标坐标和悬停高度',
    });
  if (a.verification)
    steps.push({
      name: '人工核验',
      value: a.verification.result,
      detail: a.verification.note || '未填写备注',
      at: a.verification.operator + '，' + a.verification.at,
      action: '查看核验记录',
      run: onHistory,
    });
  else if (!a.completed)
    steps.push({ name: '人工核验', value: '待办理', detail: '查看现场证据后提交核验结论' });
  if (a.completed)
    steps.push({
      name: '结束告警',
      value: a.completed.result,
      detail: a.completed.note || '未填写备注',
      at: (a.completed.operator ?? '操作人未记录') + '，' + a.completed.at,
    });
  if (a.completed && a.taskId) {
    const r = releaseInfo(state, a);
    steps.push({
      name: '分析资源',
      value: r.active ? '已解除本告警关联' : r.done ? '已释放' : '释放中',
      detail: r.active
        ? '其他 ' + r.active + ' 条告警仍在使用任务'
        : r.count + ' / ' + r.names.length + ' 路已释放',
    });
  }
  const next = a.completed
    ? `告警 ${a.id} 已结束，结束原因：${a.completed.result}；核验结论：${a.verification?.result ?? '未提交'}；累计候选线索 ${a.totalClues ?? a.suspiciousTargets?.length ?? 0} 条。资源状态以关联任务回执为准。`
    : draft
      ? {
          analysis: '请确认回溯时段、实时时段与分析范围',
          flight: '请确认无人机及悬停高度',
          verify: '请填写核验结论',
          end: '请确认结束原因',
          pause: '请确认暂停任务',
          resume: '请确认恢复任务',
        }[draft.intent]
      : a.paused
        ? '任务已暂停，等待恢复'
        : a.analysis === 'failed'
          ? '分析启动失败，请重新发起分析'
          : a.refreshError
            ? '分析结果更新失败：' + a.refreshError
            : a.analysisStopReason === 'timeout'
              ? '实时分析已到期停止，请查看线索后人工核验'
              : a.verification
                ? '核验已保存，等待结束告警'
                : a.suspiciousTargets?.length
                  ? '发现 ' + a.suspiciousTargets.length + ' 条候选线索，等待人工核验'
                  : a.taskId
                    ? a.analysis === 'running'
                      ? a.analysisEndsAt
                        ? `实时分析运行中，将于 ${clockOf(a.analysisEndsAt)} 自动停止`
                        : '实时分析运行中，等待分析结果'
                      : '分析任务 ' + analysisLabels[a.analysis]
                    : a.flight !== 'idle'
                      ? '现场查看 ' + flightLabels[a.flight]
                      : '请选择一种现场核查方式';
  return (
    <div ref={card} tabIndex={-1} className="task-progress-card">
      <div className="task-summary">
        <button
          aria-expanded={expanded}
          aria-label={expanded ? '收起执行步骤' : '查看执行步骤'}
          onClick={() => setExpanded(!expanded)}
        >
          <DownOutlined rotate={expanded ? 180 : 0} />
          <strong>{title}</strong>
          {!a.completed &&
            !a.paused &&
            (a.analysis === 'running' || ['pending', 'accepted'].includes(a.flight)) && (
              <span role="status">
                <LoadingOutlined spin /> 正在运行
              </span>
            )}
          <span>{expanded ? '收起执行过程' : '查看执行过程'}</span>
        </button>
        <div className="inline-task-actions">
          <button className="link-button" onClick={onHistory}>
            处置记录
          </button>
        </div>
      </div>
      {(!a.completed || a.flightError) && (
        <div className="process-current">
          <strong role="status">{next}</strong>
          {draft ? (
            <button
              className="link-button"
              onClick={() => {
                const form = card.current
                  ?.closest('.conversation-content')
                  ?.querySelector<HTMLFormElement>('form.proposal');
                form?.focus({ preventScroll: true });
                form?.scrollIntoView({ block: 'nearest' });
              }}
            >
              前往确认
            </button>
          ) : (
            !a.completed &&
            !a.paused &&
            !a.refreshError &&
            !a.verification &&
            (a.suspiciousTargets?.length ? (
              expanded && (
                <button className="link-button" onClick={onEvidence}>
                  查看候选线索
                </button>
              )
            ) : a.flight === 'onsite' ? (
              <button className="link-button" onClick={onFlight}>
                查看无人机画面
              </button>
            ) : a.analysis === 'running' ? (
              <button className="link-button" onClick={onLive}>
                查看现场画面
              </button>
            ) : null)
          )}
          {a.refreshedAt && !a.completed && (
            <small>
              结果更新时间 {a.refreshedAt}
              {a.refreshError ? '，当前为上次成功结果' : ''}
            </small>
          )}
          {a.noNew && !a.completed && <small>本轮未发现新线索，分析仍在运行</small>}
          {!draft && !a.completed && a.refreshError && (
            <button className="link-button" onClick={onRetry}>
              重新获取
            </button>
          )}
          {!draft && a.refreshError && (
            <button className="link-button" onClick={onEvidence}>
              查看分析结果
            </button>
          )}
        </div>
      )}
      {expanded && (
        <ol className="process-step-list" aria-label="任务执行步骤">
          {steps.map((step) => (
            <li key={step.name} className="process-step">
              <div className="process-step-heading">
                <strong>{step.name}</strong>
              </div>
              {(/失败|异常|缺失|暂停|等待确认|更新失败/.test(step.value) ||
                (['人工核验', '结束告警', '分析资源', '回溯分析'].includes(step.name) &&
                  step.value !== '待办理') ||
                (step.name === '分析结果' && !!a.suspiciousTargets?.length)) && (
                <p className="process-step-result">{step.value}</p>
              )}
              <p className="process-step-detail">{step.detail}</p>
              {step.at && <small className="process-step-meta">{step.at}</small>}
              {step.action && (
                <button className="link-button" onClick={step.run}>
                  {step.action}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {a.flightError && (
        <Alert
          className="turn-error"
          type="error"
          showIcon
          message={a.flightError}
          action={
            <Button type="link" size="small" onClick={onFlight}>
              查询原任务状态
            </Button>
          }
        />
      )}
      {active && !a.flightError && (
        <p>
          <button className="link-button" disabled={a.paused} onClick={onFlight}>
            {a.drone || '无人机'}，{flightLabels[a.flight]}{' '}
            {a.flight === 'onsite' ? '查看画面' : '查看进度'}
          </button>
        </p>
      )}
    </div>
  );
}
function ReleaseReport({
  alarm,
  state,
  compact = false,
}: {
  alarm: Alarm;
  state: DemoState;
  compact?: boolean;
}) {
  const { names, count, active, done } = releaseInfo(state, alarm);
  if (!alarm.taskId || (!alarm.completed && !alarm.releaseStarted)) return null;
  if (compact) {
    return (
      <section className="release-report release-report-compact" aria-label="算力释放概览">
        <div className="release-compact-row">
          <strong>算力释放</strong>
          <Badge tone={done ? 'good' : 'info'}>
            {active ? '共享运行中' : done ? '已完成' : '释放中'}
          </Badge>
        </div>
        <div className="release-compact-meta">
          <span>
            分析任务 <b>{alarm.taskId}</b>
          </span>
          <span>
            <b>
              {count}/{names.length}
            </b>{' '}
            路已释放
          </span>
        </div>
        {!active && (
          <Progress
            aria-label="算力释放进度"
            percent={names.length ? Math.round((count / names.length) * 100) : 0}
            showInfo={false}
            size="small"
          />
        )}
      </section>
    );
  }
  return (
    <section className="release-report">
      <div className="brief-line">
        <strong>实时算力释放</strong>
        <Badge tone={done ? 'good' : 'info'}>
          {active ? '共享运行中' : done ? '已全部释放' : '任务关闭中'}
        </Badge>
      </div>
      <div className="release-id">
        分析任务 <b>{alarm.taskId}</b>
      </div>
      <p aria-live="polite">
        <strong>
          已释放 {count}/{names.length} 路
        </strong>
        {active
          ? '，另有 ' + active + ' 条告警使用，保留全部算力'
          : done
            ? '，分析任务已关闭'
            : '，剩余 ' + (names.length - count) + ' 路'}
      </p>
      {!active && (
        <Progress
          aria-label="实时算力释放进度"
          percent={names.length ? Math.round((count / names.length) * 100) : 0}
          showInfo={false}
          size="small"
        />
      )}
      {!compact && names.length > 0 && (
        <details className="release-details">
          <summary>查看释放明细（{names.length} 路）</summary>
          <ul>
            {names.map((name, i) => (
              <li key={name}>
                <span>
                  <VideoCameraOutlined /> {name}
                </span>
                <b className={i < count ? 'released' : ''}>
                  {active ? '使用中' : i < count ? '已释放' : i === count ? '释放中' : '等待释放'}
                </b>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Snapshot({ alarm }: { alarm: Alarm }) {
  const device = deviceDetailsFor(alarm);
  const end = alarm.completed;
  const n = alarm.suspiciousTargets?.length ?? 0;
  return (
    <section
      className={'snapshot chat-alert-card' + (end ? ' closure-card' : '')}
      aria-label="告警摘要"
    >
      <div className="chat-alert-heading">
        <strong>{alarmLabel(alarm)}</strong>
        <span className="chat-alert-status" data-status={inboxStatus(alarm)}>
          {end ? '已结束' : inboxStatus(alarm)}
        </span>
      </div>
      <p className="chat-alert-meta">
        {alarm.id}
        <span>{eventTime(alarm)}</span>
      </p>
      <div className="chat-alert-devices">
        <DeviceInfo
          name="告警无人机"
          model={device?.droneName}
          sn={device?.droneSn}
          coordinates={alarm.coordinates}
        />
        <DeviceInfo
          name="遥控器"
          model={device?.remoteModel}
          sn={device?.remoteSn}
          coordinates={remoteCoordinatesFor(alarm)}
        />
      </div>
      {end ? (
        <dl className="closure-fields chat-alert-outcome">
          <div>
            <dt>结束原因</dt>
            <dd>{end.result}</dd>
          </div>
          <div>
            <dt>人工核验</dt>
            <dd>{alarm.verification?.result || '未核验'}</dd>
          </div>
          <div>
            <dt>操作人</dt>
            <dd>{end.operator || '未记录'}</dd>
          </div>
          <div>
            <dt>结束时间</dt>
            <dd>{end.at}</dd>
          </div>
          {end.note && (
            <div className="closure-note">
              <dt>结束备注</dt>
              <dd>{end.note}</dd>
            </div>
          )}
        </dl>
      ) : alarm.verification || n > 0 ? (
        <p className="chat-alert-result">
          <span>{alarm.verification ? '人工核验' : '候选线索'}</span>
          {alarm.verification?.result ?? n + ' 条，待人工核验'}
        </p>
      ) : null}
      {!end && alarm.analysis === 'failed' && (
        <p className="chat-alert-warning">分析启动失败，请重新配置分析范围后重试。</p>
      )}
    </section>
  );
}

function Proposal({
  entry,
  onRadius,
  onFields,
  onReview,
  alarm,
  isActive,
  onConfirm,
  onCancel,
}: {
  entry: Message;
  onRadius: (value: string) => void;
  onFields: (fields: NonNullable<Message['fields']>) => void;
  onReview: () => void;
  alarm: Alarm;
  isActive: boolean;
  onConfirm: (
    id: string,
    values: { drone?: string; height?: number; result?: string; note?: string },
  ) => void;
  onCancel: () => void;
}) {
  const { intent } = entry.proposal!;
  const timeWindow: AnalysisWindow | undefined = entry.proposal!.window;
  const radius = entry.proposal!.radius ?? String(demoRadius);
  const invalidRadius =
    intent === 'analysis' && (!Number.isSafeInteger(Number(radius)) || Number(radius) < 1);
  const analysisUnavailable =
    intent === 'analysis' && cameras({ ...alarm, radius: Number(radius) }).length === 0;
  const fields = entry.fields ?? {
    drone: alarm.deviceAvailable ? (drones[0] ?? '') : '',
    height: '60',
    result: entry.proposal?.result ?? '',
    note: '',
  };
  const { drone, height, result, note } = fields;
  const setDrone = (drone: string) => onFields({ ...fields, drone });
  const setHeight = (height: string) => onFields({ ...fields, height });
  const setNote = (note: string) => onFields({ ...fields, note });
  const setResult = (result: string) => onFields({ ...fields, result });
  const needsResult = intent === 'verify' || intent === 'end';
  const needsHeight = intent === 'flight';
  const title = {
    pause: '暂停任务确认',
    resume: '恢复任务确认',
    analysis: '开启回溯与实时分析',
    flight: '指派无人机到现场',
    verify: '人工核验',
    end: '结束告警确认',
  }[intent];
  const ActionIcon = {
    pause: PauseCircleOutlined,
    resume: PlayCircleOutlined,
    analysis: AimOutlined,
    flight: SendOutlined,
    verify: AuditOutlined,
    end: StopOutlined,
  }[intent];
  if (!isActive)
    return (
      <details className="closed-confirmation">
        <summary>
          <ActionIcon /> {title}，{entry.outcome ?? '已关闭'}
        </summary>
        <p>
          {alarmLabel(alarm)}，{alarm.id}，{entry.at}
        </p>
        {intent === 'analysis' && (
          <p>
            周边 {radius} 米
            {timeWindow &&
              `，回溯 ${timeWindow.retroFrom}～${timeWindow.retroTo}，实时至 ${timeWindow.realtimeTo}`}
          </p>
        )}
        {intent === 'flight' && (
          <p>
            {drone || '未选择设备'}，{height} 米
          </p>
        )}
        {needsResult && (
          <p>
            {result || '未选择'} {note}
          </p>
        )}
        {entry.proposal?.affected && <p>关联告警 {entry.proposal.affected}</p>}
      </details>
    );
  const resultOptions =
    intent === 'verify'
      ? ['现场未见异常', '现场有异常', '证据不足']
      : ['取消告警', '误报结束', '超时结束'];

  function save(event: FormEvent) {
    event.preventDefault();
    if (
      invalidRadius ||
      analysisUnavailable ||
      (needsResult && !result) ||
      (needsHeight && (!alarm.deviceAvailable || !drone || Number(height) <= 0))
    )
      return;
    onConfirm(entry.id, {
      drone: needsHeight ? drone : undefined,
      height: Number(height),
      result,
      note: note.trim(),
    });
  }

  return (
    <form className="proposal" tabIndex={-1} aria-label={title} onSubmit={save}>
      <div className="proposal-heading">
        <strong>
          <ActionIcon /> {title}
        </strong>
        <Badge tone="info">待确认</Badge>
      </div>
      <dl className="proposal-fields">
        <dt>当前对象</dt>
        <dd className="proposal-object">
          <strong>{alarmLabel(alarm)}</strong>
          <span className="proposal-context-id">{alarm.id}</span>
        </dd>
        {(intent === 'analysis' || needsHeight) && (
          <>
            <dt>目标坐标</dt>
            <dd className="mono">{alarm.coordinates}</dd>
          </>
        )}
        {intent === 'analysis' && timeWindow && (
          <>
            <dt>回溯时段</dt>
            <dd>
              {timeWindow.retroFrom}～{timeWindow.retroTo}
              <small className="proposal-hint">往前 {retroMinutes} 分钟，生成回溯任务</small>
            </dd>
            <dt>实时时段</dt>
            <dd>
              {timeWindow.retroTo}～{timeWindow.realtimeTo}
              <small className="proposal-hint">自动分析 {analysisMinutes} 分钟，到期停止分析</small>
            </dd>
          </>
        )}
        {intent === 'analysis' && (
          <>
            <dt>分析范围</dt>
            <dd className="radius-setting">
              <label>
                周边半径
                <InputNumber
                  aria-label="周边半径（米）"
                  value={Number(radius) || undefined}
                  min={1}
                  step={1}
                  required
                  precision={0}
                  onChange={(value) => onRadius(value == null ? '' : String(value))}
                />
                米
              </label>
              <small role="status">
                {invalidRadius
                  ? '请输入正整数'
                  : cameras({ ...alarm, radius: Number(radius) }).length === 0
                    ? '当前半径内没有可用摄像头，请调整半径后重试'
                    : '可用摄像头 ' + cameras({ ...alarm, radius: Number(radius) }).length + ' 路'}
              </small>
            </dd>
          </>
        )}
        {needsHeight && !isActive && alarm.drone && (
          <>
            <dt>执行无人机</dt>
            <dd>{alarm.drone}</dd>
            <dt>悬停高度</dt>
            <dd>{alarm.flightHeight} 米</dd>
          </>
        )}
      </dl>
      {needsResult && isActive && (
        <div className="proposal-inputs">
          <fieldset className="decision-options">
            <legend>{intent === 'verify' ? '核验结论' : '结束原因'}</legend>
            <Radio.Group
              aria-label={intent === 'verify' ? '核验结论' : '结束原因'}
              value={result || undefined}
              onChange={(event) => setResult(event.target.value)}
              options={resultOptions.map((option) => ({ label: option, value: option }))}
            />
          </fieldset>
          <label>
            备注（选填）
            <Input.TextArea
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="记录现场情况或核验依据"
            />
          </label>
        </div>
      )}
      {needsHeight && isActive && (
        <div className="proposal-inputs dispatch-inputs">
          <label>
            执行无人机
            <Select
              aria-label="执行无人机"
              placeholder="请选择无人机"
              value={drone || undefined}
              onChange={(value) => setDrone(value)}
              options={drones.map((name) => ({ label: name, value: name }))}
            />
          </label>
          <label>
            悬停高度（米）
            <InputNumber
              required
              min={1}
              precision={0}
              value={Number(height) || undefined}
              onChange={(value) => setHeight(value == null ? '' : String(value))}
            />
          </label>
        </div>
      )}
      {needsHeight && isActive && !alarm.deviceAvailable && (
        <p className="proposal-note" role="status">
          当前没有可用无人机，无法指派；请开启周边摄像头分析或提交人工核验。
        </p>
      )}
      {intent === 'analysis' && (
        <div className="proposal-timeline" role="note">
          <strong>确认后同时启动回溯任务与实时分析任务</strong>
          <span>
            实时分析 {analysisMinutes}{' '}
            分钟后自动停止并释放算力；也可通过「结束告警」提前终止，告警不会自动结束。
          </span>
        </div>
      )}
      {intent === 'verify' && <p className="proposal-note">提交只保存人工结论，告警仍保持开启。</p>}
      {intent === 'end' && (
        <div className="proposal-impact" role="note">
          <strong>
            {!alarm.taskId
              ? '结束后归档本次告警'
              : entry.proposal?.affected?.includes('、')
                ? '其他告警仍在使用共享任务，本次仅解除关联'
                : alarm.analysis === 'running'
                  ? '结束后将提前终止分析并释放资源'
                  : '结束后归档本次告警'}
          </strong>
          {['pending', 'accepted', 'unknown'].includes(alarm.flight) && (
            <span>结束告警不会中止已下发的飞行任务，请继续关注飞行回执。</span>
          )}
          {!alarm.verification && (
            <span className="impact-warning">尚未提交人工核验，请确认结束原因。</span>
          )}
          {alarm.verification?.result === '现场有异常' && result === '误报结束' && (
            <span className="impact-warning" role="alert">
              结束原因与核验结论不一致，请核对。
            </span>
          )}
        </div>
      )}
      {isActive && (
        <div className="proposal-actions">
          <Button onClick={onCancel}>取消</Button>
          <Button
            type="primary"
            htmlType="submit"
            danger={intent === 'end'}
            disabled={
              invalidRadius ||
              analysisUnavailable ||
              (needsResult && !result) ||
              (needsHeight && (!alarm.deviceAvailable || !drone || Number(height) <= 0))
            }
          >
            {
              {
                analysis: '启动回溯与分析',
                flight: '确认指派',
                verify: '保存核验',
                end: '确认结束',
                pause: '确认暂停',
                resume: '确认恢复',
              }[intent]
            }
          </Button>
        </div>
      )}
    </form>
  );
}

type DrawerKind = '告警详情' | '执行记录' | '关联任务进度';
type TimelineEntry = {
  key: string;
  title: string;
  detail: string;
  result?: string;
  actor?: string;
  at?: string;
  timestamp?: number;
  kind: 'alert' | 'analysis' | 'flight' | 'verification' | 'closure' | 'release' | 'other';
};

function timelineTimestamp(alarm: Alarm, value?: string) {
  if (!value) return undefined;
  const full = value.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (full) {
    const [, year, month, day, hour, minute, second = '0'] = full;
    return new Date(+year, +month - 1, +day, +hour, +minute, +second).getTime();
  }
  const clock = value.match(/(?:^|\s)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!clock) return undefined;
  const date = eventTime(alarm).slice(0, 10).replaceAll('-', '/').split('/').map(Number);
  const [, hour, minute, second = '0'] = clock;
  return new Date(date[0], date[1] - 1, date[2], +hour, +minute, +second).getTime();
}

function timelineKind(title: string): TimelineEntry['kind'] {
  if (/接收|告警上报/.test(title)) return 'alert';
  if (/分析|线索|摄像头/.test(title)) return 'analysis';
  if (/无人机|飞行|现场查看/.test(title)) return 'flight';
  if (/核验/.test(title)) return 'verification';
  if (/结束|归档/.test(title)) return 'closure';
  if (/释放|资源/.test(title)) return 'release';
  return 'other';
}

function timelineIcon(kind: TimelineEntry['kind']) {
  switch (kind) {
    case 'alert':
      return <EnvironmentOutlined />;
    case 'analysis':
      return <FileSearchOutlined />;
    case 'flight':
      return <SendOutlined />;
    case 'verification':
      return <AuditOutlined />;
    case 'closure':
      return <CheckCircleOutlined />;
    case 'release':
      return <DatabaseOutlined />;
    default:
      return <ClockCircleOutlined />;
  }
}

function AlarmContent({
  alarm,
  state,
  tab,
  onEvidence,
  embedded = false,
}: {
  onEvidence: (kind: EvidenceKind) => void;
  alarm: Alarm;
  state: DemoState;
  tab: DrawerKind;
  embedded?: boolean;
}) {
  const base = events.find((item) => item.id === alarm.id);
  const [selectedKey, selectRecord] = useState<string>();
  const history = disposalHistory(alarm);
  const release = alarm.taskId && alarm.completed ? releaseInfo(state, alarm) : null;
  const analysis = alarm.paused
    ? '已暂停'
    : release
      ? release.active
        ? '共享运行中'
        : release.done
          ? '已关闭'
          : '关闭中'
      : alarm.analysisStopReason === 'timeout'
        ? '已到期停止'
        : alarm.analysisStopReason === 'early'
          ? '已提前终止'
          : alarm.analysis === 'running'
            ? '运行中'
            : analysisLabels[alarm.analysis];
  const isCancelRecord = (title: string, detail = '') =>
    title === '取消操作' || /取消操作/.test(detail);
  const entries: TimelineEntry[] = history
    .filter(
      (item) => item.actor !== '系统' && !!item.actor && !isCancelRecord(item.title, item.detail),
    )
    .reverse()
    .map((item, index) => ({
      key: `activity-${history.length - 1 - index}`,
      title:
        item.title === '启动分析'
          ? '开启回溯与实时分析'
          : item.title === '指派无人机'
            ? '指派无人机到现场'
            : item.title,
      result: item.detail.match(
        /^(?:人工核验已记录为|结束原因：[^。]*。处置总结：.*?结束原因为)「([^」]+)」/,
      )?.[1],
      detail: item.detail
        .replace('。此任务与无人机现场查看相互独立，候选线索将自动更新。', '。')
        .replace('。当前正在等待接收回执，尚未确认起飞。', '。')
        .replace(
          /^人工核验已记录为「[^」]+」，告警仍保持处置中。你可以继续查询或明确结束告警。\s*(?:备注：)?/,
          '',
        )
        .replace(/^结束原因：[^。]*。处置总结：.*?结束原因为「[^」]+」。/, '')
        .replace(/ 备注：/, '\n备注：'),
      actor: item.actor,
      at: item.at,
      timestamp: timelineTimestamp(alarm, item.at),
      kind: timelineKind(item.title),
    }));
  if (alarm.completed && !history.some((item) => item.title.includes('结束告警')))
    entries.push({
      key: 'closure',
      title: '结束告警',
      result: alarm.completed.result,
      detail: alarm.completed.note,
      actor: alarm.completed.operator,
      at: alarm.completed.at,
      timestamp: timelineTimestamp(alarm, alarm.completed.at),
      kind: 'closure',
    });
  if (alarm.verification && !history.some((item) => item.title.includes('人工核验')))
    entries.push({
      key: 'verification',
      title: '人工核验',
      result: alarm.verification.result,
      detail: alarm.verification.note,
      actor: alarm.verification.operator,
      at: alarm.verification.at,
      timestamp: timelineTimestamp(alarm, alarm.verification.at),
      kind: 'verification',
    });
  alarm.records?.forEach((detail, index) => {
    if (isCancelRecord('处置记录', detail) || !/值班员|管理员|admin/i.test(detail)) return;
    entries.push({
      key: `record-${index}`,
      actor: detail.match(/值班员|管理员|admin/i)?.[0],
      title: '处置记录',
      detail,
      kind: timelineKind(detail),
    });
  });
  base?.disposalRecords.forEach((detail, index) => {
    if (isCancelRecord('处置记录', detail) || !/值班员|管理员|admin/i.test(detail)) return;
    const parsed = detail.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*(.*)$/);
    const content = parsed?.[2] ?? detail;
    const actor = /值班员|管理员|系统/.exec(content)?.[0];
    const title = /接收告警/.test(content)
      ? '接收告警'
      : /结束|归档/.test(content)
        ? '结束告警'
        : /核验/.test(content)
          ? '人工核验'
          : /无人机|现场查看/.test(content)
            ? '无人机现场查看'
            : /分析|线索/.test(content)
              ? '实时分析'
              : '处置记录';
    const kind = timelineKind(title);
    if (
      history.some((item) => detail.includes(item.detail) || item.detail.includes(detail)) ||
      (kind === 'flight' && history.some((item) => item.title.includes('指派无人机'))) ||
      (kind === 'closure' && alarm.completed) ||
      (kind === 'verification' && alarm.verification)
    )
      return;
    entries.push({
      key: `disposal-${index}`,
      title,
      detail: content.replace(/^(值班员|管理员|admin)?接收告警，?/i, ''),
      actor,
      at: parsed?.[1],
      timestamp: timelineTimestamp(alarm, parsed?.[1]),
      kind,
    });
  });
  entries.sort((a, b) => {
    if (a.timestamp === undefined) return b.timestamp === undefined ? 0 : 1;
    if (b.timestamp === undefined) return -1;
    return b.timestamp - a.timestamp;
  });
  return (
    <div className="alarm-dossier" key={alarm.id}>
      {tab === '关联任务进度' ? (
        <AlarmOverview
          alarm={alarm}
          state={state}
          analysis={analysis}
          release={<ReleaseReport compact state={state} alarm={alarm} />}
          onEvidence={onEvidence}
          tasksOnly
        />
      ) : tab === '告警详情' ? (
        <AlarmOverview
          alarm={alarm}
          state={state}
          analysis={analysis}
          release={<ReleaseReport compact state={state} alarm={alarm} />}
          onEvidence={onEvidence}
          embedded={embedded}
        />
      ) : (
        <section className="panel-section execution-section" aria-label="人工处置记录">
          {!entries.length ? (
            <p className="record-empty">暂无人工处置记录</p>
          ) : (
            <>
              <OperationTimeline
                entries={entries.map((entry) => ({
                  key: entry.key,
                  icon: timelineIcon(entry.kind),
                  title: entry.title,
                  result: entry.result,
                  actor: entry.actor,
                  at: entry.at,
                  detail: entry.detail.replace(/^(值班员|管理员|admin)\s*/i, ''),
                }))}
                selectedKey={selectedKey}
                onSelect={selectRecord}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default function AlertAgent() {
  const { modal } = App.useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const inbox = location.pathname === '/events';
  const review = new URLSearchParams(location.search).get('review');
  const [taskOpen, setTaskOpen] = useState(review === 'tasks');
  const [detailId, setDetailId] = useState<string | undefined>(() =>
    inbox ? (sessionStorage.getItem('alarm-inbox-selected') ?? undefined) : undefined,
  );
  const agent = useSyncExternalStore(
    subscribeAgentConfigs,
    getPrimaryAgent,
    () => defaultAgentConfig,
  );
  const roleMode = /证据|取证|记录|材料/.test(agent.duty)
    ? 'evidence'
    : /现场|巡检|摄像头|监控/.test(agent.duty)
      ? 'inspection'
      : /识别|分析|研判/.test(agent.duty)
        ? 'analysis'
        : 'general';
  const [state, setState] = useState(() => {
    const viewerPage = (window as Window & { __VIEWER_PAGE__?: string }).__VIEWER_PAGE__;
    if (!viewerPage) return restore();
    const seed = initialState();
    if (viewerPage === 'tasks') {
      const alarm = seed.alarms['AL-002'];
      seed.alarms['AL-002'] = {
        ...alarm,
        retro: {
          id: 'HS-021',
          taskId: alarm.taskId!,
          from: '13:42',
          to: '14:12',
          startedAt: new Date('2026-12-16T14:13:00+08:00').getTime(),
          analysisEndsAt: new Date('2026-12-16T14:42:00+08:00').getTime(),
          status: 'completed',
          clueCount: 4,
        },
      };
    }
    if (viewerPage === 'details') {
      const alarm = seed.alarms['AL-002'];
      const analysisStart = 1797747120000; // 2026-12-20 14:12
      const analysisEnd = 1797748920000; // 2026-12-20 14:42
      const retroTimes = ['13:48:20', '13:55:40', '14:03:10', '14:08:50'];
      const retroCameras = [
        '北侧停车场 CAM-07',
        '北侧入口 CAM-08',
        '北侧道路 CAM-09',
        '体育馆东门 CAM-03',
      ];
      seed.alarms['AL-002'] = {
        ...alarm,
        analysis: 'idle',
        radius: 300,
        retro: {
          id: 'HS-021',
          taskId: 'AN-021',
          from: '13:42',
          to: '14:12',
          startedAt: analysisStart,
          analysisEndsAt: analysisEnd,
          status: 'completed',
          clueCount: retroTimes.length,
        },
        analysisEndsAt: analysisEnd,
        analysisStopReason: 'early',
        totalClues: 10,
        flight: 'onsite',
        drone: '巡查无人机 UAV-002',
        flightTaskStatus: 'task_finish',
        suspiciousTargets: [
          ...[1, 2, 3].map((n) => ({
            id: `DETAIL-GROUND-${n}`,
            label: '手持遥控器目标',
            source: '北侧停车场 CAM-07',
            sourceType: 'ground-camera' as const,
            capturedAt: `14:1${5 + n}:10`,
            confidence: 0.92 - n * 0.03,
            frame: n,
          })),
          ...retroTimes.map((capturedAt, index) => ({
            id: `DETAIL-RETRO-${index + 1}`,
            label: '手持遥控器目标',
            source: retroCameras[index],
            sourceType: 'ground-camera' as const,
            capturedAt,
            confidence: 0.9 - index * 0.03,
            frame: index + 4,
            phase: 'retro' as const,
          })),
        ],
        algorithmTargets: [1, 2, 3].map((n) => ({
          id: `DETAIL-AIR-${n}`,
          label: '手持遥控器目标',
          source: 'UAV-002 机载识别算法',
          sourceType: 'drone-algorithm' as const,
          capturedAt: `14:1${5 + n}:30`,
          confidence: 0.94 - n * 0.03,
          frame: n,
        })),
        verification: {
          result: '现场未见异常',
          note: '已核对地面、无人机线索及 4 条回溯抓拍。',
          operator: '值班员',
          at: '14:20:00',
        },
        completed: {
          result: '误报结束',
          note: '现场复核完成，结合 4 条回溯抓拍确认误报，结束本次告警。',
          operator: '值班员',
          at: '14:22:00',
        },
        activity: [
          {
            title: '开启周边摄像头分析',
            detail:
              '回溯任务 HS-021（13:42～14:12），分析任务 AN-021，半径 300 米，8 路摄像头；实时至 14:42。',
            actor: '值班员',
            at: '14:13:00',
          },
          {
            title: '回溯分析完成',
            detail: '回溯时段 13:42～14:12 历史画面解析完成，产出 4 条回溯抓拍。',
            actor: '分析服务',
            at: '14:13:30',
          },
          {
            title: '指派无人机到现场',
            detail: '指派 UAV-002 前往北侧停车场进行现场核查。',
            actor: '值班员',
            at: '14:15:00',
          },
          {
            title: '发现候选线索',
            detail: '累计产生 10 条候选线索，含 4 条回溯抓拍。',
            actor: '分析服务',
            at: '14:19:00',
          },
          {
            title: '提交人工核验',
            detail: '现场未见异常；已核对地面、无人机线索及 4 条回溯抓拍。',
            actor: '值班员',
            at: '14:20:00',
          },
          {
            title: '结束告警',
            detail: '误报结束；实时分析提前终止并释放算力，回溯线索已留存。',
            actor: '值班员',
            at: '14:22:00',
          },
        ],
      };
    }
    return viewerPage === 'processing' ? openAlarmChat(seed, 'AL-001') : seed;
  });
  const pendingCount = Object.values(state.alarms).filter(
    (a) => !a.hidden && inboxStatus(a) === '待处理',
  ).length;
  const tasks = groupedTasks(state);
  const examples = [
    { label: '查看待处置的告警', icon: <AuditOutlined />, text: '有哪些待处置告警？' },
    { label: '今天有哪些告警', icon: <SearchOutlined />, text: '今天有哪些告警？' },
  ];
  const inspecting = tasks.some((t) => t.kind === '设备巡检' && t.category === '进行中');
  useEffect(() => {
    if (!inspecting) return;
    const timer = window.setInterval(
      () =>
        setState((prev) => ({
          ...prev,
          workTasks: (prev.workTasks ?? sampleTasks()).map((t) => updateTask(t, 'tick')),
        })),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [inspecting]);
  const runningCount = tasks.filter((t) => t.category === '进行中').length;
  const exceptionCount = tasks.filter((t) => t.category === '需要我处理').length;
  const [searchOpen, setSearchOpen] = useState(false);
  const [limit, setLimit] = useState<Record<string, number>>({});
  const [copyStatus, setCopyStatus] = useState('');

  const [locate, setLocate] = useState<string>();
  const [panel, setPanel] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(
    () => Number(localStorage.getItem('agent-sidebar-width')) || 248,
  );
  const [panelWidth, setPanelWidth] = useState(
    () => Number(localStorage.getItem('evidence-width')) || 0,
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    localStorage.getItem(sidebarStorageKey) === null && window.innerWidth < 1280
      ? true
      : restoreSidebar(),
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const narrowSidebar = useSyncExternalStore(subscribeNarrowSidebar, isNarrowSidebar, () => false);
  const [peekHistory, setPeekHistory] = useState(false);
  const [search, setSearch] = useState('');
  const [drawer, setDrawer] = useState<DrawerKind | undefined>(
    review === 'details' ? '告警详情' : undefined,
  );
  const [collapsedWorkspace, setCollapsedWorkspace] = useState(false);
  const workspaceMounted = panel || !!drawer;
  const workspaceOpen = workspaceMounted && !collapsedWorkspace;
  function revealTab(tab: DrawerKind) {
    setCollapsedWorkspace(false);
    setDrawer(tab);
  }
  const detailTrigger = useRef<HTMLElement | null>(null);
  function collapseWorkspace() {
    if ((window as Window & { __VIEWER_PAGE__?: string }).__VIEWER_PAGE__ === 'details') return;
    const trigger = detailTrigger.current;
    requestAnimationFrame(() => {
      if (trigger?.isConnected) trigger.focus();
    });
    setCollapsedWorkspace(true);
    setPeekHistory(false);
    setPinned(false);
  }
  const sidebarOpen =
    !inbox && (narrowSidebar ? mobileSidebarOpen : workspaceOpen ? peekHistory : !sidebarCollapsed);

  const [pinned, setPinned] = useState(false);
  const [focus, setFocus] = useState<EvidenceFocus>({ kind: 'ground', sequence: 0 });
  const [notice, setNotice] = useState('');

  const followLatest = useRef(true);
  const priorId = useRef<string | undefined>(undefined);

  const [historyOpen, setHistoryOpen] = useState(true);
  const [editing, setEditing] = useState<{ id: string; value: string }>();
  const [deleting, setDeleting] = useState<string>();
  const [pauseRelatedTasks, setPauseRelatedTasks] = useState(false);

  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const composer = useRef<HTMLTextAreaElement>(null);
  const openSidebarButton = useRef<HTMLButtonElement>(null);
  const renameInput = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const chat = state.chats.find((item) => item.id === state.active)!;
  const draft = chat.draft ?? '';
  const isEmptyChat = chat.messages.length === 0;
  useLayoutEffect(() => {
    const field = composer.current;
    if (!field || CSS.supports('field-sizing', 'content')) return;
    const resize = () => {
      const top = field.scrollTop;
      field.style.height = 'auto';
      field.style.height = field.scrollHeight + 'px';
      field.scrollTop = top;
    };
    resize();
    let width = field.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === field.clientWidth) return;
      width = field.clientWidth;
      resize();
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, [draft, inbox, chat.id]);

  const editThread = (changes: Partial<typeof chat>, id = chat.id) =>
    setState((prev) => patchThread(prev, id, changes));
  const setDraft = (value: string) => editThread({ draft: value });
  const busy = !!chat.queue?.length;
  const queued = state.chats.some((t) => t.queue?.length);
  useEffect(() => {
    if (!queued) return;
    const timer = window.setInterval(
      () => setState((prev) => prev.chats.reduce((next, t) => processTurn(next, t.id), prev)),
      850,
    );
    return () => window.clearInterval(timer);
  }, [queued]);
  useEffect(() => {}, [chat.id]);
  useEffect(() => {
    if (!copyStatus) return;
    const t = window.setTimeout(() => setCopyStatus(''), 2200);
    return () => window.clearTimeout(t);
  }, [copyStatus]);
  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus('已复制');
    } catch {
      modal.info({
        title: '请选择并复制内容',
        content: (
          <textarea
            readOnly
            rows={7}
            style={{ width: '100%' }}
            onFocus={(e) => e.target.select()}
            value={value}
          />
        ),
      });
    }
  }
  function prefill(text: string) {
    setDraft(draft ? draft + '\n' + text : text);
    requestAnimationFrame(() => composer.current?.focus());
  }
  function scrollToBottom() {
    if (!scroll.current) return;
    scroll.current.scrollTo({
      top: scroll.current.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    followLatest.current = true;
    setAwayFromBottom(false);
  }
  function jumpTo(selector: string) {
    const target = scroll.current?.querySelector<HTMLElement>(selector);
    if (!target) return;
    target.scrollIntoView({ block: 'center' });
    target.focus({ preventScroll: true });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      target.animate?.(
        [{ outline: '2px solid var(--design-primary)' }, { outline: '2px solid transparent' }],
        { duration: 1300 },
      );
  }
  useEffect(() => {
    function shortcuts(e: KeyboardEvent) {
      if (inbox || document.querySelector('.ant-modal-wrap:not([style*="display: none"])')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        composer.current?.focus();
      }
    }
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, [inbox]);
  const conversationToDelete = state.chats.find((item) => item.id === deleting);
  const deletionAlarm = state.alarms[conversationToDelete?.alarmId ?? ''];
  const alarm = chat.alarmId ? state.alarms[chat.alarmId] : undefined;
  const detailAlarm = inbox ? state.alarms[detailId ?? ''] : alarm;
  const detailActionLabel = detailAlarm ? alarmPresentation(detailAlarm).action : '';
  const hideDetailAction = ['查看处置记录', '开启周边摄像头分析', '配置无人机现场查看'].includes(
    detailActionLabel,
  );
  useEffect(() => {
    const timer = window.setInterval(() => setState((prev) => tickTasks(prev)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  function detailAction() {
    if (!detailAlarm) return;
    const presentation = alarmPresentation(detailAlarm);
    if (detailAlarm.paused && !detailAlarm.completed) {
      setLocate(detailAlarm.id);
      openAlarm(detailAlarm.id);
      return;
    }
    if (detailAlarm.completed && drawer !== '执行记录') {
      revealTab('执行记录');
      return;
    }
    if (detailAlarm.completed || (!drawer && presentation.action === '查看分析结果')) {
      openAlarm(detailAlarm.id);
      return;
    }
    if (presentation.action === '查看分析结果') {
      openEvidence('targets');
      return;
    }
    openAlarm(detailAlarm.id);
    if (presentation.prompt) {
      setState((prev) => submit(openAlarmChat(prev, detailAlarm.id), presentation.prompt));
    }
  }
  const historyTarget = useRef<string | null>(null);
  function openInboxDetails(id: string, history = false) {
    detailTrigger.current = document.activeElement as HTMLElement;
    closeEvidence();
    setDetailId(id);
    sessionStorage.setItem('alarm-inbox-selected', id);
    if (history) revealTab('执行记录');
    else openEvidence();
  }
  function openAlarm(id: string) {
    sessionStorage.removeItem('workbench-return');
    setTaskOpen(false);
    setDrawer(undefined);
    setDetailId(undefined);
    setMobileSidebarOpen(false);

    setState((prev) => openAlarmChat(prev, id));

    if (inbox) navigate('/agent');
  }
  function changeTask(a: Alarm, action: 'pause' | 'resume', onDone?: () => void) {
    const label = action === 'pause' ? '暂停' : '恢复';
    const members = Object.values(state.alarms).filter(
      (x) => !x.completed && taskFor(x) === taskFor(a),
    );
    modal.confirm({
      title: label + (members.length > 1 ? '共享' : '') + '任务 ' + taskFor(a) + '？',
      content:
        '将同时' +
        label +
        ' ' +
        members.length +
        ' 条关联告警（' +
        members.map((x) => x.id).join('、') +
        '）的任务，包括各告警的现场进度刷新。',
      okText: '确认' + label,
      cancelText: '取消',
      onOk: () => {
        setState((prev) => pauseTask(prev, taskFor(a), action === 'pause'));
        onDone?.();
      },
    });
  }
  function showInbox() {
    if (inbox) return;
    sessionStorage.setItem(
      'workbench-return',
      JSON.stringify({
        id: chat.id,
        top: scroll.current?.scrollTop,
        draft,
        drawer,
        collapsedWorkspace,
        panel,
        focus,
        pinned,
      }),
    );
    closeEvidence();
    setDrawer(undefined);
    setTaskOpen(false);
    setMobileSidebarOpen(false);
    navigate('/events');
  }
  useEffect(() => {
    setDrawer(undefined);
    setDetailId(undefined);
    setTaskOpen(false);
    closeEvidence();
  }, [inbox]);
  const lastSummaryId = [...chat.messages]
    .reverse()
    .find((entry) => entry.snapshot?.id === alarm?.id && !!entry.snapshot)?.id;
  const lastChoicesId = [...chat.messages].reverse().find((entry) => entry.choices)?.id;

  const pendingIntent = chat.pending
    ? chat.messages.find((m) => m.id === chat.pending)?.proposal?.intent
    : undefined;
  const verifying = useRef(false);
  useEffect(() => {
    if (inbox) return;
    if (pendingIntent === 'verify' && !verifying.current) {
      verifying.current = true;
      if (!workspaceOpen && !narrowSidebar)
        openEvidence(alarm?.suspiciousTargets?.length ? 'targets' : 'ground');
    } else if (verifying.current && pendingIntent !== 'verify') {
      verifying.current = false;
      if (!pinned) closeEvidence();
    }
  }, [pendingIntent, inbox]);
  function closeEvidence() {
    setCollapsedWorkspace(false);
    setPanel(false);
    setPinned(false);
    setPeekHistory(false);
    setNotice('');
  }
  function openEvidence(kind: EvidenceKind = 'overview') {
    setDrawer(kind === 'flight' ? '关联任务进度' : undefined);
    setCollapsedWorkspace(false);
    setPanel(true);
    setPeekHistory(false);
    setMobileSidebarOpen(false);
    setFocus((prev) => ({ kind, sequence: prev.sequence + 1 }));
  }
  useEffect(() => {
    if (inbox) return;
    setDrawer(undefined);
    const previous = priorId.current;
    priorId.current = alarm?.id;
    if (!alarm) {
      closeEvidence();
      return;
    }
    if (previous && previous !== alarm.id && workspaceMounted) {
      if (pinned) {
        setNotice('已从 ' + previous + ' 切换至 ' + alarm.id);
        if (drawer) setDrawer(drawer);
        else openEvidence();
      } else closeEvidence();
    }
  }, [alarm?.id, chat.id]);
  useEffect(() => {
    if (!inbox && alarm && locate === alarm.id) {
      setLocate(undefined);
      if (
        chat.pending ||
        alarm.paused ||
        alarm.refreshError ||
        alarm.flightError ||
        alarm.analysis === 'failed'
      ) {
        closeEvidence();
        requestAnimationFrame(() => jumpTo(chat.pending ? 'form.proposal' : '.task-progress-card'));
      } else
        openEvidence(
          ['pending', 'accepted', 'unknown'].includes(alarm.flight)
            ? 'flight'
            : alarm.suspiciousTargets?.length
              ? 'targets'
              : alarm.flight === 'onsite'
                ? 'air'
                : 'ground',
        );
    }
    if (!inbox && alarm && historyTarget.current === alarm.id) {
      historyTarget.current = null;
      revealTab('执行记录');
    }
  }, [alarm?.id, chat.id, inbox, taskOpen, locate]);
  useEffect(() => {
    if (review === 'details') openEvidence();
    if (review === 'evidence') openEvidence();
    if (review === 'tasks') setTaskOpen(true);
  }, [review]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('panel') === 'tasks') {
      setTaskOpen(true);
      navigate('/agent', { replace: true });
      return;
    }
    const target = params.get('event') || params.get('task');
    if (!target) return;
    const matches = Object.values(state.alarms).filter((a) => taskFor(a) === target);
    const alarmId = params.get('event') || (matches.find((a) => !a.completed) ?? matches[0])?.id;
    if (!alarmId || !state.alarms[alarmId]) return;
    setState((previous) => openAlarmChat(previous, alarmId));
    if (params.get('evidence') === '1') openEvidence();
    else if (params.get('task')) setLocate(alarmId);
    navigate('/agent', { replace: true });
  }, [location.search]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      window.dispatchEvent(new Event('alert-agent-state-change'));
    } catch {
      // A browser may limit writes from files opened offline.
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(sidebarStorageKey, String(sidebarCollapsed));
    } catch {
      // A browser may limit writes from files opened offline.
    }
  }, [sidebarCollapsed]);

  useLayoutEffect(() => {
    const viewport = scroll.current;
    if (viewport && followLatest.current) viewport.scrollTop = viewport.scrollHeight;
  }, [panel, panelWidth, sidebarOpen, sidebarWidth]);
  useLayoutEffect(() => {
    const viewport = scroll.current;
    const saved = sessionStorage.getItem('workbench-return');
    if (!inbox && saved) {
      sessionStorage.removeItem('workbench-return');
      const previous = JSON.parse(saved);
      if (previous.id === chat.id && !location.search) {
        if (!chat.draft && previous.draft) setDraft(previous.draft);
        requestAnimationFrame(() => {
          setCollapsedWorkspace(!!previous.collapsedWorkspace);
          setPanel(previous.panel);
          setDrawer(previous.drawer);
          setPinned(previous.pinned);
          setFocus(previous.focus);
          requestAnimationFrame(() => {
            if (viewport) viewport.scrollTop = previous.top;
          });
        });
        return;
      }
    }
    if (viewport?.dataset.thread === chat.id && !followLatest.current) {
      setAwayFromBottom(true);
      return;
    }
    if (viewport) viewport.dataset.thread = chat.id;
    followLatest.current = true;
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
    setAwayFromBottom(false);
  }, [chat.id, chat.messages.length, inbox]);
  useEffect(() => {
    const viewport = scroll.current;
    if (!viewport) return;
    const observer = new ResizeObserver(() => {
      if (followLatest.current) viewport.scrollTop = viewport.scrollHeight;
    });
    observer.observe(viewport);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    return () => observer.disconnect();
  }, [chat.id, isEmptyChat, inbox]);

  useEffect(() => {
    if (!editing?.id) return;
    const frame = requestAnimationFrame(() => {
      renameInput.current?.focus();
      renameInput.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [editing?.id]);

  const pendingRelease = Object.values(state.alarms).some((a) => a.closure === 'release-pending');
  useEffect(() => {
    if (!pendingRelease) return;
    const timer = window.setInterval(
      () =>
        setState((prev) => {
          const alarms = { ...prev.alarms };
          for (const item of Object.values(alarms)) {
            if (item.closure === 'release-pending' && releaseInfo(prev, item).done)
              alarms[item.id] = logActivity(
                { ...item, closure: 'released' },
                '释放完成',
                item.taskId + ' 已释放 ' + releaseInfo(prev, item).names.length + ' 路实时算力',
              );
          }
          return { ...prev, alarms };
        }),
      500,
    );
    return () => window.clearInterval(timer);
  }, [pendingRelease]);
  function finishRename(id: string, title: string) {
    setState((previous) => renameChat(previous, id, title));
    setEditing(undefined);
  }

  function removeConversation() {
    if (!deleting) return;
    const deletedChat = state.chats.find((item) => item.id === deleting);
    const related = deletedChat?.alarmId ? state.alarms[deletedChat.alarmId] : undefined;
    if (
      pauseRelatedTasks &&
      related &&
      !related.completed &&
      (related.taskId || related.flight !== 'idle')
    )
      setState((prev) => pauseTask(prev, taskFor(related), true));
    setState((previous) => deleteChat(previous, deleting));
    setDeleting(undefined);
    if (deleting === state.active) {
      setDrawer(undefined);
    }
  }

  function switchChat(id: string) {
    if (inbox) navigate('/agent');
    setState((previous) => ({ ...previous, active: id }));

    setDrawer(undefined);
    if (narrowSidebar || workspaceOpen) toggleSidebar(false);
  }

  function toggleSidebar(open: boolean) {
    if (narrowSidebar) setMobileSidebarOpen(open);
    else if (workspaceOpen) setPeekHistory(open);
    else setSidebarCollapsed(!open);
    if (!open)
      requestAnimationFrame(() => openSidebarButton.current?.focus({ preventScroll: true }));
  }

  function resizeColumn(which: 'sidebar' | 'panel', event: ReactPointerEvent<HTMLButtonElement>) {
    if (narrowSidebar) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const initial =
      which === 'sidebar'
        ? sidebarWidth
        : (document.querySelector('.evidence-workspace')?.clientWidth ?? panelWidth);
    const direction = which === 'sidebar' ? 1 : -1;
    const update = (move: PointerEvent) => {
      const raw = initial + (move.clientX - startX) * direction;
      const minimum = which === 'sidebar' ? 200 : 360;
      if (raw < minimum - 24) {
        if (which === 'sidebar') toggleSidebar(false);
        else collapseWorkspace();
        stop();
        return;
      }
      const next = Math.min(
        which === 'sidebar' ? 380 : window.innerWidth * 0.56,
        Math.max(minimum, raw),
      );
      if (which === 'sidebar') {
        setSidebarWidth(next);
        localStorage.setItem('agent-sidebar-width', String(next));
      } else {
        setPanelWidth(next);
        localStorage.setItem('evidence-width', String(next));
      }
    };
    const stop = () => {
      window.removeEventListener('pointermove', update);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', update);
    window.addEventListener('pointerup', stop, { once: true });
    window.addEventListener('pointercancel', stop, { once: true });
  }

  function send(text: string) {
    if (!text.trim()) return;
    if (busy && /^确认/.test(text.trim())) {
      setCopyStatus('请等待上一条请求完成后再确认');
      return;
    }
    if (
      alarm &&
      !busy &&
      /^(查看现场画面|查看地面画面|查看无人机画面|查看处置记录|查看飞行进度)$/.test(text.trim())
    ) {
      if (text === draft) setDraft('');
      if (text.trim() === '查看处置记录') return revealTab('执行记录');
      if (text.includes('地面') || text.includes('现场')) return openEvidence('ground');
      if (alarm.flight === 'onsite') return openEvidence('air');
      if (alarm.flight !== 'idle') return openEvidence('flight');
    }
    if (alarm && !busy && /^(查看分析结果|查看候选线索)$/.test(text.trim())) {
      if (text === draft) setDraft('');
      openEvidence('targets');
      return;
    }
    followLatest.current = true;
    setState((prev) => {
      const c = prev.chats.find((t) => t.id === chat.id)!;
      return patchThread(prev, chat.id, {
        queue: [...(c.queue ?? []), text.trim()],
        draft: text === c.draft ? '' : c.draft,
      });
    });
  }

  const analysisAction = alarm
    ? {
        label: alarm.paused
          ? '恢复任务'
          : alarm.analysis === 'running'
            ? '查看候选线索'
            : '开启周边摄像头分析',
        text: alarm.paused
          ? '恢复任务'
          : alarm.analysis === 'running'
            ? '查看候选线索'
            : userPrompts.analysis,
        kind: alarm.analysis === 'running' && !alarm.paused ? ('targets' as const) : undefined,
        icon: <VideoCameraOutlined />,
      }
    : undefined;
  const options =
    alarm && !alarm.completed && !chat.choices?.length && !chat.pending
      ? [
          ...(alarm.paused || alarm.taskId || alarm.camera ? [analysisAction!] : []),
          ...(alarm.flight === 'idle' && alarm.deviceAvailable
            ? [{ label: '指派无人机到现场', text: userPrompts.flight, icon: <SendOutlined /> }]
            : []),
          ...(alarm.flight === 'pending' || alarm.flight === 'accepted'
            ? [{ label: '查看飞行进度', kind: 'flight' as const, icon: <ReloadOutlined /> }]
            : []),
          ...(alarm.flight === 'onsite'
            ? [{ label: '查看无人机画面', kind: 'air' as const, icon: <VideoCameraOutlined /> }]
            : []),
          ...(!alarm.verification
            ? [{ label: '提交人工核验', text: '提交人工核验', icon: <AuditOutlined /> }]
            : []),
          ...(alarm.verification
            ? [{ label: '继续观察', kind: 'ground' as const, icon: <VideoCameraOutlined /> }]
            : []),
          ...(roleMode === 'evidence'
            ? [
                {
                  label: '整理告警证据',
                  text: '整理当前告警的证据清单与来源',
                  icon: <DatabaseOutlined />,
                },
              ]
            : []),
          { label: '结束这条告警', text: userPrompts.end, icon: <CheckOutlined /> },
        ]
      : alarm?.completed && ['pending', 'accepted'].includes(alarm.flight)
        ? [{ label: '查看飞行进度', kind: 'flight' as const, icon: <ReloadOutlined /> }]
        : alarm?.closure === 'release-pending' && !releaseInfo(state, alarm).done
          ? [{ label: '查询资源释放状态', kind: 'release' as const, icon: <ReloadOutlined /> }]
          : [];

  const preferred = alarm?.verification
    ? '结束这条告警'
    : alarm?.taskId || alarm?.flight !== 'idle'
      ? '提交人工核验'
      : '开启周边摄像头分析';
  const actions = options
    .filter((item) =>
      ['开启周边摄像头分析', '指派无人机到现场', '提交人工核验', '结束这条告警'].includes(
        item.label,
      ),
    )
    .sort((x, y) => priority(y.label) - priority(x.label));
  const coreActions = new Set([
    '开启周边摄像头分析',
    '指派无人机到现场',
    '提交人工核验',
    '结束这条告警',
  ]);
  const visibleActions = actions.filter(
    (action, index) => index < 2 || coreActions.has(action.label),
  );
  function priority(label: string) {
    return label === preferred
      ? 3
      : (label === '人工核验' &&
            (alarm?.suspiciousTargets?.length || alarm?.flight === 'onsite')) ||
          label === '继续观察'
        ? 2
        : label === '结束这条告警'
          ? 0
          : 1;
  }
  function runAction(action: (typeof actions)[number]) {
    if ('kind' in action && action.kind) {
      const kind = action.kind;
      if (kind === 'targets' || kind === 'air' || kind === 'ground') openEvidence(kind);
      else if (kind === 'flight' && !alarm?.flightError) openEvidence('flight');
      else setState((previous) => receipt(previous, kind));
    } else if ('text' in action) send(action.text);
  }
  return (
    <div
      className={`agent-workbench${inbox ? ' inbox-workbench' : ''}${workspaceOpen ? ' with-panel' : ''}${!sidebarOpen ? ' sidebar-collapsed' : ''}`}
      style={
        {
          '--sidebar-width': sidebarOpen ? `${sidebarWidth}px` : '0px',
          '--panel-width': panelWidth ? `${panelWidth}px` : '42vw',
        } as CSSProperties
      }
    >
      <nav className="module-rail" aria-label="全局导航">
        <AgentLogo />
        <button
          aria-current={!inbox ? 'page' : undefined}
          onClick={() => (inbox ? navigate('/agent') : toggleSidebar(!sidebarOpen))}
        >
          <CommentOutlined />
          对话
        </button>
        <button
          className="module-alert"
          aria-label="告警中心"
          aria-current={inbox ? 'page' : undefined}
          onClick={showInbox}
        >
          <BellOutlined />
          告警{pendingCount > 0 && <b title="待处理告警">{pendingCount}</b>}
        </button>
        <AccountMenu />
      </nav>
      {narrowSidebar && sidebarOpen && (
        <button
          className="mobile-shade"
          aria-label="关闭会话列表"
          tabIndex={-1}
          onClick={() => toggleSidebar(false)}
        />
      )}
      <aside
        className="chat-sidebar"
        id="agent-sidebar"
        aria-label="左侧栏"
        hidden={!sidebarOpen}
        onKeyDown={(event) => {
          if (narrowSidebar && event.key === 'Escape' && !event.defaultPrevented)
            toggleSidebar(false);
        }}
      >
        <div className="workbench-sidebar-heading">
          <button
            className="workspace-brand"
            onClick={() => navigate('/agent')}
            aria-label="工作台"
          >
            <strong>智能工作台</strong>
          </button>
          <button
            className="icon-button"
            aria-label="搜索对话"
            title="搜索对话"
            aria-expanded={searchOpen}
            onClick={() => {
              if (searchOpen) setSearch('');
              setSearchOpen(!searchOpen);
            }}
          >
            <SearchOutlined />
          </button>
          <button
            className="icon-button"
            aria-label="收起会话列表"
            title="收起会话列表"
            onClick={() => toggleSidebar(false)}
          >
            <SidebarToggleIcon />
          </button>
        </div>
        <div className="workbench-nav">
          <Button
            className="new-chat"
            icon={<EditOutlined />}
            type="default"
            block
            onClick={() => {
              if (inbox) navigate('/agent');

              setState(newChat);

              setMobileSidebarOpen(false);
              setDrawer(undefined);
              closeEvidence();
              requestAnimationFrame(() => composer.current?.focus());
            }}
          >
            新建对话
          </Button>
          {searchOpen && (
            <Input
              autoFocus
              allowClear
              placeholder="搜索对话"
              aria-label="搜索对话"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}
        </div>
        <div className={`history-section${historyOpen ? '' : ' collapsed'}`}>
          <button
            className="history-label"
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen(!historyOpen)}
          >
            <HistoryOutlined /> <span>对话历史</span>
            <DownOutlined className="history-toggle-icon" />
          </button>
          {historyOpen && (
            <nav aria-label="对话历史">
              {state.chats
                .filter(
                  (thread) =>
                    (thread.messages.length > 0 || !!thread.queue?.length || !!thread.draft) &&
                    [
                      thread.customTitle ?? thread.title,
                      thread.alarmId,
                      ...thread.messages.map((m) => m.text),
                    ]
                      .join(' ')
                      .toLowerCase()
                      .includes(search.trim().toLowerCase()),
                )
                .sort((a, b) => Number(!!b.pending) - Number(!!a.pending))
                .map((thread) => {
                  const title =
                    thread.customTitle ??
                    (thread.messages.length
                      ? thread.title
                      : thread.draft || thread.queue?.[0] || thread.title);
                  const active = !inbox && thread.id === chat.id;
                  return (
                    <div key={thread.id} className={`history-row${active ? ' active' : ''}`}>
                      {editing?.id === thread.id ? (
                        <div className="history-item history-edit">
                          <CommentOutlined aria-hidden="true" />
                          <div>
                            <input
                              ref={renameInput}
                              aria-label="对话名称"
                              value={editing.value}
                              onChange={(event) =>
                                setEditing({ id: thread.id, value: event.target.value })
                              }
                              onBlur={(event) => finishRename(thread.id, event.currentTarget.value)}
                              onKeyDown={(event) => {
                                if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                                if (event.key === 'Enter' || event.key === 'Escape') {
                                  event.preventDefault();
                                  if (event.key === 'Enter')
                                    finishRename(thread.id, event.currentTarget.value);
                                  else setEditing(undefined);
                                  requestAnimationFrame(() =>
                                    document.getElementById(`history-menu-${thread.id}`)?.focus(),
                                  );
                                }
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            className="history-item"
                            aria-current={active ? 'page' : undefined}
                            title={title}
                            onClick={() => switchChat(thread.id)}
                          >
                            <CommentOutlined aria-hidden="true" />
                            <span>
                              <strong>{title}</strong>
                            </span>
                          </button>
                          <Dropdown
                            autoFocus
                            trigger={['click']}
                            placement="bottomRight"
                            menu={{
                              items: [
                                {
                                  key: 'rename',
                                  label: '重命名',
                                  icon: <EditOutlined aria-hidden="true" />,
                                },
                                {
                                  key: 'delete',
                                  label: '删除',
                                  icon: <DeleteOutlined aria-hidden="true" />,
                                  danger: true,
                                },
                              ],
                              onClick: ({ key }) => {
                                if (key === 'rename') setEditing({ id: thread.id, value: title });
                                if (key === 'delete') {
                                  setPauseRelatedTasks(false);
                                  setDeleting(thread.id);
                                }
                              },
                            }}
                          >
                            <button
                              id={`history-menu-${thread.id}`}
                              className="history-menu icon-button"
                              aria-label={`${title}的更多操作`}
                              aria-haspopup="menu"
                            >
                              <EllipsisOutlined aria-hidden="true" />
                            </button>
                          </Dropdown>
                        </>
                      )}
                    </div>
                  );
                })}
            </nav>
          )}
        </div>
      </aside>
      {sidebarOpen && !narrowSidebar && (
        <button
          className="column-resizer sidebar-resizer"
          aria-label="调整会话列表宽度"
          onPointerDown={(event) => resizeColumn('sidebar', event)}
        />
      )}

      <header className="workbench-header" inert={narrowSidebar && sidebarOpen}>
        <div className="workbench-path">
          {!inbox && !sidebarOpen && (
            <button
              ref={openSidebarButton}
              className="icon-button open-sidebar"
              aria-label="展开左侧栏"
              aria-controls="agent-sidebar"
              aria-expanded={false}
              title="展开左侧栏"
              onClick={() => toggleSidebar(true)}
            >
              <SidebarToggleIcon reversed />
            </button>
          )}
          {!inbox && !sidebarOpen && (
            <button
              className="icon-button"
              aria-label="新建对话"
              title="新建对话"
              onClick={() => {
                if (inbox) navigate('/agent');

                setState(newChat);

                setDrawer(undefined);
                closeEvidence();
                requestAnimationFrame(() => composer.current?.focus());
              }}
            >
              <PlusOutlined aria-hidden="true" />
            </button>
          )}
          {inbox ? (
            <h1>告警中心</h1>
          ) : alarm ? (
            <div className="active-context">
              <div className="active-context-title">
                <h1>
                  <button
                    className="context-jump"
                    title="打开当前告警"
                    onClick={() => openEvidence()}
                  >
                    {alarmLabel(alarm)} <small className="context-id">{alarm.id}</small>
                  </button>
                </h1>
              </div>
            </div>
          ) : (
            <h1>{chat.customTitle ?? chat.title}</h1>
          )}
        </div>
        <div className="header-actions">
          {narrowSidebar && (
            <>
              {!inbox && (
                <button aria-label="告警中心" onClick={showInbox}>
                  <BellOutlined />
                  {pendingCount}
                </button>
              )}
              <AccountMenu />
            </>
          )}
          <Button
            type="text"
            className="background-entry"
            onClick={() => setTaskOpen(true)}
            aria-label="查看任务"
            title="查看运行、异常和已完成的任务"
            icon={<DatabaseOutlined />}
          >
            <span className="task-entry-label">任务 {runningCount} 进行中</span>
            {exceptionCount > 0 && (
              <span className="exception-count"> {exceptionCount} 待处理</span>
            )}
          </Button>
          {detailAlarm && !inbox && (
            <button
              className="workspace-toggle"
              aria-controls="object-workspace"
              aria-expanded={workspaceOpen}
              title={workspaceOpen ? '收起工作区' : '打开工作区'}
              aria-label={workspaceOpen ? '收起工作区' : '打开工作区'}
              onClick={() => {
                if (workspaceOpen) collapseWorkspace();
                else if (workspaceMounted) setCollapsedWorkspace(false);
                else openEvidence();
              }}
            >
              <SidebarToggleIcon reversed />
            </button>
          )}
        </div>
      </header>

      {inbox ? (
        <AlarmInbox
          state={state}
          selectedId={workspaceOpen ? detailId : undefined}
          onStart={(id, options) => {
            setState((prev) => startFromInbox(prev, id, options));
            openAlarm(id);
          }}
          onDetails={openInboxDetails}
          onContinue={(id) => {
            closeEvidence();
            openAlarm(id);
          }}
        />
      ) : (
        <main
          className={`chat-main${isEmptyChat ? ' empty-main' : ''}`}
          aria-label="告警核查对话"
          inert={narrowSidebar && sidebarOpen}
        >
          <div
            className="conversation-scroll"
            ref={scroll}
            onScroll={(event) => {
              const el = event.currentTarget;
              followLatest.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 60;
              setAwayFromBottom(!followLatest.current);
            }}
          >
            {chat.messages.length ? (
              <div className="conversation-content">
                {chat.messages.map((entry, index) => {
                  const anchor = {
                    'data-msg': entry.id,
                    tabIndex: -1,
                  };
                  const grouped = chat.messages[index - 1]?.role === 'agent';
                  if (entry.role === 'system') {
                    return (
                      <div {...anchor} className="system-event" key={entry.id}>
                        <BellOutlined /> {entry.text} <time>{entry.at}</time>
                      </div>
                    );
                  }
                  if (entry.role === 'user') {
                    return (
                      <div {...anchor} className="user-message" key={entry.id}>
                        <div>
                          <p>{entry.text}</p>
                          <time>
                            <button
                              className="message-tool"
                              title="编辑后作为新问题发送"
                              aria-label="编辑提问"
                              onClick={() => prefill(entry.text)}
                            >
                              <EditOutlined />
                            </button>{' '}
                            {entry.at}
                          </time>
                        </div>
                        <span className="user-avatar">值</span>
                      </div>
                    );
                  }
                  return (
                    <article
                      {...anchor}
                      className={grouped ? 'agent-message consecutive' : 'agent-message'}
                      key={entry.id}
                    >
                      {grouped ? <span /> : <RadarMark />}
                      <div className="agent-reply">
                        {!grouped && (
                          <div className="agent-byline">
                            <strong>{agent.name}</strong>
                            <time>{entry.at}</time>
                          </div>
                        )}
                        {!!entry.trace?.length && !entry.proposal && (
                          <details className="turn-trace">
                            <summary>查看核查依据</summary>
                            {entry.trace.map((line) => (
                              <div key={line}>{line}</div>
                            ))}
                          </details>
                        )}
                        {(!entry.proposal || chat.pending === entry.id) && (
                          <div className="ai-output">
                            <p className="reply-text">{entry.text}</p>
                            {alarm &&
                              !entry.proposal &&
                              index === chat.messages.length - 1 &&
                              !chat.pending &&
                              !busy && (
                                <button
                                  className="message-tool retry-answer"
                                  aria-label="重新研判"
                                  title="根据最新状态重新研判，不重复执行操作"
                                  onClick={() => send('重新研判')}
                                >
                                  <ReloadOutlined />
                                </button>
                              )}
                            <button
                              className="message-tool"
                              title="复制回复"
                              aria-label="复制回复"
                              onClick={() => copyText(entry.text)}
                            >
                              <CopyOutlined />
                            </button>
                          </div>
                        )}
                        {entry.submission && /失败|未确认/.test(entry.submission.outcome) && (
                          <button
                            className="link-button"
                            onClick={() => {
                              if (alarm?.id === entry.submission!.alarmId) openEvidence();
                              else {
                                setLocate(entry.submission!.alarmId);
                                openAlarm(entry.submission!.alarmId);
                              }
                            }}
                          >
                            核对原告警状态
                          </button>
                        )}
                        {entry.id === lastSummaryId && alarm && entry.snapshot?.id === alarm.id && (
                          <>
                            {!alarm.taskId && alarm.flight === 'idle' && !alarm.completed && (
                              <Snapshot alarm={alarm} />
                            )}

                            {(alarm.taskId ||
                              alarm.flight !== 'idle' ||
                              alarm.completed ||
                              alarm.paused ||
                              alarm.analysis === 'failed' ||
                              alarm.verification ||
                              chat.pending) && (
                              <TaskProgress
                                key={
                                  alarm.id +
                                  String(!!alarm.verification) +
                                  String(!!alarm.completed)
                                }
                                state={state}
                                alarm={alarm}
                                onRetry={() => setState((prev) => refreshTargets(prev, alarm.id))}
                                onHistory={() => revealTab('执行记录')}
                                onEvidence={() => openEvidence('targets')}
                                onLive={() => openEvidence('ground')}
                                onFlight={() =>
                                  alarm.flight === 'onsite'
                                    ? openEvidence('air')
                                    : alarm.flightError
                                      ? setState((prev) => receipt(prev, 'flight'))
                                      : openEvidence('flight')
                                }
                                onTask={(action) => changeTask(alarm, action)}
                              />
                            )}
                          </>
                        )}
                        {entry.choices && (
                          <div className="alarm-choices">
                            {entry.choices.slice(0, limit[entry.id] ?? 3).map((id) => {
                              const item = state.alarms[id];
                              const device = deviceDetailsFor(item);
                              const status = inboxStatus(item);
                              const tone = item.completed
                                ? 'done'
                                : status === '处理中'
                                  ? 'active'
                                  : 'pending';
                              return (
                                <button
                                  key={id}
                                  className={`alarm-choice alarm-choice--${tone}`}
                                  disabled={
                                    entry.id !== lastChoicesId || !chat.choices?.includes(id)
                                  }
                                  onClick={() => setState((previous) => choose(previous, id))}
                                >
                                  <span className="choice-content">
                                    <span className="choice-heading">
                                      <strong>{alarmLabel(item)}</strong>
                                      <span className="choice-status">{status}</span>
                                    </span>
                                    <span className="choice-meta">
                                      {item.id}
                                      <span>{eventTime(item)}</span>
                                    </span>
                                    <span className="choice-devices">
                                      {[
                                        {
                                          name: '告警无人机',
                                          model: device?.droneName,
                                          sn: device?.droneSn,
                                          coordinates: item.coordinates,
                                        },
                                        {
                                          name: '遥控器',
                                          model: device?.remoteModel,
                                          sn: device?.remoteSn,
                                          coordinates: remoteCoordinatesFor(item),
                                        },
                                      ].map((target) => (
                                        <span className="choice-device" key={target.name}>
                                          <span className="choice-device-name">{target.name}</span>
                                          <span className="choice-fact">
                                            <span>型号</span>
                                            <span>{target.model}</span>
                                          </span>
                                          <span className="choice-fact">
                                            <span>SN</span>
                                            <span>{target.sn}</span>
                                          </span>
                                          <span className="choice-fact">
                                            <span>坐标</span>
                                            <span>{target.coordinates}</span>
                                          </span>
                                        </span>
                                      ))}
                                    </span>
                                  </span>
                                  <RightOutlined />
                                </button>
                              );
                            })}
                            {entry.choices.length > 3 && (
                              <Button
                                type="link"
                                onClick={() =>
                                  setLimit({
                                    ...limit,
                                    [entry.id]:
                                      limit[entry.id] === entry.choices!.length
                                        ? 3
                                        : entry.choices!.length,
                                  })
                                }
                              >
                                {limit[entry.id] === entry.choices.length
                                  ? '收起'
                                  : '查看全部 ' + entry.choices.length + ' 条'}
                              </Button>
                            )}
                          </div>
                        )}
                        {entry.proposal && (
                          <Proposal
                            entry={entry}
                            onReview={() =>
                              openEvidence(alarm?.suspiciousTargets?.length ? 'targets' : 'ground')
                            }
                            onFields={(fields) =>
                              editThread({
                                messages: chat.messages.map((m) =>
                                  m.id === entry.id ? { ...m, fields } : m,
                                ),
                              })
                            }
                            onRadius={(radius) =>
                              setState((prev) => ({
                                ...prev,
                                chats: prev.chats.map((c) =>
                                  c.id !== chat.id
                                    ? c
                                    : {
                                        ...c,
                                        messages: c.messages.map((m) =>
                                          m.id === entry.id && m.proposal
                                            ? { ...m, proposal: { ...m.proposal, radius } }
                                            : m,
                                        ),
                                      },
                                ),
                              }))
                            }
                            alarm={state.alarms[entry.proposal.alarmId]}
                            isActive={chat.pending === entry.id}
                            onConfirm={(id, values) => {
                              setState((previous) => confirm(previous, id, values));
                            }}
                            onCancel={() => setState(cancel)}
                          />
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-conversation">
                <span className="welcome-mark" aria-hidden="true">
                  <RadarChartOutlined />
                </span>
                <h2>今天想了解什么？</h2>
                <p>我可以帮你梳理现场证据、查询进展、整理交接摘要，并建议下一步行动。</p>
              </div>
            )}
          </div>
          <div className="composer-region">
            {copyStatus && (
              <div className="copy-feedback" role="status">
                {copyStatus}
              </div>
            )}
            {busy && (
              <div className="pending-turn">
                <span role="status">
                  <LoadingOutlined />{' '}
                  {/查询|查看|查找|哪些/.test(chat.queue![0])
                    ? '正在查询告警'
                    : /分析|核验|指派|结束/.test(chat.queue![0])
                      ? '正在核对告警与操作条件'
                      : '正在整理回复'}{' '}
                  ，{chat.queue![0]}
                  {chat.queue!.length > 1 ? '，另有 ' + (chat.queue!.length - 1) + ' 条排队' : ''}
                </span>
                <Button
                  size="small"
                  title="已启动的设备任务不受影响"
                  onClick={() =>
                    editThread({
                      queue: chat.queue!.slice(1),
                      draft: [chat.queue![0], draft].filter(Boolean).join('\n'),
                    })
                  }
                >
                  停止本轮
                </Button>
              </div>
            )}
            {awayFromBottom && (
              <button
                className="jump-bottom"
                aria-label="回到对话底部"
                title="回到对话底部"
                onClick={scrollToBottom}
              >
                <ArrowDownOutlined />
                <span>回到底部</span>
              </button>
            )}
            <div className="composer-inner">
              {chat.pending && !busy && awayFromBottom && (
                <Button type="link" onClick={() => jumpTo('form.proposal')}>
                  返回待确认操作
                </Button>
              )}
              {!busy && actions.length > 0 && (
                <div className="quick-actions-wrap">
                  <div
                    className="quick-actions"
                    data-count={visibleActions.length}
                    aria-label="建议操作"
                  >
                    {visibleActions.map((action) => (
                      <button
                        className={`${action.label === '结束这条告警' ? 'end-action' : ''} ${action === visibleActions[0] ? 'primary-action' : ''}`}
                        key={action.label}
                        aria-label={action.label}
                        onClick={() => runAction(action)}
                      >
                        {action.icon}
                        <span>{action.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <form
                className="composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  send(draft);
                }}
              >
                <div className="composer-input">
                  <textarea
                    rows={2}
                    ref={composer}
                    aria-label="输入告警核查消息"
                    placeholder={
                      alarm
                        ? '输入你的问题，或告诉 Agent 下一步怎么做…'
                        : '输入问题，或描述你想了解的情况…'
                    }
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (
                        event.key === 'Enter' &&
                        !event.shiftKey &&
                        !event.nativeEvent.isComposing &&
                        event.keyCode !== 229
                      ) {
                        event.preventDefault();
                        send(draft);
                      }
                    }}
                  />
                  <Button
                    aria-label="发送消息"
                    title="Enter 发送，Shift + Enter 换行"
                    htmlType="submit"
                    type="primary"
                    disabled={!draft.trim()}
                    icon={<ArrowUpOutlined />}
                  />
                </div>
              </form>
              {isEmptyChat && (
                <div className="home-tools">
                  <section className="home-examples" aria-label="提问示例">
                    <div className="home-heading">
                      <strong>你可以试试</strong>
                    </div>
                    <div className="home-grid">
                      {examples.map(({ label, text, icon }) => (
                        <button key={label} onClick={() => prefill(text)}>
                          <strong>
                            {icon}
                            {label}
                          </strong>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        </main>
      )}
      {taskOpen && (
        <TaskCenter
          tasks={tasks}
          onChat={(id) => {
            setTaskOpen(false);
            closeEvidence();
            switchChat(id);
          }}
          onClose={() => setTaskOpen(false)}
          onOpen={(id) => {
            if (
              !state.alarms[id].completed ||
              state.alarms[id].flightError ||
              ['pending', 'accepted', 'unknown'].includes(state.alarms[id].flight)
            ) {
              setLocate(id);
              openAlarm(id);
              return;
            }
            setTaskOpen(false);
            if (inbox) openInboxDetails(id, true);
            else {
              historyTarget.current = id;
              openAlarm(id);
            }
          }}
          onAction={(task, action, done) => {
            if (task.targetId && action !== 'cancel')
              return changeTask(state.alarms[task.targetId], action, done);
            setState((prev) => ({
              ...prev,
              workTasks: (prev.workTasks ?? sampleTasks()).map((t) =>
                t.id === task.id ? updateTask(t, action) : t,
              ),
            }));
            done();
          }}
        />
      )}
      {workspaceMounted && detailAlarm && (
        <>
          {inbox && workspaceOpen && (
            <button
              className="evidence-drawer-backdrop"
              aria-label="关闭告警详情"
              onClick={collapseWorkspace}
            />
          )}
          <EvidenceWorkspace
            key={detailAlarm.id}
            alarm={detailAlarm}
            drawerMode={inbox}
            collapsed={collapsedWorkspace}
            tabs={
              <Tabs
                className="object-tabs"
                activeKey={drawer ?? '告警核查'}
                onChange={(key) => {
                  if (key === '告警核查') {
                    setPanel(true);
                    setDrawer(undefined);
                  } else setDrawer(key as DrawerKind);
                }}
                items={[
                  { key: '告警核查', label: '告警核查' },
                  { key: '执行记录', label: '处置记录' },
                  { key: '关联任务进度', label: '关联任务进度' },
                ]}
              />
            }
            contentKey={drawer ?? '告警核查'}
            content={
              drawer && (
                <AlarmContent
                  alarm={detailAlarm}
                  state={state}
                  tab={drawer}
                  onEvidence={openEvidence}
                />
              )
            }
            afterEvidence={<LowAltitudeTargetInfo alarm={detailAlarm} />}
            footer={
              <>
                {!!detailActionLabel &&
                  !hideDetailAction &&
                  detailActionLabel !== '提交人工核验' &&
                  detailActionLabel !== '核对并结束告警' && (
                    <Button type="primary" onClick={detailAction}>
                      {detailAlarm.completed && drawer === '执行记录'
                        ? '查看核查对话'
                        : !drawer && detailActionLabel === '查看分析结果'
                          ? '进入工作台'
                          : detailActionLabel}
                    </Button>
                  )}
              </>
            }
            focus={focus}
            pinned={pinned}
            onPin={() => setPinned((v) => !v)}
            onClose={collapseWorkspace}
            notice={notice}
          />
        </>
      )}
      {workspaceOpen && !narrowSidebar && !inbox && (
        <button
          className="column-resizer panel-resizer"
          aria-label="调整工作区宽度"
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              setPanelWidth((w) =>
                Math.max(
                  360,
                  Math.min(
                    window.innerWidth * 0.56,
                    (w || window.innerWidth * 0.42) + (e.key === 'ArrowLeft' ? 24 : -24),
                  ),
                ),
              );
            }
          }}
          onPointerDown={(event) => resizeColumn('panel', event)}
        />
      )}

      <Modal
        className="delete-chat-modal"
        width={440}
        title="删除聊天？"
        open={Boolean(conversationToDelete)}
        cancelText="取消"
        okText="删除"
        okButtonProps={{ danger: true, 'aria-label': '确认删除对话' }}
        cancelButtonProps={{ 'aria-label': '取消删除对话' }}
        onCancel={() => setDeleting(undefined)}
        onOk={removeConversation}
        centered
      >
        <p className="delete-chat-detail">删除后无法恢复聊天，告警及处置记录仍会保留。</p>
        {deletionAlarm &&
          !deletionAlarm.completed &&
          !deletionAlarm.paused &&
          (deletionAlarm.taskId || deletionAlarm.flight !== 'idle') && (
            <Checkbox
              checked={pauseRelatedTasks}
              onChange={(event) => setPauseRelatedTasks(event.target.checked)}
            >
              同时暂停关联任务
              {deletionAlarm.taskId && releaseInfo(state, deletionAlarm).active > 1
                ? '（将暂停 ' +
                  releaseInfo(state, deletionAlarm).active +
                  ' 条关联告警，包括现场进度刷新）'
                : ''}
            </Checkbox>
          )}
      </Modal>
    </div>
  );
}
