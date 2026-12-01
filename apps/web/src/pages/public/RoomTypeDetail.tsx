import { useParams } from 'react-router-dom';
import { Card, Col, Descriptions, Empty, Image, Rate, Result, Row, Skeleton, Space, Tag, Typography, List } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { promotionApi, reviewApi, roomPromotionApi, roomTypeApi } from '@/api';
import { DateSearch } from '@/components/DateSearch';
import { AmenityList } from '@/components/tags';
import { useCart } from '@/store/cart';
import { HOTEL } from '@/lib/constants';
import { PLACEHOLDER_IMG, bestPromotion, discounted, fmtDate, vnd } from '@/lib/format';

export default function RoomTypeDetail() {
  const id = Number(useParams().id);
  const { checkIn, checkOut } = useCart();
  const { data: t, isLoading, isError } = useQuery({ queryKey: ['room-type', id], queryFn: () => roomTypeApi.get(id) });
  const promos = useQuery({ queryKey: ['promotions'], queryFn: promotionApi.list });
  const roomPromos = useQuery({ queryKey: ['room-promotions'], queryFn: roomPromotionApi.list });
  const reviews = useQuery({ queryKey: ['reviews', 'ROOM'], queryFn: () => reviewApi.search({ type: 'ROOM', page: 0, size: 5 }) });

  if (isLoading) return <div className="container" style={{ paddingTop: 24 }}><Skeleton active /></div>;
  if (isError || !t) return <Result status="404" title="Không tìm thấy loại phòng" />;

  const promo = bestPromotion(t.id, roomPromos.data || [], promos.data || []);
  const images = t.images?.length ? t.images : [PLACEHOLDER_IMG];

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <Image.PreviewGroup>
        <Row gutter={[8, 8]}>
          <Col xs={24} md={16}>
            <Image src={images[0]} width="100%" height={400} style={{ objectFit: 'cover', borderRadius: 12 }} />
          </Col>
          <Col xs={24} md={8}>
            <Row gutter={[8, 8]}>
              {images.slice(1, 3).map((src) => (
                <Col span={24} key={src}>
                  <Image src={src} width="100%" height={196} style={{ objectFit: 'cover', borderRadius: 12 }} />
                </Col>
              ))}
            </Row>
          </Col>
        </Row>
        <div style={{ display: 'none' }}>
          {images.slice(3).map((src) => (
            <Image key={src} src={src} />
          ))}
        </div>
      </Image.PreviewGroup>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={16}>
          <Card>
            <Typography.Title level={2} style={{ marginTop: 0 }}>
              {t.name}
            </Typography.Title>
            <Typography.Paragraph>{t.details}</Typography.Paragraph>
            <Descriptions column={{ xs: 1, sm: 3 }} bordered size="small">
              <Descriptions.Item label="Diện tích">{t.area ? `${t.area} m²` : '—'}</Descriptions.Item>
              <Descriptions.Item label="Số giường">{t.bedCount ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Sức chứa">{t.maxOccupancy ? `${t.maxOccupancy} khách` : '—'}</Descriptions.Item>
            </Descriptions>
            <Typography.Title level={4}>Tiện nghi phòng</Typography.Title>
            <AmenityList value={t} />
            <Typography.Title level={4}>Chính sách</Typography.Title>
            <ul>
              <li>Nhận phòng từ {HOTEL.checkIn}, trả phòng trước {HOTEL.checkOut}.</li>
              <li>Huỷ miễn phí trong 30 phút sau khi đặt, hoặc trước ngày nhận phòng ít nhất 1 ngày.</li>
              <li>Huỷ muộn quá 3 lần, tài khoản sẽ bị tạm khoá tính năng đặt phòng.</li>
              <li>Xuất trình CCCD/Hộ chiếu khi nhận phòng.</li>
            </ul>
          </Card>

          <Card title="Đánh giá về phòng" style={{ marginTop: 16 }}>
            {reviews.data?.items.length ? (
              <List
                dataSource={reviews.data.items}
                renderItem={(r) => (
                  <List.Item>
                    <List.Item.Meta
                      title={
                        <Space>
                          {r.customerName}
                          <Rate disabled value={r.star} style={{ fontSize: 13 }} />
                        </Space>
                      }
                      description={`${r.details} · ${fmtDate(r.day)}`}
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có đánh giá" />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card className="sticky-side">
            <div>
              {promo && <span className="price-old">{vnd(t.price)}</span>}
              <span className="price" style={{ fontSize: 24 }}>
                {vnd(discounted(t.price, promo?.promotion.discount))}
              </span>
              <Typography.Text type="secondary"> /đêm</Typography.Text>
            </div>
            {promo && (
              <Tag color="red" style={{ marginTop: 8 }}>
                {promo.promotion.name} -{promo.promotion.discount}%
              </Tag>
            )}
            <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
              Chọn ngày để xem phòng {t.name} còn trống:
            </Typography.Paragraph>
            <DateSearch checkIn={checkIn} checkOut={checkOut} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
