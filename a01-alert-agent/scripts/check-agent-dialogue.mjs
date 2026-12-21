import assert from 'node:assert/strict';
import {
  initialState,
  submit,
  confirm,
  releaseInfo,
  refreshTargets,
  pauseTask,
} from '../src/mock/alertAgent.ts';
let s;
const reset = () => {
  s = initialState();
};
const chat = () => s.chats.find((x) => x.id === s.active);
const ask = (t) => {
  s = submit(s, t);
  return chat().messages.at(-1).text;
};
const proposal = () => chat().messages.find((x) => x.id === chat().pending)?.proposal;
const a = () => s.alarms['AL-001'];
const send = (r) => {
  s = confirm(s, chat().pending, { result: r });
};
function test(n, f) {
  reset();
  f();
  console.log('PASS', n);
}
test('A1', () => {
  ask('帮我处理一下体育馆刚才的无人机告警');
  assert.deepEqual(chat().choices, ['AL-001', 'AL-002']);
  ask('第一条');
  assert.equal(chat().alarmId, 'AL-001');
  assert.ok(!chat().pending && !a().taskId);
  ask('开始周边分析');
  const id = chat().pending;
  assert.equal(proposal().intent, 'analysis');
  const t = ask('证据和线索怎么样');
  assert.match(t, /地面画面来自/);
  assert.match(t, /线索/);
  assert.equal(chat().pending, id);
  ask('确认');
  assert.equal(a().taskId, 'AN-021');
  assert.equal(releaseInfo(s, a()).active, 2);
  assert.ok(!chat().pending);
});
test('A2', () => {
  ask('查看 AL-001');
  ask('开始周边分析');
  ask('确认');
  s = refreshTargets(s, 'AL-001');
  assert.equal(a().suspiciousTargets.length, 1);
  ask('提交核验为证据不足');
  assert.equal(proposal().result, '证据不足');
  assert.ok(!a().verification);
  send('证据不足');
  assert.ok(a().verification && !a().completed);
  assert.match(ask('结束了吗'), /尚未结束/);
  assert.ok(!chat().pending);
  ask('结束这条告警');
  send('取消告警');
  assert.equal(a().closure, 'shared');
  assert.equal(s.alarms['AL-002'].analysis, 'running');
});
test('B1', () => {
  ask('查看 AL-001');
  ask('查看 AL-999');
  ask('结束这条告警');
  assert.ok(!chat().alarmId && !chat().pending);
});
test('B2', () => {
  ask('开始分析体育馆刚才的告警');
  assert.equal(chat().pendingIntent, 'analysis');
  assert.match(ask('只查 AL-001 的证据'), /地面画面来自/);
  assert.ok(!chat().pending && !a().taskId);
});
test('B3', () => {
  ask('查看 AL-001');
  ask('开始周边分析');
  let id = chat().pending;
  ask('结束这条告警');
  assert.equal(chat().pending, id);
  ask('取消');
  assert.match(ask('确认'), /没有待确认/);
  assert.ok(!a().taskId);
});
test('B4', () => {
  ask('查看 AL-001');
  ask('开始周边分析');
  let id = chat().pending;
  ask('查看 AL-002');
  s = confirm(s, id);
  assert.ok(!a().taskId);
  assert.equal(chat().alarmId, 'AL-002');
});
test('B5', () => {
  ask('查看 AL-001');
  ask('开始周边分析');
  const id = chat().pending;
  send();
  assert.equal(confirm(s, id), s);
});
test('B7', () => {
  ask('查看 AL-001');
  ask('开始周边分析');
  ask('确认');
  s = pauseTask(s, 'AN-021', true);
  assert.ok(a().paused && s.alarms['AL-002'].paused);
  s = pauseTask(s, 'AN-021', false);
  assert.ok(!a().paused && !s.alarms['AL-002'].paused);
});
test('B8', () => {
  ask('查看 AL-001');
  ask('只做模拟分析');
  s = confirm(s, chat().pending);
  ask('结束这条告警');
  send('误报结束');
  assert.ok(a().completed);
  ask('开始周边分析');
  assert.ok(!chat().pending);
});

