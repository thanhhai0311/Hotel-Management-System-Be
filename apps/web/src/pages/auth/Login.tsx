import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Card, Form, Input, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/api';
import { errMsg } from '@/api/client';
import { useAuth } from '@/store/auth';

export default function Login() {
  const { message } = App.useApp();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const login = useAuth((s) => s.login);

  const m = useMutation({
    mutationFn: (v: { email: string; password: string }) => authApi.login(v.email.trim(), v.password),
    onSuccess: (res) => {
      login(res.token, res.role, res.idUser);
      message.success('Đăng nhập thành công');
      const role = res.role.replace(/^ROLE_/, '');
      // Chỉ cho phép redirect tới đường dẫn nội bộ (chặn open redirect kiểu //evil.com)
      const r = params.get('redirect');
      const safe = r && r.startsWith('/') && !r.startsWith('//') && !r.startsWith('/\\') ? r : null;
      nav(safe || (role === 'ADMIN' || role === 'STAFF' ? '/admin' : '/'), { replace: true });
    },
  });

  return (
    <div className="container" style={{ maxWidth: 440, padding: '48px 16px' }}>
      <Card>
        <Typography.Title level={3} style={{ textAlign: 'center', marginTop: 0 }}>
          Đăng nhập
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ textAlign: 'center' }}>
          Đặt phòng nhanh hơn và theo dõi đơn của bạn
        </Typography.Paragraph>
        {m.isError && <Alert type="error" showIcon message={errMsg(m.error)} style={{ marginBottom: 16 }} />}
        <Form layout="vertical" onFinish={(v) => m.mutate(v)} requiredMark={false}>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Email không hợp lệ' }]}>
            <Input size="large" prefix={<MailOutlined />} placeholder="email@example.com" autoComplete="email" />
          </Form.Item>
          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Nhập mật khẩu' }]}>
            <Input.Password size="large" prefix={<LockOutlined />} autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={m.isPending}>
            Đăng nhập
          </Button>
        </Form>
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
        </div>
        {import.meta.env.DEV && (
          <Alert
            style={{ marginTop: 16 }}
            type="info"
            message="Tài khoản dev (mật khẩu 123456)"
            description="admin@gmail.com (Admin) · hai@gmail.com (Staff) · over2505@gmail.com (Customer)"
          />
        )}
      </Card>
    </div>
  );
}
