import { Button, Popover, Progress, Table, Tag } from 'antd';
import { ReloadOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { useSyncExternalStore } from 'react';
import DesignDrawer from '../components/ui/DesignDrawer';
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

export function TaskProgressCell({ task, compact = false }: { task: WorkTask; compact?: boolean }) {
  useSyncExternalStore(subscribeRetry, () => retryVersion);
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
      <div className="task-progress-main">
        {!compact && (
          <Progress
            percent={task.percent ?? 0}
            status={
              task.status === '执行失败' ? 'exception' : task.percent === 100 ? 'success' : 'normal'
            }
            showInfo={task.percent !== undefined}
          />
        )}
        <span>
          {task.kind === '无人机飞行'
            ? task.summary
            : task.status === '运行中'
              ? '分析中'
              : task.status}
        </span>
      </div>
      <Popover
        trigger={['hover', 'focus', 'click']}
        placement="bottomRight"
        title={task.kind === '实时算法分析' ? '摄像头分析进度' : '无人机飞行进度'}
        content={
          <div className="task-progress-popover">
            {task.channelStates ? (
              task.channelStates.map((channel) => {
                const status = retryStatuses.get(`${task.id}:${channel.name}`) ?? channel.status;
                return (
                  <div className="task-channel-detail" key={channel.name}>
                    <span>{channel.name}</span>
                    <Tag
                      color={
                        status === '异常'
                          ? 'error'
                          : status === '解析中' || status === '重试中'
                            ? 'processing'
                            : status === '已结束'
                              ? 'success'
                              : 'default'
                      }
                    >
                      {status}
                    </Tag>
                    {status === '异常' && (
                      <Button
                        size="small"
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
            ) : (
              <>
                <p>{task.summary}</p>
                <ol>
                  <li>指令下发</li>
                  <li>准备起飞</li>
                  <li>飞往目标点</li>
                  <li>到达目标点</li>
                  <li>任务结束回执</li>
                </ol>
                <small>到达目标点与返航、降落分别按设备回执确认。失败、取消、超时单独提示。</small>
              </>
            )}
          </div>
        }
      >
        <Button
          type="text"
          className="task-progress-detail"
          aria-label={task.kind === '实时算法分析' ? '查看摄像头分析进度' : '查看无人机飞行进度'}
          icon={<UnorderedListOutlined />}
        />
      </Popover>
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
  const core = tasks.filter((task) => ['实时算法分析', '无人机飞行'].includes(task.kind));
  return (
    <DesignDrawer open title="任务管理" onClose={onClose} className="task-center-drawer">
      <div className="task-center">
        <Table<WorkTask>
          rowKey="id"
          className="job-table"
          dataSource={core}
          pagination={false}
          scroll={{ x: 680 }}
          locale={{ emptyText: '暂无任务' }}
          columns={[
            { title: '任务类型', dataIndex: 'kind', width: 130 },
            { title: '任务名称', dataIndex: 'title', width: 150 },
            { title: '任务时间', dataIndex: 'startedAt', width: 170 },
            {
              title: '当前进度',
              key: 'progress',
              width: 230,
              render: (_, task) => <TaskProgressCell task={task} />,
            },
          ]}
        />
      </div>
    </DesignDrawer>
  );
}
