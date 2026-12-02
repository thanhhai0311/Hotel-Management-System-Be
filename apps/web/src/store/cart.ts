import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Giỏ đặt phòng của khách (có thể đặt nhiều phòng trong 1 hoá đơn)
export interface CartItem {
  roomId: number;
  roomNumber: number;
  roomTypeId: number;
  roomTypeName: string;
  price: number;
  image?: string;
  roomPromotionId?: number;
  discount?: number;
  promotionName?: string;
}

interface CartState {
  checkIn: string | null; // yyyy-MM-dd
  checkOut: string | null;
  items: CartItem[];
  setDates: (checkIn: string, checkOut: string) => void;
  add: (item: CartItem) => void;
  remove: (roomId: number) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      checkIn: null,
      checkOut: null,
      items: [],
      // Đổi ngày → danh sách phòng trống thay đổi → xoá giỏ
      setDates: (checkIn, checkOut) =>
        set((s) => (s.checkIn === checkIn && s.checkOut === checkOut ? s : { checkIn, checkOut, items: [] })),
      add: (item) => set((s) => ({ items: [...s.items.filter((i) => i.roomId !== item.roomId), item] })),
      remove: (roomId) => set((s) => ({ items: s.items.filter((i) => i.roomId !== roomId) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'hotel-cart' },
  ),
);
