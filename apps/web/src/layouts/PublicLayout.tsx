import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Badge, Button, Col, Dropdown, Layout, Menu, Row, Space } from 'antd';
import {
  CalendarOutlined,
  DashboardOutlined,
  FileTextOutlined,
  LogoutOutlined,
  PhoneOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  EnvironmentOutlined,
  MailOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { authApi } from '@/api';
import { isStaffRole, useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { HOTEL } from '@/lib/constants';

// Tải thông tin người dùng hiện tại sau khi đăng nhập
export function useMe() {
  const { token, setMe } = useAuth();
  const q = useQuery({ queryKey: ['me', token], queryFn: authApi.me, enabled: !!token });
  useEffect(() => {
    if (q.data) setMe(q.data);
  }, [q.data, setMe]);
  return q;
}

export function UserMenu() {
  const { me, role, logout } = useAuth();
  const nav = useNavigate();
  const staff = isStaffRole(role);
  const items = [
    ...(staff ? [{ key: '/admin', icon: <DashboardOutlined />, label: 'Trang quản trị' }] : []),
    { key: '/account/bookings', icon: <CalendarOutlined />, label: 'Đặt phòng của tôi' },
    { key: '/account/bills', icon: <FileTextOutlined />, label: 'Hoá đơn của tôi' },
    { key: '/account/profile', icon: <UserOutlined />, label: 'Tài khoản' },
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true },
  ];
  return (
    <Dropdown
      menu={{
        items,
        onClick: ({ key }) => {
          if (key === 'logout') {
            logout();
            nav('/');
          } else nav(key);
        },
      }}
    >
      <Space style={{ cursor: 'pointer' }}>
        <Avatar style={{ background: '#0b5ed7' }} icon={<UserOutlined />} />
        <span className="hide-mobile">{me?.name || me?.username || 'Tài khoản'}</span>
      </Space>
    </Dropdown>
  );
}

export default function PublicLayout() {
  useMe();
  const { token } = useAuth();
  const cartCount = useCart((s) => s.items.length);
  const loc = useLocation();
  const nav = useNavigate();
  const active = loc.pathname === '/' ? '/' : ['/search', '/promotions', '/reviews'].find((p) => loc.pathname.startsWith(p)) || '';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  return (
    <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
      <header className="site-header">
        <div className="container inner">
          <Link to="/" className="brand">
            <span className="brand-logo">G</span>
            <span>{HOTEL.name}</span>
          </Link>
          <Menu
            mode="horizontal"
            className="site-nav"
            selectedKeys={[active]}
            onClick={({ key }) => nav(key)}
            items={[
              { key: '/', label: 'Trang chủ' },
              { key: '/search', label: 'Đặt phòng' },
              { key: '/promotions', label: 'Ưu đãi' },
              { key: '/reviews', label: 'Đánh giá' },
            ]}
          />
          <Space size="middle">
            <Badge count={cartCount} size="small">
              <Button shape="circle" icon={<ShoppingCartOutlined />} onClick={() => nav('/checkout')} />
            </Badge>
            {token ? (
              <UserMenu />
            ) : (
              <Space>
                <Button onClick={() => nav('/login')}>Đăng nhập</Button>
                <Button type="primary" onClick={() => nav('/register')} className="hide-mobile">
                  Đăng ký
                </Button>
              </Space>
            )}
          </Space>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <Row gutter={[32, 24]}>
            <Col xs={24} md={10}>
              <h4>{HOTEL.name}</h4>
              <p>Khách sạn 5 sao gần trung tâm Hà Nội — nghỉ dưỡng sang trọng, dịch vụ tận tâm.</p>
            </Col>
            <Col xs={24} md={8}>
              <h4>Liên hệ</h4>
              <p><EnvironmentOutlined /> {HOTEL.address}</p>
              <p><PhoneOutlined /> Hotline: {HOTEL.hotline}</p>
              <p><MailOutlined /> {HOTEL.email}</p>
            </Col>
            <Col xs={24} md={6}>
              <h4>Chính sách</h4>
              <p>Nhận phòng: từ {HOTEL.checkIn}</p>
              <p>Trả phòng: trước {HOTEL.checkOut}</p>
              <p>Giá đã bao gồm phí dịch vụ, chưa gồm VAT 10%</p>
            </Col>
          </Row>
          <div style={{ borderTop: '1px solid #1e3a66', marginTop: 24, paddingTop: 16, fontSize: 13 }}>
            © {new Date().getFullYear()} {HOTEL.name}. All rights reserved.
          </div>
        </div>
      </footer>
    </Layout>
  );
}
