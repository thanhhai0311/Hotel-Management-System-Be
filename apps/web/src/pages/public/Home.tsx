import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Button, Card, Col, Empty, Rate, Row, Skeleton, Space, Tag, Typography } from 'antd';
import {
  CustomerServiceOutlined,
  EnvironmentOutlined,
  QrcodeOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  ExpandOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { locationApi, promotionApi, reviewApi, roomPromotionApi, roomTypeApi } from '@/api';
import { DateSearch } from '@/components/DateSearch';
import { AmenityList } from '@/components/tags';
import { useCart } from '@/store/cart';
import { HOTEL, REVIEW_TYPES } from '@/lib/constants';
import { PLACEHOLDER_IMG, bestPromotion, discounted, fmtDate, isPromotionLive, vnd } from '@/lib/format';

const HIGHLIGHTS = [
  { icon: <EnvironmentOutlined />, title: 'Vị trí trung tâm', text: 'Cách Hồ Gươm 5 phút đi bộ' },
  { icon: <SafetyCertificateOutlined />, title: 'Đặt phòng an toàn', text: 'Huỷ miễn phí trong 30 phút' },
  { icon: <QrcodeOutlined />, title: 'Thanh toán VietQR', text: 'Quét mã, xác nhận tự động' },
  { icon: <CustomerServiceOutlined />, title: 'Hỗ trợ 24/7', text: `Hotline ${HOTEL.hotline}` },
];

export default function Home() {
  const nav = useNavigate();
  const { checkIn, checkOut } = useCart();
  const types = useQuery({ queryKey: ['room-types'], queryFn: roomTypeApi.list });
  const promos = useQuery({ queryKey: ['promotions'], queryFn: promotionApi.list });
  const roomPromos = useQuery({ queryKey: ['room-promotions'], queryFn: roomPromotionApi.list });
  const reviews = useQuery({ queryKey: ['reviews', 'home'], queryFn: () => reviewApi.search({ page: 0, size: 6 }) });
  const locations = useQuery({ queryKey: ['locations'], queryFn: locationApi.list });

  const livePromos = (promos.data || []).filter(isPromotionLive);
  const roomTypes = useMemo(() => (types.data || []).filter((t) => !t.isDeleted), [types.data]);
  const avgStar = useMemo(() => {
    const list = reviews.data?.items || [];
    return list.length ? list.reduce((s, r) => s + r.star, 0) / list.length : 0;
  }, [reviews.data]);

  return (
    <>
      <section className="hero">
        <div className="container">
          <Tag color="gold" style={{ marginBottom: 12 }}>★★★★★ Khách sạn 5 sao</Tag>
          <h1>Kỳ nghỉ hoàn hảo giữa lòng Hà Nội</h1>
          <p>
            {HOTEL.name} — {HOTEL.address}. Đặt phòng trực tuyến giá tốt nhất, xác nhận tức thì, thanh toán linh hoạt.
          </p>
        </div>
      </section>

      <div className="container search-box">
        <Card>
          <DateSearch checkIn={checkIn} checkOut={checkOut} />
        </Card>
      </div>

      <div className="container">
        <Row gutter={[16, 16]} className="section">
          {HIGHLIGHTS.map((h) => (
            <Col xs={12} md={6} key={h.title}>
              <Card size="small" variant="borderless">
                <Space align="start">
                  <Avatar size={44} style={{ background: '#e6f0ff', color: '#0b5ed7' }} icon={h.icon} />
                  <div>
                    <Typography.Text strong>{h.title}</Typography.Text>
                    <br />
                    <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                      {h.text}
                    </Typography.Text>
                  </div>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>

        {livePromos.length > 0 && (
          <section className="section">
            <div className="section-title">
              <h2>Ưu đãi đang diễn ra</h2>
              <Link to="/promotions">Xem tất cả</Link>
            </div>
            <Row gutter={[16, 16]}>
              {livePromos.slice(0, 3).map((p) => (
                <Col xs={24} md={8} key={p.id}>
                  <Card hoverable cover={<img className="cover-img" src={p.banner || PLACEHOLDER_IMG} alt={p.name} />}>
                    <Space style={{ marginBottom: 8 }}>
                      <span className="discount-badge">-{p.discount}%</span>
                      {p.endTime && <Typography.Text type="secondary">Đến {fmtDate(p.endTime)}</Typography.Text>}
                    </Space>
                    <Card.Meta title={p.name} description={<Typography.Paragraph ellipsis={{ rows: 2 }}>{p.details}</Typography.Paragraph>} />
                  </Card>
                </Col>
              ))}
            </Row>
          </section>
        )}

        <section className="section">
          <div className="section-title">
            <h2>Hạng phòng</h2>
            <Link to="/search">Kiểm tra phòng trống</Link>
          </div>
          {types.isLoading ? (
            <Skeleton active />
          ) : roomTypes.length === 0 ? (
            <Empty description="Chưa có loại phòng" />
          ) : (
            <Row gutter={[16, 16]}>
              {roomTypes.map((t) => {
                const promo = bestPromotion(t.id, roomPromos.data || [], promos.data || []);
                return (
                  <Col xs={24} sm={12} lg={8} xxl={6} key={t.id}>
                    <Card
                      hoverable
                      className="room-card"
                      onClick={() => nav(`/room-types/${t.id}`)}
                      cover={<img src={t.images?.[0] || PLACEHOLDER_IMG} alt={t.name} />}
                    >
                      <Typography.Title level={4} style={{ marginTop: 0 }}>
                        {t.name}
                      </Typography.Title>
                      <Space split="·" style={{ color: '#6b7280', marginBottom: 8 }} wrap>
                        {!!t.area && (
                          <span>
                            <ExpandOutlined /> {t.area} m²
                          </span>
                        )}
                        {!!t.bedCount && <span>{t.bedCount} giường</span>}
                        {!!t.maxOccupancy && (
                          <span>
                            <TeamOutlined /> {t.maxOccupancy} khách
                          </span>
                        )}
                      </Space>
                      <div style={{ minHeight: 56 }}>
                        <AmenityList value={t} max={3} />
                      </div>
                      <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          {promo && <span className="price-old">{vnd(t.price)}</span>}
                          <span className="price">{vnd(discounted(t.price, promo?.promotion.discount))}</span>
                          <Typography.Text type="secondary"> /đêm</Typography.Text>
                        </div>
                        {promo && <span className="discount-badge">-{promo.promotion.discount}%</span>}
                      </div>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          )}
        </section>

        <section className="section">
          <div className="section-title">
            <h2>
              Khách hàng nói gì{' '}
              {avgStar > 0 && <Rate disabled allowHalf value={Math.round(avgStar * 2) / 2} style={{ fontSize: 16 }} />}
            </h2>
            <Link to="/reviews">Xem tất cả đánh giá</Link>
          </div>
          <Row gutter={[16, 16]}>
            {(reviews.data?.items || []).slice(0, 3).map((r) => (
              <Col xs={24} md={8} key={r.id}>
                <Card>
                  <Space>
                    <Avatar icon={<UserOutlined />} />
                    <div>
                      <Typography.Text strong>{r.customerName || 'Khách hàng'}</Typography.Text>
                      <br />
                      <Rate disabled value={r.star} style={{ fontSize: 13 }} />
                    </div>
                  </Space>
                  <Typography.Paragraph ellipsis={{ rows: 3 }} style={{ marginTop: 12 }}>
                    {r.details}
                  </Typography.Paragraph>
                  <Tag>{REVIEW_TYPES[r.type] || r.type}</Tag>
                  <Typography.Text type="secondary">{fmtDate(r.day)}</Typography.Text>
                </Card>
              </Col>
            ))}
            {!reviews.isLoading && !reviews.data?.items.length && (
              <Col span={24}>
                <Empty description="Chưa có đánh giá" />
              </Col>
            )}
          </Row>
        </section>

        {(locations.data?.length ?? 0) > 0 && (
          <section className="section">
            <div className="section-title">
              <h2>Khám phá xung quanh</h2>
            </div>
            <Row gutter={[16, 16]}>
              {locations.data!.map((l) => (
                <Col xs={12} md={6} key={l.id}>
                  <Card
                    hoverable
                    size="small"
                    cover={<img className="cover-img" style={{ height: 140 }} src={l.thumbnail || PLACEHOLDER_IMG} alt={l.name} />}
                    onClick={() => l.websiteUrl && window.open(l.websiteUrl, '_blank', 'noopener')}
                  >
                    <Card.Meta
                      title={l.name}
                      description={<Typography.Paragraph ellipsis={{ rows: 2 }} style={{ margin: 0 }}>{l.description}</Typography.Paragraph>}
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </section>
        )}

        <section className="section">
          <Card style={{ background: 'linear-gradient(120deg,#0b5ed7,#38bdf8)', color: '#fff', border: 'none' }}>
            <Row align="middle" gutter={[16, 16]}>
              <Col xs={24} md={18}>
                <Typography.Title level={3} style={{ color: '#fff', margin: 0 }}>
                  Sẵn sàng cho chuyến đi tiếp theo?
                </Typography.Title>
                <Typography.Text style={{ color: '#e0f2fe' }}>Đặt trực tiếp với khách sạn để nhận giá tốt nhất và ưu đãi độc quyền.</Typography.Text>
              </Col>
              <Col xs={24} md={6} style={{ textAlign: 'right' }}>
                <Button size="large" onClick={() => nav('/search')}>
                  Đặt phòng ngay
                </Button>
              </Col>
            </Row>
          </Card>
        </section>
      </div>
    </>
  );
}
