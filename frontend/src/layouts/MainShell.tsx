import {
  BarChartOutlined,
  DatabaseOutlined,
  LogoutOutlined,
  ShoppingOutlined,
  TableOutlined,
} from '@ant-design/icons';
import { Avatar, Button, Layout, Menu, Space, Tag, Typography } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../store/auth';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/dashboard', icon: <BarChartOutlined />, label: '经营看板' },
  { key: '/products', icon: <ShoppingOutlined />, label: '商品台账' },
  { key: '/orders', icon: <TableOutlined />, label: '订单流转' },
  { key: '/imports', icon: <DatabaseOutlined />, label: '数据接入' },
];

const roleTextMap: Record<string, string> = {
  admin: '管理员',
  analyst: '分析师',
  operator: '运营岗',
};

export function MainShell() {
  const nav = useNavigate();
  const where = useLocation();
  const { user, signOut } = useAuth();

  return (
    <Layout className="frame-root">
      <Sider breakpoint="lg" collapsedWidth={78} width={236} className="nav-sider">
        <div className="brand-box">
          <span className="brand-dot" />
          <Typography.Title level={4} className="brand-name">
            电商数据中台
          </Typography.Title>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[where.pathname]}
          items={menuItems}
          onClick={({ key }) => nav(key)}
          className="side-menu"
        />
      </Sider>
      <Layout>
        <Header className="top-header">
          <Space size={16}>
            <Avatar className="user-avatar">{user?.full_name?.slice(0, 1) || '数'}</Avatar>
            <div>
              <div className="head-name">{user?.full_name}</div>
              <Space size={8}>
                <Tag color="cyan">{roleTextMap[user?.role || 'operator']}</Tag>
                {user?.store_code && user.store_code !== 'ALL' ? <Tag>{user.store_code}</Tag> : null}
              </Space>
            </div>
          </Space>
          <Button type="default" icon={<LogoutOutlined />} onClick={signOut}>
            退出登录
          </Button>
        </Header>
        <Content className="page-shell">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

