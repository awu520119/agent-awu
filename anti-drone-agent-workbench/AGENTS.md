# Agent 工作台原型约定

使用 React、TypeScript、Vite、Hash 路由和本地数据。沿用 `design/system.json` 的语义颜色、布局和控件参数。业务数据在 `src/mock/`，页面在 `src/pages/`，共享组件在 `src/components/`。

新建或改名页面时同步 `prototype-pages.json`、`src/pages/registry.tsx`、`docs/` 和 `ui-checks.json`。每个页面登记唯一的 Hash、对应说明和可验证的就绪元素。会话首页从空白输入开始，业务上下文按需展开。维护发送、确认、取消、结果和失败等适用状态。

交付前运行 `npm run format:check` 和 `npm run export:html`，再验收 `dist/agent-share.html` 的桌面与窄屏操作。发布仅接收已配置的目标，源项目维护业务，查看器维护目录和说明的展示。
