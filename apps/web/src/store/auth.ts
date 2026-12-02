import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Me, Role } from '@/api/types';

interface AuthState {
  token: string | null;
  role: Role | null; // ADMIN | STAFF | CUSTOMER ...
  userId: number | null;
  me: Me | null;
  login: (token: string, role: string, userId: number) => void;
  setMe: (me: Me) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      role: null,
      userId: null,
      me: null,
      login: (token, role, userId) => set({ token, role: role.replace(/^ROLE_/, '').toUpperCase(), userId }),
      setMe: (me) => set({ me }),
      logout: () => set({ token: null, role: null, userId: null, me: null }),
    }),
    { name: 'hotel-auth' },
  ),
);

export const isStaffRole = (role: Role | null) => role === 'ADMIN' || role === 'STAFF';
