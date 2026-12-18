export type Stage =
  'draft' | 'review' | 'supplement' | 'error' | 'manual' | 'completed' | 'handover';
export type RecordItem = { at: string; by: string; text: string };
export type Task = {
  id: string;
  event: string;
  title: string;
  source: string;
  sourceId: string;
  whitelist: string;
  filing: string;
  missing: boolean;
  stage: Stage;
  owner: string;
  unread: boolean;
  note: string;
  supplement: string;
  conclusion: string;
  evidence: string;
  history: RecordItem[];
  messages: { question: string; answer: string }[];
  draft: string;
};
export type Data = { tasks: Task[]; active: string; actor: string; next: number };
export const people = ['林悦', '陈航', '周宁'];
export const initialData: Data = {
  active: 'T-1023',
  actor: '林悦',
  next: 1027,
  tasks: [
    {
      id: 'T-1023',
      event: '—',
      title: '交班记录整理',
      source: '手动创建',
      sourceId: '—',
      whitelist: '—',
      filing: '—',
      missing: false,
      stage: 'draft',
      owner: '林悦',
      unread: false,
      note: '',
      supplement: '',
      conclusion: '',
      evidence: '',
      history: [{ at: '14:29', by: '林悦', text: '开始整理交班记录' }],
      messages: [],
      draft: '今日交班记录：',
    },
    {
      id: 'T-1024',
      event: 'EVT-016',
      title: '告警资料核实',
      source: '平台 A',
      sourceId: 'A-016',
      whitelist: '未命中',
      filing: '未提供',
      missing: true,
      stage: 'review',
      owner: '林悦',
      unread: true,
      note: '',
      supplement: '',
      conclusion: '',
      evidence: '',
      history: [
        { at: '14:32', by: '平台 A', text: '推送原始告警 A-016' },
        { at: '14:33', by: 'Agent', text: '完成资料整理，备案资料未提供，提交林悦核对' },
      ],
      messages: [],
      draft: '',
    },
    {
      id: 'T-1025',
      event: 'EVT-017',
      title: '资料查询异常',
      source: '平台 A',
      sourceId: 'A-017',
      whitelist: '未查询',
      filing: '未查询',
      missing: true,
      stage: 'error',
      owner: '林悦',
      unread: true,
      note: '',
      supplement: '',
      conclusion: '',
      evidence: '',
      history: [{ at: '14:36', by: 'Agent', text: '资料服务暂时不可用，原始告警已保存' }],
      messages: [],
      draft: '',
    },
    {
      id: 'T-1026',
      event: 'EVT-018',
      title: '备案资料核实',
      source: '平台 A',
      sourceId: 'A-018',
      whitelist: '未命中',
      filing: '已取得备案回执 B-018',
      missing: false,
      stage: 'review',
      owner: '林悦',
      unread: true,
      note: '',
      supplement: '',
      conclusion: '',
      evidence: '',
      history: [
        { at: '14:38', by: '平台 A', text: '推送原始告警 A-018 和备案回执 B-018' },
        { at: '14:39', by: 'Agent', text: '资料已整理，提交林悦核对' },
      ],
      messages: [],
      draft: '',
    },
  ],
};

export function loadData(): Data {
  try {
    const stored = localStorage.getItem('anti-drone-workbench-v2');
    if (stored) return JSON.parse(stored) as Data;
  } catch {
    /* 损坏的演示数据恢复为初始样例 */
  }
  return structuredClone(initialData);
}
