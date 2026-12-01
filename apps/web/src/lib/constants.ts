import type { Amenities } from '@/api/types';

export const HOTEL = {
  name: 'Grand Ocean Hotel',
  address: '20 Phan Chu Trinh, Hoàn Kiếm, Hà Nội',
  hotline: '1900 6868',
  email: 'booking@grandocean.vn',
  checkIn: '14:00',
  checkOut: '12:00',
  id: 1, // Hệ thống hiện có 1 khách sạn (bảng hotel)
};

export const AMENITIES: { key: keyof Amenities; label: string }[] = [
  { key: 'isAirConditioning', label: 'Điều hoà' },
  { key: 'isPrivateBathroom', label: 'Phòng tắm riêng' },
  { key: 'isFreeToiletries', label: 'Đồ vệ sinh miễn phí' },
  { key: 'isTV', label: 'TV màn hình phẳng' },
  { key: 'isMiniBar', label: 'Minibar' },
  { key: 'isWorkDesk', label: 'Bàn làm việc' },
  { key: 'isSeatingArea', label: 'Khu vực tiếp khách' },
  { key: 'isSoundproofing', label: 'Cách âm' },
  { key: 'isSafetyFeatures', label: 'Két an toàn' },
  { key: 'isSmoking', label: 'Cho phép hút thuốc' },
];

// Trạng thái phòng (bảng roomstatus): 1 Available, 2 Occupied, 3 Cleaning, 4 Maintenance
export const ROOM_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  Available: { label: 'Phòng trống', color: 'green', bg: '#f6ffed' },
  Occupied: { label: 'Có khách', color: 'red', bg: '#fff1f0' },
  Cleaning: { label: 'Đang dọn', color: 'gold', bg: '#fffbe6' },
  Maintenance: { label: 'Bảo trì', color: 'default', bg: '#f5f5f5' },
};

// Trạng thái hoá đơn (bảng paymentstatus)
export const PAY_STATUS: Record<string, { label: string; color: string }> = {
  Pending: { label: 'Chờ thanh toán', color: 'orange' },
  Completed: { label: 'Đã thanh toán', color: 'green' },
  Canceled: { label: 'Đã huỷ', color: 'red' },
  'Checked-in': { label: 'Đã nhận phòng', color: 'blue' },
};

export const BOOKING_STATE: Record<string, { label: string; color: string }> = {
  upcoming: { label: 'Chờ nhận phòng', color: 'blue' },
  inHouse: { label: 'Đang lưu trú', color: 'green' },
  checkedOut: { label: 'Đã trả phòng', color: 'default' },
  cancelled: { label: 'Đã huỷ', color: 'red' },
  noShow: { label: 'Quá hạn nhận phòng', color: 'orange' },
};

export const SERVICE_STATUS: Record<number, { label: string; color: string }> = {
  0: { label: 'Đã gọi', color: 'processing' },
  1: { label: 'Hoàn thành', color: 'success' },
  2: { label: 'Đã huỷ', color: 'error' },
};

export const REVIEW_TYPES: Record<string, string> = {
  HOTEL: 'Khách sạn',
  ROOM: 'Phòng',
  SERVICE: 'Dịch vụ',
};

export const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  STAFF: 'Nhân viên',
  CUSTOMER: 'Khách hàng',
  HOUSEKEEPER: 'Buồng phòng',
};

export const GENDERS = ['Nam', 'Nữ', 'Khác'];

export const PAYMENT_METHODS = { QR: 1, CASH: 2 } as const;
