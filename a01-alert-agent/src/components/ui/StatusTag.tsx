import { Tag } from 'antd';
import type { TagProps } from 'antd';
import type { ReactNode } from 'react';

export type StatusTone = 'default' | 'processing' | 'success' | 'warning' | 'error';

const statusTone = (value: string): StatusTone => {
  if (/异常|失败|错误/.test(value)) return 'error';
  if (/运行中|处理中|解析中|重试中|停止中/.test(value)) return 'processing';
  if (/完成|结束|成功|已释放/.test(value)) return 'success';
  if (/待处理|待确认|等待|暂停/.test(value)) return 'warning';
  return 'default';
};

export default function StatusTag({
  children,
  value,
  tone,
  className = '',
  bordered = false,
  role,
  'data-state': dataState,
}: {
  children: ReactNode;
  value?: string;
  tone?: StatusTone;
  className?: string;
  bordered?: TagProps['bordered'];
  role?: string;
  'data-state'?: string;
}) {
  const color = tone ?? (value ? statusTone(value) : 'default');
  return (
    <Tag
      color={color}
      variant={bordered ? 'outlined' : 'filled'}
      className={`status-tag ${className}`}
      role={role}
      data-state={dataState}
      data-tone={color}
      style={{
        color: {
          default: '#343a40',
          processing: '#244594',
          success: '#145c40',
          warning: '#754000',
          error: '#992626',
        }[color],
        background: {
          default: '#f1f3f5',
          processing: '#edf2ff',
          success: '#eaf7f0',
          warning: '#fff4e1',
          error: '#fff1f0',
        }[color],
      }}
    >
      {children}
    </Tag>
  );
}
