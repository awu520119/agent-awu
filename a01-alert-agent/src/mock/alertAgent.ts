import { eventTime, localDate } from './eventDetails.ts';
export type Analysis = 'idle' | 'running' | 'failed';
export type Flight = 'idle' | 'pending' | 'accepted' | 'onsite' | 'unknown';
type Closure = 'none' | 'shared' | 'release-pending' | 'released';
export type ReportScenario = 'valid' | 'missing' | 'failure';
export type Intent = 'pause' | 'resume' | 'analysis' | 'flight' | 'verify' | 'end';
export type RetroStatus = 'running' | 'completed' | 'stopped';
export interface RetroAnalysis {
  id: string;
  taskId: string;
  from: string;
  to: string;
  startedAt: number;
  analysisEndsAt: number;
  status: RetroStatus;
  clueCount: number;
  stoppedAt?: string;
}
export type Target = {
  capturedAt?: string;
  frame?: number;
  id: string;
  label: string;
  confidence: number;
  source: string;
  sourceType?: 'ground-camera' | 'drone-algorithm';
  phase?: 'retro' | 'realtime';
};
export type LiveFeed = {
  id: string;
  label: string;
  source: string;
  at: string;
  status: 'online' | 'offline';
};

export interface Alarm {
  flightTaskStatus?:
    | 'sent'
    | 'task_ready'
    | 'wayline_progress'
    | 'wayline_ok'
    | 'task_finish'
    | 'wayline_failed'
    | 'wayline_cancel'
    | 'timeout';
  flightTaskPercent?: number;
  date?: string;
  totalClues?: number;
  flightError?: string;
  noNew?: boolean;
  nextAnalysis?: number;
  nextFlight?: number;
  id: string;
  area: string;
  place: string;
  at: string;
  source: string;
  coordinates: string;
  identifier?: string;
  analysis: Analysis;
  camera?: string;
  taskId?: string;
  paused?: boolean;
  hidden?: boolean;
  records?: string[];
  activity?: { title: string; detail: string; actor: string; at: string }[];
  flight: Flight;
  deviceAvailable: boolean;
  flightHeight?: number;
  drone?: string;
  closure?: Closure;
  releaseStarted?: number;
  releaseDelayMs?: number;
  channels?: string[];
  completed?: { result: string; note: string; operator?: string; at: string };
  verification?: { result: string; note: string; operator: string; at: string };
  suspiciousTargets?: Target[];
  algorithmTargets?: Target[];
  radius?: number;
  refreshCount?: number;
  refreshedAt?: string;
  refreshError?: string;
  liveFeeds?: LiveFeed[];
  retro?: RetroAnalysis;
  analysisEndsAt?: number;
  analysisStopReason?: 'early' | 'timeout';
}

export interface Message {
  id: string;
  role: 'agent' | 'user' | 'system';
  at: string;
  text: string;
  choices?: string[];
  snapshot?: Alarm;
  trace?: string[];
  outcome?: string;
  fields?: { drone: string; height: string; result: string; note: string };
  submission?: { alarmId: string; action: Intent; outcome: string };
  proposal?: {
    followEnd?: boolean;
    affected?: string;
    intent: Intent;
    alarmId: string;
    radius?: string;
    result?: string;
    window?: AnalysisWindow;
  };
}

export interface Chat {
  pinned?: boolean;
  archived?: boolean;
  draft?: string;
  queue?: string[];
  materials?: string[];
  id: string;
  title: string;
  customTitle?: string;
  alarmId?: string;
  choices?: string[];
  pending?: string;
  pendingIntent?: Intent;
  pendingQuery?: string;
  messages: Message[];
}

export interface DemoState {
  workTasks?: import('./tasks').WorkTask[];
  active: string;
  chats: Chat[];
  alarms: Record<string, Alarm>;
  reportCount: number;
  entries?: { id: string; name: string; note: string }[];
}

export interface AnalysisWindow {
  retroFrom: string;
  retroTo: string;
  realtimeTo: string;
}
export const drones = ['巡查一号（Mavic 3T）', '巡查二号（EVO II Pro）'];
export const demoRadius = 300;
export const retroMinutes = 30;
export const analysisMinutes = 30;
export const retroDurationMs = retroMinutes * 60 * 1000;
export const analysisDurationMs = analysisMinutes * 60 * 1000;
export const demoStateStorageKey = 'a01-alert-agent-v3';
const simulationStorageKey = 'a01-simulation-config-v2';
export const simulationConfigStorageKey = simulationStorageKey;

export function clockOf(ms: number, withSeconds = false) {
  const text = new Date(ms).toLocaleTimeString('zh-CN', { hour12: false });
  return withSeconds ? text : text.slice(0, 5);
}
export function dateTimeOf(ms: number) {
  return new Date(ms).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}
export function analysisWindow(now = Date.now()): AnalysisWindow {
  return {
    retroFrom: clockOf(now - retroDurationMs),
    retroTo: clockOf(now),
    realtimeTo: clockOf(now + analysisDurationMs),
  };
}

function simulationToolResult(): 'success' | 'failure' | 'timeout' | 'empty' {
  try {
    const value = JSON.parse(localStorage.getItem(simulationStorageKey) ?? '{}').toolResult;
    return ['success', 'failure', 'timeout', 'empty'].includes(value) ? value : 'success';
  } catch {
    return 'success';
  }
}

function simulationDataScenario(): 'normal' | 'multiple' | 'missing' | 'none' {
  try {
    const value = JSON.parse(localStorage.getItem(simulationStorageKey) ?? '{}').dataScenario;
    return ['normal', 'multiple', 'missing', 'none'].includes(value) ? value : 'normal';
  } catch {
    return 'normal';
  }
}

function releaseDelay() {
  try {
    return JSON.parse(localStorage.getItem(simulationStorageKey) ?? '{}').delay === 'wait'
      ? 5000
      : channelDelay;
  } catch {
    return channelDelay;
  }
}
export const initialAlarmId = 'AL-001';
export const flightLabels: Record<Flight, string> = {
  idle: '未发起',
  pending: '等待接收回执',
  accepted: '已接收，前往现场',
  onsite: '已到达现场',
  unknown: '状态未知',
};
export const analysisLabels: Record<Analysis, string> = {
  idle: '尚未启动',
  running: '运行中',
  failed: '启动失败',
};
export const intentLabels: Record<Intent, string> = {
  pause: '确认暂停',
  resume: '确认恢复',
  analysis: '启动分析',
  flight: '确认指派',
  verify: '提交核验',
  end: '确认结束',
};

const archivedReview = {
  taskId: 'AN-018',
  closure: 'released',
  camera: '西门广场 CAM-02',
  totalClues: 8,
  suspiciousTargets: (
    [
      ['12:31:20', '西门广场 CAM-02', 0.78],
      ['12:31:42', '西门广场 CAM-03', 0.81],
      ['12:32:05', '西门广场 CAM-02', 0.74],
      ['12:32:28', '西门广场 CAM-04', 0.86],
      ['12:32:51', '西门广场 CAM-03', 0.79],
      ['12:33:13', '西门广场 CAM-02', 0.83],
      ['12:33:36', '西门广场 CAM-04', 0.76],
      ['12:33:58', '西门广场 CAM-03', 0.88],
    ] as Array<[string, string, number]>
  ).map(([capturedAt, source, confidence], index) => ({
    id: `AL-005-T${index + 1}`,
    label: '手持遥控器目标',
    source,
    capturedAt,
    frame: index + 1,
    confidence,
  })),
  verification: {
    result: '现场未见异常',
    operator: '值班员',
    at: '12:34',
    note: '已复核西门广场抓拍与现场画面，未发现异常。',
  },
  completed: { result: '误报', operator: '值班员', note: '已归档', at: '12:36' },
} satisfies Partial<Alarm>;

