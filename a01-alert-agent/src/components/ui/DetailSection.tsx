import type { ReactNode } from 'react';

export default function DetailSection({
  summary,
  children,
  open = false,
  className = '',
  id,
}: {
  summary: ReactNode;
  children: ReactNode;
  open?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <details open={open} id={id} className={`detail-section ${className}`}>
      <summary>{summary}</summary>
      <div className="detail-section-content">{children}</div>
    </details>
  );
}
