import { useState } from 'react';
import { Button, Card, Drawer, Space, Table } from 'antd';
import { EyeOutlined, QrcodeOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { billApi } from '@/api';
import { BillView, PaymentModal } from '@/components/booking';
import { PayStatusTag } from '@/components/tags';
import { PageHeader } from '@/components/common';
import { fmtDateTime, vnd } from '@/lib/format';

export default function MyBills() {
  const [billId, setBillId] = useState<number | null>(null);
  const [payBill, setPayBill] = useState<number | null>(null);
  const { data = [], isLoading } = useQuery({ queryKey: ['bills'], queryFn: billApi.list });

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <PageHeader title="Hoá đơn của tôi" />
      <Card>
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={data}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: 'Mã', dataIndex: 'id', render: (v) => <b>#{v}</b> },
            { title: 'Ngày tạo', dataIndex: 'paymentDate', render: fmtDateTime },
            { title: 'Phòng', render: (_, b) => b.bookingRooms.map((r) => r.roomNumber).join(', ') },
            { title: 'Tổng tiền', dataIndex: 'totalAfterTax', render: (v) => <span className="price" style={{ fontSize: 15 }}>{vnd(v)}</span> },
            { title: 'Trạng thái', dataIndex: 'paymentStatus', render: (v) => <PayStatusTag name={v} /> },
            { title: 'Phương thức', dataIndex: 'paymentMethod', render: (v) => v || '—' },
            {
              title: '',
              render: (_, b) => (
                <Space>
                  <Button icon={<EyeOutlined />} onClick={() => setBillId(b.id)}>
                    Xem
                  </Button>
                  {(b.paymentStatus === 'Pending' || b.paymentStatus === 'Checked-in') && (
                    <Button type="primary" icon={<QrcodeOutlined />} onClick={() => setPayBill(b.id)}>
                      Thanh toán
                    </Button>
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
      <PaymentModal billId={payBill} onClose={() => setPayBill(null)} />
    </div>
  );
}