const seedAlarms: Alarm[] = [
  {
    id: initialAlarmId,
    area: '体育馆',
    place: '东门',
    at: '14:05',
    source: '侦测设备 东门站',
    coordinates: '120.1680, 30.2473',
    identifier: 'UAV-018',
    analysis: 'idle',
    camera: '东门广场 CAM-03',
    flight: 'idle',
    deviceAvailable: true,
  },
  {
    id: 'AL-002',
    area: '体育馆',
    place: '北侧停车场',
    at: '14:12',
    source: '侦测设备 北侧站',
    coordinates: '120.1672, 30.2481',
    identifier: 'UAV-029',
    analysis: 'running',
    camera: '北侧停车场 CAM-07',
    channels: [
      '北侧停车场 CAM-07',
      '北侧入口 CAM-08',
      '北侧道路 CAM-09',
      '体育馆东门 CAM-03',
      '体育馆西门 CAM-04',
      '停车场出口 CAM-10',
      '体育馆外围 CAM-12',
      '停车场高点 CAM-11',
    ],
    taskId: 'AN-021',
    flight: 'idle',
    deviceAvailable: false,
  },
  {
    id: 'AL-003',
    area: '展览中心',
    place: '西广场',
    at: '14:16',
    source: '侦测设备 西广场站',
    coordinates: '116.392614, 39.914238',
    identifier: 'MINI4P-2024-0316',
    camera: '西广场 CAM-01',
    analysis: 'idle',
    flight: 'idle',
    deviceAvailable: false,
  },
  ...[
    ['AL-004', '展览中心', '南广场', '13:52', '116.394221, 39.913602', 'DJI-M30T-0328'],
    ['AL-005', '体育馆', '西门', '12:28', '116.165821, 30.249102', 'AEM4T-2025-0122'],
    ['AL-006', '机场外围', '东北侧', '10:21', '116.395, 39.912', 'UAV-006'],
  ].map(([id, area, place, at, coordinates, identifier]): Alarm => ({
    id,
    area,
    place,
    at,
    coordinates,
    identifier,
    source: '侦测设备 ' + place,
    analysis: 'idle',
    flight: id === 'AL-004' ? 'pending' : id === 'AL-006' ? 'onsite' : 'idle',
    deviceAvailable: true,
    paused: id === 'AL-004',
    ...(id === 'AL-006'
      ? {
          algorithmTargets: [
            {
              id: 'AIR-006-1',
              label: '低空飞行目标',
              confidence: 0.91,
              source: 'UAV-006 机载识别算法',
              sourceType: 'drone-algorithm' as const,
              capturedAt: '10:24:12',
              frame: 1,
            },
            {
              id: 'AIR-006-2',
              label: '疑似无人机目标',
              confidence: 0.87,
              source: 'UAV-006 机载识别算法',
              sourceType: 'drone-algorithm' as const,
              capturedAt: '10:24:18',
              frame: 2,
            },
            {
              id: 'AIR-006-3',
              label: '低空飞行目标',
              confidence: 0.83,
              source: 'UAV-006 机载识别算法',
              sourceType: 'drone-algorithm' as const,
              capturedAt: '10:24:26',
              frame: 3,
            },
            {
              id: 'AIR-006-4',
              label: '疑似遥控器目标',
              confidence: 0.79,
              source: 'UAV-006 机载识别算法',
              sourceType: 'drone-algorithm' as const,
              capturedAt: '10:24:34',
              frame: 4,
            },
            {
              id: 'AIR-006-5',
              label: '低空飞行目标',
              confidence: 0.74,
              source: 'UAV-006 机载识别算法',
              sourceType: 'drone-algorithm' as const,
              capturedAt: '10:24:42',
              frame: 5,
            },
            {
              id: 'AIR-006-6',
              label: '疑似无人机目标',
              confidence: 0.68,
              source: 'UAV-006 机载识别算法',
              sourceType: 'drone-algorithm' as const,
              capturedAt: '10:24:51',
              frame: 6,
            },
          ],
          camera: '机场外围 CAM-01',
          drone: identifier,
          liveFeeds: [
            {
              id: 'LIVE-01',
              label: '无人机现场直播',
              source: identifier,
              at,
              status: 'online' as const,
            },
          ],
        }
      : {}),
    ...(id === 'AL-005' ? archivedReview : {}),
  })),
];
const defaults: Record<string, string> = {
  'AL-001': 'AN-020',
  'AL-002': 'AN-021',
  'AL-003': 'AN-019',
  'AL-004': 'AN-017',
  'AL-005': 'AN-018',
  'AL-006': 'AN-016',
};
export function taskFor(a: Alarm) {
  return a.taskId || defaults[a.id] || 'EV-' + a.id;
}
export function logActivity(a: Alarm, title: string, detail: string, actor = '系统'): Alarm {
  return {
    ...a,
    activity: [
      ...(a.activity ?? []),
      { title, detail, actor, at: new Date().toLocaleString('zh-CN', { hour12: false }) },
    ],
  };
}
export function pauseTask(state: DemoState, id: string, paused: boolean) {
  return {
    ...state,
    alarms: Object.fromEntries(
      Object.entries(state.alarms).map(([key, a]) => [
        key,
        taskFor(a) === id && !a.completed
          ? logActivity({ ...a, paused }, paused ? '暂停任务' : '恢复任务', id, '值班员')
          : a,
      ]),
    ),
  };
}
export const alarmLabel = (alarm: Alarm) => `${alarm.area} ${alarm.place}`;

function key() {
  return Math.random().toString(36).slice(2, 11);
}

export function message(
  role: Message['role'],
  text: string,
  extra: Partial<Message> = {},
): Message {
  return { id: key(), role, text, at: new Date().toTimeString().slice(0, 8), ...extra };
}

export function summary(alarm: Alarm) {
  if (alarm.completed) return '该告警已结束，可查看处置总结。';
  if (alarm.paused) return '任务已暂停，可在任务进度中恢复。';
  if (alarm.verification) return '已保存人工核验结果，尚未结束告警。';
  if (alarm.analysis === 'failed') return '分析启动失败，未找到可用摄像头。';
  if (alarm.suspiciousTargets?.length) return '发现候选线索，请查看证据后人工核验。';
  if (alarm.analysis === 'running')
    return `回溯与实时分析运行中，正在分析 ${cameras(alarm).length} 路摄像头，发现线索后会提醒你。`;
  if (alarm.retro?.status === 'completed' || alarm.analysisStopReason === 'timeout')
    return '实时分析已到期停止，请查看回溯与实时线索后提交人工核验。';
  return cameras(alarm).length
    ? '周边有 ' +
        cameras(alarm).length +
        ' 路可用摄像头，建议先开启周边摄像头分析，再根据线索决定是否调度无人机。'
    : '请先查看现场证据。';
}

export function initialState(): DemoState {
  return {
    active: 'new',
    reportCount: 0,
    alarms: Object.fromEntries(seedAlarms.map((alarm) => [alarm.id, alarm])),
    chats: [{ id: 'new', title: '新对话', messages: [] }],
  };
}

export function newChat(state: DemoState): DemoState {
  const id = key();
  return {
    ...state,
    active: id,
    chats: [{ id, title: '新对话', messages: [] }, ...state.chats],
  };
}

export function renameChat(state: DemoState, chatId: string, title: string): DemoState {
  const chat = state.chats.find((item) => item.id === chatId);
  const customTitle = title.trim();
  return chat && customTitle ? updateChat(state, { ...chat, customTitle }) : state;
}

export function deleteChat(state: DemoState, chatId: string): DemoState {
  const index = state.chats.findIndex((item) => item.id === chatId);
  if (index < 0) return state;
  const chats = state.chats.filter((item) => item.id !== chatId);
  if (!chats.length) return newChat({ ...state, chats });
  const active =
    state.active === chatId ? chats[Math.min(index, chats.length - 1)].id : state.active;
  return { ...state, active, chats };
}

function updateChat(state: DemoState, chat: Chat) {
  return { ...state, chats: state.chats.map((item) => (item.id === chat.id ? chat : item)) };
}

export function append(
  state: DemoState,
  messages: Message[],
  changes: Partial<Chat> = {},
): DemoState {
  const chat = state.chats.find((item) => item.id === state.active)!;
  const closed = chat.pending && 'pending' in changes && changes.pending !== chat.pending;
  const outcome =
    messages.find((m) => m.submission)?.submission?.outcome ??
    (messages.some((m) => m.text.includes('已取消')) ? '已取消' : '已失效');
  return updateChat(state, {
    ...chat,
    ...changes,
    messages: [
      ...(closed
        ? chat.messages.map((m) => (m.id === chat.pending ? { ...m, outcome } : m))
        : chat.messages),
      ...messages,
    ],
  });
}

function updateAlarm(state: DemoState, alarm: Alarm) {
  const chats = state.chats.map((chat) => {
    if (chat.alarmId !== alarm.id || !chat.pending || chat.id === state.active) return chat;
    const intent = chat.messages.find((m) => m.id === chat.pending)?.proposal?.intent;
    if (
      !alarm.completed &&
      !(intent === 'analysis' && alarm.analysis === 'running') &&
      !(intent === 'flight' && alarm.flight !== 'idle') &&
      !(intent === 'verify' && alarm.verification !== state.alarms[alarm.id].verification)
    )
      return chat;
    return {
      ...chat,
      pending: undefined,
      messages: [
        ...chat.messages,
        message('agent', '其他入口已更新告警，原确认已失效。', { snapshot: alarm }),
      ],
    };
  });
  return { ...state, chats, alarms: { ...state.alarms, [alarm.id]: alarm } };
}

export function choose(state: DemoState, alarmId: string, echo = true) {
  const alarm = state.alarms[alarmId];
  if (!alarm) return state;
  const chat = state.chats.find((c) => c.id === state.active)!;
  const fromList = chat.choices?.includes(alarmId);
  const query = fromList ? chat.pendingQuery : undefined;
  const intent = fromList ? chat.pendingIntent : undefined;
  const answer = query ? queryAnswer(state, alarm, query) : undefined;
  const guide =
    query && !answer && !intent && /处理|处置/.test(query) && !/只查|不处理|别处理/.test(query)
      ? handlingGuide(alarm)
      : undefined;
  const selected = append(
    state,
    [
      ...(echo ? [message('user', '查看 ' + alarmLabel(alarm))] : []),
      message('agent', guide || answer || summary(alarm), { snapshot: alarm }),
    ],
    {
      alarmId,
      title: alarm.area + alarm.place + '告警',
      choices: undefined,
      pendingQuery: undefined,
      pendingIntent: undefined,
      pending: chat.alarmId === alarmId ? chat.pending : undefined,
    },
  );
  if (intent === 'end' && query && /查|看/.test(query) && !answer)
    return append(selected, [message('agent', '未取得所需查询结果，暂不准备结束申请。')]);
  return intent ? request(selected, intent, query) : selected;
}

