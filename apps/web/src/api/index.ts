// Toàn bộ endpoint của Spring Boot API, nhóm theo nghiệp vụ.
import { http, unwrap, toPaged, toForm } from './client';
import type {
  Bill,
  Booking,
  BookingCreated,
  BookingRequest,
  BookingServiceItem,
  HotelService,
  Location,
  LoginResponse,
  Me,
  PaymentInfo,
  Promotion,
  Review,
  RoleItem,
  Room,
  RoomPromotion,
  RoomStatus,
  RoomType,
  ServiceCategory,
  Shift,
  Shifting,
  SpringPage,
  User,
} from './types';

const get = async <T>(url: string, params?: object) => unwrap<T>((await http.get(url, { params })).data);
const post = async <T>(url: string, body?: unknown, params?: object) =>
  unwrap<T>((await http.post(url, body, { params })).data);
const put = async <T>(url: string, body?: unknown, params?: object) =>
  unwrap<T>((await http.put(url, body, { params })).data);
const del = async <T>(url: string, params?: object) => unwrap<T>((await http.delete(url, { params })).data);

export { toForm };

export const authApi = {
  login: (email: string, password: string) => post<LoginResponse>('/api/auth/login', { email, password }),
  sendOtp: (email: string) => post<string>('/api/auth/send-otp', undefined, { email }),
  register: (dto: Record<string, unknown>) => post<string>('/api/auth/register/customer', dto),
  me: () => get<Me>('/api/user/me'),
  updateProfile: (dto: Record<string, unknown>) => put<User>('/api/user/profile', dto),
};

export const userApi = {
  list: async (idRole?: number) => toPaged<User>(await get('/api/user/getAll', { idRole })).items,
  get: (id: number) => get<User>(`/api/user/${id}`),
};

export const accountApi = {
  create: (dto: Record<string, unknown>) => post('/api/account', dto),
  update: (userId: number, dto: Record<string, unknown>) => put(`/api/account/${userId}`, dto),
  toggle: (accountId: number) => put(`/api/account/active/${accountId}`),
  setRole: (accountId: number, roleId: number) => put(`/api/account/${accountId}/updateRole`, undefined, { roleId }),
  remove: (accountId: number) => del(`/api/account/${accountId}`),
};

export const roleApi = {
  list: () => get<RoleItem[]>('/api/roles'),
  create: (dto: Partial<RoleItem>) => post('/api/roles', dto),
  update: (id: number, dto: Partial<RoleItem>) => put(`/api/roles/${id}`, dto),
  remove: (id: number) => del(`/api/roles/${id}`),
};

export const roomTypeApi = {
  list: async () => toPaged<RoomType>(await get('/api/roomtypes/getAll'), 'roomTypes').items,
  // Admin: search trả về cả loại phòng đã ngừng kinh doanh (isDeleted = true)
  listAll: async () => toPaged<RoomType>(await get('/api/roomtypes/search'), 'roomTypes').items,
  get: (id: number) => get<RoomType>(`/api/roomtypes/${id}`),
  create: (fd: FormData) => post<RoomType>('/api/roomtypes/create', fd),
  update: (id: number, fd: FormData) => put<RoomType>(`/api/roomtypes/update/${id}`, fd),
  remove: (id: number) => del(`/api/roomtypes/${id}`),
  removeImage: (src: string) => del('/api/room-type-images', { src }),
};

export const roomApi = {
  list: async () => toPaged<Room>(await get('/api/rooms/getAll'), 'rooms').items,
  get: (id: number) => get<Room>(`/api/rooms/${id}`),
  available: (checkIn: string, checkOut: string) =>
    get<Room[]>('/api/rooms/search/room-available', { checkIn, checkOut }),
  create: (fd: FormData) => post<Room>('/api/rooms/create', fd),
  update: (id: number, fd: FormData) => put<Room>(`/api/rooms/update/${id}`, fd),
  remove: (id: number) => del(`/api/rooms/${id}`),
  removeImage: (src: string) => del('/api/room-images', { src }),
};

export const roomStatusApi = {
  list: async () => toPaged<RoomStatus>(await get<SpringPage<RoomStatus>>('/api/room-statuses', { sortDir: 'asc' })).items,
  create: (dto: Partial<RoomStatus>) => post('/api/room-statuses', dto),
  update: (id: number, dto: Partial<RoomStatus>) => put(`/api/room-statuses/${id}`, dto),
  remove: (id: number) => del(`/api/room-statuses/${id}`),
};

export const promotionApi = {
  list: async () => toPaged<Promotion>(await get('/api/promotions/getAll'), 'promotions').items,
  create: (fd: FormData) => post<Promotion>('/api/promotions/create', fd),
  update: (id: number, fd: FormData) => put<Promotion>(`/api/promotions/update/${id}`, fd),
  remove: (id: number) => del(`/api/promotions/${id}`),
  setActive: (id: number, isActive: boolean) => put(`/api/promotions/update-status/${id}`, undefined, { isActive }),
};

export const roomPromotionApi = {
  list: async () => toPaged<RoomPromotion>(await get('/api/room-promotions/getAll'), 'items').items,
  create: (dto: Partial<RoomPromotion>) => post('/api/room-promotions/create', dto),
  update: (id: number, dto: Partial<RoomPromotion>) => put(`/api/room-promotions/update/${id}`, dto),
  remove: (id: number) => del(`/api/room-promotions/delete/${id}`),
};

