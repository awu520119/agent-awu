import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Dropdown, Empty, Modal, Select, Segmented, Tooltip } from 'antd';
import {
  CloseOutlined,
  CompressOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  PushpinOutlined,
  PushpinFilled,
  ExpandOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
  VideoCameraOutlined,
  SendOutlined,
  FileSearchOutlined,
  LeftOutlined,
  RightOutlined,
  DownOutlined,
} from '@ant-design/icons';
import { cameras, alarmLabel, type Alarm } from '../mock/alertAgent';

import { eventTime } from '../mock/eventDetails';
import CopyValue from '../components/CopyValue';
import { alarmPresentation } from './alarmPresentation';

export type EvidenceKind = 'ground' | 'air' | 'targets' | 'overview' | 'flight';
export type EvidenceFocus = { kind: EvidenceKind; sequence: number };
function sources(alarm: Alarm) {
  return [
    ...(alarm.camera
      ? [{ kind: 'ground' as const, title: '地面画面', name: alarm.camera, at: alarm.at }]
      : []),
    ...(alarm.flight === 'onsite'
      ? [
          {
            kind: 'air' as const,
            title: '无人机现场画面',
            name: alarm.drone || '现场查看设备',
            at: alarm.liveFeeds?.find((f) => f.id === 'LIVE-01')?.at ?? alarm.at,
          },
        ]
      : []),
  ];
}

export function EvidenceIndex({
  alarm,
  open,
}: {
  alarm: Alarm;
  open: (kind: EvidenceKind) => void;
}) {
  const frames = sources(alarm).sort((a, b) => {
    const priority = (kind: EvidenceKind) => (kind === 'ground' || kind === 'air' ? 0 : 1);
    return priority(a.kind) - priority(b.kind);
  });
  const hasTargets =
    !!alarm.suspiciousTargets?.length || (!alarm.completed && alarm.analysis === 'running');
  return (
    <div className="evidence-index" aria-label="证据索引">
      <span className="evidence-index-label">查看核查材料</span>
      {hasTargets && (
        <button className="evidence-primary" onClick={() => open('targets')}>
          <FileSearchOutlined />
          <strong>查看候选线索</strong>
          <RightOutlined />
        </button>
      )}
      {frames.map((f) => (
        <button key={f.kind} onClick={() => open(f.kind)}>
          {f.kind === 'air' ? <SendOutlined /> : <VideoCameraOutlined />}
          <strong>{f.title}</strong>
          <RightOutlined />
        </button>
      ))}
      {['pending', 'accepted', 'unknown'].includes(alarm.flight) && (
        <button onClick={() => open('flight')}>
          <SendOutlined />
          查看现场进度
          <RightOutlined />
        </button>
      )}
    </div>
  );
}

