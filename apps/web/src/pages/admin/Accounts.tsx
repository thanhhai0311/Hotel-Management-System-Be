import { useState } from 'react';
import { App, Button, Card, Col, DatePicker, Form, Input, Modal, Popconfirm, Row, Segmented, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import { accountApi, roleApi, userApi } from '@/api';
import { errMsg } from '@/api/client';
import type { User } from '@/api/types';
import { PageHeader } from '@/components/common';
import { GENDERS } from '@/lib/constants';

const ROLE_COLOR: Record<string, string> = { ADMIN: 'gold', STAFF: 'blue', CUSTOMER: 'green' };

export default function Accounts() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const users = useQuery({ queryKey: ['users'], queryFn: () => userApi.list() });
  const roles = useQuery({ queryKey: ['roles'], queryFn: roleApi.list });
  const [role, setRole] = useState('all');
  const [editing, setEditing] = useState<User | null | undefined>(undefined);

  const accounts = (users.data || []).filter((u) => u.accountId);
  const rows = accounts.filter((u) => role === 'all' || u.roleName === role);
  const roleIdOf = (name?: string) => roles.data?.find((r) => r.name === name)?.id;
  const invalidate = () => qc.invalidateQueries({ queryKey: ['users'] });

  const open = (u: User | null) => {
    setEditing(u);
    form.resetFields();
    if (u) form.setFieldsValue({ ...u, roleId: roleIdOf(u.roleName), dob: u.dob ? dayjs(u.dob) : undefined, isActive: u.active });
    else form.setFieldsValue({ roleId: roleIdOf('Staff') });
  };

  const save = useMutation({
    mutationFn: (v: any) => {
      const dob = v.dob ? (v.dob as Dayjs).format('YYYY-MM-DD') : undefined;
      const base = { name: v.name, phone: v.phone, gender: v.gender, address: v.address, identification: v.identification, dob };
      return editing
        ? accountApi.update(editing.id, { ...base, email: v.email, password: v.password || undefined, roleId: v.roleId, isActive: v.isActive })
        : accountApi.create({ ...base, email: v.email, password: v.password, idRole: v.roleId });
    },
    onSuccess: () => {
      message.success(editing ? 'Đã cập nhật tài khoản' : 'Đã tạo tài khoản');
      setEditing(undefined);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const toggle = useMutation({ mutationFn: accountApi.toggle, onSuccess: invalidate, onError: (e) => message.error(errMsg(e)) });
  const setRoleM = useMutation({
    mutationFn: (v: { accountId: number; roleId: number }) => accountApi.setRole(v.accountId, v.roleId),
    onSuccess: () => {
      message.success('Đã đổi vai trò');
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });
  const remove = useMutation({
    mutationFn: accountApi.remove,
    onSuccess: () => {
      message.success('Đã xoá tài khoản');
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  return (
    <>
      <PageHeader
        title="Tài khoản"
        subtitle="Tài khoản đăng nhập của quản trị viên, nhân viên và khách hàng"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>
            Tạo tài khoản
          </Button>
        }
      />
      <Card>
        <Segmented
          style={{ marginBottom: 16 }}
          value={role}
          onChange={(v) => setRole(v as string)}
          options={[
            { value: 'all', label: `Tất cả (${accounts.length})` },
            ...(roles.data || []).map((r) => ({ value: r.name, label: `${r.name} (${accounts.filter((u) => u.roleName === r.name).length})` })),
          ]}
        />
        <Table
          rowKey="id"
          loading={users.isLoading}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: 'Người dùng',
              render: (_, u) => (
                <>
                  <b>{u.name}</b>
                  <br />
                  <Typography.Text type="secondary">{u.email}</Typography.Text>
                </>
              ),
            },
            { title: 'Điện thoại', dataIndex: 'phone' },
            {
              title: 'Vai trò',
              render: (_, u) => (
                <Select
                  size="small"
                  style={{ width: 140 }}
                  value={roleIdOf(u.roleName)}
                  onChange={(roleId) => setRoleM.mutate({ accountId: u.accountId!, roleId })}
                  options={(roles.data || []).map((r) => ({ value: r.id, label: <Tag color={ROLE_COLOR[r.name.toUpperCase()]}>{r.name}</Tag> }))}
                />
              ),
            },
            {
              title: 'Hoạt động',
              render: (_, u) => (
                <Switch checked={u.active} loading={toggle.isPending && toggle.variables === u.accountId} onChange={() => toggle.mutate(u.accountId!)} />
              ),
            },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, u) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => open(u)} />
                  <Popconfirm title="Xoá tài khoản đăng nhập này?" onConfirm={() => remove.mutate(u.accountId!)}>
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>
      <Modal
        open={editing !== undefined}
        title={editing ? `Sửa tài khoản: ${editing.email}` : 'Tạo tài khoản'}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        okText="Lưu"
        cancelText="Huỷ"
        confirmLoading={save.isPending}
        width={680}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="password"
                label={editing ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu'}
                rules={[{ required: !editing, min: 6 }]}
              >
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="name" label="Họ tên" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="phone" label="Điện thoại">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="roleId" label="Vai trò" rules={[{ required: true }]}>
                <Select options={(roles.data || []).map((r) => ({ value: r.id, label: r.name }))} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="gender" label="Giới tính">
                <Select allowClear options={GENDERS.map((g) => ({ value: g, label: g }))} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="dob" label="Ngày sinh">
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="identification" label="CCCD">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="address" label="Địa chỉ">
                <Input />
              </Form.Item>
            </Col>
            {editing && (
              <Col span={24}>
                <Form.Item name="isActive" label="Đang hoạt động" valuePropName="checked">
                  <Switch />
                </Form.Item>
              </Col>
            )}
          </Row>
        </Form>
      </Modal>
    </>
  );
}