export function sharedCount(state: DemoState, alarm: Alarm) {
  if (!alarm.taskId) return 0;
  return Object.values(state.alarms).filter(
    (item) => item.id !== alarm.id && item.taskId === alarm.taskId && !item.completed,
  ).length;
}

export function assignAnalysis(state: DemoState, alarm: Alarm): Alarm {
  const alarms = Object.values(state.alarms);
  const shared = alarms.find(
    (item) =>
      !item.paused &&
      item.area === alarm.area &&
      (item.radius ?? demoRadius) === (alarm.radius ?? demoRadius) &&
      item.taskId &&
      item.analysis === 'running' &&
      !item.completed,
  );
  const usedIds = alarms.flatMap((item) => (item.taskId ? [Number(item.taskId.slice(3))] : []));
  const nextId = `AN-${String(Math.max(20, ...usedIds) + 1).padStart(3, '0')}`;
  return { ...alarm, analysis: 'running', taskId: shared?.taskId || nextId };
}

export function cameras(a: Alarm) {
  if (a.channels?.length) return a.channels;
  if (!a.camera) return [];
  const radius = a.radius ?? demoRadius;
  return [
    a.camera || a.place + ' CAM-01',
    ...(radius >= 150 ? [a.area + '入口 CAM-15'] : []),
    ...(radius >= 300 ? [a.area + '外围 CAM-12'] : []),
  ];
}
export function retroIdFor(taskId: string) {
  return 'HS-' + taskId.slice(3);
}
function retroTargets(a: Alarm, now: number): Target[] {
  const channels = cameras(a);
  return Array.from({ length: 3 }, (_, i) => ({
    id: `retro-${a.id}-${now}-${i}`,
    label: '手持遥控器目标',
    source: channels[i % channels.length] ?? a.camera ?? '地面摄像头',
    capturedAt: clockOf(now - Math.round(retroDurationMs * (0.2 + i * 0.25)), true),
    frame: i + 1,
    confidence: [0.91, 0.84, 0.88][i],
    phase: 'retro' as const,
  }));
}
export const channelDelay = 2000;
export function releaseInfo(state: DemoState, alarm: Alarm, now = Date.now()) {
  const group = Object.values(state.alarms).filter((a) => a.taskId && a.taskId === alarm.taskId);
  const owner = group.find((a) => a.releaseStarted) || group.find((a) => a.closure === 'released');
  const names = owner?.channels ?? [...new Set(group.flatMap(cameras))];
  const active = group.filter((a) => !a.completed && a.analysis === 'running').length;
  const count = active
    ? 0
    : owner?.closure === 'released'
      ? names.length
      : owner?.releaseStarted
        ? Math.min(
            names.length,
            Math.max(
              0,
              Math.floor((now - owner.releaseStarted) / (owner.releaseDelayMs ?? channelDelay)),
            ),
          )
        : 0;
  return { names, count, active, done: count === names.length && names.length > 0 };
}
export function receipt(state: DemoState, kind: 'flight' | 'release'): DemoState {
  const chat = state.chats.find((item) => item.id === state.active)!;
  const alarm = state.alarms[chat.alarmId ?? ''];
  if (!alarm) return state;

  if (alarm.paused)
    return append(state, [message('agent', '任务已暂停，请先恢复任务。')], { pending: undefined });
  if (kind === 'release') {
    if (!alarm.completed || !alarm.taskId) return state;
    const { names, count, done, active } = releaseInfo(state, alarm);
    return append(state, [
      message(
        'agent',
        active
          ? '共享分析仍在运行，未释放算力。'
          : alarm.taskId +
              ' 已释放 ' +
              count +
              '/' +
              names.length +
              ' 路实时算力，' +
              (done ? '已全部释放。' : '正在关闭。'),
      ),
    ]);
  }

  const updated = advanceFlight(alarm);
  return updateAlarm(state, { ...updated, nextFlight: Date.now() + 3000 });
}
function advanceFlight(alarm: Alarm): Alarm {
  if (simulationToolResult() !== 'success')
    return logActivity(
      { ...alarm, flightError: '未收到飞行回执' },
      '飞行回执异常',
      '请查询原任务状态，不要重复指派。',
    );
  const flight =
    alarm.flight === 'pending'
      ? 'accepted'
      : alarm.flight === 'accepted' || alarm.flight === 'unknown'
        ? 'onsite'
        : undefined;
  if (!flight) return alarm;
  const next: Alarm = { ...alarm, flight, flightError: undefined };
  if (flight === 'onsite') {
    next.liveFeeds = [
      ...(alarm.liveFeeds ?? []),
      {
        id: 'LIVE-01',
        label: '无人机现场直播',
        source: alarm.drone || '现场查看设备 01',
        at: new Date().toTimeString().slice(0, 8),
        status: 'online',
      },
    ];
  }
  const text =
    flight === 'accepted'
      ? `${alarm.drone || '现场设备'}已接收任务，正在前往${alarmLabel(alarm)}。到场后可查看空中画面。`
      : flight === 'onsite'
        ? `${alarm.drone || '现场设备'}已到达${alarmLabel(alarm)}。${alarm.flightHeight ? '任务设置的悬停高度为 ' + alarm.flightHeight + ' 米。' : ''}可查看无人机画面。`
        : '本次没有收到到场回执，飞行状态仍待原飞行流程确认。';
  return logActivity(next, '飞行回执', text);
}

export function refreshTargets(state: DemoState, id: string) {
  const a = state.alarms[id];
  if (!a || a.completed || a.paused || a.analysis !== 'running' || !a.camera) return state;
  const result = simulationToolResult();
  if (result !== 'success') {
    if (result === 'empty')
      return updateAlarm(state, {
        ...a,
        nextAnalysis: Date.now() + 12000,
        noNew: true,
        refreshError: undefined,
      });
    const refreshError = result === 'timeout' ? '获取新线索超时' : '获取新线索失败';
    return updateAlarm(
      state,
      logActivity(
        { ...a, noNew: false, refreshError },
        refreshError,
        a.refreshedAt ? '已保留上次成功结果，可重新获取。' : '尚无成功结果，可重新获取。',
      ),
    );
  }
  const n = (a.refreshCount ?? 0) + 1;
  const refreshedAt = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  const confidence = [0.94, 0.89, 0.96, 0.86, 0.92][(n - 1) % 5];
  const batchSize = n % 3 === 0 ? 2 : 1;
  const prior = a.suspiciousTargets ?? [];
  const additions = Array.from({ length: batchSize }, (_, i) => {
    const index = (prior.at(-1)?.frame ?? prior.length) + i + 1;
    const camera = cameras(a)[(index - 1) % cameras(a).length] ?? a.camera!;
    return {
      capturedAt: refreshedAt,
      frame: index,
      id: 'capture-' + id + '-' + n + '-' + i,
      label: '手持遥控器目标',
      confidence: [confidence, Math.max(0.72, confidence - 0.07)][i % 2],
      source: camera,
    };
  });
  const next = {
    ...a,
    nextAnalysis: Date.now() + 12000,
    totalClues: (a.totalClues ?? prior.length) + additions.length,
    noNew: false,
    refreshCount: n,
    refreshedAt,
    refreshError: undefined,
    suspiciousTargets: [...prior, ...additions],
  };
  return updateAlarm(
    state,
    logActivity(
      next,
      '获取到新的线索',
      '新增 ' +
        additions.length +
        ' 条候选线索，累计 ' +
        next.totalClues +
        ' 条。来源：' +
        additions
          .map((x) => x.source + '（置信度 ' + Math.round(x.confidence * 100) + '%）')
          .join('、') +
        '。',
      '系统',
    ),
  );
}

export function tickTasks(state: DemoState, now = Date.now()) {
  let next = state;
  for (const item of Object.values(state.alarms)) {
    if (item.paused || item.hidden) continue;
    let a = item;
    if (!a.completed && a.analysis === 'running' && a.analysisEndsAt && now >= a.analysisEndsAt) {
      const shared = Object.values(next.alarms).some(
        (other) =>
          other.id !== a.id &&
          other.taskId === a.taskId &&
          !other.completed &&
          !other.paused &&
          other.analysis === 'running',
      );
      const stoppedAt = clockOf(now, true);
      const stopped: Alarm = {
        ...a,
        analysis: 'idle',
        analysisEndsAt: undefined,
        analysisStopReason: 'timeout',
        ...(a.retro?.status === 'running'
          ? {
              retro: {
                ...a.retro,
                status: shared ? 'running' : 'completed',
                stoppedAt: shared ? undefined : stoppedAt,
              },
            }
          : {}),
        ...(!shared
          ? {
              closure: 'release-pending',
              releaseStarted: now,
              releaseDelayMs: releaseDelay(),
              channels: releaseInfo(next, a).names,
            }
          : {}),
      };
      next = updateAlarm(
        next,
        logActivity(
          stopped,
          '实时分析到期停止',
          `实时分析 ${a.taskId} 已运行 ${analysisMinutes} 分钟并自动停止，开始释放算力；告警仍需人工核验后结束。`,
          '系统',
        ),
      );
      a = next.alarms[a.id];
    }
    if (
      !a.completed &&
      a.analysis === 'running' &&
      a.camera &&
      !a.refreshError &&
      (!a.nextAnalysis || now >= a.nextAnalysis)
    ) {
      if (a.nextAnalysis) {
        next = refreshTargets(next, a.id);
        a = next.alarms[a.id];
      }
      a = { ...a, nextAnalysis: now + (a.refreshCount ? 12000 : 3000) };
    }
    if (
      ['pending', 'accepted'].includes(a.flight) &&
      !a.flightError &&
      (!a.nextFlight || now >= a.nextFlight)
    ) {
      if (a.nextFlight) a = advanceFlight(a);
      a = { ...a, nextFlight: now + 3000 };
    }
    if (a === item) continue;
    next = updateAlarm(next, a);
  }
  return next;
}

