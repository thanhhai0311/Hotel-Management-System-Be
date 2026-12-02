import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, App, Button, Card, Checkbox, Col, Descriptions, Empty, Result, Row, Space, Typography } from 'antd';
import { QrcodeOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { bookingApi } from '@/api';
import { errMsg } from '@/api/client';
import type { BookingCreated } from '@/api/types';
import { CartSummary } from '@/components/CartSummary';
import { PaymentModal } from '@/components/booking';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { HOTEL } from '@/lib/constants';
import { vnd } from '@/lib/format';

export default function Checkout() {
  const { message } = App.useApp();
  const nav = useNavigate();
  const { token, userId, me } = useAuth();
  const cart = useCart();
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState<BookingCreated['data'] | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);

  const m = useMutation({
    mutationFn: () =>
      bookingApi.create({
        customerId: userId!,
        bookings: cart.items.map((i) => ({
          roomId: i.roomId,
          roomPromotionId: i.roomPromotionId ?? null,
          checkInDate: cart.checkIn!,
          checkOutDate: cart.checkOut!,
        })),
      }),
    onSuccess: (res) => {
      setDone(res.data);
      cart.clear();
      message.success('Đặt phòng thành công!');
    },
    onError: (e) => message.error(errMsg(e)),
  });

  if (done)
    return (
      <div className="container" style={{ paddingTop: 32 }}>
        <Card>
          <Result
            status="success"
            title="Đặt phòng thành công!"
            subTitle={`Mã hoá đơn #${done.bill.id} · Tổng thanh toán ${vnd(done.bill.totalAfterTax)} (đã gồm VAT)`}
            extra={[
              <Button key="pay" type="primary" icon={<QrcodeOutlined />} onClick={() => setPayBill(done.bill.id)}>
                Thanh toán online (VietQR)
              </Button>,
              <Button key="list" onClick={() => nav('/account/bookings')}>
                Xem đặt phòng của tôi
              </Button>,
            ]}
          >
            <Descriptions column={1} size="small" bordered>
              {done.bookings.map((b) => (
                <Descriptions.Item key={b.id} label={`Phòng ${b.roomNumber}`}>
                  {b.roomType} · nhận {b.contractCheckInTime.replace('T', ' ')} · trả {b.contractCheckOutTime.replace('T', ' ')}
                </Descriptions.Item>
              ))}
            </Descriptions>
            <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
              Bạn có thể thanh toán ngay hoặc thanh toán tại quầy khi trả phòng.
            </Typography.Paragraph>
          </Result>
        </Card>
        <PaymentModal billId={payBill} onClose={() => setPayBill(null)} />
      </div>
    );

  if (!cart.items.length)
    return (
      <div className="container" style={{ paddingTop: 32 }}>
        <Card>
          <Empty description="Bạn chưa chọn phòng nào">
            <Button type="primary" onClick={() => nav('/search')}>
              Tìm phòng trống
            </Button>
          </Empty>
        </Card>
      </div>
    );

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <Typography.Title level={2}>Xác nhận đặt phòng</Typography.Title>
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={15}>
          <Card title="Thông tin khách">
            {!token ? (
              <Alert
                type="info"
                showIcon
                message="Vui lòng đăng nhập để hoàn tất đặt phòng"
                action={
                  <Space>
                    <Button type="primary" onClick={() => nav('/login?redirect=/checkout')}>
                      Đăng nhập
                    </Button>
                    <Link to="/register">Đăng ký</Link>
                  </Space>
                }
              />
            ) : (
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label="Họ tên">{me?.name || '—'}</Descriptions.Item>
                <Descriptions.Item label="Email">{me?.username || '—'}</Descriptions.Item>
                <Descriptions.Item label="Điện thoại">{me?.phone || '—'}</Descriptions.Item>
              </Descriptions>
            )}
          </Card>
          <Card title="Chính sách đặt phòng" style={{ marginTop: 16 }}>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              <li>Nhận phòng từ {HOTEL.checkIn}, trả phòng trước {HOTEL.checkOut}.</li>
              <li>Giá phòng chưa bao gồm VAT 10%. Dịch vụ phát sinh được cộng vào hoá đơn.</li>
              <li>Huỷ miễn phí trong 30 phút sau khi đặt hoặc trước ngày nhận phòng ít nhất 1 ngày.</li>
              <li>Huỷ muộn từ 3 lần trở lên, tài khoản sẽ bị tạm khoá chức năng đặt phòng.</li>
              <li>Thanh toán: chuyển khoản VietQR (xác nhận tự động) hoặc tại quầy lễ tân.</li>
            </ul>
            <Checkbox checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: 16 }}>
              Tôi đã đọc và đồng ý với chính sách của khách sạn
            </Checkbox>
          </Card>
        </Col>
        <Col xs={24} lg={9}>
          <CartSummary
            action={
              <Button
                type="primary"
                size="large"
                block
                disabled={!token || !agree}
                loading={m.isPending}
                onClick={() => m.mutate()}
              >
                Xác nhận đặt phòng
              </Button>
            }
          />
        </Col>
      </Row>
    </div>
  );
}
