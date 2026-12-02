import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { App, Button, Card, Col, DatePicker, Form, Input, Row, Select, Space, Typography } from 'antd';
import { useMutation } from '@tanstack/react-query';
import type { Dayjs } from 'dayjs';
import { authApi } from '@/api';
import { errMsg } from '@/api/client';
import { GENDERS } from '@/lib/constants';

export default function Register() {
  const { message } = App.useApp();
  const nav = useNavigate();
  const [form] = Form.useForm();
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const otp = useMutation({
    mutationFn: (email: string) => authApi.sendOtp(email),
    onSuccess: () => {
      message.success('Đã gửi mã OTP, vui lòng kiểm tra email (hiệu lực 5 phút)');
      setCooldown(60);
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const reg = useMutation({
    mutationFn: (v: any) =>
      authApi.register({
        ...v,
        dob: v.dob ? (v.dob as Dayjs).format('YYYY-MM-DD') : undefined,
        confirm: undefined,
      }),
    onSuccess: () => {
      message.success('Đăng ký thành công! Vui lòng đăng nhập.');
      nav('/login');
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const sendOtp = async () => {
    const { email } = await form.validateFields(['email']);
    otp.mutate(email);
  };

  return (
    <div className="container" style={{ maxWidth: 680, padding: '48px 16px' }}>
      <Card>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Tạo tài khoản
        </Typography.Title>
        <Form form={form} layout="vertical" onFinish={(v) => reg.mutate(v)}>
          <Form.Item label="Email" required>
            <Space.Compact style={{ width: '100%' }}>
              <Form.Item name="email" noStyle rules={[{ required: true, type: 'email', message: 'Email không hợp lệ' }]}>
                <Input placeholder="email@example.com" />
              </Form.Item>
              <Button onClick={sendOtp} loading={otp.isPending} disabled={cooldown > 0}>
                {cooldown > 0 ? `Gửi lại (${cooldown}s)` : 'Gửi mã OTP'}
              </Button>
            </Space.Compact>
          </Form.Item>
          <Form.Item name="otpCode" label="Mã OTP" rules={[{ required: true, len: 6, message: 'Mã OTP gồm 6 chữ số' }]}>
            <Input placeholder="6 chữ số" maxLength={6} />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="name" label="Họ và tên" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="phone"
                label="Số điện thoại"
                rules={[{ required: true, pattern: /^0\d{9,10}$/, message: 'SĐT không hợp lệ' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="gender" label="Giới tính">
                <Select options={GENDERS.map((g) => ({ value: g, label: g }))} allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="dob" label="Ngày sinh">
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="identification" label="Số CCCD">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="address" label="Địa chỉ">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, min: 6, message: 'Tối thiểu 6 ký tự' }]}>
                <Input.Password />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="confirm"
                label="Nhập lại mật khẩu"
                dependencies={['password']}
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator: (_, v) =>
                      v === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu không khớp')),
                  }),
                ]}
              >
                <Input.Password />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit" size="large" block loading={reg.isPending}>
            Đăng ký
          </Button>
        </Form>
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </div>
      </Card>
    </div>
  );
}
