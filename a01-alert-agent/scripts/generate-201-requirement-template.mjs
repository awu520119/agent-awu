import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const template = '/Users/awu/Desktop/Work/反无项目/admin-demo-code/2.0.1需求导入_模板.xlsx';
const output = path.join(projectDir, '2.0.1需求导入_反无告警工作台.xlsx');
const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const escapeXml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

const requirements = [
  {
    title: '告警列表-告警无人机与遥控器信息',
    description:
      '【一句话】值守人员在告警列表中快速确认告警无人机及其对应遥控器的坐标、型号和SN号。\n【原型】告警列表、告警详情\n【需求文档】告警列表PRD-20261220、告警详情PRD-20261220\n【验收】列表展示告警无人机坐标、遥控器坐标、无人机型号、无人机SN、遥控器型号和遥控器SN；字段对齐、长文本可读，缺失数据有明确占位。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '高',
    labels: '告警;无人机;遥控器',
  },
  {
    title: '告警详情-低空告警目标默认展开',
    description:
      '【一句话】值守人员进入告警详情后直接看到低空告警目标的核心信息，减少首次查看的展开操作。\n【原型】告警详情\n【需求文档】告警详情PRD-20261220\n【验收】低空告警目标默认展开；设备信息采用清晰的表单分组，型号、SN、坐标、告警时间和告警状态优先呈现；次要字段可折叠但不隐藏关键业务信息。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '高',
    labels: '告警详情;信息结构;默认展开',
  },
  {
    title: '告警上下文-候选线索按识别来源分节',
    description:
      '【一句话】值守人员在告警上下文中分别查看无人机算法识别和地面摄像头识别的候选目标，避免不同来源混读。\n【原型】告警上下文、候选线索\n【需求文档】告警详情PRD-20261220、告警处理PRD-20261220\n【验收】现场画面与候选线索保持为两个独立分节；候选线索内部以“无人机识别”“地面摄像头识别”切换；切换后保留当前筛选、选中项和查看上下文，来源标签清晰且不依赖颜色单独表达。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '高',
    labels: '候选线索;无人机识别;地面摄像头',
  },
  {
    title: '候选线索-核心信息降噪与分层',
    description:
      '【一句话】值守人员优先看到候选目标、置信度、发现时间、来源和处置状态，重复的技术信息按需查看。\n【原型】候选线索列表\n【需求文档】告警详情PRD-20261220\n【验收】列表首屏仅保留核心业务字段；来源、置信度、目标类别和状态形成稳定的视觉层次；模型版本、识别参数、原始坐标等辅助信息收入详情或二级展开；无重复标题、重复标签和无意义装饰。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '中',
    labels: '候选线索;信息降噪;视觉层次',
  },
  {
    title: '候选线索大图-键盘左右切换',
    description:
      '【一句话】值守人员查看候选线索大图时可连续核查，不必反复关闭弹层再点击下一条。\n【原型】候选线索大图查看\n【需求文档】告警详情PRD-20261220\n【验收】支持键盘Left/Right切换上一条和下一条；按钮、键盘和边界状态保持一致；大图区域与信息区域不跳动；显示当前序号/总数；无候选、图片加载失败和最后一条均有明确反馈。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '中',
    labels: '候选线索;大图;键盘可达',
  },
  {
    title: '告警处置-人工处置记录节点',
    description:
      '【一句话】处置记录只呈现人与系统交互产生的关键操作，方便复盘责任、时间和结果。\n【原型】告警上下文-处置记录\n【需求文档】告警处理PRD-20261220\n【验收】仅记录人工相关节点：开启实时分析、指派无人机到现场、确认/忽略告警、补充备注、调整处置状态等；自动算法推理、轮询和设备心跳不进入处置记录；每条记录显示操作人、操作时间、动作和结果。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '高',
    labels: '处置记录;人工操作;审计',
  },
  {
    title: '告警处置-记录实时分析与无人机指派',
    description:
      '【一句话】关键处置动作在记录中可追溯，值守人员能确认实时分析和现场无人机调度是否已经执行。\n【原型】告警上下文-处置记录\n【需求文档】告警处理PRD-20261220\n【验收】处置记录包含“开启实时分析”和“指派无人机到现场”两个关键操作；动作记录展示操作人、时间、目标设备/任务和执行结果；成功、失败、取消和重复操作有不同状态反馈。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '高',
    labels: '处置记录;实时分析;任务指派',
  },
  {
    title: '关联任务进度-列表化展示与子任务展开',
    description:
      '【一句话】值守人员在告警详情中快速掌握关联任务进度，并按需展开无人机子任务详情。\n【原型】告警上下文-关联任务进度\n【需求文档】告警详情PRD-20261220、任务管理PRD-20261220\n【验收】关联任务默认以紧凑列表展示任务名称、任务类型、任务时间和当前进度；支持单条展开子任务，默认收起过量详情；支持“展开全部/收起全部”；无人机子任务详情采用时间线展示，与告警处置状态保持语义一致。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '高',
    labels: '关联任务;子任务;进度',
  },
  {
    title: '全局任务管理-任务列表与筛选',
    description:
      '【一句话】任务管理人员通过简约列表快速检索任务，并在需要时查看子任务和任务详情。\n【原型】全局任务管理\n【需求文档】任务管理PRD-20261220\n【验收】列表首屏展示任务名称、任务类型、任务时间、当前进度；支持按任务名称搜索、任务类型筛选、任务时间筛选；筛选条件可清空，空结果有引导；支持展开子任务或打开详情，避免首屏平铺所有子任务信息。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '高',
    labels: '任务管理;搜索;筛选',
  },
  {
    title: '全局任务管理-子任务状态直接可见',
    description:
      '【一句话】任务管理人员无需进入多层页面即可确认子任务状态、进度和异常节点。\n【原型】全局任务管理、关联任务进度\n【需求文档】任务管理PRD-20261220\n【验收】展开任务后直接平铺子任务状态和进度摘要；子任务详情按需展开，优先展示状态、设备、时间和异常；大规模任务列表支持滚动、分页或虚拟化思路，展开/收起状态在操作后有明确反馈。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '中',
    labels: '任务管理;子任务;状态',
  },
  {
    title: '原型组件-统一采用Ant Design交互组件',
    description:
      '【一句话】统一后台原型中的表格、表单、抽屉、标签、折叠面板、分页、空状态和反馈组件，降低页面间的交互差异。\n【原型】全局原型组件\n【需求文档】项目设计规范与维护方案\n【验收】高频场景优先复用Ant Design组件；查询区、表格操作、状态标签、详情抽屉和反馈消息在各页面保持一致；组件名称、动作语义、禁用态、加载态、空态、异常态和取消路径完整。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '中',
    labels: 'Ant Design;组件规范;一致性',
  },
  {
    title: '原型视觉规范-统一间距字重圆角和状态色',
    description:
      '【一句话】建立并应用统一的后台视觉设计规范，使页面在不同业务模块中保持协调、清晰和高保真。\n【原型】全局原型视觉系统\n【需求文档】项目设计规范与维护方案\n【验收】统一页面栅格、间距、圆角、阴影、字体字号/字重、边框和状态色；信息层级优先于装饰；深色/浅色极端主题下文字与状态色仍可读；新增样式进入设计 token，不在页面中散落硬编码。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '中',
    labels: '设计系统;视觉规范;主题',
  },
  {
    title: '原型响应式与键盘可用性验收',
    description:
      '【一句话】保证告警、候选线索和任务管理的核心路径在常用桌面视口和键盘操作下稳定可用。\n【原型】告警工作台、任务管理\n【需求文档】项目设计规范与维护方案\n【验收】至少覆盖1440和1920宽度检查；主要控件可Tab到达并有清晰焦点态；抽屉、弹层、列表展开和大图查看支持键盘操作；长文本、空数据、加载、失败、取消和边界状态不破坏布局。\n【最近变更】v2.0.1 2026-12-22 梳理',
    priority: '中',
    labels: '响应式;键盘;验收',
  },
];

