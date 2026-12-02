import { ReactNode } from 'react';
import { Button, Card, Divider, Empty, List, Space, Typography } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { useCart } from '@/store/cart';
import { VAT, discounted, fmtDate, nights, vnd } from '@/lib/format';

// Tóm tắt giỏ đặt phòng: phòng đã chọn, số đêm, tạm tính, VAT, tổng
export function CartSummary({ action, readonly }: { action?: ReactNode; readonly?: boolean }) {
  const { items, checkIn, checkOut, remove } = useCart();
  const n = nights(checkIn, checkOut);
  const subtotal = items.reduce((s, i) => s + discounted(i.price, i.discount) * n, 0);
  return (
    <Card title="Đặt phòng của bạn" className="sticky-side">
      {items.length === 0 ? (
        <Empty description="Chưa chọn phòng nào" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <>
          <Typography.Text type="secondary">
            {fmtDate(checkIn)} → {fmtDate(checkOut)} · {n} đêm
          </Typography.Text>
          <List
            size="small"
            dataSource={items}
            renderItem={(i) => (
              <List.Item
                actions={readonly ? [] : [<Button key="x" type="text" size="small" icon={<CloseOutlined />} onClick={() => remove(i.roomId)} />]}
              >
                <List.Item.Meta
                  title={`Phòng ${i.roomNumber} · ${i.roomTypeName}`}
                  description={
                    <Space size={4} wrap>
                      {i.discount ? <span className="price-old">{vnd(i.price)}</span> : null}
                      <span>{vnd(discounted(i.price, i.discount))}/đêm</span>
                      {i.discount ? <span className="discount-badge">-{i.discount}%</span> : null}
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
          <Divider style={{ margin: '8px 0' }} />
          <div className="bill-total" style={{ maxWidth: 'none', marginTop: 0 }}>
            <div>
              <span>Tạm tính</span>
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
        </>
      )}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </Card>
  );
}
