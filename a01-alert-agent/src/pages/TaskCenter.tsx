import { Button, DatePicker, Input, Select, Table } from 'antd';
import { DownOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { useState, useSyncExternalStore } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import DesignDrawer from '../components/ui/DesignDrawer';
import StatusTag from '../components/ui/StatusTag';
import { type WorkTask, type TaskAction, type ChannelStatus } from '../mock/tasks';
import './task-center.css';

const retryStatuses = new Map<string, ChannelStatus>();
const retryListeners = new Set<() => void>();
let retryVersion = 0;
const subscribeRetry = (listener: () => void) => {
  retryListeners.add(listener);
  return () => retryListeners.delete(listener);
};
const notifyRetry = () => {
  retryVersion += 1;
  retryListeners.forEach((listener) => listener());
};

function TaskProgressCell({ task }: { task: WorkTask }) {
  useSyncExternalStore(subscribeRetry, () => retryVersion);
  const channels = task.channelStates?.map((channel) => ({
    ...channel,
    priority: channel.status === '异常',
    status:
      channel.status === '异常'
        ? (retryStatuses.get(task.id + ':' + channel.name) ?? channel.status)
        : channel.status,
  }));
  const flight = task.kind === '无人机飞行';
  // Keep a retried channel in place while its status changes.
  channels?.sort((a, b) => Number(b.priority) - Number(a.priority));
  const retryChannel = (name: string) => {
    const key = `${task.id}:${name}`;
    retryStatuses.set(key, '重试中');
    notifyRetry();
    window.setTimeout(() => {
      if (retryStatuses.get(key) !== '重试中') return;
      retryStatuses.set(key, '解析中');
      notifyRetry();
    }, 1500);
  };
  return (
    <div className="task-compact-progress">
      <div className="linked-meta">
        {flight ? '飞行记录' : task.id}，{task.resource}
      </div>
      {task.kind === '回溯任务' && <p>{task.summary}</p>}
      <div className="task-progress-popover">
        {channels ? (
          channels.map((channel) => {
            const status = channel.status;
            return (
              <div
                className="task-channel-detail"
                data-priority={channel.priority}
                data-status={status}
                key={channel.name}
              >
                <span>{channel.name}</span>
                <StatusTag className="channel-state" role="status" value={status}>
                  {status}
                </StatusTag>
                {status === '异常' && (
                  <Button
                    size="small"
                    aria-label={'重试 ' + channel.name}
                    icon={<ReloadOutlined />}
                    onClick={() => retryChannel(channel.name)}
                  >
                    重试
                  </Button>
                )}
                {status === '异常' && channel.reason && <small>{channel.reason}</small>}
              </div>
            );
          })
        ) : !flight ? (
          <p>{task.summary}</p>
        ) : (
          <>
            <ol className="flight-event-timeline" reversed start={task.logs.length || 1}>
              {task.logs.length ? (
                task.logs.map((log, index) => (
                  <li key={`${log.at}-${index}`}>
                    <time>{log.at}</time>
                    <p>{log.text}</p>
                  </li>
                ))
              ) : (
                <li>
                  <time>{task.startedAt ?? '时间未记录'}</time>
                  <p>创建飞行任务</p>
                </li>
              )}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}

export default function TaskCenter({
  tasks,
  onClose,
}: {
  tasks: WorkTask[];
  onClose: () => void;
  onOpen: (id: string) => void;
  onChat: (id: string) => void;
  onAction: (task: WorkTask, action: TaskAction, done: () => void) => void;
}) {
  const kinds = ['实时算法分析', '回溯任务', '无人机飞行'];
  const [kind, setKind] = useState<string>();
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const core = tasks.filter((t) => kinds.includes(t.kind));
  const visible = core.filter((task) => {
    const start = task.startedAt && dayjs(task.startedAt);
    return (
      (!kind || kind === task.kind) &&
      task.title
        .replace(/\s/g, '')
        .toLowerCase()
        .includes(query.replace(/\s/g, '').toLowerCase()) &&
      (!range ||
        (start &&
          start.valueOf() >= range[0].startOf('minute').valueOf() &&
          start.valueOf() <= range[1].endOf('minute').valueOf()))
    );
  });
  const toggle = (id: string) =>
    setExpanded((ids) => (ids.includes(id) ? ids.filter((key) => key !== id) : [...ids, id]));
  const reset = () => {
    setQuery('');
    setKind(undefined);
    setRange(null);
    setExpanded([]);
  };
  return (
    <DesignDrawer
      open
      title="任务管理"
      onClose={onClose}
      closable={(window as Window & { __VIEWER_PAGE__?: string }).__VIEWER_PAGE__ !== 'tasks'}
      keyboard={(window as Window & { __VIEWER_PAGE__?: string }).__VIEWER_PAGE__ !== 'tasks'}
      maskClosable={(window as Window & { __VIEWER_PAGE__?: string }).__VIEWER_PAGE__ !== 'tasks'}
      className="task-center-drawer"
    >
      <div className="task-center">
        <div className="task-center-toolbar">
          <Input
            prefix={<SearchOutlined aria-hidden />}
            aria-label="任务名称"
            placeholder="搜索任务名称"
            allowClear
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Select
            aria-label="任务类型"
            allowClear
            placeholder="任务类型"
            value={kind}
            onChange={setKind}
            options={kinds.map((value) => ({ value }))}
          />
          <DatePicker.RangePicker
            aria-label="任务时间"
            placeholder={['任务开始时间', '任务结束时间']}
            showTime={{ format: 'HH:mm' }}
            format="YYYY-MM-DD HH:mm"
            value={range}
            onChange={(v) => setRange(v?.[0] && v[1] ? [v[0], v[1]] : null)}
          />
          <Button
            type="link"
            disabled={!query && !kind && !range && !expanded.length}
            onClick={reset}
          >
            重置
          </Button>
        </div>
        <TaskList
          tasks={visible}
          expanded={expanded}
          toggle={toggle}
          emptyText={core.length ? '没有符合条件的任务' : '暂无任务'}
        />
      </div>
    </DesignDrawer>
  );
}
export function TaskList({
  tasks,
  expanded,
  toggle,
  emptyText,
  release,
}: {
  tasks: WorkTask[];
  expanded: string[];
  toggle: (id: string) => void;
  emptyText: string;
  release?: React.ReactNode;
}) {
  useSyncExternalStore(subscribeRetry, () => retryVersion);
  return (
    <Table<WorkTask>
      className="job-table"
      rowKey="id"
      dataSource={tasks}
      pagination={false}
      scroll={{ x: 690 }}
      rowClassName={(task) => (expanded.includes(task.id) ? 'job-open' : '')}
      locale={{ emptyText }}
      expandable={{
        showExpandColumn: false,
        expandedRowKeys: expanded,
        expandedRowClassName: () => 'job-expanded-row',
        expandedRowRender: (task) =>
          task.kind === '资源释放' && release ? release : <TaskProgressCell task={task} />,
      }}
      columns={[
        {
          title: '任务名称',
          width: 196,
          render: (_, task) => {
            const open = expanded.includes(task.id);
            return (
              <button
                className="job-toggle"
                aria-expanded={open}
                onClick={(event) => {
                  event.stopPropagation();
                  toggle(task.id);
                }}
              >
                <DownOutlined rotate={open ? 0 : -90} />
                {task.title}
              </button>
            );
          },
        },
        { title: '任务类型', dataIndex: 'kind', width: 132 },
        {
          title: '任务时间',
          width: 190,
          className: 'job-time',
          sorter: (a, b) => dayjs(a.startedAt).valueOf() - dayjs(b.startedAt).valueOf(),
          render: (_, task) =>
            task.startedAt ? dayjs(task.startedAt).format('YYYY-MM-DD HH:mm:ss') : '未记录',
        },
        {
          title: '当前进度',
          fixed: 'right',
          width: 172,
          render: (_, task) => {
            const errors = task.channelStates?.filter(
              (c) => c.status === '异常' && !retryStatuses.has(task.id + ':' + c.name),
            ).length;
            const flight = task.kind === '无人机飞行';
            const label =
              task.kind === '资源释放'
                ? task.summary
                : flight && task.status === '运行中'
                  ? task.summary
                  : task.status;
            return (
              <StatusTag
                className="job-progress"
                role="status"
                value={errors ? '异常' : task.status}
                data-state={errors ? '异常' : task.status}
              >
                {label}
                {errors
                  ? '，' + errors + ' 路异常'
                  : flight && task.status === '运行中' && task.percent !== undefined
                    ? '，' + task.percent + '%'
                    : ''}
              </StatusTag>
            );
          },
        },
      ]}
    />
  );
}