export function handover(state: DemoState, a: Alarm) {
  const r = releaseInfo(state, a);
  return [
    a.id + '，' + alarmLabel(a) + '，' + eventTime(a),
    a.source,
    a.completed ? '已结束，结果：' + a.completed.result + '，' + a.completed.at : inboxStatus(a),
    a.taskId &&
      a.taskId +
        '，' +
        cameras(a).length +
        ' 路摄像头，' +
        (a.completed
          ? r.active
            ? '其他告警仍在使用'
            : r.done
              ? '资源已释放'
              : '释放中 ' + r.count + '/' + r.names.length
          : a.paused
            ? '已暂停'
            : analysisLabels[a.analysis]),
    a.flight !== 'idle' &&
      '无人机：' + (a.drone ?? '现场设备') + '，' + (a.flightError || flightLabels[a.flight]),
    '累计线索 ' + (a.totalClues ?? a.suspiciousTargets?.length ?? 0) + ' 条',
    a.refreshError,
    '人工核验：' +
      (a.verification
        ? [a.verification.result, a.verification.operator, a.verification.at, a.verification.note]
            .filter(Boolean)
            .join('，')
        : '未提交'),
    a.completed?.note,
    !a.completed && handlingGuide(a),
  ]
    .filter(Boolean)
    .join('\n');
}

function handlingGuide(a: Alarm) {
  if (a.completed || a.paused) return summary(a);
  if (a.refreshError || a.flightError) return '请先核实任务回执，保留上次成功结果。';
  if (a.verification) return '已记录人工核验，可继续观察或确认结束。';
  if (a.suspiciousTargets?.length) {
    const best = [...a.suspiciousTargets].sort((x, y) => y.confidence - x.confidence)[0];
    return (
      'AI 研判建议优先复核 ' +
      best.source +
      ' ' +
      (best.capturedAt ?? '') +
      ' 的抓拍（置信度 ' +
      Math.round(best.confidence * 100) +
      '%）。请结合现场画面判断。'
    );
  }
  if (a.analysis === 'running') return '分析进行中，可查看现场画面。发现线索后请人工核验。';
  const choices = ['查看已有证据'];
  if (a.camera && a.analysis === 'idle') choices.push('开始周边分析');
  if (a.deviceAvailable && a.flight === 'idle') choices.push('申请现场查看');
  return (
    alarmLabel(a) +
    '，' +
    a.id +
    '。' +
    progressText(a) +
    ' 请选择处理方式：' +
    choices.join('、') +
    '。'
  );
}
function progressText(a: Alarm) {
  const analysis = a.taskId
    ? a.taskId +
      ' ' +
      (a.completed ? '已解除关联' : a.paused ? '已暂停' : analysisLabels[a.analysis])
    : analysisLabels[a.analysis];
  return '任务进度：周边分析' + analysis + '，现场查看' + flightLabels[a.flight] + '。';
}
function affectedIds(state: DemoState, a: Alarm) {
  return Object.values(state.alarms)
    .filter((x) => !x.completed && taskFor(x) === taskFor(a))
    .map((x) => x.id)
    .sort()
    .join('、');
}
export function request(state: DemoState, intent: Intent, input = ''): DemoState {
  const chat = state.chats.find((item) => item.id === state.active)!;
  const alarm = state.alarms[chat.alarmId ?? ''];
  const reply = (text: string) =>
    append(alarm ? updateAlarm(state, logActivity(alarm, intentLabels[intent], text)) : state, [
      message('agent', text),
    ]);
  if (chat.pending)
    return append(state, [message('agent', '已有待确认操作，请先完成或取消原操作。')]);
  if (!alarm) return reply('请先提供告警编号，或输入告警发生的地点与时间。');
  if (intent === 'pause' || intent === 'resume') {
    if (
      alarm.completed ||
      (!alarm.taskId && !['pending', 'accepted'].includes(alarm.flight) && !alarm.paused)
    )
      return reply('当前没有可操作的任务。');
    if (!!alarm.paused === (intent === 'pause'))
      return reply(alarm.paused ? '任务已暂停。' : '当前任务未暂停。');
    const affected = affectedIds(state, alarm);
    const text =
      (intent === 'pause' ? '暂停' : '恢复') +
      '任务 ' +
      taskFor(alarm) +
      '，涉及 ' +
      affected.split('、').length +
      ' 条关联告警（' +
      affected +
      '）。组内现场进度刷新也会同步变化，请核对后确认。';
    const card = message('agent', text, { proposal: { intent, alarmId: alarm.id, affected } });
    return append(state, [card], { pending: card.id });
  }
  if (alarm.paused)
    return append(state, [message('agent', '任务已暂停，请先恢复任务。')], { pending: undefined });
  if (alarm.completed) return reply('这条告警已结束。仍可以查看证据、核验记录和任务状态。');
  const toolResult = simulationToolResult();
  if (toolResult !== 'success') {
    return reply(
      toolResult === 'timeout'
        ? '模拟工具回执超时：本次操作尚未确认，告警和任务状态未改变。可以稍后重试。'
        : toolResult === 'empty'
          ? '模拟工具没有返回结果：本次操作尚未确认，告警和任务状态未改变。'
          : '模拟工具执行失败：本次操作尚未确认，告警和任务状态未改变。',
    );
  }

  if (intent === 'flight') {
  }
  if (intent === 'analysis' && alarm.analysis === 'running') {
    return reply(
      `回溯任务 ${alarm.retro?.id} 与分析任务 ${alarm.taskId} 已在运行，可在候选线索中查看分析结果。`,
    );
  }
  if (intent === 'flight') {
    if (!alarm.deviceAvailable)
      return reply(
        '当前没有可用的现场查看设备，飞行任务尚未发起。可以开启周边摄像头分析核查地面画面，或提交人工核验后结束告警。',
      );
    if (alarm.flight !== 'idle') return reply(`当前飞行状态为「${flightLabels[alarm.flight]}」。`);
  }

  const window = intent === 'analysis' ? analysisWindow() : undefined;
  const text = {
    analysis: `请核对回溯时段与实时分析时段、分析范围和可用摄像头，确认后回溯历史 ${retroMinutes} 分钟并开启周边摄像头分析 ${analysisMinutes} 分钟。`,
    flight: '请核对目标位置，选择无人机和悬停高度。',
    verify: `${alarm.suspiciousTargets?.length ? '已收到 ' + alarm.suspiciousTargets.length + ' 条候选线索' : '暂未收到候选线索'}。请根据现场证据填写结论。`,
    end: alarm.verification
      ? '已记录「' + alarm.verification.result + '」，请确认结束原因。'
      : '请核对证据并选择结束原因。',
  }[intent];
  const result =
    intent === 'verify' ? input.match(/现场未见异常|现场有异常|证据不足/)?.[0] : undefined;
  const followEnd = intent === 'verify' && /核验.*(?:结束|结案)/.test(input);
  const proposal = message(
    'agent',
    text + (followEnd ? ' 核验提交成功后，再请你确认是否结束。' : ''),
    {
      proposal: {
        intent,
        alarmId: alarm.id,
        result,
        followEnd,
        window,
        affected: intent === 'end' ? affectedIds(state, alarm) : undefined,
      },
    },
  );
  return append(state, [proposal], { pending: proposal.id });
}

export function cancel(state: DemoState) {
  const chat = state.chats.find((c) => c.id === state.active);
  const intent = chat?.messages.find((m) => m.id === chat.pending)?.proposal?.intent;
  const alarm = chat?.alarmId ? state.alarms[chat.alarmId] : undefined;
  return append(
    intent && alarm ? updateAlarm(state, alarm) : state,
    [
      message(
        'agent',
        `已取消${intent ? intentLabels[intent].replace('确认', '') : '本次操作'}，告警和任务状态保持不变。`,
      ),
    ],
    { pending: undefined },
  );
}