type Source = ReturnType<typeof sources>[number];
export function Preview({
  source,
  thumbnail = false,
  capture,
  showSource = true,
}: {
  source: Source;
  thumbnail?: boolean;
  capture?: number;
  showSource?: boolean;
}) {
  const air = source.kind === 'air';
  return (
    <span className={thumbnail ? 'frame-thumb' : 'scene-preview'}>
      <svg viewBox="0 0 640 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="640" height="320" fill="#d3e2eb" />
        {air ? (
          <g transform="rotate(-17 320 160)">
            <rect x="-90" y="-120" width="850" height="550" fill="#a9c5b9" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={'translate(' + (i * 205 - 70) + ' -70)'}>
                <rect width="45" height="500" fill="#71828d" />
                <path d="M22 0V500" stroke="#e8e4c7" strokeWidth="2" strokeDasharray="10 12" />
                {[0, 1, 2].map((j) => (
                  <g key={j} transform={'translate(70 ' + j * 180 + ')'}>
                    <rect x="8" y="10" width="103" height="88" fill="#7e9994" />
                    <rect width="103" height="88" fill="#e9e7da" />
                    <rect x="12" y="12" width="79" height="64" fill="#bbc6c7" />
                  </g>
                ))}
              </g>
            ))}
            <path d="M-90 145H790" stroke="#70808c" strokeWidth="46" />
            <path d="M-90 145H790" stroke="#e9e7d8" strokeDasharray="14 16" strokeWidth="2" />
          </g>
        ) : (
          <>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <rect
                key={i}
                x={i * 80 - 20}
                y={58 + ((i * 37) % 75)}
                width="73"
                height="145"
                fill={i % 2 ? '#a3bac8' : '#b5cbd5'}
              />
            ))}
            <path d="M0 182H640V320H0Z" fill="#a0b1b9" />
            <path d="M164 180H476L665 320H-25Z" fill="#697d8b" />
            <path d="M320 193V320" stroke="#e9dfbd" strokeWidth="4" strokeDasharray="16 12" />
            <rect x="84" y="102" width="472" height="90" fill="#556f83" />
            {Array.from({ length: 15 }, (_, i) => (
              <rect key={i} x={90 + i * 31} y="105" width="24" height="87" fill="#89a9bc" />
            ))}
            <path d="M45 80Q320 35 595 80L553 112H87Z" fill="#eef1ee" />
            <path d="M45 80L87 112H553L595 80Q320 133 45 80" fill="#b7c9ce" />
            {[32, 76, 557, 606].map((x, i) => (
              <g key={x}>
                <rect x={x} y="173" width="6" height="55" fill="#6e7976" />
                <circle
                  cx={x + 3}
                  cy={160 + (i % 2) * 16}
                  r="33"
                  fill={i % 2 ? '#618f82' : '#78a393'}
                />
              </g>
            ))}
          </>
        )}
        {capture !== undefined && (
          <g transform={'translate(' + (235 + ((capture - 1) % 5) * 40) + ' 86)'}>
            <rect
              x="-50"
              y="-34"
              width="100"
              height="68"
              fill="none"
              stroke="#ffc648"
              strokeWidth="3"
            />
            <g fill="#1d2d3b" stroke="#1d2d3b" strokeWidth="4" strokeLinecap="round">
              <circle cy="-21" r="8" />
              <path d="M-8 -9L-11 12M8 -9L11 12M-5 10L-8 29M5 10L8 29" />
              <rect x="-8" y="-11" width="16" height="23" rx="5" />
              <path d="M-10 -4L-18 6L-6 9M10 -4L18 6L6 9" />
              <rect x="-9" y="3" width="18" height="9" rx="2" fill="#8ea8bb" strokeWidth="2" />
            </g>
          </g>
        )}
      </svg>
      {!thumbnail && (
        <>
          <span className="scene-label">模拟画面</span>
          <span className="scene-caption">
            {showSource && <strong>{source.name}</strong>}
            {!thumbnail && <time>画面时间 {source.at}</time>}
          </span>
        </>
      )}
    </span>
  );
}

