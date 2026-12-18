import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { initialData, loadData, people } from '../mock/tasks';
import type { Data, Task } from '../mock/tasks';

const stamp = () => new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
const label = (t: Task) =>
  ({
    review: '待核对',
    supplement: '待补充',
    error: '读取失败',
    manual: '待接手',
    completed: '已完成',
    draft: '草稿',
    handover: '已转交',
  })[t.stage];
function reply(t: Task, q: string) {
  if (/依据|来源|原文/.test(q))
    return `请核对原始告警 ${t.sourceId}。白名单为「${t.whitelist}」，备案资料为「${t.filing}」。`;
  if (/缺|备案|回执/.test(q))
    return t.missing
      ? `当前缺少备案回执。原始告警 ${t.sourceId} 不能证明备案情况，请继续补充。`
      : `已取得备案资料「${t.filing}」，请核对原文后记录结论。`;
  if (/谁|下一步|处理/.test(q))
    return `当前「${label(t)}」，负责人为 ${t.owner}。请使用当前操作卡继续。`;
  return '当前资料无法回答此问题。可以询问缺什么资料、依据是什么或下一步谁处理。';
}
export default function Workbench() {
  const [data, setData] = useState<Data>(loadData);
  const [form, setForm] = useState<'supplement' | 'complete' | 'handover' | ''>('');
  const [note, setNote] = useState('');
  const [result, setResult] = useState('');
  const [evidence, setEvidence] = useState('');
  const [recipient, setRecipient] = useState('陈航');
  const [source, setSource] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const task = data.tasks.find((t) => t.id === data.active) ?? data.tasks[0];
  const todo = data.tasks.filter(
    (t) => t.owner === data.actor && !['completed', 'draft'].includes(t.stage),
  );
  const mutate = (fn: (t: Task) => Task) =>
    setData((old) => ({ ...old, tasks: old.tasks.map((t) => (t.id === old.active ? fn(t) : t)) }));
  const record = (t: Task, text: string) => [...t.history, { at: stamp(), by: data.actor, text }];
  useEffect(() => {
    localStorage.setItem('anti-drone-workbench-v2', JSON.stringify(data));
  }, [data]);
  function pick(id: string) {
    setData((old) => ({
      ...old,
      active: id,
      tasks: old.tasks.map((t) => (t.id === id ? { ...t, unread: false } : t)),
    }));
    setForm('');
    setNotice('');
    setTasksOpen(false);
    setExpanded(false);
  }
  function receive(missing: boolean) {
    const id = `T-${data.next}`,
      event = `EVT-${data.next - 1008}`;
    const t: Task = {
      id,
      event,
      title: '告警资料核实',
      source: '平台 A',
      sourceId: `A-${event.slice(-3)}`,
      whitelist: '未命中',
      filing: missing ? '未提供' : `备案回执 B-${event.slice(-3)}`,
      missing,
      stage: 'review',
      owner: '林悦',
      unread: true,
      note: '',
      supplement: '',
      conclusion: '',
      evidence: '',
      history: [
        { at: stamp(), by: '平台 A', text: '接收原始告警' },
        { at: stamp(), by: 'Agent', text: '整理资料并提交人工核对' },
      ],
      messages: [],
      draft: '',
    };
    setData((old) => ({ ...old, tasks: [t, ...old.tasks], next: old.next + 1 }));
    setNotice(`已收到 ${id}，当前任务草稿已保留。`);
  }
  function submit() {
    if (form === 'complete') {
      if (task.missing) return setNotice('备案依据仍缺失，请要求补充。');
      if (!result.trim() || !evidence.trim()) return setNotice('请填写核实结论和依据。');
      mutate((t) => ({
        ...t,
        stage: 'completed',
        conclusion: result.trim(),
        evidence: evidence.trim(),
        history: record(t, `确认办结。结论：${result.trim()}。依据：${evidence.trim()}`),
      }));
      setNotice('处理记录已生成，任务已办结。');
    } else {
      if (!note.trim()) return setNotice('请填写补充要求或转交说明。');
      mutate((t) => ({
        ...t,
        stage: form === 'supplement' ? 'supplement' : 'manual',
        owner: recipient,
        note: note.trim(),
        history: record(
          t,
          `${form === 'supplement' ? '要求补充' : '转交人工'}给 ${recipient}：${note.trim()}`,
        ),
      }));
      setNotice(`已交给 ${recipient}，等待处理。`);
    }
    setForm('');
  }
  function send(q: string) {
    if (!q.trim() || task.event === '—') return;
    mutate((t) => ({
      ...t,
      draft: '',
      messages: [...t.messages, { question: q.trim(), answer: reply(t, q) }],
    }));
  }
  const mine = task.owner === data.actor;
  return (
    <div className="app workbench">
      <aside className="nav">
        <div className="brand">
          <b className="mark">低</b>
          <span>
            低空安全工作台<small>本地业务演示</small>
          </span>
        </div>
        <div className="nav-label">工作空间</div>
        <button className="nav-current">▦　Agent 工作台</button>
        <div className="nav-label gap">演示身份</div>
        <label className="actor-picker">
          当前操作人
          <select
            aria-label="当前操作人"
            value={data.actor}
            onChange={(e) => setData({ ...data, actor: e.target.value })}
          >
            {people.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <p className="demo-note">切换身份用于演示任务交接。</p>
        <Link className="nav-secondary" to="/builder">
          Agent 搭建 ↗
        </Link>
      </aside>
      <main className="main">
        <header>
          <div>
            <span className="crumb">工作空间 / 工作台</span>
            <h1>低空安全事件助手</h1>
          </div>
          <div className="head-actions">
            <span className="live">
              <b /> 本地演示
            </span>
            <span className="avatar">{data.actor[0]}</span>
          </div>
        </header>
        <div className="work-layout">
          <aside className={`tasks ${tasksOpen ? 'mobile-open' : ''}`}>
            <div className="task-tabs">
              <strong>任务列表</strong>
              <button className="mobile-close" onClick={() => setTasksOpen(false)}>
                关闭
              </button>
            </div>
            <div className="receive-actions">
              <button onClick={() => receive(true)}>＋ 模拟新告警</button>
              <button onClick={() => receive(false)}>＋ 完整资料样例</button>
            </div>
            <div className="task-group">
              待我处理 <b>{todo.length}</b>
            </div>
            {!todo.length && <p className="empty">暂无待办，可查看历史任务。</p>}
            {todo.map((t) => (
              <button
                key={t.id}
                className={`task ${t.id === task.id ? 'active' : ''}`}
                onClick={() => pick(t.id)}
              >
                <span className={`task-icon ${t.unread ? 'red' : ''}`}>{t.unread ? '!' : '•'}</span>
                <span>
                  <strong>{t.title}</strong>
                  <small>
                    {label(t)} · {t.owner}
                  </small>
                  <small className="mono">
                    {t.id} · {t.event}
                  </small>
                </span>
              </button>
            ))}
            <div className="task-group">其他任务</div>
            {data.tasks
              .filter((t) => !todo.includes(t))
              .map((t) => (
                <button
                  key={t.id}
                  className={`task ${t.id === task.id ? 'active' : ''}`}
                  onClick={() => pick(t.id)}
                >
                  <span className="task-icon blue">▤</span>
                  <span>
                    <strong>{t.title}</strong>
                    <small>
                      {label(t)} · {t.owner}
                    </small>
                    <small className="mono">
                      {t.id} · {t.event}
                    </small>
                  </span>
                </button>
              ))}
            <button
              className="reset-demo"
              onClick={() => {
                if (window.confirm('重置所有本地演示数据？')) setData(structuredClone(initialData));
              }}
            >
              恢复初始样例
            </button>
          </aside>
          <section className="conversation">
            <div className="conv-top">
              <button className="mobile-menu" onClick={() => setTasksOpen(true)}>
                ☰ 任务
              </button>
              <div>
                <strong>
                  {task.title} · {task.id}
                </strong>
                <small>
                  {task.event} · 负责人 {task.owner}
                </small>
              </div>
              <span className="status amber">{label(task)}</span>
              <button className="mobile-menu" onClick={() => setSource(true)}>
                资料
              </button>
            </div>
            {notice && (
              <div className="feedback" role="status">
                {notice}
                <button onClick={() => setNotice('')}>×</button>
              </div>
            )}
            <div className="feed">
              {task.event === '—' ? (
                <div className="welcome">
                  <h2>交班记录整理</h2>
                  <p>草稿自动保存。收到新告警后可以回到这里继续编辑。</p>
                </div>
              ) : (
                <>
                  <div className="event-banner">
                    <span className="event-icon">⌁</span>
                    <div>
                      <strong>已收到 {task.source} 告警</strong>
                      <small>
                        {task.event} · 原始记录 {task.sourceId}
                      </small>
                    </div>
                    <button
                      onClick={() => {
                        setSource(true);
                        setExpanded(true);
                      }}
                    >
                      查看原始资料 ↗
                    </button>
                  </div>
                  <div className="agent-message">
                    <div className="bot-avatar">✳</div>
                    <div className="agent-body">
                      <div className="agent-label">低空安全事件助手</div>
                      <p>
                        {task.stage === 'error'
                          ? '原始告警已保存，资料读取失败。请重试或转交人工。'
                          : task.missing
                            ? '已整理告警资料，备案信息尚待核实。'
                            : '备案资料已关联，请人工核对并记录处理结论。'}
                      </p>
                      <div className="progress">
                        <div className="progress-head">
                          <span>执行进度 · {label(task)}</span>
                          <span>负责人 {task.owner}</span>
                        </div>
                        <div className="step done">
                          <b>✓</b>
                          <span>
                            接收告警 <small>{task.sourceId}</small>
                          </span>
                        </div>
                        <div className={`step ${task.stage === 'error' ? 'current' : 'done'}`}>
                          <b>{task.stage === 'error' ? '!' : '✓'}</b>
                          <span>
                            读取资料{' '}
                            <small>
                              {task.stage === 'error' ? '失败，等待处理' : '已整理资料和缺项'}
                            </small>
                          </span>
                        </div>
                        <div className="step current">
                          <b>3</b>
                          <span>
                            {label(task)} <small>下一步由 {task.owner} 处理</small>
                          </span>
                        </div>
                      </div>
                      {task.stage !== 'error' && (
                        <div className="summary">
                          <div className="summary-title">
                            Agent 摘要{' '}
                            <span className="status blue">
                              {task.missing ? '待核实' : '资料待复核'}
                            </span>
                          </div>
                          <p>
                            {task.source} 报送一条告警，白名单查询未命中。
                            {task.missing ? '备案情况待核实。' : '已关联备案资料，待人工核对。'}
                          </p>
                          <button
                            className="source"
                            onClick={() => {
                              setSource(true);
                              setExpanded(true);
                            }}
                          >
                            来源 · {task.sourceId} ↗
                          </button>
                        </div>
                      )}
                      {task.stage === 'review' && (
                        <div className="approval">
                          <strong>请核对资料并决定下一步</strong>
                          <p>资料不足时要求补充。资料齐备时记录核实结果。</p>
                          {task.supplement && (
                            <div className="supplement">人工补充 · {task.supplement}</div>
                          )}
                          {mine ? (
                            <div className="approval-actions">
                              <button onClick={() => setForm('supplement')}>要求补充</button>
                              <button className="primary" onClick={() => setForm('complete')}>
                                记录核实结果
                              </button>
                            </div>
                          ) : (
                            <p>当前由 {task.owner} 核对，其他人员只可查看。</p>
                          )}
                        </div>
                      )}
                      {task.stage === 'supplement' && (
                        <div className="approval">
                          <strong>等待 {task.owner} 补充</strong>
                          <p>要求 · {task.note}</p>
                          {mine && (
                            <>
                              <textarea
                                aria-label="补充说明"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="填写查询结果或备案回执"
                              />
                              <button
                                className="primary"
                                onClick={() => {
                                  if (!note.trim()) return setNotice('请填写补充说明。');
                                  const text = note.trim();
                                  mutate((t) => ({
                                    ...t,
                                    stage: 'review',
                                    owner: '林悦',
                                    supplement: text,
                                    filing: /未取得|没有/.test(text)
                                      ? '未提供'
                                      : /回执|备案证明/.test(text)
                                        ? text
                                        : t.filing,
                                    missing: /未取得|没有/.test(text)
                                      ? true
                                      : /回执|备案证明/.test(text)
                                        ? false
                                        : t.missing,
                                    history: record(t, `提交补充说明：${text}，返回林悦复核`),
                                  }));
                                  setNote('');
                                  setNotice('补充说明已提交，等待林悦复核。');
                                }}
                              >
                                提交补充并送审
                              </button>
                            </>
                          )}
                        </div>
                      )}
                      {task.stage === 'error' && (
                        <div className="approval">
                          <strong>资料读取失败</strong>
                          <p>原始告警已保存，重试不会重复建单。</p>
                          {mine && (
                            <div className="approval-actions">
                              <button onClick={() => setForm('handover')}>转人工处理</button>
                              <button
                                className="primary"
                                onClick={() =>
                                  mutate((t) => ({
                                    ...t,
                                    stage: 'review',
                                    whitelist: '未命中',
                                    filing: '未提供',
                                    history: record(t, '重试读取成功，保留首次失败记录'),
                                  }))
                                }
                              >
                                重试读取
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      {task.stage === 'manual' && (
                        <div className="approval">
                          <strong>等待 {task.owner} 接手</strong>
                          <p>转交说明 · {task.note}</p>
                          {mine && (
                            <button
                              className="primary"
                              onClick={() =>
                                mutate((t) => ({
                                  ...t,
                                  stage: 'review',
                                  history: record(t, '确认接手并开始核对'),
                                }))
                              }
                            >
                              确认接手
                            </button>
                          )}
                        </div>
                      )}
                      {task.stage === 'completed' && (
                        <div className="success-note">
                          <strong>✓ 已办结</strong>
                          <p>核实结论 · {task.conclusion}</p>
                          <p>结论依据 · {task.evidence}</p>
                        </div>
                      )}
                      {form && (
                        <div className="approval action-form">
                          <strong>
                            {form === 'complete'
                              ? '记录核实结果'
                              : form === 'supplement'
                                ? '要求补充资料'
                                : '转交人工处理'}
                          </strong>
                          {form === 'complete' ? (
                            <>
                              <label>
                                核实结论
                                <textarea
                                  value={result}
                                  onChange={(e) => setResult(e.target.value)}
                                />
                              </label>
                              <label>
                                结论依据
                                <input
                                  value={evidence}
                                  onChange={(e) => setEvidence(e.target.value)}
                                  placeholder="如备案回执 B-018"
                                />
                              </label>
                              {task.missing && <p>备案依据仍缺失，当前不能办结。</p>}
                            </>
                          ) : (
                            <>
                              <label>
                                接收人
                                <select
                                  value={recipient}
                                  onChange={(e) => setRecipient(e.target.value)}
                                >
                                  {people
                                    .filter((p) => p !== data.actor)
                                    .map((p) => (
                                      <option key={p}>{p}</option>
                                    ))}
                                </select>
                              </label>
                              <label>
                                补充要求或转交说明
                                <textarea value={note} onChange={(e) => setNote(e.target.value)} />
                              </label>
                            </>
                          )}
                          <div className="approval-actions">
                            <button onClick={() => setForm('')}>取消</button>
                            <button
                              className="primary"
                              disabled={form === 'complete' && task.missing}
                              onClick={submit}
                            >
                              确认提交
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="quick-questions">
                    {['缺什么资料？', '依据是什么？', '下一步谁处理？'].map((q) => (
                      <button key={q} onClick={() => send(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                  {task.messages.map((m, i) => (
                    <div className="qa" key={i}>
                      <p className="bubble">{m.question}</p>
                      <div className="answer">
                        <b>✳ 助手</b>
                        <p>{m.answer}</p>
                        <button
                          className="source"
                          onClick={() => {
                            setSource(true);
                            setExpanded(true);
                          }}
                        >
                          查看来源 ↗
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="history-block">
                    <strong>操作记录</strong>
                    {task.history.map((h, i) => (
                      <p key={i}>
                        <span>
                          {h.at} · {h.by}
                        </span>
                        {h.text}
                      </p>
                    ))}
                  </div>
                </>
              )}
            </div>
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                send(task.draft);
              }}
            >
              <textarea
                aria-label={task.event === '—' ? '交班草稿' : '询问当前任务'}
                value={task.draft}
                onChange={(e) => mutate((t) => ({ ...t, draft: e.target.value }))}
                placeholder={
                  task.event === '—' ? '继续填写交班记录…' : '询问本任务的资料、依据或下一步…'
                }
                onKeyDown={(e) => {
                  if (
                    task.event !== '—' &&
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    send(task.draft);
                  }
                }}
              />
              {task.event !== '—' && (
                <button className="send" disabled={!task.draft.trim()} aria-label="发送问题">
                  ↑
                </button>
              )}
              <small>{task.event === '—' ? '草稿自动保存。' : '提问不会提交业务决定。'}</small>
            </form>
          </section>
          {source && task.event !== '—' && (
            <aside className="context show">
              <div className="context-title">
                事件资料{' '}
                <button aria-label="关闭资料" onClick={() => setSource(false)}>
                  ×
                </button>
              </div>
              <span className="eyebrow">原始告警 {task.sourceId}</span>
              <h3>{task.event}</h3>
              <div className="kv">
                <span>告警来源</span>
                <b>{task.source}</b>
                <span>白名单查询</span>
                <b>{task.whitelist}</b>
                <span>备案资料</span>
                <b className={task.missing ? 'orange-text' : ''}>{task.filing}</b>
              </div>
              <button className="doc" onClick={() => setExpanded(!expanded)}>
                {expanded ? '收起' : '展开'}原始记录 ↗
              </button>
              {expanded && (
                <div className="source-record">
                  <strong>原始资料</strong>
                  <p>来源 · {task.source}</p>
                  <p>白名单查询 · {task.whitelist}</p>
                  <p>备案资料 · {task.filing}</p>
                  {task.supplement && <p>人工补充 · {task.supplement}</p>}
                  <small>Agent 摘要由以上资料生成。</small>
                </div>
              )}
              <div className="context-title section">操作记录</div>
              {task.history.map((h, i) => (
                <small className="timeline-item" key={i}>
                  {h.at} · {h.by}
                  <br />
                  {h.text}
                </small>
              ))}
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
