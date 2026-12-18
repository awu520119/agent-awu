import { CloseOutlined } from '@ant-design/icons';
import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

export function Sheet({
  side,
  title,
  onClose,
  children,
}: {
  side: 'left' | 'right';
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`sheet sheet-${side}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet-body">
        <header className="pane-header">
          <h2 id={titleId}>{title}</h2>
          <button className="icon-button" aria-label="关闭面板" onClick={onClose}>
            <CloseOutlined aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
