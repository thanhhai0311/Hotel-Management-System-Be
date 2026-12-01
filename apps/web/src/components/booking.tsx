import { useMemo, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Col,
  Descriptions,
  Divider,
  Empty,
  Image,
  InputNumber,
  List,
  Modal,
  Popconfirm,
  Result,
  Row,
  Skeleton,
  Space,
  Table,
  Typography,
  Upload,
} from 'antd';
import type { UploadFile } from 'antd';
import { CameraOutlined, PrinterOutlined, QrcodeOutlined, DollarOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { billApi, bookingApi, bookingServiceApi, serviceApi } from '@/api';
import { errMsg } from '@/api/client';
import type { Bill, Booking } from '@/api/types';
import { HOTEL } from '@/lib/constants';
import { fmtDate, fmtDateTime, vnd } from '@/lib/format';
import { PayStatusTag, ServiceStatusTag } from './tags';
import { filesOf } from './common';

// Làm mới mọi dữ liệu liên quan tới đặt phòng sau một thao tác
export const useRefreshBookings = () => {
  const qc = useQueryClient();
  return () =>
    ['bookings', 'bills', 'bill', 'rooms', 'booking-services', 'bill-status', 'payment-info'].forEach((k) =>
      qc.invalidateQueries({ queryKey: [k] }),
    );
};

// Trả phòng 1 booking; nếu hoá đơn chưa thanh toán thì mở màn hình thanh toán
export const useCheckOut = (openPayment: (billId: number) => void) => {
  const { message } = App.useApp();
  const refresh = useRefreshBookings();
  return useMutation({
    mutationFn: (b: Booking) => bookingApi.checkOut(b.id),
    onSuccess: (_, b) => {
      message.success(`Phòng ${b.roomNumber} đã trả phòng`);
      refresh();
      if (b.billId && b.paymentStatus !== 'Completed') openPayment(b.billId);
    },
    onError: (e) => message.error(errMsg(e)),
  });
};

/* ---------------------------- Thanh toán VietQR ---------------------------- */
export function PaymentModal({
  billId,
  onClose,
  staff,
}: {
  billId: number | null;
  onClose: () => void;
  staff?: boolean;
}) {
  const { message } = App.useApp();
  const refresh = useRefreshBookings();
  const open = billId !== null;
  const info = useQuery({
    queryKey: ['payment-info', billId],
    queryFn: () => billApi.paymentInfo(billId!),
    enabled: open,
  });
  const st = useQuery({
    queryKey: ['bill-status', billId],
    queryFn: () => billApi.status(billId!),
    enabled: open,
    // Polling chờ webhook SePay xác nhận chuyển khoản
    refetchInterval: (q) => (q.state.data?.status === 'PAID' ? false : 4000),
  });
  const confirm = useMutation({
    mutationFn: (method: 1 | 2) => billApi.confirm(billId!, method),
    onSuccess: () => {
      message.success('Đã thanh toán và trả phòng cho toàn bộ hoá đơn');
      refresh();
    },
    onError: (e) => message.error(errMsg(e)),
  });
  const paid = st.data?.status === 'PAID';
  const d = info.data;

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={720} title={`Thanh toán hoá đơn #${billId ?? ''}`} destroyOnHidden>
      {paid ? (
        <Result status="success" title="Hoá đơn đã được thanh toán" extra={<Button onClick={onClose}>Đóng</Button>} />
      ) : info.isLoading ? (
        <Skeleton active />
      ) : info.isError ? (
        <Alert type="error" message={errMsg(info.error)} />
      ) : (
        d && (
          <Row gutter={24}>
            <Col xs={24} md={11} style={{ textAlign: 'center' }}>
              <Image src={d.qrUrl} alt="VietQR" style={{ maxWidth: 280, borderRadius: 12 }} />
              <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
                Quét mã bằng app ngân hàng / ví điện tử
              </Typography.Paragraph>
            </Col>
            <Col xs={24} md={13}>
              <Descriptions column={1} size="small" bordered>
                <Descriptions.Item label="Khách hàng">{d.customerName}</Descriptions.Item>
                <Descriptions.Item label="Phòng">{d.roomNumbers.join(', ')}</Descriptions.Item>
                <Descriptions.Item label="Số tiền">
                  <Typography.Text strong style={{ fontSize: 18, color: '#cf1322' }}>
                    {vnd(d.totalAmount)}
                  </Typography.Text>
                </Descriptions.Item>
                <Descriptions.Item label="Nội dung CK">
                  <Typography.Text copyable strong>
                    {d.paymentContent}
                  </Typography.Text>
                </Descriptions.Item>
              </Descriptions>
              <Alert
                style={{ marginTop: 12 }}
                type="info"
                showIcon
                message="Hệ thống tự động xác nhận khi nhận được chuyển khoản đúng nội dung (qua SePay)."
              />
              {staff && (
                <>
                  <Divider plain>Lễ tân xác nhận thủ công</Divider>
                  <Typography.Paragraph type="secondary">
                    Xác nhận thanh toán sẽ <b>trả phòng toàn bộ</b> các phòng trong hoá đơn và chuyển phòng về trạng thái trống.
                  </Typography.Paragraph>
                  <Space wrap>
                    <Popconfirm title="Xác nhận đã nhận tiền mặt?" onConfirm={() => confirm.mutate(2)}>
                      <Button type="primary" icon={<DollarOutlined />} loading={confirm.isPending}>
                        Thu tiền mặt
                      </Button>
                    </Popconfirm>
                    <Popconfirm title="Xác nhận đã nhận chuyển khoản?" onConfirm={() => confirm.mutate(1)}>
                      <Button icon={<QrcodeOutlined />} loading={confirm.isPending}>
                        Đã nhận chuyển khoản
                      </Button>
                    </Popconfirm>
                  </Space>
                </>
              )}
            </Col>
          </Row>
        )
      )}
    </Modal>
  );
}

