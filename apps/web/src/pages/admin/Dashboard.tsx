import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Col, Empty, List, Popconfirm, Progress, Row, Space, Statistic, Table, Typography } from 'antd';
import { LoginOutlined, LogoutOutlined, PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { billApi, bookingApi, roomApi } from '@/api';
import type { Booking } from '@/api/types';
import { CheckInModal, PaymentModal, useCheckOut } from '@/components/booking';
import { BookingStateTag, PayStatusTag } from '@/components/tags';
import { PageHeader } from '@/components/common';
import { useAuth } from '@/store/auth';
import { ROOM_STATUS } from '@/lib/constants';
import { bookingState, fmtDate, vnd } from '@/lib/format';

export default function Dashboard() {
  const nav = useNavigate();
  const me = useAuth((s) => s.me);
  const rooms = useQuery({ queryKey: ['rooms'], queryFn: roomApi.list });
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: bookingApi.list });
  const bills = useQuery({ queryKey: ['bills'], queryFn: billApi.list });
  const [checkIn, setCheckIn] = useState<Booking | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);
  const checkOut = useCheckOut(setPayBill);

  const s = useMemo(() => {
    const today = dayjs().endOf('day');
    const all = bookings.data || [];
    const roomList = rooms.data || [];
    const billList = bills.data || [];
    const byStatus = Object.keys(ROOM_STATUS).map((k) => ({ key: k, count: roomList.filter((r) => r.roomStatusName === k).length }));
    const paid = billList.filter((b) => b.paymentStatus === 'Completed');
    const monthStart = dayjs().startOf('month');
    return {
      arrivals: all.filter((b) => bookingState(b) === 'upcoming' && !dayjs(b.contractCheckInTime).isAfter(today)),
      departures: all.filter((b) => bookingState(b) === 'inHouse' && !dayjs(b.contractCheckOutTime).isAfter(today)),
      inHouse: all.filter((b) => bookingState(b) === 'inHouse').length,
      totalRooms: roomList.length,
      occupied: roomList.filter((r) => r.roomStatusName === 'Occupied').length,
      byStatus,
      revenue: paid.reduce((t, b) => t + b.totalAfterTax, 0),
      revenueMonth: paid.filter((b) => dayjs(b.paymentDate).isAfter(monthStart)).reduce((t, b) => t + b.totalAfterTax, 0),
      pending: billList.filter((b) => b.paymentStatus === 'Pending' || b.paymentStatus === 'Checked-in'),
      recent: all.slice(0, 8),
    };
  }, [rooms.data, bookings.data, bills.data]);

  const occupancy = s.totalRooms ? Math.round((s.occupied / s.totalRooms) * 100) : 0;
  const loading = rooms.isLoading || bookings.isLoading || bills.isLoading;

  return (
    <>
      <PageHeader
        title={`Xin chào, ${me?.name || ''} 👋`}
        subtitle={dayjs().format('dddd, DD/MM/YYYY')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => nav('/admin/bookings/new')}>
            Đặt phòng tại quầy
          </Button>
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic title="Công suất phòng" value={occupancy} suffix="%" />
            <Typography.Text type="secondary">
              {s.occupied}/{s.totalRooms} phòng có khách
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic title="Khách đang lưu trú" value={s.inHouse} suffix="phòng" />
            <Typography.Text type="secondary">
              {s.arrivals.length} đến · {s.departures.length} đi hôm nay
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic title="Doanh thu tháng này" value={vnd(s.revenueMonth)} />
            <Typography.Text type="secondary">Tổng đã thu: {vnd(s.revenue)}</Typography.Text>
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="stat-card" loading={loading}>
            <Statistic title="Hoá đơn chưa thanh toán" value={s.pending.length} valueStyle={{ color: '#d46b08' }} />
            <Typography.Text type="secondary">{vnd(s.pending.reduce((t, b) => t + b.totalAfterTax, 0))}</Typography.Text>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="Tình trạng phòng" extra={<a onClick={() => nav('/admin/room-map')}>Sơ đồ phòng</a>} loading={loading}>
            {s.byStatus.map((x) => (
              <div key={x.key} style={{ marginBottom: 12 }}>
                <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                  <span>{ROOM_STATUS[x.key].label}</span>
                  <b>{x.count}</b>
                </Space>
                <Progress
                  percent={s.totalRooms ? Math.round((x.count / s.totalRooms) * 100) : 0}
                  showInfo={false}
                  strokeColor={{ Available: '#52c41a', Occupied: '#ff4d4f', Cleaning: '#faad14', Maintenance: '#8c8c8c' }[x.key]}
                />
              </div>
            ))}
          </Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card title={`Khách đến (${s.arrivals.length})`} loading={loading}>
            <List
              dataSource={s.arrivals}
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có khách đến" /> }}
              renderItem={(b) => (
                <List.Item
                  actions={[
                    <Button key="in" size="small" type="primary" icon={<LoginOutlined />} onClick={() => setCheckIn(b)}>
                      Nhận phòng
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    title={`P.${b.roomNumber} · ${b.customerName}`}
                    description={`${b.customerPhone || ''} · đến ${fmtDate(b.contractCheckInTime)}`}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card title={`Khách đi (${s.departures.length})`} loading={loading}>
            <List
              dataSource={s.departures}
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có khách trả phòng" /> }}
              renderItem={(b) => (
                <List.Item
                  actions={[
                    <Popconfirm key="out" title={`Trả phòng ${b.roomNumber}?`} onConfirm={() => checkOut.mutate(b)}>
                      <Button size="small" icon={<LogoutOutlined />}>
                        Trả phòng
                      </Button>
                    </Popconfirm>,
                  ]}
                >
                  <List.Item.Meta
                    title={`P.${b.roomNumber} · ${b.customerName}`}
                    description={`đi ${fmtDate(b.contractCheckOutTime)} · ${vnd(b.totalMoney)}`}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col span={24}>
          <Card title="Đặt phòng gần đây" extra={<a onClick={() => nav('/admin/bookings')}>Xem tất cả</a>}>
            <Table
              rowKey="id"
              size="small"
              loading={bookings.isLoading}
              pagination={false}
              dataSource={s.recent}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: '#', dataIndex: 'id' },
                { title: 'Khách', render: (_, b) => <><b>{b.customerName}</b><br /><Typography.Text type="secondary">{b.customerPhone}</Typography.Text></> },
                { title: 'Phòng', render: (_, b) => `${b.roomNumber} · ${b.roomType || ''}` },
                { title: 'Lưu trú', render: (_, b) => `${fmtDate(b.contractCheckInTime)} → ${fmtDate(b.contractCheckOutTime)}` },
                { title: 'Trạng thái', render: (_, b) => <BookingStateTag booking={b} /> },
                { title: 'Thanh toán', render: (_, b) => <PayStatusTag name={b.paymentStatus} /> },
                { title: 'Hoá đơn', dataIndex: 'totalMoney', render: vnd },
              ]}
            />
          </Card>
        </Col>
      </Row>
      <CheckInModal booking={checkIn} onClose={() => setCheckIn(null)} />
      <PaymentModal billId={payBill} onClose={() => setPayBill(null)} staff />
    </>
  );
}
