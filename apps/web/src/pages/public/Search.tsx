import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Checkbox, Col, Empty, Row, Select, Skeleton, Slider, Space, Tag, Typography } from 'antd';
import { ExpandOutlined, TeamOutlined, CheckOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { promotionApi, roomApi, roomPromotionApi, roomTypeApi } from '@/api';
import { errMsg } from '@/api/client';
import type { Amenities, Room } from '@/api/types';
import { DateSearch } from '@/components/DateSearch';
import { CartSummary } from '@/components/CartSummary';
import { AmenityList } from '@/components/tags';
import { useCart } from '@/store/cart';
import { AMENITIES } from '@/lib/constants';
import { PLACEHOLDER_IMG, bestPromotion, discounted, nights, vnd } from '@/lib/format';

export default function Search() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const checkIn = params.get('checkIn') || dayjs().format('YYYY-MM-DD');
  const checkOut = params.get('checkOut') || dayjs().add(1, 'day').format('YYYY-MM-DD');
  const guests = Number(params.get('guests') || 2);
  const n = nights(checkIn, checkOut);
  const cart = useCart();

  useEffect(() => {
    cart.setDates(checkIn, checkOut);
  }, [checkIn, checkOut]); // eslint-disable-line react-hooks/exhaustive-deps

  const rooms = useQuery({ queryKey: ['available', checkIn, checkOut], queryFn: () => roomApi.available(checkIn, checkOut) });
  const promos = useQuery({ queryKey: ['promotions'], queryFn: promotionApi.list });
  const roomPromos = useQuery({ queryKey: ['room-promotions'], queryFn: roomPromotionApi.list });
  const types = useQuery({ queryKey: ['room-types'], queryFn: roomTypeApi.list });

  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [needs, setNeeds] = useState<(keyof Amenities)[]>([]);
  const [sort, setSort] = useState<'asc' | 'desc'>('asc');

  // Gom phòng trống theo loại phòng (giống cách hiển thị của các trang OTA)
  const groups = useMemo(() => {
    const map = new Map<number, { type: NonNullable<Room['roomType']>; rooms: Room[]; image?: string }>();
    (rooms.data || []).forEach((r) => {
      if (!r.roomType) return;
      const g = map.get(r.roomType.id) || { type: r.roomType, rooms: [], image: r.imageUrls?.[0] };
      g.rooms.push(r);
      g.image = g.image || r.imageUrls?.[0];
      map.set(r.roomType.id, g);
    });
    return [...map.values()]
      // Phòng không có ảnh riêng → dùng ảnh của loại phòng
      .map((g) => ({
        ...g,
        image: g.image || types.data?.find((t) => t.id === g.type.id)?.images?.[0],
        rooms: g.rooms.sort((a, b) => a.roomNumber - b.roomNumber),
      }))
      .filter((g) => (maxPrice ? g.type.price <= maxPrice : true))
      .filter((g) => needs.every((k) => g.type[k]))
      .sort((a, b) => (sort === 'asc' ? a.type.price - b.type.price : b.type.price - a.type.price));
  }, [rooms.data, types.data, maxPrice, needs, sort]);

  const priceMax = Math.max(1_000_000, ...(rooms.data || []).map((r) => r.roomType?.price || 0));
  const capacity = cart.items.reduce((s, i) => {
    const g = groups.find((x) => x.type.id === i.roomTypeId);
    return s + (g?.type.maxOccupancy || 0);
  }, 0);

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <Card style={{ marginBottom: 24 }}>
        <DateSearch key={`${checkIn}-${checkOut}`} checkIn={checkIn} checkOut={checkOut} guests={guests} />
      </Card>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={5}>
          <Card title="Bộ lọc" size="small">
            <Typography.Text strong>Giá tối đa / đêm</Typography.Text>
            <Slider
              min={0}
              max={priceMax}
              step={50_000}
              value={maxPrice ?? priceMax}
              onChange={(v) => setMaxPrice(v)}
              tooltip={{ formatter: (v) => vnd(v) }}
            />
            <Typography.Text type="secondary">≤ {vnd(maxPrice ?? priceMax)}</Typography.Text>
            <div style={{ marginTop: 16 }}>
              <Typography.Text strong>Tiện nghi</Typography.Text>
              <Checkbox.Group
                style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}
                value={needs}
                onChange={(v) => setNeeds(v as (keyof Amenities)[])}
                options={AMENITIES.map((a) => ({ value: a.key, label: a.label }))}
              />
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <div className="page-header" style={{ marginBottom: 12 }}>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {rooms.isLoading ? 'Đang tìm phòng...' : `${groups.length} hạng phòng còn trống · ${n} đêm`}
            </Typography.Title>
            <Select
              value={sort}
              onChange={setSort}
              style={{ width: 170 }}
              options={[
                { value: 'asc', label: 'Giá thấp → cao' },
                { value: 'desc', label: 'Giá cao → thấp' },
              ]}
            />
          </div>
          {rooms.isError && <Alert type="error" showIcon message={errMsg(rooms.error)} />}
          {rooms.isLoading ? (
            <Skeleton active />
          ) : groups.length === 0 ? (
            <Card>
              <Empty description="Không còn phòng phù hợp trong khoảng thời gian này. Hãy thử ngày khác." />
            </Card>
          ) : (
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              {groups.map(({ type: t, rooms: list, image }) => {
                const promo = bestPromotion(t.id, roomPromos.data || [], promos.data || []);
                const discount = promo?.promotion.discount;
                const unit = discounted(t.price, discount);
                return (
                  <Card key={t.id}>
                    <div className="result-card">
                      <img className="img" src={image || PLACEHOLDER_IMG} alt={t.name} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Space style={{ justifyContent: 'space-between', width: '100%' }} align="start">
                          <Link to={`/room-types/${t.id}`}>
                            <Typography.Title level={4} style={{ margin: 0 }}>
                              {t.name}
                            </Typography.Title>
                          </Link>
                          <Tag color={list.length <= 2 ? 'red' : 'green'}>Còn {list.length} phòng</Tag>
                        </Space>
                        <Space split="·" style={{ color: '#6b7280', margin: '6px 0' }} wrap>
                          {!!t.area && (
                            <span>
                              <ExpandOutlined /> {t.area} m²
                            </span>
                          )}
                          {!!t.bedCount && <span>{t.bedCount} giường</span>}
                          {!!t.maxOccupancy && (
                            <span>
                              <TeamOutlined /> Tối đa {t.maxOccupancy} khách
                            </span>
                          )}
                        </Space>
                        <AmenityList value={t} max={4} />
                        <div style={{ marginTop: 12 }}>
                          {discount ? <span className="price-old">{vnd(t.price)}</span> : null}
                          <span className="price">{vnd(unit)}</span>
                          <Typography.Text type="secondary"> /đêm</Typography.Text>
                          {promo && (
                            <Tag color="red" style={{ marginLeft: 8 }}>
                              {promo.promotion.name} -{discount}%
                            </Tag>
                          )}
                          <div>
                            <Typography.Text type="secondary">
                              {n} đêm: <b>{vnd(unit * n)}</b> (chưa gồm VAT)
                            </Typography.Text>
                          </div>
                        </div>
                        <div style={{ marginTop: 12 }}>
                          <Typography.Text strong>Chọn số phòng: </Typography.Text>
                          <Space size={[6, 6]} wrap style={{ marginTop: 6 }}>
                            {list.map((r) => {
                              const picked = cart.items.some((i) => i.roomId === r.id);
                              return (
                                <Tag.CheckableTag
                                  key={r.id}
                                  checked={picked}
                                  style={{ border: '1px solid #d9d9d9', padding: '4px 12px', fontSize: 14 }}
                                  onChange={(on) =>
                                    on
                                      ? cart.add({
                                          roomId: r.id,
                                          roomNumber: r.roomNumber,
                                          roomTypeId: t.id,
                                          roomTypeName: t.name,
                                          price: t.price,
                                          image: image,
                                          roomPromotionId: promo?.id,
                                          discount,
                                          promotionName: promo?.promotion.name,
                                        })
                                      : cart.remove(r.id)
                                  }
                                >
                                  {picked && <CheckOutlined />} {r.roomNumber}
                                </Tag.CheckableTag>
                              );
                            })}
                          </Space>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </Space>
          )}
        </Col>

        <Col xs={24} lg={7}>
          <CartSummary
            action={
              <>
                {cart.items.length > 0 && capacity < guests && (
                  <Alert
                    type="warning"
                    showIcon
                    style={{ marginBottom: 12 }}
                    message={`Các phòng đã chọn chứa tối đa ${capacity} khách, ít hơn ${guests} khách.`}
                  />
                )}
                <Button type="primary" size="large" block disabled={!cart.items.length} onClick={() => nav('/checkout')}>
                  Tiếp tục đặt phòng
                </Button>
              </>
            }
          />
        </Col>
      </Row>
    </div>
  );
}
