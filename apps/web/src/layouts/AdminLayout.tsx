import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, Grid, Layout, Menu, Space, Tag } from 'antd';
import type { MenuProps } from 'antd';
import {
  AppstoreOutlined,
  BankOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CoffeeOutlined,
  DashboardOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  GiftOutlined,
  GlobalOutlined,
  HomeOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SafetyOutlined,
  ScheduleOutlined,
  StarOutlined,
  TagsOutlined,
  TeamOutlined,
  UserOutlined,
  ShopOutlined,
  ApartmentOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/store/auth';
import { HOTEL, ROLE_LABEL } from '@/lib/constants';
import { UserMenu, useMe } from './PublicLayout';

type Item = Required<MenuProps>['items'][number] & { adminOnly?: boolean };

const MENU: { group: string; items: { key: string; icon: JSX.Element; label: string; adminOnly?: boolean }[] }[] = [
  {
    group: 'Lễ tân',
    items: [
      { key: '/admin', icon: <DashboardOutlined />, label: 'Tổng quan' },
      { key: '/admin/room-map', icon: <AppstoreOutlined />, label: 'Sơ đồ phòng' },
      { key: '/admin/bookings', icon: <CalendarOutlined />, label: 'Đặt phòng' },
      { key: '/admin/bills', icon: <FileTextOutlined />, label: 'Hoá đơn' },
      { key: '/admin/booking-services', icon: <CoffeeOutlined />, label: 'Dịch vụ phòng' },
      { key: '/admin/customers', icon: <UserOutlined />, label: 'Khách hàng' },
    ],
  },
  {
    group: 'Nhân sự',
    items: [
      { key: '/admin/shiftings', icon: <ScheduleOutlined />, label: 'Lịch phân ca' },
      { key: '/admin/shifts', icon: <ClockCircleOutlined />, label: 'Ca làm việc' },
      { key: '/admin/accounts', icon: <TeamOutlined />, label: 'Tài khoản', adminOnly: true },
      { key: '/admin/roles', icon: <SafetyOutlined />, label: 'Vai trò', adminOnly: true },
    ],
  },
  {
    group: 'Danh mục',
    items: [
      { key: '/admin/rooms', icon: <HomeOutlined />, label: 'Phòng', adminOnly: true },
      { key: '/admin/room-types', icon: <ApartmentOutlined />, label: 'Loại phòng', adminOnly: true },
      { key: '/admin/room-statuses', icon: <TagsOutlined />, label: 'Trạng thái phòng', adminOnly: true },
      { key: '/admin/services', icon: <ShopOutlined />, label: 'Dịch vụ', adminOnly: true },
      { key: '/admin/service-categories', icon: <BankOutlined />, label: 'Nhóm dịch vụ', adminOnly: true },
      { key: '/admin/promotions', icon: <GiftOutlined />, label: 'Khuyến mãi', adminOnly: true },
      { key: '/admin/room-promotions', icon: <TagsOutlined />, label: 'KM theo loại phòng', adminOnly: true },
      { key: '/admin/reviews', icon: <StarOutlined />, label: 'Đánh giá', adminOnly: true },
      { key: '/admin/locations', icon: <EnvironmentOutlined />, label: 'Địa điểm lân cận', adminOnly: true },
    ],
  },
];

export default function AdminLayout() {
  useMe();
  const { role } = useAuth();
  const screens = Grid.useBreakpoint();
  const [collapsed, setCollapsed] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const isAdmin = role === 'ADMIN';

  const items: Item[] = MENU.map((g) => ({
    type: 'group' as const,
    key: g.group,
    label: g.group,
    children: g.items.filter((i) => isAdmin || !i.adminOnly).map(({ key, icon, label }) => ({ key, icon, label })),
  })).filter((g) => g.children.length > 0);

  const selected =
    MENU.flatMap((g) => g.items)
      .map((i) => i.key)
      .filter((k) => k === '/admin' ? loc.pathname === '/admin' : loc.pathname.startsWith(k))
      .sort((a, b) => b.length - a.length)[0] || '/admin';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        collapsedWidth={screens.md ? 80 : 0}
        trigger={null}
        width={240}
        style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'auto' }}
      >
        <Link to="/admin" className="admin-logo">
          <span className="brand-logo">G</span>
          {!collapsed && <span>{HOTEL.name}</span>}
        </Link>
        <Menu
          theme="dark"
          mode="inline"
          style={{ background: 'transparent' }}
          selectedKeys={[selected]}
          items={items}
          onClick={({ key }) => {
            nav(key);
            if (!screens.md) setCollapsed(true);
          }}
        />
      </Layout.Sider>
      <Layout>
        <Layout.Header className="admin-header">
          <Space>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
            />
            <Tag color={isAdmin ? 'gold' : 'blue'}>{ROLE_LABEL[role || ''] || role}</Tag>
          </Space>
          <Space size="middle">
            <Button icon={<GlobalOutlined />} onClick={() => nav('/')}>
              {screens.md ? 'Trang đặt phòng' : null}
            </Button>
            <UserMenu />
          </Space>
        </Layout.Header>
        <Layout.Content className="admin-content">
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
