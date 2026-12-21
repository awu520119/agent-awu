import { useState } from 'react';
import { CheckOutlined } from '@ant-design/icons';
import { Button, Input, Modal } from 'antd';
import { accentChoices, normalizeAccent, useAccent } from '../design/accent';
import './workspace-settings.css';

export default function WorkspaceSettings({ onClose }: { onClose: () => void }) {
  const { accent, setAccent } = useAccent();
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState(false);

  function apply(color: string) {
    setAccent(color);
    setDraft(undefined);
    setError(false);
  }

  return (
    <Modal title="设置" open onCancel={onClose} footer={null} width={480} centered>
      <section className="accent-settings" aria-labelledby="accent-settings-title">
        <h3 id="accent-settings-title">主题色</h3>
        <div className="accent-choices" aria-label="预设主题色">
          {accentChoices.map(({ value, name }) => (
            <button
              key={value}
              type="button"
              className="accent-choice"
              aria-label={`${name}主题色`}
              aria-pressed={value === accent}
              onClick={() => apply(value)}
            >
              <span className="accent-swatch" style={{ backgroundColor: value }}>
                {value === accent && <CheckOutlined />}
              </span>
              <span>{name}</span>
            </button>
          ))}
        </div>
        <form
          className="accent-custom"
          onSubmit={(event) => {
            event.preventDefault();
            const value = normalizeAccent(draft ?? accent);
            if (value) apply(value);
            else setError(true);
          }}
        >
          <label htmlFor="accent-hex">自定义颜色</label>
          <input
            type="color"
            aria-label="主题色取色器"
            value={accent}
            onChange={(event) => apply(event.currentTarget.value)}
          />
          <Input
            id="accent-hex"
            className="accent-hex"
            value={draft ?? accent}
            maxLength={7}
            status={error ? 'error' : undefined}
            aria-invalid={error}
            aria-describedby={error ? 'accent-error' : undefined}
            onChange={(event) => {
              setDraft(event.target.value);
              setError(false);
            }}
          />
          <Button type="primary" htmlType="submit" aria-label="应用主题色">
            应用
          </Button>
          {error && (
            <small id="accent-error" role="alert">
              请输入六位十六进制颜色，例如 #2563EB。
            </small>
          )}
        </form>
      </section>
    </Modal>
  );
}
