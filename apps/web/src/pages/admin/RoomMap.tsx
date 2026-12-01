import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Drawer,
  Empty,
  Input,
  List,
  Popconfirm,
  Row,
  Segmented,
  Select,
  Skeleton,
  Space,
  Typography,
} from 'antd';
import { CoffeeOutlined, FileTextOutlined, LoginOutlined, LogoutOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { bookingApi, roomApi, roomStatusApi, toForm } from '@/api';
import { errMsg } from '@/api/client';
import type { Booking, Room } from '@/api/types';
import { AddServicesModal, BillView, CheckInModal, PaymentModal, useCheckOut } from '@/components/booking';
import { PageHeader } from '@/components/common';
import { BookingStateTag, RoomStatusTag } from '@/components/tags';
import { useAuth } from '@/store/auth';
import { ROOM_STATUS } from '@/lib/constants';
import { bookingState, fmtDate, fmtDateTime, vnd } from '@/lib/format';

export default function RoomMap() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const nav = useNavigate();
  const isAdmin = useAuth((s) => s.role === 'ADMIN');
  const rooms = useQuery({ queryKey: ['rooms'], queryFn: roomApi.list });
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: bookingApi.list });
  const statuses = useQuery({ queryKey: ['room-statuses'], queryFn: roomStatusApi.list });
  const [status, setStatus] = useState('all');
  const [type, setType] = useState<string>();
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Room | null>(null);
  const [checkIn, setCheckIn] = useState<Booking | null>(null);
  const [svcFor, setSvcFor] = useState<Booking | null>(null);
  const [billId, setBillId] = useState<number | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);
  const checkOut = useCheckOut(setPayBill);

  const setRoomStatus = useMutation({
    mutationFn: ({ id, statusId }: { id: number; statusId: number }) => roomApi.update(id, toForm({ idRoomStatus: statusId })),
    onSuccess: (r) => {
      message.success('Đã cập nhật trạng thái phòng');
      setSelected(r);
      qc.invalidateQueries({ queryKey: ['rooms'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  // Booking hiện tại / sắp tới của từng phòng
  const byRoom = useMemo(() => {
    const map = new Map<number, { current?: Booking; next: Booking[] }>();
    (bookings.data || []).forEach((b) => {
      const st = bookingState(b);
      const e = map.get(b.roomId) || { next: [] };
      if (st === 'inHouse') e.current = b;
      if (st === 'upcoming') e.next.push(b);
      map.set(b.roomId, e);
    });
    map.forEach((e) => e.next.sort((a, b) => a.contractCheckInTime.localeCompare(b.contractCheckInTime)));
    return map;
  }, [bookings.data]);

  const types = [...new Set((rooms.data || []).map((r) => r.roomType?.name).filter(Boolean))] as string[];
  const filtered = (rooms.data || [])
    .filter((r) => status === 'all' || r.roomStatusName === status)
    .filter((r) => !type || r.roomType?.name === type)
    .filter((r) => !q || String(r.roomNumber).includes(q.trim()));
  const floors = useMemo(() => {
    const m = new Map<number, Room[]>();
    filtered.forEach((r) => {
      const f = Math.floor(r.roomNumber / 100);
      m.set(f, [...(m.get(f) || []), r]);
    });
    return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([f, list]) => [f, list.sort((a, b) => a.roomNumber - b.roomNumber)] as const);
  }, [filtered]);

  const today = dayjs().endOf('day');
  const info = selected ? byRoom.get(selected.id) : undefined;

  return (
    <>
      <PageHeader
        title="Sơ đồ phòng"
        subtitle="Theo dõi trạng thái phòng theo thời gian thực, nhận/trả phòng nhanh"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => nav('/admin/bookings/new')}>
            Đặt phòng tại quầy
          </Button>
        }
      />
      <Card style={{ marginBottom: 16 }}>
        <Space wrap size="middle">
          <Segmented
            value={status}
            onChange={(v) => setStatus(v as string)}
            options={[
              { value: 'all', label: `Tất cả (${rooms.data?.length ?? 0})` },
              ...Object.entries(ROOM_STATUS).map(([k, v]) => ({
                value: k,
                label: (
                  <span>
                    <span className="legend-dot" style={{ background: { Available: '#52c41a', Occupied: '#ff4d4f', Cleaning: '#faad14', Maintenance: '#8c8c8c' }[k] }} />
                    {v.label} ({rooms.data?.filter((r) => r.roomStatusName === k).length ?? 0})
                  </span>
                ),
              })),
            ]}
          />
          <Select allowClear placeholder="Loại phòng" style={{ width: 180 }} value={type} onChange={setType} options={types.map((t) => ({ value: t, label: t }))} />
          <Input prefix={<SearchOutlined />} placeholder="Số phòng" style={{ width: 140 }} value={q} onChange={(e) => setQ(e.target.value)} allowClear />
        </Space>
      </Card>

      {rooms.isLoading ? (
        <Skeleton active />
      ) : floors.length === 0 ? (
        <Card>
          <Empty />
        </Card>
      ) : (
        floors.map(([floor, list]) => (
          <Card key={floor} title={`Tầng ${floor}`} size="small" style={{ marginBottom: 16 }}>
            <Row gutter={[12, 12]}>
              {list.map((r) => {
                const st = ROOM_STATUS[r.roomStatusName || ''];
                const e = byRoom.get(r.id);
                const arriving = e?.next.find((b) => !dayjs(b.contractCheckInTime).isAfter(today));
                return (
                  <Col xs={12} sm={8} md={6} lg={4} key={r.id}>
                    <div className="room-tile" style={{ background: st?.bg }} onClick={() => setSelected(r)}>
                      <div className="tile-head">
                        <span className="num">{r.roomNumber}</span>
                        <RoomStatusTag name={r.roomStatusName} />
                      </div>
                      <span className="sub">{r.roomType?.name}</span>
                      {e?.current ? (
                        <Typography.Text strong ellipsis>
                          👤 {e.current.customerName}
                        </Typography.Text>
                      ) : arriving ? (
                        <Typography.Text type="warning" ellipsis>
                          ⏰ Đến: {arriving.customerName}
                        </Typography.Text>
                      ) : null}
                      {e?.current && <span className="sub">Đi {fmtDate(e.current.contractCheckOutTime)}</span>}
                    </div>
                  </Col>
                );
              })}
            </Row>
          </Card>
        ))
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} width={520} title={selected && `Phòng ${selected.roomNumber}`}>
        {selected && (
          <>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Loại phòng">{selected.roomType?.name}</Descriptions.Item>
              <Descriptions.Item label="Giá">{vnd(selected.roomType?.price)}/đêm</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                {isAdmin ? (
                  <Select
                    style={{ width: 200 }}
                    value={statuses.data?.find((s) => s.name === selected.roomStatusName)?.id}
                    loading={setRoomStatus.isPending}
                    onChange={(statusId) => setRoomStatus.mutate({ id: selected.id, statusId })}
                    options={(statuses.data || []).map((s) => ({ value: s.id, label: ROOM_STATUS[s.name]?.label || s.name }))}
                  />
                ) : (
                  <RoomStatusTag name={selected.roomStatusName} />
                )}
              </Descriptions.Item>
              {selected.details && <Descriptions.Item label="Ghi chú">{selected.details}</Descriptions.Item>}
            </Descriptions>

            <Divider orientation="left">Khách đang ở</Divider>
            {info?.current ? (
              <Card size="small">
                <Typography.Text strong>{info.current.customerName}</Typography.Text> · {info.current.customerPhone}
                <div>
                  Nhận lúc {fmtDateTime(info.current.actualCheckInTime)} · dự kiến đi {fmtDate(info.current.contractCheckOutTime)}
                </div>
                <div>
                  Hoá đơn #{info.current.billId} · {vnd(info.current.totalMoney)}
                </div>
                <Space wrap style={{ marginTop: 12 }}>
                  <Button icon={<CoffeeOutlined />} onClick={() => setSvcFor(info.current!)}>
                    Gọi dịch vụ
                  </Button>
                  <Button icon={<FileTextOutlined />} onClick={() => setBillId(info.current!.billId!)}>
                    Hoá đơn
                  </Button>
                  <Popconfirm title="Xác nhận trả phòng?" onConfirm={() => checkOut.mutate(info.current!)}>
                    <Button type="primary" danger icon={<LogoutOutlined />} loading={checkOut.isPending}>
                      Trả phòng
                    </Button>
                  </Popconfirm>
                </Space>
              </Card>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Phòng chưa có khách" />
            )}

            <Divider orientation="left">Đặt phòng sắp tới</Divider>
            <List
              dataSource={info?.next || []}
              locale={{ emptyText: 'Không có' }}
              renderItem={(b) => (
                <List.Item
                  actions={[
                    <Button key="in" size="small" type="primary" icon={<LoginOutlined />} disabled={!!info?.current} onClick={() => setCheckIn(b)}>
                      Nhận phòng
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        {b.customerName}
                        <BookingStateTag booking={b} />
                      </Space>
                    }
                    description={`${fmtDate(b.contractCheckInTime)} → ${fmtDate(b.contractCheckOutTime)} · ${b.customerPhone || ''}`}
                  />
                </List.Item>
              )}
            />
          </>
        )}
      </Drawer>

      <CheckInModal booking={checkIn} onClose={() => setCheckIn(null)} />
      <AddServicesModal booking={svcFor} onClose={() => setSvcFor(null)} />
      <PaymentModal billId={payBill} onClose={() => setPayBill(null)} staff />
      <Drawer open={billId !== null} onClose={() => setBillId(null)} width={720} title="Hoá đơn" destroyOnHidden>
        {billId !== null && <BillView billId={billId} onPay={() => setPayBill(billId)} />}
      </Drawer>
    </>
  );
}
