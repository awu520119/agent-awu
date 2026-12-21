import { AppstoreOutlined, SettingOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { Dropdown } from 'antd';
import { useState, useContext } from 'react';
import { AccountContext } from './AppShell';
import './global-nav.css';
export default function AccountMenu() {
  const open = useContext(AccountContext);
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <Dropdown
      trigger={['click']}
      open={accountOpen}
      onOpenChange={setAccountOpen}
      menu={{
        items: [
          { key: 'agents', label: 'Agent 配置', icon: <AppstoreOutlined /> },
          { key: 'simulation', label: '模拟设置', icon: <UnorderedListOutlined /> },
          { key: 'settings', label: '设置', icon: <SettingOutlined /> },
        ],
        onClick: ({ key }) => open(key),
      }}
    >
      <button
        className={`global-nav-user${accountOpen ? ' open' : ''}`}
        aria-label="打开账号菜单"
        aria-haspopup="menu"
        aria-expanded={accountOpen}
        title="admin"
      >
        <span className="global-nav-avatar">A</span>
        <span className="global-nav-identity">admin</span>
      </button>
    </Dropdown>
  );
}
