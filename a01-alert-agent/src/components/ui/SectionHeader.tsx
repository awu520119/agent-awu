import type { ReactNode } from 'react';

export default function SectionHeader({
  title,
  icon,
  description,
  action,
  className = '',
}: {
  title: ReactNode;
  icon?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`section-header ${className}`}>
      <div className="section-header-main">
        {icon && (
          <span className="section-header-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <strong>{title}</strong>
        {description && <span className="section-header-description">{description}</span>}
      </div>
      {action && <div className="section-header-action">{action}</div>}
    </div>
  );
}
