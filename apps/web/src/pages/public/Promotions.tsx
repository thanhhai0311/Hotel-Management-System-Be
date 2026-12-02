import { useNavigate } from 'react-router-dom';
import { Button, Card, Col, Empty, Row, Skeleton, Space, Tag, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { promotionApi, roomPromotionApi } from '@/api';
import { PageHeader } from '@/components/common';
import { PLACEHOLDER_IMG, fmtDate, isPromotionLive } from '@/lib/format';

export default function Promotions() {
  const nav = useNavigate();
  const promos = useQuery({ queryKey: ['promotions'], queryFn: promotionApi.list });
  const roomPromos = useQuery({ queryKey: ['room-promotions'], queryFn: roomPromotionApi.list });
  const list = [...(promos.data || [])].sort((a, b) => Number(isPromotionLive(b)) - Number(isPromotionLive(a)));

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <PageHeader title="Ưu đãi & khuyến mãi" subtitle="Giảm giá được áp dụng tự động khi bạn chọn phòng" />
      {promos.isLoading ? (
        <Skeleton active />
      ) : list.length === 0 ? (
        <Empty description="Hiện chưa có chương trình khuyến mãi" />
      ) : (
        <Row gutter={[16, 16]}>
          {list.map((p) => {
            const live = isPromotionLive(p);
            const types = (roomPromos.data || []).filter((rp) => rp.promotionId === p.id);
            return (
              <Col xs={24} md={12} lg={8} xxl={6} key={p.id}>
                <Card
                  cover={<img className="cover-img" src={p.banner || PLACEHOLDER_IMG} alt={p.name} style={{ opacity: live ? 1 : 0.5 }} />}
                  actions={[
                    <Button key="b" type="link" disabled={!live} onClick={() => nav('/search')}>
                      Đặt ngay
                    </Button>,
                  ]}
                >
                  <Space style={{ marginBottom: 8 }} wrap>
                    <span className="discount-badge">-{p.discount}%</span>
                    {live ? <Tag color="green">Đang diễn ra</Tag> : <Tag>Đã kết thúc / chưa bắt đầu</Tag>}
                  </Space>
                  <Typography.Title level={4} style={{ margin: '4px 0' }}>
                    {p.name}
                  </Typography.Title>
                  <Typography.Paragraph type="secondary">{p.details}</Typography.Paragraph>
                  <Typography.Text type="secondary">
                    {fmtDate(p.startTime)} → {fmtDate(p.endTime)}
                  </Typography.Text>
                  {types.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      Áp dụng:{' '}
                      {types.map((t) => (
                        <Tag key={t.id} color="blue">
                          {t.roomTypeName}
                        </Tag>
                      ))}
                    </div>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
}
