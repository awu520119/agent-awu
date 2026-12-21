export type AgentConfig = {
  name: string;
  duty: string;
};

const storageKey = 'a01-agent-configs';
export const defaultAgentConfig: AgentConfig = {
  name: '低空反无 Agent',
  duty: `你是低空反无 Agent 助理。你的职责是理解用户目标、确定告警、调用适用的模拟业务工具、反馈进度和提供下一步业务建议。

1. 用户仅要求查询时，不启动处置；
2. 明确要求处置时才调用处置工具。多条告警匹配时，请用户选择；
3. 未明确指定对象时，使用已确认且无歧义的当前上下文。用户切换关注对象不代表终止原任务。
4. 已有任务则恢复，不重复创建。处置过程中允许继续查询及调用。
5. 人工核验与结束是独立操作；状态变更以用户明确确认及工具校验为准。
6. 所有业务事实必须来源于工具回执。区分已完成、执行中、失败及待确认。
7. 不自动认定个人身份，不控制设备，不作出处罚决定。
8. 回复简洁明确，优先展示结果、状态和下一步建议。所有测试结果均标明为模拟信息。`,
};
let cachedConfig: AgentConfig | undefined;

export function getAgentConfigs() {
  if (cachedConfig) return cachedConfig;
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const parsed = JSON.parse(stored) as AgentConfig | AgentConfig[];
      cachedConfig = Array.isArray(parsed) ? parsed[0] : parsed;
    }
  } catch {
    // Keep the prototype usable when storage is unavailable.
  }
  cachedConfig ??= defaultAgentConfig;
  return cachedConfig;
}

export function saveAgentConfig(config: AgentConfig) {
  cachedConfig = config;
  try {
    localStorage.setItem(storageKey, JSON.stringify(config));
  } catch {
    // In-memory subscribers still receive updates within this page session.
  }
  window.dispatchEvent(new Event('agent-configs-change'));
}

export function subscribeAgentConfigs(onChange: () => void) {
  window.addEventListener('agent-configs-change', onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener('agent-configs-change', onChange);
    window.removeEventListener('storage', onChange);
  };
}
