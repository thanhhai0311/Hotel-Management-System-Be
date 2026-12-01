// Kiểu dữ liệu khớp với DTO của Spring Boot API (apps/api/src/main/java/com/javaweb/model/dto)

export type Role = 'ADMIN' | 'STAFF' | 'CUSTOMER' | 'HOUSEKEEPER' | string;

export interface Paged<T> {
  items: T[];
  total: number;
}

// Spring Data Page<T>
export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface LoginResponse {
  token: string;
  role: string; // ROLE_ADMIN | ROLE_STAFF | ROLE_CUSTOMER
  idUser: number;
}

export interface Me {
  id: number;
  name: string;
  phone?: string;
  gender?: string;
  address?: string;
  dob?: string;
  username?: string; // email
  roleName?: string;
}

export interface User {
  id: number;
  name: string;
  phone?: string;
  gender?: string;
  address?: string;
  identification?: string;
  dob?: string;
  accountId?: number;
  email?: string;
  roleName?: string;
  active: boolean;
  blacklist: boolean;
  identificationImage?: string;
}

export interface RoleItem {
  id: number;
  name: string;
  details?: string;
}

export interface Amenities {
  isPrivateBathroom?: boolean;
  isFreeToiletries?: boolean;
  isAirConditioning?: boolean;
  isSoundproofing?: boolean;
  isTV?: boolean;
  isMiniBar?: boolean;
  isWorkDesk?: boolean;
  isSeatingArea?: boolean;
  isSafetyFeatures?: boolean;
  isSmoking?: boolean;
}

export interface RoomType extends Amenities {
  id: number;
  name: string;
  details?: string;
  bedCount?: number;
  maxOccupancy?: number;
  price: number;
  area?: number;
  isDeleted?: boolean;
  images?: string[];
}

export interface Room {
  id: number;
  roomNumber: number;
  details?: string;
  hotelName?: string;
  roomStatusName?: string;
  imageUrls?: string[];
  roomType?: Omit<RoomType, 'images' | 'isDeleted'>;
}

export interface RoomStatus {
  id: number;
  name: string;
  details?: string;
}

export interface Promotion {
  id: number;
  name: string;
  details?: string;
  banner?: string;
  discount: number;
  startTime?: string;
  endTime?: string;
  isActive?: boolean;
}

export interface RoomPromotion {
  id: number;
  details?: string;
  roomTypeId: number;
  roomTypeName?: string;
  promotionId: number;
  promotionName?: string;
  discount?: number;
}

export interface ServiceCategory {
  id: number;
  name: string;
  details?: string;
}

export interface HotelService {
  id: number;
  name: string;
  details?: string;
  price: number;
  isAvaiable?: number; // 1: đang phục vụ, 0: tạm ngưng
  unit?: string;
  hotelId?: number;
  hotelName?: string;
  categoryId?: number;
  categoryName?: string;
  imageUrls?: string[];
}

export interface BookingItem {
  roomId: number;
  roomPromotionId?: number | null;
  checkInDate: string; // yyyy-MM-dd
  checkOutDate: string;
}

export interface BookingRequest {
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  identification?: string;
  bookings: BookingItem[];
}

export interface BookingCreated {
  status: string;
  message: string;
  data: {
    bill: {
      id: number;
      customerName?: string;
      customerId?: number;
      paymentStatus?: string;
      totalBeforeTax: number;
      totalAfterTax: number;
    };
    bookings: { id: number; roomNumber: number; roomType?: string; contractCheckInTime: string; contractCheckOutTime: string }[];
  };
}

export interface Booking {
  id: number;
  status?: number; // 0: hủy, 1: hiệu lực, 2: đã trả phòng
  contractCheckInTime: string;
  contractCheckOutTime: string;
  actualCheckInTime?: string | null;
  actualCheckOutTime?: string | null;
  roomId: number;
  roomNumber: number;
  roomType?: string;
  roomPrice?: number;
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  promotionName?: string;
  discount?: number;
  billId?: number;
  paymentStatus?: string;
  totalMoney?: number;
  services?: { serviceName: string; quantity: number; price: number; total?: number }[];
}

export interface BillRoom {
  bookingRoomId: number;
  status?: number;
  roomNumber: number;
  roomType?: string;
  roomPrice?: number;
  checkIn?: string;
  checkOut?: string;
  services: { serviceName: string; quantity: number; price: number; totalPrice: number; unit?: string }[];
}

export interface Bill {
  id: number;
  paymentDate?: string;
  totalBeforeTax: number;
  totalAfterTax: number;
  paymentMethod?: string | null;
  paymentStatus?: string;
  customerId?: number;
  customerName?: string;
  phoneNumber?: string;
  bookingRooms: BillRoom[];
}

export interface PaymentInfo {
  billId: number;
  customerName?: string;
  roomNumbers: number[];
  totalAmount: number;
  qrUrl: string;
  paymentContent: string;
}

export interface BookingServiceItem {
  id: number;
  bookingRoomId: number;
  serviceId: number;
  serviceName: string;
  unit?: string;
  price: number;
  quantity: number;
  totalPrice: number;
  createdTime?: string;
  status: number; // 0: đã gọi, 1: hoàn thành, 2: đã hủy
}

export interface Review {
  id: number;
  details: string;
  star: number;
  type: string; // HOTEL | ROOM | SERVICE
  day?: string;
  customerName?: string;
  imageUrls?: string[];
}

export interface Shift {
  id: number;
  name: string;
  startTime: string; // HH:mm[:ss]
  endTime: string;
  details?: string;
  isActive?: boolean;
}

export interface Shifting {
  id: number;
  details?: string;
  day: string; // yyyy-MM-dd
  idEmployee: number;
  employeeName?: string;
  idShift: number;
  shiftName?: string;
}

export interface Location {
  id: number;
  name: string;
  description?: string;
  thumbnail?: string;
  websiteUrl?: string;
  hotelId?: number;
}
