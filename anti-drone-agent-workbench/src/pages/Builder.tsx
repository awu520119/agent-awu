import { Link } from 'react-router-dom';
import { useState } from 'react';
export default function Builder() {
  const [owner, setOwner] = useState('林悦');
  const [saved, setSaved] = useState(false);
  const [trial, setTrial] = useState(false);
  const [published, setPublished] = useState(false);
  return (
    <div className="builder-page">
      <div className="builder-sub">
        <Link to="/workbench">← 返回工作台</Link>
        <span>已发布 v1　·　{saved ? '草稿已保存' : '草稿有修改'}</span>
        <div>
          <button onClick={() => setSaved(true)}>保存草稿</button>
          <button className="outline" onClick={() => setTrial(true)}>
            试运行
          </button>
          <button className="primary" onClick={() => setPublished(true)}>
            发布
          </button>
        </div>
      </div>
      <div className="builder-grid">
        <aside className="builder-menu">
          基本信息
          <br />
          <br />
          触发方式
          <br />
          <br />
          可用工具
          <br />
          <br />
          <b>业务流程</b>
        </aside>
        <section className="builder-flow">
          <h2>业务流程</h2>
          <p>告警触发后，整理资料并在关键节点等待人工确认。</p>
          {[
            '接收告警 · 触发',
            '读取事件资料 · 工具',
            '整理摘要 · AI',
            '核对摘要 · 人工审核',
            '按审核结果继续 · 条件',
            '起草报告 · AI',
            '审核报告 · 人工审核',
            '归档 · 结束',
          ].map((x, i) => (
            <div className="flow-step" key={x}>
              <b>{String(i + 1).padStart(2, '0')}</b>
              <span>{x}</span>
              <button>⋮</button>
            </div>
          ))}
        </section>
        <aside className="config">
          <h3>核对摘要</h3>
          <label>
            审核人
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option>林悦</option>
              <option>周宁</option>
            </select>
          </label>
          <label>
            退回接收人
            <select>
              <option>陈航</option>
              <option>林悦</option>
            </select>
          </label>
          <label>
            确认后继续
            <input value="起草报告" readOnly />
          </label>
          <p>试运行不会创建真实待办。</p>
          {trial && (
            <div className="trial">
              试运行完成
              <br />
              样例 A-016 · 摘要审核人：{owner}
              <br />
              退回路径：已验证
            </div>
          )}
          {published && (
            <div className="trial">
              发布成功 · v2
              <br />
              新任务将由 {owner} 审核
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
