import assert from 'node:assert/strict';
import { initialState, inboxStatus, simulateReport } from '../src/mock/alertAgent.ts';
import { remoteCoordinatesFor, deviceDetailsFor } from '../src/mock/eventDetails.ts';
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
for (const scenario of ['valid', 'missing', 'failure']) {
  const reported = simulateReport(state, scenario);
  for (const alarm of Object.values(reported.alarms)) {
    const device = deviceDetailsFor(alarm);
    for (const field of ['droneName', 'droneSn', 'remoteModel', 'remoteSn']) {
      assert.ok(device[field], alarm.id + ': 设备型号和 SN 完整');
      assert.doesNotMatch(device[field], /未知|未识别|待补充/);
    }
  }
}
const before = JSON.stringify(state);
for (const alarm of Object.values(state.alarms)) {
  const presentation = alarmPresentation(alarm);
  assert.equal(presentation.status, inboxStatus(alarm), alarm.id + ': 列表与详情状态一致');
  assert.ok(presentation.action, alarm.id + ': 提供与状态匹配的操作');
  for (const coordinates of [alarm.coordinates, remoteCoordinatesFor(alarm)]) {
    const parts = coordinates.split(',').map(Number);
    assert.equal(parts.length, 2, alarm.id + ': 无人机与遥控器均携带经纬度');
    assert.ok(parts.every(Number.isFinite), alarm.id + ': 经纬度为有效数值');
    assert.ok(Math.abs(parts[0]) <= 180 && Math.abs(parts[1]) <= 90);
  }
}
assert.equal(JSON.stringify(state), before, '查看详情不会修改告警状态');
const pending = alarmPresentation(state.alarms['AL-003']);
assert.equal(pending.prompt, '开启周边摄像头分析', '西广场告警可正常启动核查');
assert.equal(pending.title, '告警待核查');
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