const fields = [
  '标题',
  '描述',
  '状态',
  '负责人',
  '优先级',
  '迭代',
  '参与者',
  '抄送',
  '标签',
  '计划开始时间',
  '计划完成时间',
  '预计工时',
];
const strings = [...fields];
const stringIndex = new Map(strings.map((value, index) => [value, index]));
let referenceCount = 0;
const addString = (value) => {
  if (value === '' || value == null) return null;
  referenceCount += 1;
  const text = String(value);
  if (!stringIndex.has(text)) {
    stringIndex.set(text, strings.length);
    strings.push(text);
  }
  return stringIndex.get(text);
};

const rowHeight = (text) => {
  const lines = String(text)
    .split('\n')
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 25)), 0);
  return Math.min(260, Math.max(140, 34 + lines * 22));
};

const cell = (ref, style, value) => {
  const index = addString(value);
  return index == null ? '' : `<c r="${ref}" s="${style}" t="s"><v>${index}</v></c>`;
};

const rows = [
  `<row r="1" s="1" customFormat="1" spans="1:12">${fields.map((value, index) => cell(`${String.fromCharCode(65 + index)}1`, 3, value)).join('')}</row>`,
];
requirements.forEach((item, index) => {
  const rowNumber = index + 2;
  const values = {
    A: item.title,
    B: item.description,
    C: '未开始',
    D: '',
    E: item.priority,
    F: '反无 2.0.1',
    G: '',
    H: '',
    I: item.labels,
    J: '',
    K: '',
    L: '',
  };
  const cells = Object.entries(values)
    .map(([column, value]) => cell(`${column}${rowNumber}`, column === 'B' ? 4 : 2, value))
    .join('');
  rows.push(
    `<row r="${rowNumber}" ht="${rowHeight(item.description)}" spans="1:12">${cells}</row>`,
  );
});

const sharedStrings = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="${ns}" count="${referenceCount}" uniqueCount="${strings.length}">${strings.map((value) => `<si><t xml:space="preserve">${escapeXml(value)}</t></si>`).join('')}</sst>`;

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'req-201-'));
const unpacked = path.join(tempRoot, 'xlsx');
fs.mkdirSync(unpacked);
execFileSync('unzip', ['-q', template, '-d', unpacked]);

const sheetPath = path.join(unpacked, 'xl/worksheets/sheet1.xml');
let sheet = fs.readFileSync(sheetPath, 'utf8');
sheet = sheet.replace(
  /<dimension ref="[^"]+"\/>/,
  `<dimension ref="A1:L${requirements.length + 1}"/>`,
);
sheet = sheet.replace(
  /<sheetData>[\s\S]*?<\/sheetData>/,
  `<sheetData>${rows.join('')}</sheetData>`,
);
fs.writeFileSync(sheetPath, sheet);
fs.writeFileSync(path.join(unpacked, 'xl/sharedStrings.xml'), sharedStrings);

if (fs.existsSync(output)) fs.unlinkSync(output);
execFileSync('zip', ['-q', '-r', output, '.'], { cwd: unpacked });
console.log(`Created ${output}`);
console.log(`${requirements.length} requirements, ${strings.length} shared strings`);