export default function EvidenceWorkspace({
  alarm,
  focus,
  pinned,
  onPin,
  onClose,
  notice,
  tabs,
  content,
  overview,
  afterEvidence,
  contentKey,
  footer,
  collapsed,
  drawerMode = false,
}: {
  alarm: Alarm;
  focus: EvidenceFocus;
  pinned: boolean;
  onPin: () => void;
  onClose: () => void;
  notice: string;
  tabs: React.ReactNode;
  content: React.ReactNode;
  overview?: ReactNode;
  afterEvidence?: ReactNode;
  contentKey: string;
  footer: React.ReactNode;
  collapsed: boolean;
  drawerMode?: boolean;
}) {
  const frames = sources(alarm);
  const presentation = alarmPresentation(alarm);
  const [reading, setReading] = useState<Alarm>();
  const visibleBatch = reading ?? alarm;
  const [clueSource, setClueSource] = useState<'all' | 'ground' | 'air' | 'retro'>('all');
  const [clueSort, setClueSort] = useState('latest');
  const retroClues = (visibleBatch.suspiciousTargets ?? []).filter(
    (target) => target.phase === 'retro',
  );
  const groundClues = (visibleBatch.suspiciousTargets ?? []).filter(
    (target) => target.sourceType !== 'drone-algorithm',
  );
  const airClues = [
    ...(visibleBatch.algorithmTargets ?? []),
    ...(visibleBatch.suspiciousTargets ?? []).filter(
      (target) => target.sourceType === 'drone-algorithm',
    ),
  ];
  const isAirClue = (target: (typeof airClues)[number]) =>
    airClues.some((item) => item.id === target.id);
  const clues = (
    clueSource === 'all'
      ? [...groundClues, ...airClues]
      : clueSource === 'retro'
        ? retroClues
        : clueSource === 'air'
          ? airClues
          : groundClues
  )
    .slice()
    .sort((a, b) =>
      clueSort === 'confidence'
        ? b.confidence - a.confidence
        : (b.capturedAt ?? '').localeCompare(a.capturedAt ?? '', 'zh-CN', { numeric: true }),
    );
  const clueSourceLabel =
    clueSource === 'all'
      ? '全部来源'
      : clueSource === 'retro'
        ? '回溯抓拍'
        : clueSource === 'air'
          ? '无人机识别'
          : '地面摄像头识别';
  const pending = reading && reading.refreshCount !== alarm.refreshCount;
  const StatusIcon =
    presentation.tone === 'success'
      ? CheckCircleOutlined
      : presentation.tone === 'warning'
        ? ExclamationCircleOutlined
        : ClockCircleOutlined;
  const rootRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<EvidenceKind>(focus.kind);
  const [zoom, setZoom] = useState(false);
  const [capture, setCapture] = useState<Source & { frame?: number }>();
  const [activeClueIndex, setActiveClueIndex] = useState<number>();
  const [cluePage, setCluePage] = useState(1);
  const cluePageSize = 6;
  const cluePageCount = Math.max(1, Math.ceil(clues.length / cluePageSize));
  const visibleClues = clues.slice((cluePage - 1) * cluePageSize, cluePage * cluePageSize);
  const [selectedFeeds, setSelectedFeeds] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('feeds:' + alarm.id) ?? 'null');
      if (Array.isArray(saved) && saved.length && saved.every((i) => Number.isInteger(i) && i >= 0))
        return saved.slice(0, 4);
    } catch {}
    return [0];
  });
  const isAirport = /机场/.test(`${alarm.area}${alarm.place}`);
  const airportFrames = frames.filter((frame) => frame.kind === 'ground' || frame.kind === 'air');
  const [airportInsetOpen, setAirportInsetOpen] = useState(true);
  const [airportInsetKind, setAirportInsetKind] = useState<EvidenceKind>('air');
  const airportInset =
    airportFrames.find((frame) => frame.kind === airportInsetKind) ?? airportFrames[0];
  useEffect(() => {
    try {
      sessionStorage.setItem('feeds:' + alarm.id, JSON.stringify(selectedFeeds));
    } catch {}
  }, [selectedFeeds, alarm.id]);
  const [full, setFull] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const base = frames.find((f) => f.kind === selected) ?? frames[0];
  const feeds = alarm.taskId ? cameras(alarm) : alarm.camera ? [alarm.camera] : [];
  const validFeeds = selectedFeeds.filter((index) => index < feeds.length).slice(0, 4);
  const selectedFeedIndexes = validFeeds.length ? validFeeds : [0];
  const current =
    base?.kind === 'ground' && feeds[selectedFeedIndexes[0] ?? 0]
      ? { ...base, name: feeds[selectedFeedIndexes[0] ?? 0] }
      : base;
  useEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0;
    else if (body.current) body.current.scrollTop = 0;
  }, [alarm.id, contentKey]);
  useEffect(() => {
    setCluePage(1);
    setActiveClueIndex(undefined);
  }, [alarm.id, clues.length, clueSource, clueSort]);
  useEffect(() => {
    const node = body.current;
    if (!node) return;
    if (focus.kind === 'overview' || focus.sequence === 0) {
      node.scrollTop = 0;
      return;
    }
    const live = focus.kind === 'ground' || focus.kind === 'air';
    if (live) setSelected(focus.kind);
    const section = node.querySelector<HTMLElement>(
      '[data-section="' + (live ? 'media' : focus.kind) + '"]',
    );
    if (!section) return;
    if (focus.kind === 'flight') section.querySelector('details')?.setAttribute('open', '');
    node.scrollTop += section.getBoundingClientRect().top - node.getBoundingClientRect().top - 12;
    section.focus({ preventScroll: true });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      section.animate?.(
        [{ backgroundColor: 'var(--design-primaryLight)' }, { backgroundColor: 'transparent' }],
        { duration: 1100 },
      );
  }, [focus]);
  useEffect(() => {
    if (collapsed) return;
    const node = rootRef.current;
    const previous = document.activeElement;
    node?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [collapsed, alarm.id]);
  useEffect(() => {
    if (collapsed) return;
    const escape = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !zoom &&
        !document.querySelector('.ant-drawer-open,.ant-modal-wrap:not([style*="display: none"])')
      ) {
        if (full) setFull(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [full, zoom, onClose, collapsed]);
  const openClue = (index: number) => {
    setReading(visibleBatch);
    const target = clues[index];
    if (!target) return;
    const shot: Source = {
      kind: isAirClue(target) ? 'air' : 'ground',
      title:
        target.phase === 'retro'
          ? '回溯抓拍'
          : `${isAirClue(target) ? '无人机识别' : '地面摄像头识别'}抓拍`,
      name: target.source,
      at: target.capturedAt ?? '未记录',
    };
    setActiveClueIndex(index);
    setCapture({ ...shot, frame: target.frame ?? index + 1 });
    setZoom(true);
  };
  const changeClueSource = (value: string) => {
    setClueSource(value as 'all' | 'ground' | 'air' | 'retro');
    setCluePage(1);
    setActiveClueIndex(undefined);
    setCapture(undefined);
    setZoom(false);
  };
  const activeClue = activeClueIndex === undefined ? undefined : clues[activeClueIndex];
  useEffect(() => {
    if (!zoom || activeClueIndex === undefined || clues.length < 2) return;
    const navigateClues = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.defaultPrevented
      )
        return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      openClue(activeClueIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    };
    window.addEventListener('keydown', navigateClues);
    return () => window.removeEventListener('keydown', navigateClues);
  });
  const targetsSection = (
    <section
      tabIndex={-1}
      data-section="targets"
      onPointerEnter={() => {
        if (clues.length) setReading((prev) => prev ?? alarm);
      }}
      onPointerLeave={(event) => {
        if (!zoom && !event.currentTarget.contains(document.activeElement)) setReading(undefined);
      }}
      onBlur={(event) => {
        if (
          !zoom &&
          !event.currentTarget.contains(event.relatedTarget) &&
          !event.currentTarget.matches(':hover')
        )
          setReading(undefined);
      }}
      onFocus={() => {
        if (clues.length) setReading((prev) => prev ?? alarm);
      }}
    >
      <h3 className="review-heading">
        <FileSearchOutlined />
        候选线索
      </h3>
      <div className="clue-browse-toolbar">
        <Segmented
          className="clue-source-tabs"
          aria-label="线索来源"
          value={clueSource}
          onChange={changeClueSource}
          options={[
            { value: 'all', label: '全部 ' + (groundClues.length + airClues.length) },
            { value: 'ground', label: '地面摄像头 ' + groundClues.length },
            { value: 'air', label: '无人机 ' + airClues.length },
            ...(retroClues.length ? [{ value: 'retro', label: '回溯 ' + retroClues.length }] : []),
          ]}
        />
        {clues.length > 1 && (
          <Dropdown
            menu={{
              items: [
                { key: 'latest', label: '最新抓拍优先' },
                { key: 'confidence', label: '置信度从高到低' },
              ],
              selectable: true,
              selectedKeys: [clueSort],
              onClick: ({ key }) => setClueSort(key),
            }}
            trigger={['click']}
          >
            <Button type="text" className="clue-sort-trigger" aria-label="线索排序">
              {clueSort === 'latest' ? '最新抓拍' : '置信度'} <DownOutlined />
            </Button>
          </Dropdown>
        )}
      </div>
      {(alarm.refreshError || pending) && (
        <div role="status" className={`refresh-note${alarm.refreshError ? ' overview-error' : ''}`}>
          {alarm.refreshError ? (
            alarm.refreshError + (alarm.refreshedAt ? '，当前为上次结果。' : '')
          ) : pending ? (
            <Button type="link" size="small" onClick={() => setReading(alarm)}>
              查看最新线索
            </Button>
          ) : null}
        </div>
      )}
      {clues.length ? (
        <div className="finding-list">
          {visibleClues.map((t, index) => {
            const clueIndex = (cluePage - 1) * cluePageSize + index;
            const frame = t.frame ?? clueIndex + 1;
            const shot: Source = {
              kind: isAirClue(t) ? 'air' : 'ground',
              title:
                t.phase === 'retro'
                  ? '回溯抓拍'
                  : `${isAirClue(t) ? '无人机识别' : '地面摄像头识别'}抓拍`,
              name: t.source,
              at: t.capturedAt ?? '未记录',
            };
            return (
              <button
                key={t.id}
                type="button"
                className="finding-row"
                onClick={() => openClue(clueIndex)}
              >
                <Preview source={shot} thumbnail capture={frame} />
                <span className="finding-info">
                  <strong>{t.label}</strong>
                  <span className="finding-source" title={t.source}>
                    {isAirClue(t) ? (
                      <SendOutlined aria-label="无人机" />
                    ) : (
                      <VideoCameraOutlined aria-label="地面摄像头" />
                    )}{' '}
                    {t.phase === 'retro'
                      ? '回溯抓拍'
                      : isAirClue(t)
                        ? '无人机识别'
                        : '地面摄像头识别'}
                    ，{t.source}
                  </span>
                  <time>{shot.at}</time>
                </span>
                <span className="finding-score">
                  置信度 <b>{Math.round(t.confidence * 100)}%</b>
                </span>
                <RightOutlined />
              </button>
            );
          })}
        </div>
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <span>
              {clueSourceLabel}
              {alarm.completed ? '未留存候选线索' : '暂无候选线索'}
              {clueSource !== 'all' && groundClues.length + airClues.length > 0 && (
                <Button type="link" onClick={() => setClueSource('all')}>
                  查看全部线索
                </Button>
              )}
            </span>
          }
          aria-label={alarm.completed ? '未留存候选线索' : '候选线索暂为空'}
        />
      )}
      {clues.length > cluePageSize && (
        <div className="candidate-pagination" aria-label="候选线索分页">
          <Button
            type="text"
            disabled={cluePage === 1}
            aria-label="上一页候选线索"
            onClick={() => setCluePage((page) => Math.max(1, page - 1))}
          >
            <LeftOutlined />
            上一页
          </Button>
          <span>
            第 {cluePage} / {cluePageCount} 页
          </span>
          <Button
            type="text"
            disabled={cluePage === cluePageCount}
            aria-label="下一页候选线索"
            onClick={() => setCluePage((page) => Math.min(cluePageCount, page + 1))}
          >
            下一页
            <RightOutlined />
          </Button>
        </div>
      )}
    </section>
  );
  const mediaSection = current ? (
    <>
      {frames.length > 1 ? (
        <div className="frame-source-control">
          <div className="frame-switch" role="tablist" aria-label="切换现场画面">
            {frames.map((f) => (
              <button
                key={f.kind}
                className="evidence-frame"
                aria-selected={f.kind === current.kind}
                role="tab"
                onClick={() => setSelected(f.kind)}
              >
                {f.kind === 'ground' ? (
                  <VideoCameraOutlined aria-hidden="true" />
                ) : (
                  <SendOutlined aria-hidden="true" />
                )}
                {f.kind === 'ground' ? '地面画面' : '无人机现场画面'}
              </button>
            ))}
          </div>
        </div>
      ) : current.kind !== 'ground' ? (
        <div className="single-feed-source">
          <SendOutlined aria-hidden="true" />
          <span>
            <strong>{current.title}</strong>
          </span>
        </div>
      ) : null}
      {current.kind === 'ground' && feeds.length > 0 && (
        <label className="feed-picker">
          <VideoCameraOutlined aria-hidden="true" />

          <Select
            aria-label="选择监控摄像头，可多选，最多四路"
            mode="multiple"
            value={selectedFeedIndexes.map(String)}
            maxTagCount="responsive"
            placeholder="选择 1–4 路监控画面"
            options={feeds.map((name, index) => ({
              value: String(index),
              label: name,
              disabled: selectedFeedIndexes.length >= 4 && !selectedFeedIndexes.includes(index),
            }))}
            onChange={(values: string[]) => {
              const indexes = values.map(Number).filter((index) => Number.isInteger(index));
              setSelectedFeeds(indexes.length ? indexes.slice(0, 4) : [0]);
            }}
          />
        </label>
      )}
      {current.kind === 'ground' && selectedFeedIndexes.length > 1 ? (
        <div className="monitor-grid" aria-label="多路监控画面">
          {selectedFeedIndexes.map((feedIndex) => {
            const name = feeds[feedIndex];
            const source = { ...base!, name };
            return (
              <div className="monitor-grid-tile" key={name}>
                <div className="preview-wrap">
                  <Preview source={source} showSource={false} />
                  <span className="monitor-tile-name">
                    <VideoCameraOutlined aria-hidden="true" />
                    {name}
                  </span>
                  <button
                    aria-label={`放大${name}画面`}
                    onClick={() => {
                      setActiveClueIndex(undefined);
                      setCapture(source);
                      setZoom(true);
                    }}
                  >
                    <ExpandOutlined />
                  </button>
                </div>
                <div className="monitor-tile-meta">
                  <span>{name}</span>
                  <time>{source.at}</time>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="preview-wrap">
          <Preview source={current} showSource={false} />
          <button
            aria-label="放大画面"
            onClick={() => {
              setActiveClueIndex(undefined);
              setCapture(undefined);
              setZoom(true);
            }}
          >
            <ExpandOutlined />
          </button>
        </div>
      )}
      {isAirport && airportInsetOpen && airportInset && (
        <aside className="airport-floating-feed" aria-label="机场双画面悬浮窗">
          <div className="airport-floating-head">
            <strong>机场双画面</strong>
            <button
              type="button"
              aria-label="收起机场悬浮窗"
              title="收起悬浮窗，不影响主画面"
              onClick={() => setAirportInsetOpen(false)}
            >
              <CompressOutlined />
            </button>
          </div>
          <div className="airport-floating-tabs" role="tablist" aria-label="机场画面来源">
            {airportFrames.map((frame) => (
              <button
                key={frame.kind}
                type="button"
                role="tab"
                aria-selected={frame.kind === airportInset.kind}
                onClick={() => setAirportInsetKind(frame.kind)}
              >
                {frame.kind === 'ground' ? '机场画面' : '无人机画面'}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="airport-floating-preview"
            aria-label={`展开${airportInset.kind === 'ground' ? '机场' : '无人机'}画面`}
            onClick={() => setSelected(airportInset.kind)}
          >
            <Preview source={airportInset} thumbnail showSource={false} />
            <span>{airportInset.kind === 'ground' ? '机场画面' : '无人机画面'}</span>
            <ExpandOutlined />
          </button>
        </aside>
      )}
      {isAirport && !airportInsetOpen && airportInset && (
        <button
          type="button"
          className="airport-floating-reopen"
          aria-label="展开机场悬浮窗"
          onClick={() => setAirportInsetOpen(true)}
        >
          <VideoCameraOutlined />
          双画面
        </button>
      )}
    </>
  ) : (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={alarm.completed ? '未留存现场画面' : '暂无现场画面'}
      aria-label={alarm.completed ? '未留存现场画面' : '暂无可用现场画面'}
    />
  );
  return (
    <aside
      className={
        'alarm-panel evidence-workspace' +
        (full ? ' workspace-full' : '') +
        (drawerMode ? ' evidence-drawer-mode' : '')
      }
      hidden={collapsed}
      id="object-workspace"
      aria-label="告警工作区"
      ref={rootRef}
      tabIndex={-1}
    >
      <div className="evidence-tools">
        <h2>{alarmLabel(alarm)}</h2>
        <div className="workspace-icon-actions">
          {!drawerMode && (
            <>
              <Tooltip
                title={
                  pinned
                    ? '取消面板固定；切换告警时自动收起'
                    : '固定面板；切换告警时保持展开并更新内容'
                }
              >
                <Button
                  type={pinned ? 'primary' : 'text'}
                  aria-pressed={pinned}
                  aria-label={pinned ? '取消固定' : '固定工作区'}
                  icon={pinned ? <PushpinFilled /> : <PushpinOutlined />}
                  onClick={onPin}
                />
              </Tooltip>
              <Tooltip title={full ? '退出全屏' : '全屏查看'}>
                <Button
                  type="text"
                  aria-label={full ? '退出全屏' : '全屏查看工作区'}
                  icon={full ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
                  onClick={() => setFull(!full)}
                />
              </Tooltip>
            </>
          )}
          <Tooltip title="关闭详情（Esc）">
            <Button
              type="text"
              aria-label="关闭告警详情"
              icon={<CloseOutlined />}
              onClick={onClose}
            />
          </Tooltip>
        </div>
      </div>
      <div className="workspace-meta">
        <span
          className={`workspace-status status-${presentation.tone}`}
          data-state={presentation.status}
        >
          <StatusIcon />
          {presentation.status}
        </span>
        <CopyValue value={alarm.id} label="告警编号" />
        <time>
          <ClockCircleOutlined />
          {eventTime(alarm)}
        </time>
      </div>
      {notice && (
        <div className="workspace-switch-notice" role="status">
          {notice}
        </div>
      )}
      {tabs}
      {content ? (
        <div className="object-body" ref={contentRef}>
          {content}
        </div>
      ) : (
        <div ref={body} className="evidence-body">
          {overview && <div className="combined-overview">{overview}</div>}
          <section
            data-section="media"
            tabIndex={-1}
            className="media-primary"
            aria-label="现场画面"
          >
            <h3 className="review-heading">
              <VideoCameraOutlined />
              现场画面
            </h3>
            {mediaSection}
          </section>
          {targetsSection}
          {afterEvidence && (
            <div className="combined-after-evidence alarm-dossier">{afterEvidence}</div>
          )}
        </div>
      )}
      <div className="object-footer">{footer}</div>
      <Modal
        zIndex={1100}
        className={activeClue ? 'evidence-preview-modal finding-viewer' : 'evidence-preview-modal'}
        title={
          activeClue ? (
            <div className="finding-title">
              <strong>{activeClue.label}</strong>
              <span>AI 置信度 {Math.round(activeClue.confidence * 100)}%</span>
            </div>
          ) : (
            (capture?.title ?? current?.title)
          )
        }
        open={zoom}
        onCancel={() => {
          setZoom(false);
          setActiveClueIndex(undefined);
        }}
        footer={null}
        width={activeClue ? 'min(1100px,94vw,calc(200dvh - 320px))' : 'min(1100px,90vw)'}
        centered
      >
        {(capture || current) && (
          <div className="frame-preview-large">
            <Preview source={(capture ?? current)!} capture={capture?.frame} />
          </div>
        )}
        {activeClue && (
          <div className="clue-detail-summary" aria-live="polite" aria-atomic="true">
            <span>
              {isAirClue(activeClue) ? <SendOutlined /> : <VideoCameraOutlined />}{' '}
              {activeClue.phase === 'retro'
                ? '回溯抓拍'
                : isAirClue(activeClue)
                  ? '无人机'
                  : '地面摄像头'}
              ，{activeClue.source}
            </span>
            <time>抓拍于 {activeClue.capturedAt ?? '时间未记录'}</time>
          </div>
        )}
        {activeClueIndex !== undefined && clues.length > 1 && (
          <div className="clue-preview-nav" aria-label="候选线索放大查看导航">
            <small>← → 切换</small>
            <Button
              type="text"
              disabled={activeClueIndex === 0}
              aria-label="上一条候选线索"
              aria-keyshortcuts="ArrowLeft"
              title="上一条（←）"
              onClick={() => openClue(activeClueIndex - 1)}
            >
              <LeftOutlined />
            </Button>
            <span>
              {activeClueIndex + 1} / {clues.length}
            </span>
            <Button
              type="text"
              disabled={activeClueIndex === clues.length - 1}
              aria-label="下一条候选线索"
              aria-keyshortcuts="ArrowRight"
              title="下一条（→）"
              onClick={() => openClue(activeClueIndex + 1)}
            >
              <RightOutlined />
            </Button>
          </div>
        )}
      </Modal>
    </aside>
  );
}
