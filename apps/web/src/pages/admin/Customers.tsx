import { useMemo, useState } from 'react';
import { App, Button, Card, Descriptions, Drawer, Image, Input, Popconfirm, Segmented, Space, Table, Tag, Tooltip, Typography } from 'antd';
import { HistoryOutlined, SearchOutlined, UnlockOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { blacklistApi, bookingApi, userApi } from '@/api';
import { errMsg } from '@/api/client';
import type { User } from '@/api/types';
import { PageHeader } from '@/components/common';
import { BookingStateTag } from '@/components/tags';
import { fmtDate, vnd } from '@/lib/format';

export default function Customers() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const users = useQuery({ queryKey: ['users'], queryFn: () => userApi.list() });
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: bookingApi.list });
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [detail, setDetail] = useState<User | null>(null);

  const customers = useMemo(
    () => (users.data || []).filter((u) => !u.roleName || u.roleName.toUpperCase() === 'CUSTOMER'),
    [users.data],
  );
  const rows = customers
    .filter((u) => kind === 'all' || (kind === 'blacklist' ? u.blacklist : kind === 'account' ? !!u.accountId : !u.accountId))
    .filter((u) => {
      const kw = q.trim().toLowerCase();
      return !kw || [u.name, u.phone, u.email, u.identification].some((x) => (x || '').toLowerCase().includes(kw));
    });
  const history = (bookings.data || []).filter((b) => b.customerId === detail?.id);

  const unblock = useMutation({
    mutationFn: blacklistApi.reset,
    onSuccess: () => {
      message.success('Đã gỡ giới hạn đặt phòng');
      qc.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  return (
    <>
      <PageHeader title="Khách hàng" subtitle="Hồ sơ khách, lịch sử lưu trú, danh sách hạn chế (huỷ phòng quá 3 lần)" />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented
            value={kind}
            onChange={(v) => setKind(v as string)}
            options={[
              { value: 'all', label: `Tất cả (${customers.length})` },
              { value: 'account', label: 'Có tài khoản' },
              { value: 'walkin', label: 'Khách vãng lai' },
              { value: 'blacklist', label: `Bị hạn chế (${customers.filter((u) => u.blacklist).length})` },
            ]}
          />
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tên, SĐT, email, CCCD"
            style={{ width: 260 }}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </Space>
        <Table
          rowKey="id"
          loading={users.isLoading}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: '#', dataIndex: 'id' },
            {
              title: 'Khách hàng',
              render: (_, u) => (
                <>
                  <b>{u.name}</b> {u.blacklist && <Tag color="red">Hạn chế đặt phòng</Tag>}
                  <br />
                  <Typography.Text type="secondary">{u.email || 'Khách vãng lai'}</Typography.Text>
                </>
              ),
            },
            { title: 'Điện thoại', dataIndex: 'phone' },
            { title: 'CCCD', dataIndex: 'identification', render: (v) => v || '—' },
            { title: 'Giới tính', dataIndex: 'gender', render: (v) => v || '—' },
            { title: 'Ngày sinh', dataIndex: 'dob', render: fmtDate },
            {
              title: 'Lượt đặt',
              render: (_, u) => (bookings.data || []).filter((b) => b.customerId === u.id).length,
            },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, u) => (
                <Space>
                  <Tooltip title="Hồ sơ & lịch sử">
                    <Button size="small" icon={<HistoryOutlined />} onClick={() => setDetail(u)} />
                  </Tooltip>
                  {u.blacklist && (
                    <Popconfirm title="Gỡ giới hạn đặt phòng cho khách này?" onConfirm={() => unblock.mutate(u.id)}>
                      <Button size="small" icon={<UnlockOutlined />}>
                        Gỡ chặn
                      </Button>
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>
      <Drawer open={!!detail} onClose={() => setDetail(null)} width={680} title={detail?.name}>
        {detail && (
          <>
            <Descriptions column={{ xs: 1, sm: 2 }} size="small" bordered>
              <Descriptions.Item label="Điện thoại">{detail.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label="Email">{detail.email || '—'}</Descriptions.Item>
              <Descriptions.Item label="CCCD">{detail.identification || '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày sinh">{fmtDate(detail.dob)}</Descriptions.Item>
              <Descriptions.Item label="Giới tính">{detail.gender || '—'}</Descriptions.Item>
              <Descriptions.Item label="Địa chỉ">{detail.address || '—'}</Descriptions.Item>
            </Descriptions>
            {detail.identificationImage && (
              <div style={{ marginTop: 16 }}>
                <Typography.Text strong>Ảnh CCCD lưu khi nhận phòng</Typography.Text>
                <div>
                  <Image src={detail.identificationImage} width={260} style={{ borderRadius: 8, marginTop: 8 }} />
                </div>
              </div>
            )}
            <Typography.Title level={5} style={{ marginTop: 24 }}>
              Lịch sử đặt phòng ({history.length})
            </Typography.Title>
            <Table
              rowKey="id"
              size="small"
              dataSource={history}
              pagination={{ pageSize: 8 }}
              columns={[
                { title: 'Phòng', render: (_, b) => `${b.roomNumber} · ${b.roomType || ''}` },
                { title: 'Lưu trú', render: (_, b) => `${fmtDate(b.contractCheckInTime)} → ${fmtDate(b.contractCheckOutTime)}` },
                { title: 'Trạng thái', render: (_, b) => <BookingStateTag booking={b} /> },
                { title: 'Hoá đơn', render: (_, b) => vnd(b.totalMoney) },
              ]}
            />
          </>
        )}
      </Drawer>
    </>
  );
}
