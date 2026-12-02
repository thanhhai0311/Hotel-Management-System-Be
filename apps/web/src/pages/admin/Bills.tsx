import { useMemo, useState } from 'react';
import { App, Button, Card, Col, Drawer, Input, Popconfirm, Row, Segmented, Space, Statistic, Table, Tooltip, Typography } from 'antd';
import { CheckCircleOutlined, EyeOutlined, QrcodeOutlined, SearchOutlined } from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { billApi } from '@/api';
import { errMsg } from '@/api/client';
import { BillView, PaymentModal, useRefreshBookings } from '@/components/booking';
import { PageHeader } from '@/components/common';
import { PayStatusTag } from '@/components/tags';
import { PAY_STATUS } from '@/lib/constants';
import { fmtDateTime, vnd } from '@/lib/format';

export default function Bills() {
  const { message } = App.useApp();
  const refresh = useRefreshBookings();
  const { data = [], isLoading } = useQuery({ queryKey: ['bills'], queryFn: billApi.list });
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [billId, setBillId] = useState<number | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);

  const markIn = useMutation({
    mutationFn: billApi.markCheckedIn,
    onSuccess: () => {
      message.success('Đã chuyển hoá đơn sang "Đã nhận phòng"');
      refresh();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return data
      .filter((b) => status === 'all' || b.paymentStatus === status)
      .filter(
        (b) =>
          !kw ||
          [b.id, b.customerName, b.phoneNumber, ...b.bookingRooms.map((r) => r.roomNumber)].some((x) =>
            String(x ?? '').toLowerCase().includes(kw),
          ),
      );
  }, [data, status, q]);

  const sum = (s: string[]) => data.filter((b) => s.includes(b.paymentStatus || '')).reduce((t, b) => t + b.totalAfterTax, 0);

  return (
    <>
      <PageHeader title="Hoá đơn" subtitle="Theo dõi công nợ, thu tiền, in hoá đơn" />
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Đã thu" value={vnd(sum(['Completed']))} valueStyle={{ color: '#389e0d' }} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Chờ thanh toán" value={vnd(sum(['Pending', 'Checked-in']))} valueStyle={{ color: '#d46b08' }} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Tổng số hoá đơn" value={data.length} />
          </Card>
        </Col>
      </Row>
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented
            value={status}
            onChange={(v) => setStatus(v as string)}
            options={[
              { value: 'all', label: 'Tất cả' },
              ...Object.entries(PAY_STATUS).map(([k, v]) => ({ value: k, label: `${v.label} (${data.filter((b) => b.paymentStatus === k).length})` })),
            ]}
          />
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Mã HĐ, tên, SĐT, số phòng"
            style={{ width: 260 }}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </Space>
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 15, showTotal: (t) => `${t} hoá đơn` }}
          columns={[
            { title: 'Mã', dataIndex: 'id', render: (v) => <b>#{v}</b> },
            { title: 'Ngày tạo', dataIndex: 'paymentDate', render: fmtDateTime },
            {
              title: 'Khách hàng',
              render: (_, b) => (
                <>
                  <b>{b.customerName}</b>
                  <br />
                  <Typography.Text type="secondary">{b.phoneNumber}</Typography.Text>
                </>
              ),
            },
            { title: 'Phòng', render: (_, b) => b.bookingRooms.map((r) => r.roomNumber).join(', ') },
            {
              title: 'Tổng tiền',
              dataIndex: 'totalAfterTax',
              sorter: (a, b) => a.totalAfterTax - b.totalAfterTax,
              render: (v) => <b>{vnd(v)}</b>,
            },
            { title: 'Trạng thái', dataIndex: 'paymentStatus', render: (v) => <PayStatusTag name={v} /> },
            { title: 'Phương thức', dataIndex: 'paymentMethod', render: (v) => v || '—' },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, b) => (
                <Space>
                  <Tooltip title="Chi tiết">
                    <Button size="small" icon={<EyeOutlined />} onClick={() => setBillId(b.id)} />
                  </Tooltip>
                  {(b.paymentStatus === 'Pending' || b.paymentStatus === 'Checked-in') && (
                    <Button size="small" type="primary" icon={<QrcodeOutlined />} onClick={() => setPayBill(b.id)}>
                      Thu tiền
                    </Button>
                  )}
                  {b.paymentStatus === 'Pending' && (
                    <Popconfirm title="Đánh dấu khách đã nhận phòng?" onConfirm={() => markIn.mutate(b.id)}>
                      <Tooltip title="Đánh dấu đã nhận phòng">
                        <Button size="small" icon={<CheckCircleOutlined />} />
                      </Tooltip>
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>
      <Drawer open={billId !== null} onClose={() => setBillId(null)} width={720} title="Chi tiết hoá đơn" destroyOnHidden>
        {billId !== null && <BillView billId={billId} onPay={() => setPayBill(billId)} />}
      </Drawer>
      <PaymentModal billId={payBill} onClose={() => setPayBill(null)} staff />
    </>
  );
}
