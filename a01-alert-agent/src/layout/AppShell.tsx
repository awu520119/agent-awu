import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { createContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
export const AccountContext = createContext<(key: string) => void>(() => {});
import WorkspaceSettings from '../pages/WorkspaceSettings';
import { Alert, App, Button, Form, Input, Modal, Radio, Select, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import './app-shell.css';
import {
  subscribeAgentConfigs,
  defaultAgentConfig,
  getAgentConfigs,
  saveAgentConfig,
} from '../mock/agentConfig';
import {
  initialState,
  openAlarmChat,
  demoStateStorageKey,
  simulationConfigStorageKey,
} from '../mock/alertAgent';

type SimulationConfig = {
  dataScenario: 'normal' | 'multiple' | 'missing' | 'none';

  toolResult: 'success' | 'failure' | 'timeout' | 'empty';
  delay: 'instant' | 'wait';
};
const simulationStorageKey = simulationConfigStorageKey;
const defaultSimulation: SimulationConfig = {
  dataScenario: 'normal',

  toolResult: 'success',
  delay: 'instant',
};

function readSimulation(): SimulationConfig {
  try {
    return {
      ...defaultSimulation,
      ...JSON.parse(localStorage.getItem(simulationStorageKey) ?? '{}'),
    };
  } catch {
    return defaultSimulation;
  }
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { modal } = App.useApp();
  const [agentConfig, setAgentConfig] = useState(getAgentConfigs);
  useEffect(() => subscribeAgentConfigs(() => setAgentConfig(getAgentConfigs())), []);
  const [agentForm] = Form.useForm();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [agentsOpen, setAgentsOpen] = useState(false);
  const [revision, remount] = useState(0);
  function resetDemo(practice: boolean, example?: string) {
    modal.confirm({
      title: example
        ? '重置并打开示例告警？'
        : practice
          ? '重新开始完整演练？'
          : '恢复全部示例数据？',
      content:
        '将清除本地对话、任务进度、核验与处置记录，并恢复默认模拟设置。保留账号偏好和 Agent 配置。',
      okText: '确认重置',
      cancelText: '取消',
      onOk: () => {
        const seed = initialState();
        if (practice) {
          seed.alarms['AL-002'] = { ...seed.alarms['AL-002'], taskId: undefined, analysis: 'idle' };
        }
        localStorage.setItem(
          demoStateStorageKey,
          JSON.stringify(practice || example ? openAlarmChat(seed, example ?? 'AL-001') : seed),
        );
        localStorage.removeItem('a01-paused-task-ids');
        localStorage.setItem(simulationStorageKey, JSON.stringify(defaultSimulation));
        setSimulation(defaultSimulation);
        setSimulationOpen(false);
        navigate('/agent');
        remount((v) => v + 1);
      },
    });
  }
  const [simulationOpen, setSimulationOpen] = useState(false);
  const [simulation, setSimulation] = useState<SimulationConfig>(readSimulation);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const review = new URLSearchParams(location.search).get('review');
    if (review === 'simulation') setSimulationOpen(true);
    if (review === 'settings') setSettingsOpen(true);
  }, [location.search]);
  useEffect(() => {
    if (new URLSearchParams(location.search).get('panel') === 'config') {
      setAgentsOpen(true);
      navigate('/agent', { replace: true });
    }
  }, [location.search, navigate]);
  return (
    <div className="app-shell">
      <AccountContext.Provider
        key={revision}
        value={(key) => {
          if (key === 'settings') setSettingsOpen(true);
          if (key === 'agents') setAgentsOpen(true);
          if (key === 'simulation') {
            setSimulation(readSimulation());
            setSimulationOpen(true);
          }
        }}
      >
        {children}
      </AccountContext.Provider>
      {settingsOpen && <WorkspaceSettings onClose={() => setSettingsOpen(false)} />}
      <Modal
        title="Agent 配置"
        open={agentsOpen}
        okText="保存并应用"
        cancelText="取消"
        onCancel={() => setAgentsOpen(false)}
        onOk={() => {
          agentForm.validateFields().then((values) => {
            setAgentConfig(values);
            saveAgentConfig(values);
            setAgentsOpen(false);
          });
        }}
        width={640}
        destroyOnHidden
        afterOpenChange={(open) => open && agentForm.setFieldsValue(agentConfig)}
      >
        <div className="agent-role-guidance">
          <div>
            <strong>角色说明</strong>
            <span>定义 Agent 的职责边界与工作方式</span>
          </div>
          <Button
            className="restore-agent-button"
            icon={<ReloadOutlined />}
            onClick={() => {
              modal.confirm({
                title: '恢复默认角色说明？',
                content: '当前自定义名称和角色说明将被默认配置替换。',
                okText: '恢复默认',
                cancelText: '继续编辑',
                onOk: () => {
                  setAgentConfig(defaultAgentConfig);
                  agentForm.setFieldsValue(defaultAgentConfig);
                  saveAgentConfig(defaultAgentConfig);
                },
              });
            }}
          >
            恢复默认
          </Button>
        </div>
        <Form form={agentForm} layout="vertical" initialValues={agentConfig}>
          <Form.Item
            name="name"
            label="Agent 名称"
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input maxLength={40} />
          </Form.Item>
          <Form.Item
            name="duty"
            label={null}
            rules={[{ required: true, message: '请输入角色说明' }]}
          >
            <Input.TextArea
              rows={5}
              maxLength={4000}
              showCount
              placeholder="说明 Agent 的角色、目标、工作重点和回答风格"
            />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="模拟设置"
        open={simulationOpen}
        okText="保存设置"
        cancelText="取消"
        onCancel={() => setSimulationOpen(false)}
        onOk={() => {
          localStorage.setItem(simulationStorageKey, JSON.stringify(simulation));
          window.dispatchEvent(new Event('simulation-config-change'));
          setSimulationOpen(false);
        }}
        width={560}
      >
        <Alert
          type="info"
          message="完整演练　体育馆东门"
          description={
            <>
              <p>
                按默认半径启动实时分析，在候选线索中刷新分析结果，指派无人机并查询到场进度，提交人工核验，最后结束告警并查看
                3 路算力释放。
              </p>
              <Space wrap>
                <Button type="primary" onClick={() => resetDemo(true)}>
                  重置并开始演练
                </Button>
                <Button onClick={() => resetDemo(false)}>恢复全部示例数据</Button>
              </Space>
            </>
          }
        />
        <p>完整演练使用独立任务。恢复全部示例后，同区域告警可共享分析任务。</p>
        <div className="demo-presets">
          <strong>从指定场景重新开始</strong>
          <Space wrap>
            {[
              ['AL-002', '分析中'],
              ['AL-004', '已暂停'],
              ['AL-005', '已结束'],
            ].map(([id, label]) => (
              <Button key={id} onClick={() => resetDemo(false, id)}>
                {label}
              </Button>
            ))}
          </Space>
        </div>
        <h4>模拟参数</h4>
        <p>保存后对后续操作生效，仅影响本地数据。</p>
        <Form layout="vertical">
          <Form.Item label="数据场景">
            <Select
              value={simulation.dataScenario}
              onChange={(value) => setSimulation((prev) => ({ ...prev, dataScenario: value }))}
              options={[
                { value: 'normal', label: '正常数据' },
                { value: 'multiple', label: '多条匹配' },
                { value: 'missing', label: '数据缺失' },
                { value: 'none', label: '无匹配结果' },
              ]}
            />
          </Form.Item>
          <Form.Item label="工具回执">
            <Select
              value={simulation.toolResult}
              onChange={(value) => setSimulation((prev) => ({ ...prev, toolResult: value }))}
              options={[
                { value: 'success', label: '成功' },
                { value: 'failure', label: '失败' },
                { value: 'timeout', label: '超时' },
                { value: 'empty', label: '无结果' },
              ]}
            />
          </Form.Item>
          <Form.Item label="每路摄像头释放耗时">
            <Radio.Group
              value={simulation.delay}
              onChange={(event) =>
                setSimulation((prev) => ({ ...prev, delay: event.target.value }))
              }
            >
              <Radio value="instant">2 秒</Radio>
              <Radio value="wait">5 秒</Radio>
            </Radio.Group>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
