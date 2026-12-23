// 由 sync_project.py 自动生成；不要手改。
window.NAV_DATA = {
  "projectName": "反无Agent原型查看器",
  "lastSyncAt": "2026-12-23 11:10:01",
  "tree": [
    {
      "id": "dialogue",
      "title": "对话",
      "order": 0,
      "children": [
        {
          "id": "a01-alert-agent--workbench",
          "title": "对话首页",
          "order": 0,
          "templateType": "screen",
          "routeHash": "#/agent",
          "ready": {
            "selector": ".agent-workbench"
          },
          "htmlPath": ".published/a01-alert-agent/pages/workbench.html",
          "mdPath": ".published/a01-alert-agent/desc/prd/对话首页PRD-20261220.md",
          "children": []
        },
        {
          "id": "a01-alert-agent--processing",
          "title": "告警处理",
          "order": 1,
          "templateType": "screen",
          "routeHash": "#/agent",
          "ready": {
            "selector": ".agent-workbench"
          },
          "htmlPath": ".published/a01-alert-agent/pages/processing.html",
          "mdPath": ".published/a01-alert-agent/desc/prd/告警处理PRD-20261220.md",
          "children": []
        },
        {
          "id": "a01-alert-agent--tasks",
          "title": "任务管理",
          "order": 2,
          "templateType": "screen",
          "routeHash": "#/agent?review=tasks",
          "ready": {
            "selector": ".task-center"
          },
          "htmlPath": ".published/a01-alert-agent/pages/tasks.html",
          "mdPath": ".published/a01-alert-agent/desc/prd/任务管理PRD-20261220.md",
          "children": []
        }
      ]
    },
    {
      "id": "alarm",
      "title": "告警",
      "order": 1,
      "children": [
        {
          "id": "a01-alert-agent--alerts",
          "title": "告警列表",
          "order": 0,
          "templateType": "screen",
          "routeHash": "#/events",
          "ready": {
            "selector": ".structural-shell"
          },
          "htmlPath": ".published/a01-alert-agent/pages/alerts.html",
          "mdPath": ".published/a01-alert-agent/desc/prd/告警列表PRD-20261220.md",
          "children": []
        },
        {
          "id": "a01-alert-agent--details",
          "title": "告警详情",
          "order": 1,
          "templateType": "screen",
          "routeHash": "#/agent",
          "ready": {
            "selector": ".evidence-workspace"
          },
          "htmlPath": ".published/a01-alert-agent/pages/details.html",
          "mdPath": ".published/a01-alert-agent/desc/prd/告警详情PRD-20261220.md",
          "children": []
        }
      ]
    },
    {
      "id": "preferences",
      "title": "设置",
      "order": 2,
      "children": [
        {
          "id": "agent-settings",
          "title": "Agent配置",
          "htmlPath": "pages/agent-settings.html",
          "mdPath": "desc/Agent配置PRD-20261220.md",
          "order": 0,
          "children": []
        },
        {
          "id": "appearance",
          "title": "外观设置",
          "htmlPath": "pages/appearance.html",
          "mdPath": "desc/外观设置PRD-20261220.md",
          "order": 1,
          "children": []
        }
      ]
    }
  ]
};
