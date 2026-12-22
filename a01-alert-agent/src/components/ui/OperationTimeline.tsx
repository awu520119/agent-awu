import { Timeline } from 'antd';
import type { KeyboardEvent, ReactNode } from 'react';
import { useRef } from 'react';

export type OperationTimelineEntry = {
  key: string;
  icon: ReactNode;
  title: ReactNode;
  result?: ReactNode;
  actor?: ReactNode;
  at?: ReactNode;
  detail?: ReactNode;
};

export default function OperationTimeline({
  entries,
  selectedKey,
  onSelect,
}: {
  entries: OperationTimelineEntry[];
  selectedKey?: string;
  onSelect: (key: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const selectedIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.key === selectedKey),
  );
  const move = (offset: number) => {
    const index = selectedIndex + offset;
    const entry = entries[index];
    if (!entry) return;
    onSelect(entry.key);
    const button = root.current?.querySelectorAll('button')[index];
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: 'nearest' });
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !['ArrowLeft', 'ArrowRight'].includes(event.key)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  };
  return (
    <div ref={root} onKeyDown={handleKeyDown}>
      <Timeline
        className="activity-list"
        items={entries.map((entry, index) => ({
          icon: entry.icon,
          content: (
            <div className="timeline-event">
              <button
                className="record-item"
                aria-current={selectedIndex === index ? 'step' : undefined}
                tabIndex={selectedIndex === index ? 0 : -1}
                onClick={() => onSelect(entry.key)}
              >
                <span className="record-heading">
                  <span className="record-action">
                    <strong>{entry.title}</strong>
                    {entry.result && <span className="record-outcome">{entry.result}</span>}
                  </span>
                  <span className="record-meta">
                    {entry.actor && <span className="record-actor">操作人：{entry.actor}</span>}
                    <time>时间：{entry.at ?? '未记录'}</time>
                  </span>
                </span>
                {entry.detail && <span className="record-result">{entry.detail}</span>}
              </button>
            </div>
          ),
        }))}
      />
    </div>
  );
}
