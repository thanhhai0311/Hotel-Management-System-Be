import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Button, Card, DatePicker, Drawer, Input, Popconfirm, Segmented, Space, Table, Tooltip, Typography } from 'antd';
import {
  CoffeeOutlined,
  FileTextOutlined,
  LoginOutlined,
  LogoutOutlined,
  PlusOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import { bookingApi } from '@/api';
import { errMsg } from '@/api/client';
import type { Booking } from '@/api/types';
import { AddServicesModal, BillView, CheckInModal, PaymentModal, useCheckOut, useRefreshBookings } from '@/components/booking';
import { PageHeader } from '@/components/common';
import { BookingStateTag, PayStatusTag } from '@/components/tags';
import { BOOKING_STATE } from '@/lib/constants';
import { bookingState, fmtDate, fmtDateTime, nights, vnd } from '@/lib/format';

export default function Bookings() {
  const { message } = App.useApp();
  const nav = useNavigate();
  const refresh = useRefreshBookings();
  const { data = [], isLoading } = useQuery({ queryKey: ['bookings'], queryFn: bookingApi.list });
  const [state, setState] = useState('all');
  const [q, setQ] = useState('');
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [checkIn, setCheckIn] = useState<Booking | null>(null);
  const [svcFor, setSvcFor] = useState<Booking | null>(null);
  const [billId, setBillId] = useState<number | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);
  const checkOut = useCheckOut(setPayBill);

  const cancel = useMutation({
    mutationFn: bookingApi.cancel,
    onSuccess: () => {
      message.success('Đã huỷ đặt phòng');
      refresh();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return data
      .filter((b) => state === 'all' || bookingState(b) === state)
      .filter(
        (b) =>
          !kw ||
          [b.customerName, b.customerPhone, b.roomNumber, b.billId, b.id].some((x) => String(x ?? '').toLowerCase().includes(kw)),
      )
      .filter(
        (b) =>
          !range ||
          (!dayjs(b.contractCheckInTime).isBefore(range[0].startOf('day')) && !dayjs(b.contractCheckInTime).isAfter(range[1].endOf('day'))),
      );
  }, [data, state, q, range]);

  return (
    <>
      <PageHeader
        title="Đặt phòng"
        subtitle="Quản lý toàn bộ đơn đặt phòng: nhận phòng, trả phòng, huỷ, dịch vụ"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => nav('/admin/bookings/new')}>
            Đặt phòng tại quầy
          </Button>
        }
      />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented
            value={state}
            onChange={(v) => setState(v as string)}
            options={[
              { value: 'all', label: `Tất cả (${data.length})` },
              ...Object.entries(BOOKING_STATE).map(([k, v]) => ({
                value: k,
                label: `${v.label} (${data.filter((b) => bookingState(b) === k).length})`,
              })),
            ]}
          />
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tên, SĐT, số phòng, mã HĐ"
            style={{ width: 240 }}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <DatePicker.RangePicker
            format="DD/MM/YYYY"
            placeholder={['Đến từ ngày', 'đến ngày']}
            value={range}
            onChange={(v) => setRange(v?.[0] && v?.[1] ? [v[0], v[1]] : null)}
          />
        </Space>
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 15, showTotal: (t) => `${t} đặt phòng` }}
          columns={[
            { title: '#', dataIndex: 'id', width: 60 },
            {
              title: 'Khách hàng',
              render: (_, b) => (
                <>
                  <b>{b.customerName}</b>
                  <br />
                  <Typography.Text type="secondary">{b.customerPhone}</Typography.Text>
                </>
              ),
            },
            {
              title: 'Phòng',
              render: (_, b) => (
                <>
                  <b>{b.roomNumber}</b> <Typography.Text type="secondary">{b.roomType}</Typography.Text>
                  {b.promotionName && (
                    <div>
                      <Typography.Text type="danger" style={{ fontSize: 12 }}>
                        {b.promotionName} -{b.discount}%
                      </Typography.Text>
                    </div>
                  )}
                </>
              ),
            },
            {
              title: 'Lưu trú',
              sorter: (a, b) => a.contractCheckInTime.localeCompare(b.contractCheckInTime),
              render: (_, b) => (
                <>
                  {fmtDate(b.contractCheckInTime)} → {fmtDate(b.contractCheckOutTime)}
                  <br />
                  <Typography.Text type="secondary">{nights(b.contractCheckInTime, b.contractCheckOutTime)} đêm</Typography.Text>
                </>
              ),
            },
            {
              title: 'Thực tế',
              render: (_, b) =>
                b.actualCheckInTime ? (
                  <Typography.Text style={{ fontSize: 12 }}>
                    Vào: {fmtDateTime(b.actualCheckInTime)}
                    <br />
                    Ra: {fmtDateTime(b.actualCheckOutTime)}
                  </Typography.Text>
                ) : (
                  '—'
                ),
            },
            { title: 'Trạng thái', render: (_, b) => <BookingStateTag booking={b} /> },
            {
              title: 'Hoá đơn',
              render: (_, b) => (
                <>
                  <a onClick={() => setBillId(b.billId!)}>#{b.billId}</a> · {vnd(b.totalMoney)}
                  <br />
                  <PayStatusTag name={b.paymentStatus} />
                </>
              ),
            },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, b) => {
                const st = bookingState(b);
                return (
                  <Space>
                    {(st === 'upcoming' || st === 'noShow') && (
                      <Button size="small" type="primary" icon={<LoginOutlined />} onClick={() => setCheckIn(b)}>
                        Nhận phòng
                      </Button>
                    )}
                    {st === 'inHouse' && (
                      <Popconfirm title={`Trả phòng ${b.roomNumber}?`} onConfirm={() => checkOut.mutate(b)}>
                        <Button size="small" type="primary" danger icon={<LogoutOutlined />}>
                          Trả phòng
                        </Button>
                      </Popconfirm>
                    )}
                    {(st === 'upcoming' || st === 'inHouse') && (
                      <Tooltip title="Gọi dịch vụ">
                        <Button size="small" icon={<CoffeeOutlined />} onClick={() => setSvcFor(b)} />
                      </Tooltip>
                    )}
                    <Tooltip title="Hoá đơn">
                      <Button size="small" icon={<FileTextOutlined />} onClick={() => setBillId(b.billId!)} />
                    </Tooltip>
                    {(st === 'upcoming' || st === 'noShow') && (
                      <Popconfirm title="Huỷ đặt phòng này?" okText="Huỷ phòng" cancelText="Không" onConfirm={() => cancel.mutate(b.id)}>
                        <Tooltip title="Huỷ">
                          <Button size="small" danger icon={<StopOutlined />} />
                        </Tooltip>
                      </Popconfirm>
                    )}
                  </Space>
                );
              },
            },
          ]}
        />
      </Card>
      <CheckInModal booking={checkIn} onClose={() => setCheckIn(null)} />
      <AddServicesModal booking={svcFor} onClose={() => setSvcFor(null)} />
      <PaymentModal billId={payBill} onClose={() => setPayBill(null)} staff />
      <Drawer open={billId !== null} onClose={() => setBillId(null)} width={720} title="Hoá đơn" destroyOnHidden>
        {billId !== null && <BillView billId={billId} onPay={() => setPayBill(billId)} />}
      </Drawer>
    </>
  );
}