export function confirm(
  state: DemoState,
  proposalId: string,
  values: { drone?: string; height?: number; result?: string; note?: string } = {},
  userText?: string,
): DemoState {
  const chat = state.chats.find((item) => item.id === state.active)!;
  const proposal = chat.messages.find((item) => item.id === proposalId)?.proposal;
  if (!proposal || chat.pending !== proposalId || chat.alarmId !== proposal.alarmId) return state;
  const alarm = state.alarms[proposal.alarmId];
  if (
    !alarm ||
    alarm.completed ||
    (proposal.affected !== undefined && proposal.affected !== affectedIds(state, alarm)) ||
    (proposal.intent === 'pause' && alarm.paused) ||
    (proposal.intent === 'resume' && !alarm.paused) ||
    (proposal.intent === 'analysis' && alarm.analysis === 'running') ||
    (proposal.intent === 'flight' && alarm.flight !== 'idle')
  )
    return append(state, [message('agent', '当前状态已变化，原确认已失效，请查看最新进度。')], {
      pending: undefined,
    });
  const submission = (outcome: string) => ({ action: proposal.intent, alarmId: alarm.id, outcome });
  const receipt = simulationToolResult();
  if (receipt !== 'success')
    return append(
      state,
      [
        message(
          'agent',
          receipt === 'failure'
            ? '操作失败，状态未改变。请核对设备状态后重新申请。'
            : '操作未确认，请先核实原申请，勿重复提交。',
          {
            submission: submission(receipt === 'failure' ? '提交失败' : '未确认，未收到成功回执'),
          },
        ),
      ],
      {
        pending: undefined,
      },
    );

  if (proposal.intent === 'pause' || proposal.intent === 'resume') {
    const paused = proposal.intent === 'pause';
    const changed = pauseTask(state, taskFor(alarm), paused);
    const outcome = paused ? '已暂停' : '已恢复';
    return append(
      changed,
      [
        message('user', intentLabels[proposal.intent]),
        message('agent', taskFor(alarm) + ' ' + outcome + '。', {
          snapshot: changed.alarms[alarm.id],
          submission: submission(outcome),
        }),
      ],
      { pending: undefined },
    );
  }
  if (alarm.paused)
    return append(state, [message('agent', '任务已暂停，请先恢复任务。')], { pending: undefined });
  const done = (next: Alarm, text: string) =>
    append(
      updateAlarm(
        state,
        logActivity(
          next,
          {
            pause: '暂停任务',
            resume: '恢复任务',
            analysis: '启动分析',
            flight: '指派无人机',
            verify: '人工核验',
            end: '结束告警',
          }[proposal.intent],
          (proposal.intent === 'analysis'
            ? analysisRecord(next)
            : proposal.intent === 'flight'
              ? flightRecord(next)
              : (proposal.intent === 'end' ? '结束原因：' + values.result + '。' : '') + text) +
            (values.note ? ' 备注：' + values.note : ''),
          '值班员',
        ),
      ),
      [
        message(
          'user',
          userText ||
            (values.drone
              ? '确认指派' + values.drone + '，悬停高度 ' + values.height + ' 米'
              : values.result
                ? intentLabels[proposal.intent] + '，' + values.result
                : intentLabels[proposal.intent]),
        ),
        message('agent', text, {
          snapshot: next,
          submission: submission(
            proposal.intent === 'flight' ? '已提交，等待接收回执' : '提交成功',
          ),
        }),
      ],
      { pending: undefined },
    );

  switch (proposal.intent) {
    case 'analysis': {
      if (!alarm.camera || alarm.analysis === 'running') return cancel(state);
      const radius = Number(proposal.radius ?? demoRadius);
      if (!Number.isSafeInteger(radius) || radius < 1) return state;
      const now = Date.now();
      const assigned = assignAnalysis(state, { ...alarm, radius });
      const window = proposal.window ?? analysisWindow(now);
      const retroId = retroIdFor(assigned.taskId!);
      const retroClues = retroTargets(assigned, now);
      const next: Alarm = {
        ...assigned,
        analysisEndsAt: now + analysisDurationMs,
        analysisStopReason: undefined,
        retro: {
          id: retroId,
          taskId: assigned.taskId!,
          from: window.retroFrom,
          to: window.retroTo,
          startedAt: now,
          analysisEndsAt: now + analysisDurationMs,
          status: 'running',
          clueCount: retroClues.length,
        },
        suspiciousTargets: [...(assigned.suspiciousTargets ?? []), ...retroClues],
        totalClues:
          (assigned.totalClues ?? assigned.suspiciousTargets?.length ?? 0) + retroClues.length,
      };
      return done(
        next,
        `已启动回溯任务 ${retroId}（回溯 ${window.retroFrom}～${window.retroTo}，发现 ${retroClues.length} 条历史线索）与实时分析任务 ${assigned.taskId}（实时 ${window.retroTo}～${window.realtimeTo}，覆盖 ${cameras(next).length} 路摄像头）。实时分析将在 ${clockOf(next.analysisEndsAt!)} 自动停止，也可在结束告警时提前终止。`,
      );
    }
    case 'flight':
      if (
        !alarm.deviceAvailable ||
        alarm.flight !== 'idle' ||
        !values.drone ||
        !drones.includes(values.drone) ||
        !values.height ||
        !Number.isFinite(values.height) ||
        values.height <= 0
      ) {
        return state;
      }
      return done(
        { ...alarm, flight: 'pending', drone: values.drone, flightHeight: values.height },
        `已向${values.drone}提交模拟任务，目标为${alarmLabel(alarm)}，悬停高度 ${values.height} 米。当前正在等待接收回执，尚未确认起飞。`,
      );
    case 'verify': {
      if (!values.result) return state;
      const saved = done(
        {
          ...alarm,
          verification: {
            result: values.result,
            note: values.note || '',
            operator: '值班员',
            at: new Date().toLocaleString('zh-CN', {
              month: 'numeric',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            }),
          },
        },
        `人工核验已记录为「${values.result}」，告警仍保持处置中。你可以继续查询或明确结束告警。`,
      );
      return proposal.followEnd ? request(saved, 'end') : saved;
    }
    case 'end': {
      if (!values.result) return state;
      const shared = alarm.taskId && sharedCount(state, alarm);
      const closure = !alarm.taskId ? 'none' : shared ? 'shared' : 'release-pending';
      const now = Date.now();
      const early =
        alarm.analysis === 'running' && (!alarm.analysisEndsAt || now < alarm.analysisEndsAt);
      const stoppedAt = clockOf(now, true);
      const result = {
        none: '告警已结束。本条告警没有关联分析任务。',
        shared: `告警已结束并解除关联。另有 ${shared} 条告警使用 ${alarm.taskId}，共享任务继续运行。`,
        'release-pending': `告警已结束。最后一条关联已解除，正在关闭 ${alarm.taskId}，等待逐路释放回执。`,
      }[closure];
      const earlyText = !early
        ? ''
        : closure === 'shared'
          ? `已解除本告警与回溯任务 ${alarm.retro?.id} 及实时分析 ${alarm.taskId} 的关联，共享任务继续运行。`
          : `已提前终止回溯任务 ${alarm.retro?.id} 与实时分析 ${alarm.taskId}（提前结束于 ${stoppedAt}）。`;
      return done(
        {
          ...alarm,
          closure,
          ...(closure === 'release-pending'
            ? {
                releaseStarted: now,
                releaseDelayMs: releaseDelay(),
                channels: releaseInfo(state, alarm).names,
              }
            : {}),
          ...(early
            ? {
                analysisStopReason: 'early' as const,
                ...(alarm.retro?.status === 'running' && closure !== 'shared'
                  ? { retro: { ...alarm.retro, status: 'stopped' as const, stoppedAt } }
                  : {}),
              }
            : {}),
          analysis: 'idle',
          analysisEndsAt: undefined,
          completed: {
            result: values.result,
            note: values.note || '',
            operator: '值班员',
            at: dateTimeOf(now),
          },
        },
        `处置总结：${alarm.id} ${alarmLabel(alarm)}，结束原因为「${values.result}」。人工核验：${alarm.verification?.result ?? '未提交'}；累计候选线索 ${alarm.totalClues ?? alarm.suspiciousTargets?.length ?? 0} 条。${result}${earlyText}${alarm.flight !== 'idle' ? ' 飞行任务状态仍以原飞行流程的回执为准。' : ''}`,
      );
    }
  }
}

export function disposalHistory(alarm: Alarm) {
  const history = [...(alarm.activity ?? [])];
  // 仅为预置样例补录明确的人工操作，自动启动的任务不计入处置记录。
  const analysisTime =
    alarm.id === 'AL-002' && alarm.taskId === 'AN-021'
      ? '14:13:00'
      : alarm.id === 'AL-005' && alarm.taskId === 'AN-018'
        ? '12:30:00'
        : undefined;
  const flightTime =
    alarm.id === 'AL-004' ? '13:55:00' : alarm.id === 'AL-006' ? '10:23:00' : undefined;
  if (
    analysisTime &&
    !history.some((e) => /启动分析|开启实时分析|开启周边摄像头分析|关联分析/.test(e.title))
  )
    history.unshift({
      title: '启动分析',
      actor: '值班员',
      at: analysisTime,
      detail: analysisRecord(alarm),
    });
  if (flightTime && alarm.flight !== 'idle' && !history.some((e) => e.title.includes('指派无人机')))
    history.unshift({
      title: '指派无人机',
      actor: '值班员',
      at: flightTime,
      detail: flightRecord(alarm),
    });

  return history;
}
function analysisRecord(a: Alarm) {
  const base = `任务 ${a.taskId}，半径 ${a.radius ?? demoRadius} 米，${cameras(a).length} 路摄像头`;
  return a.retro
    ? `${base}；回溯 ${a.retro.from}～${a.retro.to}（${a.retro.id}，${a.retro.clueCount} 条历史线索），实时至 ${clockOf(a.retro.analysisEndsAt)}`
    : base;
}

