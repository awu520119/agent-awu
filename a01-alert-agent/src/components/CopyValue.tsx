import { useState } from 'react';
import { Button, Tooltip } from 'antd';
import { CheckOutlined, CopyOutlined } from '@ant-design/icons';

export default function CopyValue({ value, label }: { value: string; label: string }) {
  const [feedback, setFeedback] = useState('');
  async function copy() {
    const trigger = document.activeElement;
    try {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
        await navigator.clipboard.writeText(value);
      } catch {
        const field = document.createElement('textarea');
        field.value = value;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.append(field);
        field.select();
        try {
          if (!document.execCommand('copy')) throw new Error('copy failed');
        } finally {
          field.remove();
          if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
        }
      }
      setFeedback('已复制');
    } catch {
      setFeedback('复制失败，请选中文本手动复制');
    }
  }
  return (
    <span className="copy-value">
      <span>{value}</span>
      <Tooltip title={`复制${label}`}>
        <Button
          type="text"
          size="small"
          aria-label={`复制${label}`}
          icon={feedback === '已复制' ? <CheckOutlined /> : <CopyOutlined />}
          onClick={copy}
        />
      </Tooltip>
      <span className="copy-feedback" role="status">
        {feedback}
      </span>
    </span>
  );
}
