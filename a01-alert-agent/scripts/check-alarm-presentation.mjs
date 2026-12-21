import assert from 'node:assert/strict';
import { initialState, inboxStatus } from '../src/mock/alertAgent.ts';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = readFileSync(
  new URL('../src/pages/alarmPresentation.ts', import.meta.url),
  'utf8',
).replace('../mock/alertAgent', new URL('../src/mock/alertAgent.ts', import.meta.url).href);
const compiled = stripTypeScriptTypes(source);
const { alarmPresentation } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);

const state = initialState();
const before = JSON.stringify(state);
for (const alarm of Object.values(state.alarms)) {
  const presentation = alarmPresentation(alarm);
  assert.equal(presentation.status, inboxStatus(alarm), alarm.id + ': 列表与详情状态一致');
  assert.ok(presentation.action, alarm.id + ': 提供与状态匹配的操作');
}
assert.equal(JSON.stringify(state), before, '查看详情不会修改告警状态');
const missing = alarmPresentation(state.alarms['AL-003']);
assert.equal(missing.prompt, '', '缺坐标不提供启动任务申请');
assert.match(missing.title, /坐标/);
const ended = alarmPresentation({ ...state.alarms['AL-005'], paused: true, analysis: 'failed' });
assert.match(ended.title, /已结束/);
assert.equal(ended.prompt, '', '归档告警没有重新处置入口');
const failed = alarmPresentation({
  ...state.alarms['AL-001'],
  analysis: 'failed',
  camera: undefined,
  deviceAvailable: false,
});
assert.equal(failed.prompt, '', '无可用核查设备时不生成任务申请');
const verified = alarmPresentation({
  ...state.alarms['AL-001'],
  verification: { result: '证据不足', note: '', operator: '值班员', at: '14:30' },
});
assert.match(verified.description, /尚未结束/);
assert.equal(verified.prompt, '结束这条告警', '结束仍进入原有确认流程');
console.log('PASS 告警详情状态一致、只读性、阻塞、归档及核验操作边界');