function flightRecord(a: Alarm) {
  return [
    a.drone || '执行设备未记录',
    '目标 ' + alarmLabel(a),
    a.flightHeight && '悬停高度 ' + a.flightHeight + ' 米',
  ]
    .filter(Boolean)
    .join('，');
}

export function simulateReport(state: DemoState, scenario: ReportScenario): DemoState {
  const number = state.reportCount + 1;
  const id = `AL-${String(number + 6).padStart(3, '0')}`;
  const base: Alarm = {
    id,
    area: '体育馆',
    place: '南门',
    date: localDate(),
    at: new Date().toTimeString().slice(0, 5),
    source: '侦测设备 南门站',
    coordinates: '120.1681, 30.2460',
    identifier: `UAV-${number + 60}`,
    analysis: 'failed',
    flight: 'idle',
    deviceAvailable: scenario !== 'missing',
  };
  const alarm =
    scenario === 'valid' ? assignAnalysis(state, { ...base, camera: '南门广场 CAM-05' }) : base;
  const chat: Chat = {
    id: key(),
    title: '南门设备上报告警',
    alarmId: id,
    messages: [
      message('system', `侦测设备上报 ${id}`, { at: alarm.at }),
      message(
        'agent',
        scenario === 'valid'
          ? `设备上报后已自动${sharedCount(state, alarm) ? '关联共享分析任务' : '启动分析任务'} ${alarm.taskId}。${summary(alarm)}`
          : summary(alarm),
        { snapshot: alarm, at: alarm.at },
      ),
    ],
  };
  return {
    ...updateAlarm(state, alarm),
    reportCount: number,
    active: chat.id,
    chats: [chat, ...state.chats],
  };
}

export function submit(state: DemoState, input: string): DemoState {
  const normalized = input
    .trim()
    .replace(/^[-•]\s*/, '')
    .replace(/[？?。！!，,\s]+$/g, '');
  const text = normalized;
  if (!text) return state;
  const activeChat = state.chats.find((item) => item.id === state.active);
  if (!activeChat) return initialState();
  const chat = activeChat;
  const next = append(state, [message('user', text)]);
  const reply = (content: string) => append(next, [message('agent', content)]);
  const resetTarget = {
    alarmId: undefined,
    choices: undefined,
    pending: undefined,
    pendingIntent: undefined,
    pendingQuery: undefined,
    title: '重新选择告警',
  };
  if (chat.alarmId && /^(?:帮我)?(?:总结当前告警|生成交接摘要|重新研判)$/.test(text)) {
    const a = state.alarms[chat.alarmId];
    return reply(text.includes('研判') ? handlingGuide(a) : handover(state, a));
  }
  const ids = [
    ...new Set(
      text.match(/\bAL[-\s]?\d+\b/gi)?.map((x) => Number(x.slice(2).replace(/[-\s]/g, ''))),
    ),
  ];
  if (ids.length > 1)
    return append(next, [message('agent', '涉及多条告警，请明确选择一条后继续。')], resetTarget);
  const draft = chat.messages.find((m) => m.id === chat.pending)?.proposal;
  const denied =
    /(?:先别|不要|别再|不用|先不|不再|暂不|取消|停止|放弃|别)(?:再|继续)?(?:启动|开启|提交|执行|处理|处置|分析|指派|核验|结束|暂停|申请|恢复|派|关闭|结案)|不(?:做|分析|启动|提交)了|算了/.test(
      text,
    );
  const edit =
    /(改成|改为|改到|调整为|调整到|修改|换成|调成|更改|改一下|变更|调到)|^(?:半径|范围)?\s*\d+\s*米$/.test(
      text,
    );
  if (!draft && denied && chat.choices?.length && !ids.length)
    return append(
      next,
      [message('agent', '已取消原操作。如需查询，请选择告警。', { choices: chat.choices })],
      { pendingIntent: undefined, pendingQuery: text },
    );
  if (draft && (denied || edit)) {
    const cleared = cancel(next);
    if (ids.length && 'AL-' + String(ids[0]).padStart(3, '0') !== draft.alarmId)
      return append(
        cleared,
        [message('agent', '旧申请已撤销。请重新指定要处理的告警。')],
        resetTarget,
      );
    if (denied) {
      const answer = queryAnswer(cleared, state.alarms[draft.alarmId], text);
      return answer ? append(cleared, [message('agent', answer)]) : cleared;
    }
    const value = text.match(
      /^(?:(?:把)?(?:分析)?(?:范围|半径)?(?:改成|改为|改到|调整为|调整到|修改为|换成|调成|调到)?)\s*(\d+)\s*米?$/,
    )?.[1];
    if (
      draft.intent !== 'analysis' ||
      !value ||
      !Number.isSafeInteger(Number(value)) ||
      Number(value) < 1
    )
      return append(cleared, [
        message('agent', '旧申请已撤销。无法确认修改内容，请重新发起并在表单中核对。'),
      ]);
    const card = message('agent', '分析范围已改为 ' + value + ' 米，原确认已失效。请核对新申请。', {
      proposal: {
        ...draft,
        radius: value,
        window: draft.intent === 'analysis' ? analysisWindow() : draft.window,
      },
    });
    return append(cleared, [card], { pending: card.id });
  }
  if (/(?:提交|申请).*(?:成功了吗|成功了没|成功了么|结果如何|成功没|成功吗)/.test(text)) {
    const logs = chat.messages.filter(
      (m) => m.submission && (!ids.length || Number(m.submission.alarmId.slice(3)) === ids[0]),
    );
    if (!logs.length) return reply('当前会话没有可查询的提交记录。');
    return reply(
      '最近的提交记录（最新在前）：\n' +
        logs
          .slice(-5)
          .reverse()
          .map(
            (m) =>
              m.at +
              '，' +
              m.submission!.alarmId +
              '，' +
              intentLabels[m.submission!.action] +
              '，' +
              m.submission!.outcome,
          )
          .join('\n'),
    );
  }
  const readOnly =
    denied ||
    /是否暂停|暂停了吗|如何暂停|怎么暂停|如何恢复|是否恢复/.test(text) ||
    /只查|仅查|只看|只问|先不处理|不处理|不要处理|先别处理|不处置|暂不处置/.test(text) ||
    /指派了哪|派了哪|哪架无人机|哪台无人机|派出了吗|派出去了吗|悬停高度是多少/.test(text) ||
    /(?:不要|取消指派|不用|先别|暂不|如何|怎么|是否|能否|可否).{0,10}(?:派|分析|结束|起飞|现场|核验|关闭)|(?:指派|结束|核验|起飞|到场|到现场).{0,5}(?:了吗|没有|了没|情况|状态|进度|了么)$/.test(
      text,
    ) ||
    /(?:是否|有没有|已经).{0,8}(?:结束|起飞|核验|启动)|(?:结束|起飞|核验|启动)(?:了)?吗|(?:不要|别|无需|先不).{0,8}(?:结束|起飞|核验|启动)/.test(
      text,
    );
  const intent: Intent | undefined = readOnly
    ? undefined
    : /核验.*(?:结束|结案)/.test(text)
      ? 'verify'
      : /暂停(?:共享|当前|这个|该)?任务|^暂停$|暂停分析/.test(text)
        ? 'pause'
        : /继续执行|恢复任务|恢复执行/.test(text)
          ? 'resume'
          : /结束|关闭告警|结案|取消告警/.test(text)
            ? 'end'
            : /人工核验|提交核验|核验为|核验结论为|填写.{0,4}结论/.test(text)
              ? 'verify'
              : /起飞|指派无人机|派.{0,3}无人机|申请现场查看|安排.{0,5}(无人机|现场)|去现场|到现场/.test(
                    text,
                  )
                ? 'flight'
                : /(?:开启|启动)周边摄像头(?:实时)?分析|(?:启动|开始|进行|只做|做模拟).{0,4}分析|打开.{0,10}(摄像头|分析)|继续核查|开启.{0,4}分析/.test(
                      text,
                    )
                  ? 'analysis'
                  : undefined;
  if (
    chat.choices?.length &&
    !ids.length &&
    /只查|只看|只问|仅查/.test(text) &&
    !/(东门|西门|停车场|广场|体育馆|机场|展览中心|第.+条)/.test(text)
  ) {
    return append(
      next,
      [message('agent', '请从当前列表选择一条告警，仅查询所选信息。', { choices: chat.choices })],
      { pendingIntent: undefined, pendingQuery: text },
    );
  }
  if (/^(取消|取消操作|取消刚才的操作|不用了)$/.test(text)) {
    if (chat.pending) return cancel(next);
    if (chat.choices?.length)
      return append(next, [message('agent', '已取消选择，未执行操作。')], resetTarget);
    return reply('当前没有待确认操作。');
  }
  if (!chat.pending && /^确认(启动分析|继续)?$/.test(text)) return reply('当前没有待确认操作。');
  if (/^确认([，, ]*启动(分析)?|[，, ]*继续)?[。！! ]*$/.test(text) && chat.pending) {
    const active = chat.messages.find((item) => item.id === chat.pending);
    if (active?.proposal?.intent === 'analysis') return confirm(state, chat.pending, {}, text);
    return reply('请在确认卡片中核对任务信息并填写必填项。');
  }

  if (
    !ids.length &&
    /告警/.test(text) &&
    /(?:有哪些|哪些|待处置|待处理|未处置|未结束|已结束|处理中|今日|今天)/.test(text) &&
    !/体育馆|展览中心|机场外围|东门|西门|南门|北门|停车场|广场|东北侧|\d+[:：点]/.test(text)
  ) {
    const pending = Object.values(state.alarms ?? {})
      .filter(
        (alarm) =>
          simulationDataScenario() !== 'none' &&
          !alarm.hidden &&
          (!/已结束/.test(text) || !!alarm.completed) &&
          (!/处理中/.test(text) || inboxStatus(alarm) === '处理中') &&
          (!/今天|今日/.test(text) || eventTime(alarm).startsWith(localDate())) &&
          (!/待处理|待处置|未处置|未结束/.test(text) || !alarm.completed) &&
          (!/待处理|待处置|未处置/.test(text) || inboxStatus(alarm) === '待处理'),
      )
      .sort((a, b) => eventTime(b).localeCompare(eventTime(a)));
    return append(
      next,
      [
        message(
          'agent',
          pending.length
            ? `共找到 ${pending.length} 条告警，按时间从新到旧排列。`
            : '当前没有符合条件的告警。',
          { choices: pending.map((alarm) => alarm.id) },
        ),
      ],
      {
        ...resetTarget,
        choices: pending.map((alarm) => alarm.id),
        pending: undefined,
        pendingIntent: undefined,
      },
    );
  }

  if (chat.choices?.length) {
    const order = text.match(
      /^(?:选|查看|就)?第?([一二三四五六1-6])(?:条|个)?(?:[，, ]*(?:只查|只看|仅查).*)?$/,
    );
    if (order) {
      const index = Number(order[1]) || '一二三四五六'.indexOf(order[1]) + 1;
      const chosen = chat.choices[index - 1];
      return chosen
        ? choose(
            readOnly ? append(next, [], { pendingIntent: undefined, pendingQuery: text }) : next,
            chosen,
            false,
          )
        : reply('当前只有 ' + chat.choices.length + ' 条匹配告警，请重新选择。');
    }
  }
  const id = text.match(/\bAL[-\s]?(\d+)\b/i);
  const area = ['体育馆', '展览中心', '机场外围'].find((value) => text.includes(value));
  const place = [
    '东门',
    '西门',
    '南门',
    '北门',
    '正门',
    '后门',
    '北侧停车场',
    '停车场',
    '西广场',
    '南广场',
    '东北侧',
  ].find((value) => text.includes(value));
  const time = text.match(/(\d{1,2})[:：点](\d{1,2})/);
  const targetTime = time ? `${time[1].padStart(2, '0')}:${time[2].padStart(2, '0')}` : '';
  const isRecentLookup = /刚才|最近|附近|今日|今天/.test(text) && /查|告警/.test(text);
  const isGenericAlarmLookup =
    !(chat.alarmId && /这条|当前|飞行进度|悬停高度|无人机到哪|无人机状态|这架/.test(text)) &&
    /(?:查询|查看|查找|查一下|列出|有哪些|有没有).{0,20}(?:低空目标|无人机|告警)/.test(text);
  if (id || area || place || time || isRecentLookup || isGenericAlarmLookup) {
    if (!id && simulationDataScenario() === 'none') {
      return append(
        next,
        [message('agent', '模拟查询无匹配结果，请调整地点、时间或告警条件。')],
        resetTarget,
      );
    }
    const multiple = !id && simulationDataScenario() === 'multiple';
    const matches = id
      ? [state.alarms[`AL-${id[1].padStart(3, '0')}`]].filter(Boolean)
      : Object.values(state.alarms).filter(
          (alarm) =>
            !alarm.hidden &&
            (!/待处理|待处置|未处置/.test(text) || inboxStatus(alarm) === '待处理') &&
            (!/处理中/.test(text) || inboxStatus(alarm) === '处理中') &&
            (!/已结束/.test(text) || !!alarm.completed) &&
            (!/未结束/.test(text) || !alarm.completed) &&
            (/今日|今天/.test(text)
              ? eventTime(alarm).startsWith(localDate())
              : !isRecentLookup || !alarm.completed) &&
            (!area || alarm.area === area) &&
            (multiple || !place || alarm.place.includes(place)) &&
            (multiple || !targetTime || alarm.at === targetTime),
        );
    if (
      id &&
      matches.length &&
      ((area && matches[0].area !== area) ||
        (place && !matches[0].place.includes(place)) ||
        (targetTime && matches[0].at !== targetTime))
    )
      return append(
        next,
        [message('agent', '编号与地点或时间不一致，请重新指定告警。')],
        resetTarget,
      );
    if (!matches.length) {
      return append(
        next,
        [message('agent', '没有找到符合条件的告警。请核对编号、地点或时间。')],
        resetTarget,
      );
    }
    if (/今日|今天/.test(text)) matches.sort((a, b) => eventTime(b).localeCompare(eventTime(a)));
    if (matches.length === 1) {
      const a = matches[0];
      const inherited = chat.choices?.includes(a.id);
      const query =
        readOnly ||
        intent ||
        /生成交接摘要|下一步|处理|处置|线索|证据|画面|坐标|进度|状态|算力|释放|核验了吗/.test(text)
          ? text
          : inherited
            ? chat.pendingQuery
            : undefined;
      const action =
        intent ??
        (inherited && !readOnly && !query?.match(/线索|证据|画面|坐标|进度|状态/)
          ? chat.pendingIntent
          : undefined);
      if (chat.pending && chat.alarmId === a.id && action) return request(next, action, text);
      return choose(
        append(next, [], { choices: [a.id], pendingIntent: action, pendingQuery: query }),
        a.id,
        false,
      );
    }
    return append(
      next,
      [
        message(
          'agent',
          `找到 ${matches.length} 条匹配告警。请选一条，或告诉我更具体的时间和位置。`,
          {
            choices: matches.map((alarm) => alarm.id),
          },
        ),
      ],
      {
        alarmId: undefined,
        title: '选择告警',
        choices: matches.map((alarm) => alarm.id),
        pending: undefined,
        pendingIntent: intent,
        pendingQuery: text,
      },
    );
  }
  if (chat.choices?.length) {
    return reply('请从上面的告警列表选择一条，或补充时间、地点或告警编号。');
  }
  if (/模拟接口失败|模拟失败/.test(text)) {
    return reply('模拟工具回执失败：未更新告警或任务状态。系统会继续自动获取回执。');
  }
  const current = chat.alarmId ? state.alarms[chat.alarmId] : undefined;
  if (current && (!intent || /到现场了吗|到场了吗|起飞了吗/.test(text))) {
    const answer = answerAboutAlarm(next, current, text);
    if (answer) return answer;
  }
  if (intent) {
    const query = text.match(
      /(?:先)?(?:查|看)(.+?)(?:[，,]?再|然后|之后|并)(?:结束|关闭|结案)/,
    )?.[1];
    if (current && query && intent === 'end') {
      const answer = queryAnswer(next, current, query);
      if (!answer) return reply('请先说明需要查询的内容，尚未准备结束申请。');
      const answered = append(next, [message('agent', answer)]);
      return request(answered, intent, text);
    }
    return request(next, intent, text);
  }
  if (current && /处理|处置/.test(text)) return reply(handlingGuide(current));
  return reply(
    chat.alarmId
      ? '你可以继续查看证据和任务状态，或使用下方操作发起核查。'
      : '请告诉我告警编号，或告警发生的地点和时间。例如「查一下体育馆刚才的无人机告警」',
  );
}