export const serviceCategoryApi = {
  list: async () =>
    toPaged<ServiceCategory>(await get<SpringPage<ServiceCategory>>('/api/service-category', { sortDir: 'asc' })).items,
  create: (dto: Partial<ServiceCategory>) => post('/api/service-category', dto),
  update: (id: number, dto: Partial<ServiceCategory>) => put(`/api/service-category/${id}`, dto),
  remove: (id: number) => del(`/api/service-category/${id}`),
};

export const serviceApi = {
  list: async () => toPaged<HotelService>(await get('/api/services/getAll'), 'services').items,
  create: (fd: FormData) => post<HotelService>('/api/services/create', fd),
  update: (id: number, fd: FormData) => put<HotelService>(`/api/services/update/${id}`, fd),
  remove: (id: number) => del(`/api/services/${id}`),
  removeImage: (src: string) => del('/api/service-images', { src }),
};

export const bookingApi = {
  create: (dto: BookingRequest) => post<BookingCreated>('/api/booking/create', dto),
  list: () => get<Booking[]>('/api/booking/getAll'),
  get: (id: number) => get<Booking>(`/api/booking/${id}`),
  cancel: (id: number) => put<string>(`/api/booking/cancel/${id}`),
  checkIn: (id: number, cccdImage?: File) => post<string>(`/api/booking/check-in/${id}`, toForm({ cccdImage })),
  checkOut: (id: number) => post<string>(`/api/booking/check-out/${id}`),
};

export const billApi = {
  list: () => get<Bill[]>('/api/bills'),
  get: (id: number) => get<Bill>(`/api/bills/${id}`),
  status: (id: number) => get<{ status: 'PAID' | 'UNPAID' }>(`/api/bills/${id}/status`),
  paymentInfo: (id: number) => get<PaymentInfo>(`/api/bills/${id}/payment-info`),
  // paymentMethodId: 1 = QR Banking, 2 = Tiền mặt
  confirm: (id: number, paymentMethodId: 1 | 2) =>
    post<string>(`/api/bills/${id}/checkout-confirm`, undefined, { paymentMethodId }),
  markCheckedIn: (id: number) => put<Bill>(`/api/bills/update-status/${id}`),
};

export const bookingServiceApi = {
  list: () => get<BookingServiceItem[]>('/api/booking-services'),
  byBooking: (bookingRoomId: number) => get<BookingServiceItem[]>(`/api/booking-services/booking-room/${bookingRoomId}`),
  add: (bookingRoomId: number, items: { serviceId: number; quantity: number }[]) =>
    post<BookingServiceItem[]>('/api/booking-services/add', { bookingRoomId, items }),
  setQuantity: (id: number, quantity: number) =>
    put(`/api/booking-services/update-quantity/${id}`, undefined, { quantity }),
  cancel: (id: number) => put(`/api/booking-services/cancel/${id}`),
  remove: (id: number) => del(`/api/booking-services/delete/${id}`),
};

export const reviewApi = {
  search: async (params: { type?: string; star?: number; customerId?: number; page?: number; size?: number }) =>
    toPaged<Review>(await get<SpringPage<Review>>('/api/reviews/search', params)),
  create: (fd: FormData) => post<Review>('/api/reviews/create', fd),
  update: (id: number, fd: FormData) => put<Review>(`/api/reviews/update/${id}`, fd),
  remove: (id: number) => del(`/api/reviews/${id}`),
  removeImage: (src: string) => del('/api/review-images', { src }),
};

export const shiftApi = {
  list: async () => toPaged<Shift>(await get('/api/shifts/getAll'), 'shifts').items,
  create: (dto: Partial<Shift>) => post('/api/shifts/create', dto),
  update: (id: number, dto: Partial<Shift>) => put(`/api/shifts/update/${id}`, dto),
  remove: (id: number) => del(`/api/shifts/${id}`),
  setActive: (id: number, isActive: boolean) => put(`/api/shifts/update-active/${id}`, undefined, { isActive }),
};

export const shiftingApi = {
  list: async () => toPaged<Shifting>(await get('/api/shiftings/getAll')).items,
  create: (dto: Partial<Shifting>) => post('/api/shiftings/create', dto),
  update: (id: number, dto: Partial<Shifting>) => put(`/api/shiftings/update/${id}`, dto),
  remove: (id: number) => del(`/api/shiftings/${id}`),
  at: (datetime: string) => post<Shifting[]>('/api/shiftings/search-by-datetime', { datetime }),
};

export const locationApi = {
  list: () => get<Location[]>('/api/locations'),
  create: (dto: Partial<Location>) => post<Location>('/api/locations', dto),
  update: (id: number, dto: Partial<Location>) => put<Location>(`/api/locations/${id}`, dto),
  remove: (id: number) => del(`/api/locations/${id}`),
};

export const imageApi = {
  // Upload lên AWS S3, trả về URL
  upload: (file: File) => post<string>('/api/images/upload', toForm({ file })),
};

export const blacklistApi = {
  reset: (customerId: number) => post<string>(`/api/blacklist/reset/${customerId}`),
};
