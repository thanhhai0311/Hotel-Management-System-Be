import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, App, Button, Card, Col, Drawer, Empty, Popconfirm, Row, Skeleton, Space, Tabs, Typography } from 'antd';
import { CoffeeOutlined, FileTextOutlined, StarOutlined, StopOutlined } from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { bookingApi } from '@/api';
import { errMsg } from '@/api/client';
import type { Booking } from '@/api/types';
import { AddServicesModal, BillView, PaymentModal, useRefreshBookings } from '@/components/booking';
import { BookingStateTag, PayStatusTag } from '@/components/tags';
import { PageHeader } from '@/components/common';
import { ReviewFormModal } from '@/pages/public/Reviews';
import { BookingState, bookingState, fmtDate, fmtDateTime, nights, vnd } from '@/lib/format';

const TABS: { key: BookingState | 'all'; label: string }[] = [
  { key: 'upcoming', label: 'Sắp tới' },
  { key: 'inHouse', label: 'Đang lưu trú' },
  { key: 'checkedOut', label: 'Đã hoàn tất' },
  { key: 'cancelled', label: 'Đã huỷ' },
  { key: 'all', label: 'Tất cả' },
];

export default function MyBookings() {
  const { message } = App.useApp();
  const nav = useNavigate();
  const refresh = useRefreshBookings();
  const [tab, setTab] = useState<string>('upcoming');
  const [billId, setBillId] = useState<number | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);
  const [svcFor, setSvcFor] = useState<Booking | null>(null);
  const [review, setReview] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: ['bookings'], queryFn: bookingApi.list });

  const cancel = useMutation({
    mutationFn: bookingApi.cancel,
    onSuccess: () => {
      message.success('Đã huỷ đặt phòng');
      refresh();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const rows = useMemo(() => (tab === 'all' ? data : data.filter((b) => bookingState(b) === tab)), [data, tab]);

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <PageHeader title="Đặt phòng của tôi" extra={<Button type="primary" onClick={() => nav('/search')}>Đặt thêm phòng</Button>} />
      <Tabs activeKey={tab} onChange={setTab} items={TABS.map((t) => ({ key: t.key, label: `${t.label} (${t.key === 'all' ? data.length : data.filter((b) => bookingState(b) === t.key).length})` }))} />
      {isLoading ? (
        <Skeleton active />
      ) : rows.length === 0 ? (
        <Card>
          <Empty description="Không có đặt phòng nào" />
        </Card>
      ) : (
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          {rows.map((b) => {
            const st = bookingState(b);
            return (
              <Card key={b.id}>
                <Row gutter={[16, 12]} align="middle">
                  <Col xs={24} md={14}>
                    <Space wrap>
                      <Typography.Title level={4} style={{ margin: 0 }}>
                        Phòng {b.roomNumber}
                      </Typography.Title>
                      <Typography.Text type="secondary">{b.roomType}</Typography.Text>
                      <BookingStateTag booking={b} />
                      <PayStatusTag name={b.paymentStatus} />
                    </Space>
                    <div style={{ marginTop: 8 }}>
                      {fmtDate(b.contractCheckInTime)} → {fmtDate(b.contractCheckOutTime)} ·{' '}
                      {nights(b.contractCheckInTime, b.contractCheckOutTime)} đêm
                      {b.promotionName && <Typography.Text type="danger"> · {b.promotionName} -{b.discount}%</Typography.Text>}
                    </div>
                    {b.actualCheckInTime && (
                      <Typography.Text type="secondary">
                        Nhận phòng lúc {fmtDateTime(b.actualCheckInTime)}
                        {b.actualCheckOutTime && ` · Trả phòng lúc ${fmtDateTime(b.actualCheckOutTime)}`}
                      </Typography.Text>
                    )}
                    {!!b.services?.length && (
                      <div>
                        <Typography.Text type="secondary">
                          Dịch vụ: {b.services.map((s) => `${s.serviceName} ×${s.quantity}`).join(', ')}
                        </Typography.Text>
                      </div>
                    )}
                  </Col>
                  <Col xs={24} md={10} style={{ textAlign: 'right' }}>
                    <div style={{ marginBottom: 8 }}>
                      Hoá đơn #{b.billId}: <span className="price">{vnd(b.totalMoney)}</span>
                    </div>
                    <Space wrap style={{ justifyContent: 'flex-end' }}>
                      <Button icon={<FileTextOutlined />} onClick={() => setBillId(b.billId!)}>
                        Hoá đơn
                      </Button>
                      {(st === 'upcoming' || st === 'inHouse') && (
                        <Button icon={<CoffeeOutlined />} onClick={() => setSvcFor(b)}>
                          Gọi dịch vụ
                        </Button>
                      )}
                      {st === 'upcoming' && (
                        <Popconfirm
                          title="Huỷ đặt phòng này?"
                          description="Huỷ sau 30 phút kể từ lúc đặt và trong vòng 1 ngày trước ngày nhận phòng sẽ bị tính 1 lần huỷ muộn."
                          okText="Huỷ phòng"
                          cancelText="Không"
                          onConfirm={() => cancel.mutate(b.id)}
                        >
                          <Button danger icon={<StopOutlined />}>
                            Huỷ
                          </Button>
                        </Popconfirm>
                      )}
                      {st === 'checkedOut' && (
                        <Button type="primary" icon={<StarOutlined />} onClick={() => setReview(true)}>
                          Đánh giá
                        </Button>
                      )}
                    </Space>
                  </Col>
                </Row>
              </Card>
            );
          })}
        </Space>
      )}
      <Alert
        style={{ marginTop: 16 }}
        type="info"
        showIcon
        message="Huỷ quá 3 lần (huỷ muộn) tài khoản sẽ bị tạm khoá chức năng đặt phòng. Liên hệ lễ tân để được hỗ trợ."
      />
      <Drawer open={billId !== null} onClose={() => setBillId(null)} width={720} title="Chi tiết hoá đơn" destroyOnHidden>
        {billId !== null && <BillView billId={billId} onPay={() => setPayBill(billId)} />}
      </Drawer>
      <PaymentModal billId={payBill} onClose={() => setPayBill(null)} />
      <AddServicesModal booking={svcFor} onClose={() => setSvcFor(null)} />
      <ReviewFormModal open={review} onClose={() => setReview(false)} />
    </div>
  );
}
