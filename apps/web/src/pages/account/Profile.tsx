import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { App, Button, Card, Col, DatePicker, Divider, Form, Input, Row, Select, Tag, Typography } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import { authApi } from '@/api';
import { errMsg } from '@/api/client';
import { PageHeader } from '@/components/common';
import { useAuth } from '@/store/auth';
import { GENDERS, ROLE_LABEL } from '@/lib/constants';

export default function Profile() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const { me, role } = useAuth();
  const [form] = Form.useForm();
  const inAdmin = useLocation().pathname.startsWith('/admin');

  useEffect(() => {
    if (me) form.setFieldsValue({ ...me, dob: me.dob ? dayjs(me.dob) : undefined });
  }, [me, form]);

  const save = useMutation({
    mutationFn: (v: any) =>
      authApi.updateProfile({
        name: v.name,
        phone: v.phone,
        gender: v.gender,
        address: v.address,
        identification: v.identification || undefined,
        dob: v.dob ? (v.dob as Dayjs).format('YYYY-MM-DD') : undefined,
        currentPassword: v.newPassword ? v.currentPassword : undefined,
        newPassword: v.newPassword || undefined,
      }),
    onSuccess: () => {
      message.success('Đã cập nhật thông tin');
      form.setFieldsValue({ currentPassword: '', newPassword: '', confirm: '' });
      qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  return (
    <div className={inAdmin ? '' : 'container'} style={{ paddingTop: inAdmin ? 0 : 24, maxWidth: 820 }}>
      <PageHeader title="Thông tin tài khoản" subtitle={<>{me?.username} <Tag>{ROLE_LABEL[role || ''] || role}</Tag></>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="name" label="Họ và tên" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="phone" label="Số điện thoại">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="gender" label="Giới tính">
                <Select allowClear options={GENDERS.map((g) => ({ value: g, label: g }))} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="dob" label="Ngày sinh">
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="identification" label="Số CCCD" extra="Để trống nếu không thay đổi">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="address" label="Địa chỉ">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Divider orientation="left" plain>
            <Typography.Text strong>Đổi mật khẩu</Typography.Text>
          </Divider>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="currentPassword"
                label="Mật khẩu hiện tại"
                dependencies={['newPassword']}
                rules={[({ getFieldValue }) => ({ required: !!getFieldValue('newPassword'), message: 'Nhập mật khẩu hiện tại' })]}
              >
                <Input.Password autoComplete="current-password" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="newPassword" label="Mật khẩu mới" rules={[{ min: 6, message: 'Tối thiểu 6 ký tự' }]}>
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="confirm"
                label="Nhập lại"
                dependencies={['newPassword']}
                rules={[
                  ({ getFieldValue }) => ({
                    validator: (_, v) =>
                      (v || '') === (getFieldValue('newPassword') || '') ? Promise.resolve() : Promise.reject(new Error('Không khớp')),
                  }),
                ]}
              >
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit" loading={save.isPending}>
            Lưu thay đổi
          </Button>
        </Form>
      </Card>
    </div>
  );
}
