import {
  ExclamationCircleOutlined,
  ArrowRightOutlined,
  InfoCircleOutlined,
  ProfileOutlined,
  SendOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import { Empty } from 'antd';
import {
  analysisLabels,
  clockOf,
  cameras,
  flightLabels,
  demoRadius,
  releaseInfo,
  type Alarm,
  type DemoState,
} from '../mock/alertAgent';
import { events, eventTime, remoteCoordinatesFor, deviceDetailsFor } from '../mock/eventDetails';
import CopyValue from '../components/CopyValue';
import DetailSection from '../components/ui/DetailSection';
import DeviceInfo from '../components/ui/DeviceInfo';
import SectionHeader from '../components/ui/SectionHeader';
import { Preview, type EvidenceKind } from './EvidenceWorkspace';
import { alarmPresentation } from './alarmPresentation';
import { groupedTasks } from '../mock/tasks';
import { TaskList } from './TaskCenter';
import { useState, type ReactNode } from 'react';

export function LowAltitudeTargetInfo({ alarm: a }: { alarm: Alarm }) {
  const base = events.find((e) => e.id === a.id);
  const device = deviceDetailsFor(a);
  return (
    <details open className="overview-disclosure alarm-information" id="alarm-information">
      <summary className="task-overview-title">
        <h3 className="review-heading">
          <InfoCircleOutlined />
          低空告警目标
        </h3>
        <span className="task-disclosure-icon" aria-hidden="true" />
      </summary>
      <div className="target-facts">
        <div className="target-origin">
          <span>告警来源</span>
          {a.source}
        </div>
        <div className="target-devices">
          {[
            {
              name: '无人机',
              model: device.droneName,
              sn: device.droneSn,
              coordinates: a.coordinates,
            },
            {
              name: '遥控器',
              model: device.remoteModel,
              sn: device.remoteSn,
              coordinates: remoteCoordinatesFor(a),
            },
          ].map((device) => (
            <DeviceInfo key={device.name} {...device} />
          ))}
        </div>
      </div>
      <DetailSection className="raw-detail overview-disclosure" summary="原始事件数据">
        <pre>
          {JSON.stringify(
            base?.rawEvent
              ? JSON.parse(base.rawEvent)
              : { id: a.id, source: a.source, at: a.at, coordinates: a.coordinates },
            null,
            2,
          )}
        </pre>
      </DetailSection>
    </details>
  );
}

export default function AlarmOverview({
  alarm: a,
  state,
  analysis,
  release,
  onEvidence,
  embedded = false,
  tasksOnly = false,
}: {
  alarm: Alarm;
  state: DemoState;
  analysis: string;
  release: ReactNode;
  onEvidence: (kind: EvidenceKind) => void;
  embedded?: boolean;
  tasksOnly?: boolean;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const view = alarmPresentation(a);
  const emphasized = !a.completed && !a.verification && (a.paused || a.analysis === 'failed');
  const target = a.suspiciousTargets?.at(-1);
  const hasMedia = !!a.camera || a.flight === 'onsite';
  const latest = a.refreshedAt ?? a.suspiciousTargets?.at(-1)?.capturedAt;
  const liveFlight = ['pending', 'accepted', 'unknown'].includes(a.flight);
  const allocation =
    (a.completed || a.releaseStarted) && a.taskId ? releaseInfo(state, a) : undefined;
  const releasing = !!allocation && !allocation.active && !allocation.done;
  const recordTime = (value: string) =>
    /^\d{1,2}:\d{2}/.test(value) ? eventTime(a).slice(0, 10) + ' ' + value : value;
  const cameraStatus =
    a.completed && !a.taskId
      ? '未执行'
      : !a.camera && a.analysis === 'idle'
        ? '无可用摄像头'
        : a.paused && !a.taskId && a.analysis !== 'running'
          ? analysisLabels[a.analysis]
          : analysis;
  const tasks = (
    <section className="overview-section task-section" aria-label="核查任务">
      <SectionHeader
        className="task-section-heading task-progress-heading"
        icon={<ProfileOutlined />}
        title="任务进度"
      />
      <div className="dossier-facts task-overview" aria-label="核查任务进展">
        <article className={a.analysis === 'failed' ? 'task-has-error' : ''}>
          {a.taskId && (
            <details className="task-technical">
              <summary className="task-overview-title">
                <span className="task-overview-icon" aria-hidden="true">
                  <VideoCameraOutlined />
                </span>
                <h4>摄像头分析</h4>
                <span className="task-disclosure-icon" aria-hidden="true" />
                <span className={`task-state ${a.analysis === 'failed' ? 'is-error' : ''}`}>
                  {cameraStatus}
                </span>
                <small className="task-visible-fact">
                  {cameras(a).length} 路摄像头，{a.suspiciousTargets?.length ?? 0} 条近期线索
                  {a.retro?.clueCount ? `，含 ${a.retro.clueCount} 条回溯` : ''}
                </small>
              </summary>
              <dl className="detail-fields">
                <dt>分析任务编号</dt>
                <dd>
                  <CopyValue value={a.taskId} label="分析任务编号" />
                </dd>
                <dt>分析范围</dt>
                <dd>
                  半径 {a.radius ?? demoRadius} 米，{cameras(a).length} 路摄像头
                </dd>
                {a.retro && (
                  <>
                    <dt>回溯任务</dt>
                    <dd>
                      <CopyValue value={a.retro.id} label="回溯任务编号" />，{a.retro.from}～
                      {a.retro.to}，{a.retro.clueCount} 条历史线索
                    </dd>
                    <dt>实时时段</dt>
                    <dd>
                      {clockOf(a.retro.startedAt)}～
                      {clockOf(a.analysisEndsAt ?? a.retro.analysisEndsAt)}
                      {a.analysisStopReason === 'timeout'
                        ? '（已到期停止）'
                        : a.analysisStopReason === 'early'
                          ? '（已提前终止）'
                          : ''}
                    </dd>
                  </>
                )}
                <dt>摄像头通道</dt>
                <dd>{cameras(a).join('、') || '未记录'}</dd>
              </dl>
            </details>
          )}
          {!a.taskId && (
            <>
              <div className="task-overview-title">
                <span className="task-overview-icon" aria-hidden="true">
                  <VideoCameraOutlined />
                </span>
                <h4>摄像头分析</h4>
              </div>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={cameraStatus}
                aria-label={`摄像头分析：${cameraStatus}`}
              />
            </>
          )}
        </article>

        <article data-section="flight" tabIndex={-1}>
          {a.flight !== 'idle' && (
            <details className="task-technical">
              <summary className="task-overview-title">
                <span className="task-overview-icon" aria-hidden="true">
                  <SendOutlined />
                </span>
                <h4>无人机现场查看</h4>
                <span className="task-disclosure-icon" aria-hidden="true" />
                <span className="task-state">
                  {a.flightError ?? (a.paused && liveFlight ? '已暂停' : flightLabels[a.flight])}
                </span>
                <small className="task-visible-fact">{a.drone ?? '现场设备'}</small>
              </summary>
              <dl className="detail-fields">
                <dt>执行无人机</dt>
                <dd>{a.drone ?? '未记录'}</dd>
                {a.flightHeight && (
                  <>
                    <dt>悬停高度</dt>
                    <dd>{a.flightHeight} 米</dd>
                  </>
                )}
              </dl>
            </details>
          )}
          {a.flight === 'idle' && (
            <>
              <div className="task-overview-title">
                <span className="task-overview-icon" aria-hidden="true">
                  <SendOutlined />
                </span>
                <h4>无人机现场查看</h4>
              </div>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="暂无现场查看任务"
                aria-label="无人机现场查看暂无任务"
              />
            </>
          )}
        </article>
        {allocation && release}
      </div>
    </section>
  );
  if (tasksOnly) {
    const linked = groupedTasks(state).filter(
      (task) => task.kind !== '资源释放' && task.related.some((item) => item.id === a.id),
    );
    return (
      <section className="overview-section task-section" aria-label="关联任务进度">
        <div className="task-center alarm-jobs">
          <TaskList
            tasks={linked}
            expanded={expanded}
            toggle={(id) =>
              setExpanded((ids) =>
                ids.includes(id) ? ids.filter((key) => key !== id) : [...ids, id],
              )
            }
            emptyText="暂无关联任务"
            release={release}
          />
        </div>
      </section>
    );
  }
  return (
    <>
      {!embedded && (
        <section
          className={`assessment-summary assessment-${view.kind}${emphasized ? ' assessment-alert' : ''}`}
          aria-labelledby="assessment-title"
        >
          {a.completed ? (
            <>
              <div className="assessment-completed-head">
                <h2 id="assessment-title">告警已结束</h2>
                <span className="assessment-result">{a.completed.result}</span>
              </div>
              <div className="assessment-completed-meta">
                <span>
                  人工核验 <b>{a.verification?.result || '未记录'}</b>
                </span>
                <span>
                  结束于 <b>{recordTime(a.completed.at)}</b>
                </span>
              </div>
            </>
          ) : (
            <>
              <h2 id="assessment-title">
                {emphasized && <ExclamationCircleOutlined />}
                {view.title}
              </h2>
              {view.description && <p>{view.description}</p>}
            </>
          )}
        </section>
      )}
      {a.completed && (liveFlight || releasing) && (
        <div className="residual-notice" role="status">
          <ExclamationCircleOutlined />
          <span>
            {liveFlight ? '现场飞行任务仍待回执' : '摄像头算力尚未释放完成'}
            {liveFlight && releasing ? '；摄像头算力尚未释放完成' : ''}
          </span>
        </div>
      )}
      {!embedded &&
        (target || hasMedia ? (
          <section
            className="overview-section evidence-summary"
            aria-label={a.completed ? '留存证据' : '证据'}
          >
            <button
              className="overview-evidence-preview"
              onClick={() => onEvidence(target ? 'targets' : a.camera ? 'ground' : 'air')}
              aria-label={target ? '查看抓拍与线索' : '查看现场画面'}
            >
              <Preview
                source={{
                  kind: a.camera || target ? 'ground' : 'air',
                  title: target ? '监控抓拍' : '现场画面',
                  name: target?.source ?? a.camera ?? a.drone ?? '现场设备',
                  at: target?.capturedAt ?? a.at,
                }}
                thumbnail
                capture={target?.frame}
              />
              <span>
                <strong>{target ? '查看抓拍与线索' : '查看现场画面'}</strong>
                <small>{target?.source ?? a.camera ?? a.drone}</small>
              </span>
              <ArrowRightOutlined />
            </button>
            {latest && <small className="evidence-result-time">结果更新于 {latest}</small>}
          </section>
        ) : (
          <section
            className="overview-section evidence-summary evidence-empty-card"
            aria-label="证据"
          >
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无可用证据"
              aria-label="现场画面和候选线索为空"
            />
          </section>
        ))}
      {a.refreshError && (
        <p className="overview-error compact-notice" role="status">
          {a.refreshError}
          {latest ? '，当前为上次结果。' : ''}
        </p>
      )}
      {!embedded && tasks}
      {!embedded && (a.completed || a.verification) && (
        <details
          className="overview-disclosure outcome-record verification-record"
          open={!!a.completed}
        >
          <summary>{a.completed ? '处置结论与责任人' : '核验记录'}</summary>
          <dl className="detail-fields">
            {a.completed && (
              <>
                <dt>结束操作人</dt>
                <dd>{a.completed.operator || '未记录'}</dd>
                {a.completed.note && a.completed.note !== '已归档' && (
                  <>
                    <dt>结束备注</dt>
                    <dd>{a.completed.note}</dd>
                  </>
                )}
              </>
            )}
            {a.verification ? (
              <>
                {a.completed && (
                  <>
                    <dt>核验结论</dt>
                    <dd>{a.verification.result}</dd>
                  </>
                )}
                <dt>核验人</dt>
                <dd>{a.verification.operator}</dd>
                <dt>核验时间</dt>
                <dd>{recordTime(a.verification.at)}</dd>
                {a.verification.note && (
                  <>
                    <dt>核验备注</dt>
                    <dd>{a.verification.note}</dd>
                  </>
                )}
              </>
            ) : (
              <>
                <dt>人工核验</dt>
                <dd>未记录</dd>
              </>
            )}
          </dl>
        </details>
      )}
      {!embedded && <LowAltitudeTargetInfo alarm={a} />}
    </>
  );
}
