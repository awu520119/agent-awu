import { Link } from 'react-router-dom';
import { useState } from 'react';
export default function Detail() {
  const [retry, setRetry] = useState(false);
  return (
    <div className="detail-page">
      <div className="detail-actions">
        <Link to="/workbench">← 返回工作台</Link>
        <span>Agent 版本 v1</span>
        <Link className="primary" to="/workbench">
          去审核　↗
        </Link>
      </div>
      <div className="detail-meta">
        <div>
          <small>任务编号</small>
          <b>T-1024</b>
        </div>
        <div>
          <small>事件编号</small>
          <b>EVT-016</b>
        </div>
        <div>
          <small>执行编号</small>
          <b>R-01</b>
        </div>
        <div>
          <small>负责人</small>
          <b>林悦</b>
        </div>
      </div>
      <div className="detail-grid">
        <section>
          <h2>执行时间线</h2>
          {[
            '接收告警　14:32　平台 A',
            '读取事件资料　14:32　成功',
            '整理摘要　14:33　已生成',
            '核对摘要　等待林悦审核',
            '起草报告　等待审核',
            '审核归档　待执行',
          ].map((s, i) => (
            <div className={'detail-step ' + (i === 3 ? 'active' : '')} key={s}>
              <b>{i < 3 ? '✓' : i + 1}</b>
              {s}
            </div>
          ))}
          <h2 className="error-title">异常任务 T-1025</h2>
          <div className="error-box">
            资料服务暂时不可用，原始告警已保存，尚未生成摘要。
            {retry && <p>重试成功 · 资料读取完成</p>}
            <button className="outline" onClick={() => setRetry(true)}>
              {retry ? '再次查看' : '重试本步'}
            </button>{' '}
            <button onClick={() => setRetry(true)}>转人工处理</button>
          </div>
        </section>
        <section className="detail-result">
          <h2>步骤详情 · 整理摘要</h2>
          <p>输入来源　原始告警 A-016</p>
          <p>执行结果　白名单未命中，备案资料未提供</p>
          <p>生成摘要　平台 A 报送 1 条告警。白名单未命中，备案情况待核实。</p>
          <p>下一步　等待林悦核对摘要</p>
          <Link to="/workbench">打开审核卡　↗</Link>
        </section>
      </div>
    </div>
  );
}
