import assert from 'node:assert/strict';
import {
  initialState,
  simulateReport,
  tickTasks,
  submit,
  confirm,
  patchThread,
  processTurn,
  openAlarmChat,
  pauseTask,
  refreshTargets,
  receipt,
  handover,
  restore,
  demoStateStorageKey,
  simulationConfigStorageKey,
  drones,
  cancel,
  attention,
} from '../src/mock/alertAgent.ts';
const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (key) => storage.get(key) ?? null },
  configurable: true,
});
const fixture = (mode) =>
  storage.set(simulationConfigStorageKey, JSON.stringify({ toolResult: mode }));
const chat = (s) => s.chats.find((c) => c.id === s.active);
const alarm = (s, id = 'AL-001') => s.alarms[id];
const ask = (s, text) => submit(s, text);
let state = initialState();
state = simulateReport(state, 'valid');
const today = chat(state).alarmId;
const todayResult = chat(ask(state, '查看今天有哪些低空目标告警')).messages.at(-1);
assert.deepEqual(todayResult.choices, [today]);
assert(!todayResult.text.includes(today));
assert.deepEqual(chat(ask(state, '有哪些已结束告警')).choices, ['AL-005']);
assert(chat(ask(state, '有哪些待处理告警')).choices.includes('AL-003'));
console.log('PASS 今日、状态过滤和查询摘要去重');
state = openAlarmChat(state, 'AL-001');
const original = state.active;
state = patchThread(state, original, { draft: '草稿', queue: ['开启实时分析', '先看看证据'] });
state = openAlarmChat(state, 'AL-002');
const other = state.active;
state = processTurn(state, original);
const pending = state.chats.find((c) => c.id === original).pending;
state = processTurn(state, original);
assert.equal(state.active, other);
state = openAlarmChat(state, 'AL-001');
assert.equal(chat(state).draft, '草稿');
assert.equal(chat(state).pending, pending);
assert(!alarm(state).taskId);
state = confirm(state, pending);
assert(alarm(state).taskId);
assert.equal(confirm(state, pending), state);
console.log('PASS 会话隔离、排队、插问、草稿、重复确认保护');
state = ask(state, '指派无人机到现场');
state = confirm(state, chat(state).pending, { drone: drones[0], height: 60 });
state = openAlarmChat(state, 'AL-002');
const count = chat(state).messages.length;
for (let i = 1; i < 17; i++) state = tickTasks(state, i * 13000);
assert.equal(state.active, other);
assert.equal(chat(state).messages.length, count);
assert.equal(alarm(state).flight, 'onsite');
assert.equal(alarm(state).suspiciousTargets.length, 10);
assert(alarm(state).totalClues > 10);
assert(!alarm(state).verification);
assert.equal(attention(alarm(state)), '待核验');
assert.equal(alarm(state).liveFeeds.length, 1);
console.log('PASS 跨会话分析、飞行到场、保留最近十条与累计数、禁止模拟人工结论');
const paused = pauseTask(state, alarm(state).taskId, true);
assert.equal(alarm(tickTasks(paused, 1e14)).refreshCount, alarm(paused).refreshCount);
assert(!alarm(pauseTask(paused, alarm(state).taskId, false)).paused);
console.log('PASS 暂停和恢复共享任务');
fixture('timeout');
const failure = refreshTargets(state, 'AL-001');
assert.match(alarm(failure).activity.at(-1).title, /超时/);
assert.equal(alarm(failure).suspiciousTargets, alarm(state).suspiciousTargets);
fixture('empty');
const empty = refreshTargets(failure, 'AL-001');
assert(alarm(empty).noNew && !alarm(empty).refreshError);
fixture('success');
state = refreshTargets(failure, 'AL-001');
assert(!alarm(state).refreshError);
console.log('PASS 超时、无新结果、保留证据与恢复');
let flight = openAlarmChat(initialState(), 'AL-001');
flight = ask(flight, '指派无人机到现场');
flight = confirm(flight, chat(flight).pending, { drone: drones[0], height: 60 });
fixture('timeout');
flight = tickTasks(tickTasks(flight, 1000), 5000);
assert(alarm(flight).flightError);
assert.equal(alarm(flight).flight, 'pending');
fixture('success');
flight = receipt(flight, 'flight');
assert.equal(alarm(flight).flight, 'accepted');
assert(!alarm(flight).flightError);
assert.equal(alarm(flight).activity.filter((row) => row.title === '指派无人机').length, 1);
console.log('PASS 飞行超时查询原任务，不重复指派');
state = openAlarmChat(state, 'AL-001');
state = ask(state, '提交人工核验');
const cancelled = cancel(state);
assert(!alarm(cancelled).verification);
assert(!alarm(cancelled).activity.some((row) => row.title === '取消操作'));
state = confirm(state, chat(state).pending, { result: '证据不足', note: '待继续观察' });
assert.equal(alarm(state).verification.operator, '值班员');
assert(!alarm(state).completed);
assert.match(handover(state, alarm(state)), /待继续观察/);
state = ask(state, '结束这条告警');
state = confirm(state, chat(state).pending, { result: '超时结束' });
assert.match(handover(state, alarm(state)), /超时结束/);
assert.match(handover(state, alarm(state)), /其他告警仍在使用/);
console.log('PASS 独立核验、取消、结束和共享任务交接摘要');
const legacy = initialState();
legacy.alarms['AL-003'].coordinates = '';
legacy.alarms['AL-001'].verification = { operator: 'AI 模拟核验', result: '现场有异常' };
legacy.chats[0].queue = ['结束这条告警'];
storage.set(demoStateStorageKey, JSON.stringify(legacy));
const restored = restore();
assert.equal(restored.alarms['AL-003'].coordinates, '116.392614, 39.914238');
assert(!alarm(restored).verification);
assert.equal(chat(restored).draft, '结束这条告警');
assert(!chat(restored).queue.length);
console.log('PASS 历史模拟结果隔离和刷新后草稿恢复');