let gaps = 0;
function target(name, check) {
  reset();
  const pass = check();
  console.log(pass ? 'PASS' : 'GAP', name);
  if (!pass) gaps++;
}
target('C1 泛化处理意图在选中后继续追问', () => {
  ask('帮我处理一下体育馆刚才的无人机告警');
  const text = ask('第一条');
  return (
    chat().alarmId === 'AL-001' &&
    !a().taskId &&
    !chat().pending &&
    /选择.*方式|需要.*分析|希望.*处理/.test(text)
  );
});
target('C2 同时回答证据和任务进度', () => {
  ask('查看 AL-002');
  const text = ask('只查证据和任务进度');
  return /画面/.test(text) && /AN-021|分析中|正在运行/.test(text);
});
target('C3 暂停任务先核对共享范围', () => {
  ask('查看 AL-001');
  ask('开始周边分析');
  ask('确认');
  const text = ask('暂停任务');
  return !a().paused && /共享|关联告警/.test(text) && /暂停/.test(text);
});
if (gaps && process.argv.includes('--strict')) process.exitCode = 1;
test('D1 否定后文字和旧卡均不能提交', () => {
  for (const input of ['先别分析了，只查证据', '不要启动', '取消']) {
    reset();
    ask('查看 AL-001');
    ask('开始周边分析');
    const old = chat().pending;
    const reply = ask(input);
    if (input.includes('证据')) assert.match(reply, /地面画面来自/);
    assert.equal(confirm(s, old), s);
    assert.match(ask('确认'), /没有待确认/);
    assert.ok(!a().taskId);
  }
});
test('D2 修改、无法识别与普通插问', () => {
  ask('查看 AL-001');
  ask('开始周边分析');
  const old = chat().pending;
  ask('先看看线索');
  assert.equal(chat().pending, old);
  ask('改成大一点');
  assert.ok(!chat().pending);
  assert.equal(confirm(s, old), s);
  ask('开始周边分析');
  const prior = chat().pending;
  ask('改成200米');
  assert.equal(confirm(s, prior), s);
  ask('确认');
  assert.equal(a().radius, 200);
});
test('D3 查询先于结束，未知查询阻断结束', () => {
  ask('查看 AL-001');
  ask('先查证据，再结束这条');
  assert.match(chat().messages.at(-2).text, /地面画面来自/);
  assert.equal(proposal().intent, 'end');
  ask('取消');
  ask('先查不存在的信息，再结束这条');
  assert.ok(!chat().pending);
});
test('D4 核验取消不结束，核验成功仍需单独确认', () => {
  ask('查看 AL-001');
  ask('核验并结束');
  assert.equal(proposal().intent, 'verify');
  ask('取消');
  assert.ok(!chat().pending && !a().verification);
  ask('核验为证据不足并结束');
  assert.equal(proposal().result, '证据不足');
  send('证据不足');
  assert.equal(proposal().intent, 'end');
  assert.ok(!a().completed);
});
test('D5 暂停取消、确认、恢复和提交追溯', () => {
  ask('查看 AL-001');
  assert.match(ask('刚才提交成功了吗'), /没有可查询/);
  ask('开始周边分析');
  ask('确认');
  assert.match(ask('刚才提交成功了吗'), /启动分析.*提交成功/);
  ask('暂停任务');
  ask('取消');
  assert.ok(!a().paused);
  ask('暂停任务');
  send();
  assert.ok(a().paused);
  ask('恢复任务');
  send();
  assert.ok(!a().paused);
  assert.match(ask('刚才提交成功了吗'), /已恢复[\s\S]*已暂停[\s\S]*启动分析/);
});
