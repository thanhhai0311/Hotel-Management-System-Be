import dayjs from 'dayjs';
import type { Booking, Promotion, RoomPromotion } from '@/api/types';

export const VAT = 0.1;

const vndFmt = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
export const vnd = (n?: number | null) => vndFmt.format(Math.round(n || 0));

export const fmtDate = (d?: string | null) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
export const fmtDateTime = (d?: string | null) => (d ? dayjs(d).format('HH:mm DD/MM/YYYY') : '—');
export const nights = (a?: string | null, b?: string | null) =>
  a && b ? Math.max(1, dayjs(b).startOf('day').diff(dayjs(a).startOf('day'), 'day')) : 0;

export const PLACEHOLDER_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#dbeafe"/><stop offset="1" stop-color="#e0f2fe"/></linearGradient></defs><rect width="400" height="260" fill="url(#g)"/><path d="M150 170h100v-50h-100zm10-40h80v30h-80zm-30 50h140v8H130z" fill="#93c5fd"/></svg>`,
  );

// Trạng thái hiển thị của 1 booking (dựa trên status + thời gian thực tế)
export type BookingState = 'cancelled' | 'checkedOut' | 'inHouse' | 'upcoming' | 'noShow';
export function bookingState(b: Booking): BookingState {
  if (b.status === 0 || b.paymentStatus === 'Canceled') return 'cancelled';
  if (b.actualCheckOutTime || b.status === 2) return 'checkedOut';
  if (b.actualCheckInTime) return 'inHouse';
  if (dayjs(b.contractCheckOutTime).isBefore(dayjs())) return 'noShow';
  return 'upcoming';
}

// Khuyến mãi đang hiệu lực (active và nằm trong khoảng thời gian)
export function isPromotionLive(p?: Promotion) {
  if (!p || p.isActive === false) return false;
  const now = dayjs();
  if (p.startTime && now.isBefore(dayjs(p.startTime))) return false;
  if (p.endTime && now.isAfter(dayjs(p.endTime))) return false;
  return true;
}

// Chọn khuyến mãi tốt nhất cho 1 loại phòng
export function bestPromotion(roomTypeId: number, roomPromotions: RoomPromotion[], promotions: Promotion[]) {
  const byId = new Map(promotions.map((p) => [p.id, p]));
  return roomPromotions
    .filter((rp) => rp.roomTypeId === roomTypeId && isPromotionLive(byId.get(rp.promotionId)))
    .map((rp) => ({ ...rp, promotion: byId.get(rp.promotionId)! }))
    .sort((a, b) => b.promotion.discount - a.promotion.discount)[0];
}

export const discounted = (price: number, discount?: number) => price * (1 - (discount || 0) / 100);
