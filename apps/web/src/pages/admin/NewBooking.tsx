import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  Radio,
  Result,
  Row,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import { QrcodeOutlined } from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import { bookingApi, promotionApi, roomApi, roomPromotionApi, userApi } from '@/api';
import { errMsg } from '@/api/client';
import type { BookingCreated, BookingRequest, Room } from '@/api/types';
import { PaymentModal, useRefreshBookings } from '@/components/booking';
import { PageHeader } from '@/components/common';
import { VAT, bestPromotion, discounted, isPromotionLive, vnd } from '@/lib/format';

export default function NewBooking() {
  const { message } = App.useApp();
  const nav = useNavigate();
  const refresh = useRefreshBookings();
  const [form] = Form.useForm();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs(), dayjs().add(1, 'day')]);
  const [picked, setPicked] = useState<number[]>([]);
  const [promoOf, setPromoOf] = useState<Record<number, number | undefined>>({});
  const [mode, setMode] = useState<'existing' | 'new'>('new');
  const [done, setDone] = useState<BookingCreated['data'] | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);

  const checkIn = range[0].format('YYYY-MM-DD');
  const checkOut = range[1].format('YYYY-MM-DD');
  const n = Math.max(1, range[1].startOf('day').diff(range[0].startOf('day'), 'day'));

  const rooms = useQuery({ queryKey: ['available', checkIn, checkOut], queryFn: () => roomApi.available(checkIn, checkOut) });
  const promos = useQuery({ queryKey: ['promotions'], queryFn: promotionApi.list });
  const roomPromos = useQuery({ queryKey: ['room-promotions'], queryFn: roomPromotionApi.list });
  const users = useQuery({ queryKey: ['users'], queryFn: () => userApi.list(), enabled: mode === 'existing' });

  const promoById = new Map((promos.data || []).map((p) => [p.id, p]));
  const promoOptions = (roomTypeId?: number) =>
    (roomPromos.data || [])
      .filter((rp) => rp.roomTypeId === roomTypeId && isPromotionLive(promoById.get(rp.promotionId)))
      .map((rp) => ({ value: rp.id, label: `${rp.promotionName} -${promoById.get(rp.promotionId)?.discount}%`, discount: promoById.get(rp.promotionId)?.discount }));

  // Mặc định áp dụng khuyến mãi tốt nhất cho phòng được chọn
  const promoFor = (r: Room) =>
    r.id in promoOf ? promoOf[r.id] : bestPromotion(r.roomType?.id || 0, roomPromos.data || [], promos.data || [])?.id;
  const discountFor = (r: Room) => promoOptions(r.roomType?.id).find((o) => o.value === promoFor(r))?.discount;

  const selectedRooms = (rooms.data || []).filter((r) => picked.includes(r.id));
  const subtotal = selectedRooms.reduce((s, r) => s + discounted(r.roomType?.price || 0, discountFor(r)) * n, 0);

  const customers = useMemo(
    () => (users.data || []).filter((u) => !u.roleName || u.roleName.toUpperCase() === 'CUSTOMER'),
    [users.data],
  );

  const create = useMutation({
    mutationFn: (v: any) => {
      const body: BookingRequest = {
        bookings: selectedRooms.map((r) => ({ roomId: r.id, roomPromotionId: promoFor(r) ?? null, checkInDate: checkIn, checkOutDate: checkOut })),
      };
      if (mode === 'existing') body.customerId = v.customerId;
      else Object.assign(body, { customerName: v.customerName, customerPhone: v.customerPhone, identification: v.identification });
      return bookingApi.create(body);
    },
    onSuccess: (res) => {
      setDone(res.data);
      refresh();
      message.success('Đã tạo đặt phòng');
    },
    onError: (e) => message.error(errMsg(e)),
  });

  if (done)
    return (
      <Card>
        <Result
          status="success"
          title={`Đã tạo đặt phòng cho ${done.bill.customerName}`}
          subTitle={`Hoá đơn #${done.bill.id} · ${done.bookings.map((b) => `P.${b.roomNumber}`).join(', ')} · ${vnd(done.bill.totalAfterTax)}`}
          extra={[
            <Button key="list" type="primary" onClick={() => nav('/admin/bookings')}>
              Tới danh sách đặt phòng
            </Button>,
            <Button key="pay" icon={<QrcodeOutlined />} onClick={() => setPayBill(done.bill.id)}>
              Thu tiền trước
            </Button>,
            <Button
              key="again"
              onClick={() => {
                setDone(null);
                setPicked([]);
                form.resetFields();
              }}
            >
              Đặt tiếp
            </Button>,
          ]}
        />
        <PaymentModal billId={payBill} onClose={() => setPayBill(null)} staff />
      </Card>
    );

  return (
    <>
      <PageHeader title="Đặt phòng tại quầy" subtitle="Chọn ngày → chọn phòng trống → nhập thông tin khách" />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="1. Thời gian lưu trú">
            <DatePicker.RangePicker
              size="large"
              format="DD/MM/YYYY"
              value={range}
              allowClear={false}
              disabledDate={(d) => d.isBefore(dayjs().startOf('day'))}
              onChange={(v) => {
                if (!v?.[0] || !v?.[1]) return;
                setRange([v[0], v[1].isAfter(v[0], 'day') ? v[1] : v[0].add(1, 'day')]);
                setPicked([]);
              }}
            />
            <Typography.Text type="secondary" style={{ marginLeft: 12 }}>
              {n} đêm · nhận 14:00, trả 12:00
            </Typography.Text>
          </Card>
          <Card title={`2. Chọn phòng trống (${rooms.data?.length ?? 0})`} style={{ marginTop: 16 }}>
            {rooms.isError && <Alert type="error" message={errMsg(rooms.error)} />}
            <Table
              rowKey="id"
              size="small"
              loading={rooms.isLoading}
              dataSource={[...(rooms.data || [])].sort((a, b) => a.roomNumber - b.roomNumber)}
              pagination={{ pageSize: 10 }}
              rowSelection={{ selectedRowKeys: picked, onChange: (keys) => setPicked(keys as number[]) }}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: 'Phòng', dataIndex: 'roomNumber', render: (v) => <b>{v}</b> },
                { title: 'Loại', render: (_, r) => r.roomType?.name },
                { title: 'Sức chứa', render: (_, r) => `${r.roomType?.maxOccupancy ?? '—'} khách` },
                { title: 'Giá/đêm', render: (_, r) => vnd(r.roomType?.price) },
                {
                  title: 'Khuyến mãi',
                  render: (_, r) => {
                    const opts = promoOptions(r.roomType?.id);
                    return opts.length ? (
                      <Select
                        size="small"
                        allowClear
                        style={{ width: 180 }}
                        placeholder="Không áp dụng"
                        value={promoFor(r)}
                        options={opts}
                        onChange={(v) => setPromoOf({ ...promoOf, [r.id]: v })}
                      />
                    ) : (
                      '—'
                    );
                  },
                },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="3. Thông tin khách" className="sticky-side">
            <Radio.Group value={mode} onChange={(e) => setMode(e.target.value)} style={{ marginBottom: 16 }}>
              <Radio.Button value="new">Khách vãng lai</Radio.Button>
              <Radio.Button value="existing">Khách có tài khoản</Radio.Button>
            </Radio.Group>
            <Form form={form} layout="vertical" onFinish={(v) => create.mutate(v)}>
              {mode === 'existing' ? (
                <Form.Item name="customerId" label="Khách hàng" rules={[{ required: true, message: 'Chọn khách hàng' }]}>
                  <Select
                    showSearch
                    loading={users.isLoading}
                    placeholder="Tìm theo tên / SĐT"
                    optionFilterProp="label"
                    options={customers.map((u) => ({ value: u.id, label: `${u.name} · ${u.phone || u.email || ''}`, disabled: u.blacklist }))}
                  />
                </Form.Item>
              ) : (
                <>
                  <Form.Item name="customerName" label="Họ tên" rules={[{ required: true }]}>
                    <Input />
                  </Form.Item>
                  <Form.Item
                    name="customerPhone"
                    label="Số điện thoại"
                    rules={[{ required: true, pattern: /^0\d{9,10}$/, message: 'SĐT không hợp lệ' }]}
                    extra="Nếu SĐT đã tồn tại, đặt phòng sẽ gắn vào khách đó"
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item name="identification" label="Số CCCD / Hộ chiếu">
                    <Input />
                  </Form.Item>
                </>
              )}
              <div className="bill-total" style={{ maxWidth: 'none' }}>
                <div>
                  <span>{selectedRooms.length} phòng × {n} đêm</span>
                  <span>{vnd(subtotal)}</span>
                </div>
                <div>
                  <span>VAT 10%</span>
                  <span>{vnd(subtotal * VAT)}</span>
                </div>
                <div className="grand">
                  <span>Tổng cộng</span>
                  <span>{vnd(subtotal * (1 + VAT))}</span>
                </div>
              </div>
              <Space direction="vertical" style={{ width: '100%', marginTop: 16 }}>
                <Button type="primary" htmlType="submit" size="large" block disabled={!picked.length} loading={create.isPending}>
                  Tạo đặt phòng
                </Button>
              </Space>
            </Form>
          </Card>
        </Col>
      </Row>
    </>
  );
}