export function restore(): DemoState {
  try {
    const saved = localStorage.getItem(demoStateStorageKey);
    if (saved) {
      const state: DemoState = JSON.parse(saved, (_, v) =>
        typeof v === 'string' ? v.replace(/\s*\u00b7\s*/g, ' ') : v,
      );
      if (
        state.alarms &&
        Object.keys(state.alarms).length > 0 &&
        Array.isArray(state.chats) &&
        state.chats.some((thread) => thread.id === state.active)
      ) {
        for (const alarm of Object.values(state.alarms)) {
          // 兼容旧版本地数据：告警必然携带经纬度，此处仅补齐缺失字段。
          alarm.coordinates ||= '116.392614, 39.914238';
        }
        for (const c of state.chats) {
          if (c.queue?.length) {
            c.draft = [...c.queue, c.draft].filter(Boolean).join('\n');
            c.queue = [];
          }
          if (c.pendingIntent && !Object.hasOwn(intentLabels, c.pendingIntent))
            c.pendingIntent = undefined;
          for (const m of c.messages)
            if (m.proposal && !Object.hasOwn(intentLabels, m.proposal.intent)) {
              if (c.pending === m.id) c.pending = undefined;
              m.proposal = undefined;
            }
        }
        const alarms = state.alarms;
        for (const a of Object.values(alarms)) {
          if (a.verification?.operator === 'AI 模拟核验') delete a.verification;
          a.activity = a.activity?.map((e) =>
            e.actor === 'AI 模拟核验'
              ? { ...e, title: '历史模拟研判', detail: 'AI 模拟结果，未人工核验' }
              : e,
          );
        }
        const paused: string[] = JSON.parse(localStorage.getItem('a01-paused-task-ids') || '[]');
        // 仅补齐旧版预置归档样例，不为用户结束的告警构造历史证据。
        const archived = alarms['AL-005'];
        if (
          archived?.completed?.note === '已归档' &&
          archived.completed.at === '12:36' &&
          archived.completed.result === '误报' &&
          !archived.taskId &&
          !archived.verification &&
          !archived.camera &&
          !archived.suspiciousTargets?.length
        ) {
          Object.assign(archived, archivedReview);
        }
        const merged = { ...initialState().alarms, ...alarms };
        for (const alarm of Object.values(merged))
          if (alarm.paused === undefined && paused.includes(taskFor(alarm))) alarm.paused = true;
        for (const a of Object.values(merged))
          if (a.closure === 'release-pending' && !a.releaseStarted) a.releaseStarted = Date.now();
        return { ...state, alarms: merged };
      }
    }
  } catch {
    // The offline prototype also works when local storage is unavailable.
  }
  return initialState();
}