/* ------------------------------- Hoá đơn ------------------------------- */
// Escape dữ liệu người dùng trước khi đưa vào HTML in hoá đơn
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function printBill(b: Bill) {
  const rows = b.bookingRooms
    .map(
      (r) => `<tr><td>Phòng ${esc(r.roomNumber)} – ${esc(r.roomType)}<br/><small>${fmtDateTime(r.checkIn)} → ${fmtDateTime(
        r.checkOut,
      )}</small></td><td style="text-align:right">${vnd(r.roomPrice)}/đêm</td></tr>${r.services
        .map(
          (s) =>
            `<tr><td style="padding-left:24px">• ${esc(s.serviceName)} × ${esc(s.quantity)}</td><td style="text-align:right">${vnd(
              s.totalPrice,
            )}</td></tr>`,
        )
        .join('')}`,
    )
    .join('');
  const w = window.open('', '_blank', 'width=720,height=900');
  if (!w) return;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Hoá đơn #${esc(b.id)}</title>
  <style>body{font-family:system-ui,sans-serif;padding:32px;color:#111}h1{margin:0}table{width:100%;border-collapse:collapse;margin:16px 0}
  td{padding:8px;border-bottom:1px solid #eee;vertical-align:top}.tot td{border:none;font-size:15px}.big{font-size:20px;font-weight:700}</style></head>
  <body><h1>${HOTEL.name}</h1><div>${HOTEL.address} · Hotline ${HOTEL.hotline}</div><hr/>
  <h2>HOÁ ĐƠN THANH TOÁN #${esc(b.id)}</h2>
  <div>Khách hàng: <b>${esc(b.customerName)}</b> · SĐT: ${esc(b.phoneNumber)}</div>
  <div>Ngày: ${fmtDateTime(b.paymentDate)} · Phương thức: ${esc(b.paymentMethod ?? '—')} · Trạng thái: ${esc(b.paymentStatus)}</div>
  <table>${rows}</table>
  <table class="tot"><tr><td>Tạm tính</td><td style="text-align:right">${vnd(b.totalBeforeTax)}</td></tr>
  <tr><td>VAT</td><td style="text-align:right">${vnd(b.totalAfterTax - b.totalBeforeTax)}</td></tr>
  <tr><td class="big">Tổng cộng</td><td class="big" style="text-align:right">${vnd(b.totalAfterTax)}</td></tr></table>
  <p style="text-align:center;margin-top:48px">Cảm ơn quý khách và hẹn gặp lại!</p>
  <script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}

export function BillView({ billId, onPay }: { billId: number; onPay?: () => void }) {
  const { data: b, isLoading } = useQuery({ queryKey: ['bill', billId], queryFn: () => billApi.get(billId) });
  if (isLoading) return <Skeleton active />;
  if (!b) return <Empty />;
  const payable = b.paymentStatus === 'Pending' || b.paymentStatus === 'Checked-in';
  return (
    <>
      <Descriptions column={{ xs: 1, sm: 2 }} size="small" bordered>
        <Descriptions.Item label="Mã hoá đơn">#{b.id}</Descriptions.Item>
        <Descriptions.Item label="Trạng thái">
          <PayStatusTag name={b.paymentStatus} />
        </Descriptions.Item>
        <Descriptions.Item label="Khách hàng">{b.customerName}</Descriptions.Item>
        <Descriptions.Item label="Điện thoại">{b.phoneNumber || '—'}</Descriptions.Item>
        <Descriptions.Item label="Ngày tạo">{fmtDateTime(b.paymentDate)}</Descriptions.Item>
        <Descriptions.Item label="Phương thức">{b.paymentMethod || '—'}</Descriptions.Item>
      </Descriptions>
      <Table
        style={{ marginTop: 16 }}
        size="small"
        rowKey="bookingRoomId"
        pagination={false}
        dataSource={b.bookingRooms}
        expandable={{
          rowExpandable: (r) => r.services.length > 0,
          expandedRowRender: (r) => (
            <List
              size="small"
              dataSource={r.services}
              renderItem={(s) => (
                <List.Item extra={vnd(s.totalPrice)}>
                  {s.serviceName} × {s.quantity} {s.unit ? `(${s.unit})` : ''} — {vnd(s.price)}
                </List.Item>
              )}
            />
          ),
        }}
        columns={[
          { title: 'Phòng', dataIndex: 'roomNumber', render: (v, r) => <b>{v}{r.status === 0 && <Typography.Text type="danger"> (huỷ)</Typography.Text>}</b> },
          { title: 'Loại', dataIndex: 'roomType' },
          { title: 'Giá/đêm', dataIndex: 'roomPrice', render: vnd },
          { title: 'Nhận phòng', dataIndex: 'checkIn', render: fmtDateTime },
          { title: 'Trả phòng', dataIndex: 'checkOut', render: fmtDateTime },
          { title: 'Dịch vụ', render: (_, r) => r.services.length },
        ]}
      />
      <div className="bill-total">
        <div>
          <span>Tạm tính</span>
          <span>{vnd(b.totalBeforeTax)}</span>
        </div>
        <div>
          <span>VAT (10%)</span>
          <span>{vnd(b.totalAfterTax - b.totalBeforeTax)}</span>
        </div>
        <div className="grand">
          <span>Tổng cộng</span>
          <span>{vnd(b.totalAfterTax)}</span>
        </div>
      </div>
      <Space style={{ marginTop: 16 }} wrap>
        <Button icon={<PrinterOutlined />} onClick={() => printBill(b)}>
          In hoá đơn
        </Button>
        {payable && onPay && (
          <Button type="primary" icon={<QrcodeOutlined />} onClick={onPay}>
            Thanh toán
          </Button>
        )}
      </Space>
    </>
  );
}

/* ------------------------------- Check-in ------------------------------- */
export function CheckInModal({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const { message } = App.useApp();
  const refresh = useRefreshBookings();
  const [files, setFiles] = useState<UploadFile[]>([]);
  const m = useMutation({
    mutationFn: async () => {
      await bookingApi.checkIn(booking!.id, filesOf(files)[0]);
      // Đánh dấu hoá đơn "Đã nhận phòng" (chỉ áp dụng khi hoá đơn đang chờ)
      if (booking!.billId && booking!.paymentStatus === 'Pending') await billApi.markCheckedIn(booking!.billId).catch(() => null);
    },
    onSuccess: () => {
      message.success(`Đã nhận phòng ${booking!.roomNumber}`);
      setFiles([]);
      refresh();
      onClose();
    },
    onError: (e) => message.error(errMsg(e)),
  });
  return (
    <Modal
      open={!!booking}
      title={`Nhận phòng ${booking?.roomNumber ?? ''}`}
      onCancel={onClose}
      onOk={() => m.mutate()}
      okText="Xác nhận nhận phòng"
      cancelText="Huỷ"
      confirmLoading={m.isPending}
      destroyOnHidden
    >
      {booking && (
        <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
          <Descriptions.Item label="Khách">{booking.customerName} · {booking.customerPhone}</Descriptions.Item>
          <Descriptions.Item label="Lưu trú">
            {fmtDate(booking.contractCheckInTime)} → {fmtDate(booking.contractCheckOutTime)}
          </Descriptions.Item>
        </Descriptions>
      )}
      <Typography.Paragraph>Ảnh CCCD/Hộ chiếu (không bắt buộc, tự xoá sau 30 ngày kể từ khi trả phòng):</Typography.Paragraph>
      <Upload
        listType="picture-card"
        accept="image/*"
        capture="environment"
        maxCount={1}
        fileList={files}
        beforeUpload={() => false}
        onChange={({ fileList }) => setFiles(fileList)}
      >
        {files.length === 0 && (
          <div>
            <CameraOutlined />
            <div style={{ marginTop: 6 }}>Chụp / chọn ảnh</div>
          </div>
        )}
      </Upload>
    </Modal>
  );
}

/* ---------------------------- Gọi dịch vụ phòng ---------------------------- */
export function AddServicesModal({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const { message } = App.useApp();
  const refresh = useRefreshBookings();
  const [qty, setQty] = useState<Record<number, number>>({});
  const { data: services = [], isLoading } = useQuery({ queryKey: ['services'], queryFn: serviceApi.list, enabled: !!booking });
  const ordered = useQuery({
    queryKey: ['booking-services', 'room', booking?.id],
    queryFn: () => bookingServiceApi.byBooking(booking!.id),
    enabled: !!booking,
  });
  const available = useMemo(() => services.filter((s) => s.isAvaiable !== 0), [services]);
  const total = available.reduce((sum, s) => sum + (qty[s.id] || 0) * s.price, 0);
  const count = Object.values(qty).reduce((n, q) => n + (q || 0), 0);
  const m = useMutation({
    mutationFn: () =>
      bookingServiceApi.add(
        booking!.id,
        Object.entries(qty)
          .filter(([, q]) => q > 0)
          .map(([serviceId, quantity]) => ({ serviceId: Number(serviceId), quantity })),
      ),
    onSuccess: () => {
      message.success('Đã gọi dịch vụ');
      setQty({});
      refresh();
      onClose();
    },
    onError: (e) => message.error(errMsg(e)),
  });
  return (
    <Modal
      open={!!booking}
      width={720}
      title={`Gọi dịch vụ — phòng ${booking?.roomNumber ?? ''}`}
      onCancel={onClose}
      onOk={() => m.mutate()}
      okText={`Xác nhận (${vnd(total)})`}
      okButtonProps={{ disabled: count <= 0 }}
      cancelText="Đóng"
      confirmLoading={m.isPending}
      destroyOnHidden
    >
      <Table
        size="small"
        rowKey="id"
        loading={isLoading}
        pagination={false}
        scroll={{ y: 320 }}
        dataSource={available}
        columns={[
          {
            title: 'Dịch vụ',
            dataIndex: 'name',
            render: (v, s) => (
              <Space>
                {s.imageUrls?.[0] && <img src={s.imageUrls[0]} alt="" className="thumb-sm" />}
                <div>
                  <div>{v}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {s.categoryName}
                  </Typography.Text>
                </div>
              </Space>
            ),
          },
          { title: 'Đơn giá', dataIndex: 'price', render: (v, s) => `${vnd(v)}${s.unit ? ` / ${s.unit}` : ''}` },
          {
            title: 'Số lượng',
            width: 120,
            render: (_, s) => (
              <InputNumber min={0} max={99} value={qty[s.id] || 0} onChange={(v) => setQty({ ...qty, [s.id]: v || 0 })} />
            ),
          },
        ]}
      />
      {(ordered.data?.length ?? 0) > 0 && (
        <>
          <Divider plain>Đã gọi trước đó</Divider>
          <List
            size="small"
            dataSource={ordered.data}
            renderItem={(s) => (
              <List.Item extra={<ServiceStatusTag status={s.status} />}>
                {s.serviceName} × {s.quantity} — {vnd(s.totalPrice)}
              </List.Item>
            )}
          />
        </>
      )}
    </Modal>
  );
}
