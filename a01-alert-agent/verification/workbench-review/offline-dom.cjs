const { JSDOM, VirtualConsole } = require(process.env.JSDOM_PATH || 'jsdom');
const assert = require('node:assert/strict');
const html = require('fs').readFileSync('dist/admin-share.html', 'utf8');
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => {
  if (!e.message.includes('Not implemented') && !e.message.includes('parse CSS'))
    console.log('dom', e.message.slice(0, 300));
});
vc.on('error', (...args) => console.log('error', String(args[0]).slice(0, 300)));
const narrow = process.argv[2] === 'narrow';
const d = new JSDOM(html, {
  url: 'http://localhost/#/agent',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
  virtualConsole: vc,
});
const w = d.window,
  doc = w.document,
  get = (q) => doc.querySelector(q);
w.ResizeObserver = w.IntersectionObserver = class {
  observe() {}
  disconnect() {}
  unobserve() {}
};
w.matchMedia = (q) => ({
  matches: narrow && q.includes('max-width'),
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
});
w.HTMLElement.prototype.scrollIntoView = function () {};
w.MessageChannel = MessageChannel;
w.TextEncoder = TextEncoder;
w.TextDecoder = TextDecoder;
w.fetch = fetch;
w.structuredClone = structuredClone;
w.addEventListener('error', (e) => console.log('uncaught', e.error?.stack?.slice(0, 500)));
const wait = (t) => new Promise((r) => setTimeout(r, t));
function input(q, v) {
  let el = get(q);
  assert(el, q);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v);
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
async function click(q) {
  assert(get(q), q);
  get(q).click();
  await wait(100);
}
async function send(v) {
  input('.composer textarea', v);
  await wait(60);
  await click('.composer button[type=submit]');
  await wait(1150);
}
(async () => {
  if (narrow) {
    Object.defineProperty(w, 'innerWidth', { value: 390 });
    w.localStorage.setItem('a01-alert-agent-accent', '#000000');
  }
  w.eval(
    '(()=>{"use strict";' +
      get('script[type=module]').textContent.replaceAll('import.meta', '({url:location.href})') +
      '})()',
  );
  await wait(400);
  console.log(doc.body.innerText?.slice(0, 150) || get('#root').textContent.slice(0, 150));
  if (narrow) {
    await click('.starter-list button');
    assert(get('.composer textarea').value);
    assert(!get('.agent-message'));
    input('.composer textarea', '查看 AL-002');
    await wait(100);
    await click('.composer button[type=submit]');
    await click('.pending-turn button');
    assert(get('.composer textarea').value === '查看 AL-002');
    assert(!get('.agent-message'));
    console.log('prefill + stop passed');
    await send('查看 AL-002');
    await wait(3100);
    assert(get('.best-clue'));
    await click('.best-clue');
    assert(get('.frame-preview-large'));
    await click('.ant-modal-close');
    await wait(450);
    await click('.quick-actions [aria-label="人工核验"]');
    await wait(1150);
    assert(get('form.proposal'));
    assert(!get('.evidence-workspace'));
    await click('.proposal-actions .ant-btn-link');
    assert(get('.evidence-workspace'));
    console.log('narrow: capture, manual review and evidence passed');
    await click('.workspace-icon-actions button:last-child');
    await wait(200);
    assert(get('form.proposal'));
    await click('.proposal-actions .ant-btn-default');
    await click('.context-jump');
    assert(get('.feed-picker .ant-select'));
    console.log('camera picker passed');
  } else if (process.argv[2] === 'extra') {
    await send('查看 AL-001');
    await send('提交人工核验');
    await click('input[value="现场未见异常"]');
    input('.proposal textarea', '保留备注');
    input('.composer textarea', '未发送的补充意见');
    await wait(180);
    const store = () => JSON.parse(w.localStorage.getItem('a01-alert-agent-v3'));
    const current = () => store().chats.find((c) => c.id === store().active);
    assert(current().pending);
    console.log('draft before', current().draft, current().messages.at(-1).fields);
    await click('.new-chat');
    await click('.background-entry');
    await wait(500);
    console.log('tasks', get('.background-tasks')?.textContent.slice(-290));
    let btn = [...doc.querySelectorAll('.background-tasks button')].find((b) =>
      b.textContent.includes('AL-001'),
    );
    assert(btn);
    btn.click();
    await wait(600);
    assert.equal(get('.proposal textarea').value, '保留备注');
    assert.equal(get('.composer textarea').value, '未发送的补充意见');
    assert(get('input[value="现场未见异常"]').checked);
    console.log('drafts retained');
    await click('.proposal-actions .ant-btn-default');
    await click('button[aria-label="搜索当前对话"]');
    input('.turn-search input', '核验');
    await wait(100);
    assert(get('[data-hit=true]'));
    await click('.turn-search .ant-btn-text');
    await send('指派无人机到现场');
    const sel = get('.dispatch-inputs select');
    sel.selectedIndex = 1;
    sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    await wait(130);
    await click('.proposal button[type=submit]');
    await click('.new-chat');
    await wait(7500);
    assert.equal(store().alarms['AL-001'].flight, 'onsite');
    assert(!get('.unread-task, .event-unread'));
    assert(!current().alarmId);
    console.log('background flight passed');
    await click('.history-item');
    await wait(200);
    console.log('actions', get('.quick-actions')?.textContent);
    await click('button[aria-label="查看无人机画面"]');
    assert(get('.evidence-workspace'));
    assert(get('.evidence-frame[aria-selected=true]').textContent.includes('无人机'));
    console.log('air feed passed');
  } else {
    await send('查看 AL-001');
    console.log('opened', get('.conversation-content')?.textContent.slice(-210));
    await send('开启实时分析');
    console.log('proposal', get('form.proposal')?.textContent);
    await click('.proposal-actions button[type=submit]');
    await wait(4400);
    assert(get('.task-progress-card').textContent.includes('线索'));
    console.log('after', get('.task-progress-card')?.textContent);
    await send('提交人工核验');
    await click('input[value="证据不足"]');
    input('.proposal textarea', '测试备注');
    await wait(100);
    await click('.proposal-actions button[type=submit]');
    assert(get('.task-progress-card').textContent.includes('核验已保存'));
    console.log('verified', get('.task-progress-card')?.textContent);
    await send('结束这条告警');
    await click('input[value="误报结束"]');
    await click('.proposal-actions button[type=submit]');
    console.log('done', get('.closure-card')?.textContent.slice(0, 210));
    assert(get('.closure-card'));
  }
})()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e.stack.slice(0, 500));
    process.exit(1);
  });