function queryAnswer(state: DemoState, a: Alarm, text: string) {
  if (/生成交接摘要/.test(text)) return handover(state, a);
  if (/下一步/.test(text)) return handlingGuide(a);
  const topics = [
    /任务进度|分析进度|任务状态|处理进度/,
    /证据|画面|候选|线索/,
    /坐标|位置在哪|在哪里/,
    /释放|算力|关闭进度/,
    /飞行进度|无人机状态|到场了吗|起飞了吗/,
  ];
  const parts = topics
    .map((pattern) => text.match(pattern)?.[0])
    .filter((x): x is string => !!x)
    .map((keyword) => answerSingle(state, a, keyword));
  if (!parts.length && /状态|进度|核验了吗|结束了吗/.test(text))
    return answerSingle(state, a, text);
  return parts.filter(Boolean).join('\n');
}
function answerAboutAlarm(next: DemoState, a: Alarm, text: string) {
  const answer = queryAnswer(next, a, text) || answerSingle(next, a, text);
  return answer ? append(next, [message('agent', answer)]) : undefined;
}
function answerSingle(next: DemoState, a: Alarm, text: string) {
  const reply = (content: string) => content;
  if (/任务进度|分析进度|任务状态|处理进度/.test(text)) return progressText(a);

  if (/坐标|位置在哪|在哪里/.test(text))
    return reply(
      `告警 ${a.id} 位于${alarmLabel(a)}，记录的目标坐标为 ${a.coordinates}。来源为${a.source}。`,
    );
  if (/释放|算力|关闭进度/.test(text)) {
    if (!a.taskId) return reply('这条告警没有关联分析任务，没有需要释放的实时算力。');
    const r = releaseInfo(next, a);
    return reply(`任务 ${a.taskId} 共使用 ${r.names.length} 路摄像头，已释放 ${r.count} 路。${r.active ? '仍有 ' + r.active + ' 条告警关联，继续保留算力。' : r.done ? '全部释放完毕。' : '其余通道正在依次关闭。'}
摄像头：${r.names.join('、')}。`);
  }
  if (
    /飞行进度|无人机状态|派了哪|哪架无人机|哪台无人机|派出了吗|派出去了吗|到场了吗|到现场了吗|无人机到哪|悬停高度|指派了哪|起飞了吗/.test(
      text,
    )
  )
    return reply(
      a.flight === 'idle'
        ? '尚未指派无人机。可以先核对目标位置，再选择设备。'
        : `${a.drone || '现场设备'}当前状态为「${flightLabels[a.flight]}」。目标坐标为 ${a.coordinates}。${a.flightHeight ? '设置的悬停高度为 ' + a.flightHeight + ' 米。' : ''}`,
    );
  if (/证据|画面|候选|线索/.test(text))
    return reply(`告警 ${a.id}：${a.suspiciousTargets?.length ? '已收到 ' + a.suspiciousTargets.length + ' 条候选线索，请逐条核验。' : '暂未收到识别线索。'}
${a.camera ? '地面画面来自' + a.camera + '。' : '当前没有可用的地面画面。'}${a.flight === 'onsite' ? '已收到到场回执，右侧「证据」中可查看空中画面。' : '暂未收到空中画面。'}`);
  if (/下一步|怎么办|如何处理/.test(text))
    return reply(
      a.completed
        ? '告警已结束，可以查看执行记录。'
        : next.chats.find((c) => c.id === next.active)?.pending
          ? '请先核对上方确认卡片，也可以取消本次操作。'
          : a.verification
            ? '已保存核验结论，请确认是否需要结束告警。'
            : a.suspiciousTargets?.length
              ? '建议先查看证据，再提交人工核验。'
              : summary(a),
    );
  if (/核验|结束|状态|进度|核查|回执/.test(text))
    return reply(
      `${a.id} ${a.completed ? '已结束，原因为' + a.completed.result : '尚未结束'}。${a.verification ? '核验结论为「' + a.verification.result + '」。' : '还没有人工核验结论。'}${a.paused ? '任务已暂停。' : a.taskId && !a.completed ? '关联分析任务 ' + a.taskId + ' 正在运行。' : ''}`,
    );
}

export function inboxStatus(a: Alarm) {
  return a.completed
    ? '已结束'
    : a.taskId || a.verification || a.flight !== 'idle' || a.paused
      ? '处理中'
      : '待处理';
}
export function openAlarmChat(state: DemoState, id: string) {
  if (!state.alarms[id]) return state;
  const existing =
    state.chats.find((c) => c.alarmId === id && c.pending) ??
    state.chats.find((c) => c.id === state.active && c.alarmId === id) ??
    state.chats.find((c) => c.alarmId === id);
  if (existing)
    return patchThread({ ...state, active: existing.id }, existing.id, { archived: false });
  return choose(newChat(state), id, false);
}

export function taskSteps(a: Alarm) {
  return [
    { name: '接收告警', value: a.at, done: true },
    ...(a.taskId
      ? [
          {
            name: '实时分析',
            value: a.paused
              ? '已暂停'
              : a.suspiciousTargets?.length
                ? '已收到结果'
                : a.completed
                  ? '已解除关联'
                  : '等待回执',
            done: !!a.suspiciousTargets?.length,
          },
        ]
      : []),
    ...(a.flight !== 'idle'
      ? [{ name: '现场查看', value: flightLabels[a.flight], done: a.flight === 'onsite' }]
      : []),
    {
      name: '人工核验',
      value: a.verification?.result || (a.completed ? '未核验' : '待确认'),
      done: !!a.verification,
    },
  ];
}

export function startFromInbox(
  state: DemoState,
  id: string,
  options: { analysis: boolean; radius: number; flight: boolean; drone: string; height: number },
) {
  let next = openAlarmChat(state, id);
  const active = () => next.chats.find((c) => c.id === next.active)!;
  if (active().pending)
    return append(next, [
      message('agent', '当前有未完成的确认，请先完成或取消该操作。本次未启动新任务。'),
    ]);
  next = append(next, [], { choices: undefined, pendingIntent: undefined });
  for (const intent of ['analysis', 'flight'] as const) {
    if (!options[intent]) continue;
    next = request(next, intent);
    const chat = active();
    if (!chat.pending) continue;
    if (intent === 'analysis')
      next = updateChat(next, {
        ...chat,
        messages: chat.messages.map((m) =>
          m.id === chat.pending && m.proposal
            ? { ...m, proposal: { ...m.proposal, radius: String(options.radius) } }
            : m,
        ),
      });
    next = confirm(next, chat.pending, intent === 'flight' ? options : {});
  }
  return next;
}

// Only queue conversational requests. Device operations still need a live confirmation.
export function patchThread(state: DemoState, id: string, changes: Partial<Chat>) {
  const c = state.chats.find((c) => c.id === id);
  return c ? updateChat(state, { ...c, ...changes }) : state;
}
export function processTurn(state: DemoState, id: string) {
  const c = state.chats.find((c) => c.id === id);
  if (!c?.queue?.length) return state;
  const [text, ...queue] = c.queue;
  const base = patchThread({ ...state, active: id }, id, { queue });
  const result = submit(base, text);
  const updated = result.chats.find((t) => t.id === id)!;
  const last = updated.messages.at(-1);
  if (last?.role === 'agent') {
    const a = result.alarms[updated.alarmId ?? ''];
    const trace = last.choices
      ? ['查询告警列表', '匹配 ' + last.choices.length + ' 条记录']
      : a
        ? [
            '当前对象 ' + a.id + '，' + alarmLabel(a),
            a.source + '，' + eventTime(a),
            last.proposal ? '等待确认，尚未下发操作' : progressText(a),
          ]
        : [];
    if (trace.length)
      return patchThread({ ...result, active: state.active }, id, {
        messages: updated.messages.map((m) => (m === last ? { ...m, trace } : m)),
      });
  }
  return { ...result, active: state.active };
}
export function attention(a?: Alarm, pending = false) {
  if (pending) return '待确认';
  if (!a) return '';
  if (a.flightError || (!a.completed && (a.refreshError || a.analysis === 'failed'))) return '异常';
  if (a.completed) return '';
  if (a.paused) return '已暂停';
  if (a.verification) return '待结束';
  if (a.suspiciousTargets?.length || a.flight === 'onsite') return '待核验';
  return a.taskId || a.flight !== 'idle' ? '进行中' : '';
}
