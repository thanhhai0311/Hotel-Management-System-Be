import axios, { AxiosError } from 'axios';
import dayjs, { Dayjs } from 'dayjs';
import { useAuth } from '@/store/auth';
import type { Paged, SpringPage } from './types';

export const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '' });

http.interceptors.request.use((cfg) => {
  const token = useAuth.getState().token;
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

http.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    // Token hết hạn / không hợp lệ → đăng xuất
    if (err.response?.status === 401 && useAuth.getState().token) useAuth.getState().logout();
    return Promise.reject(err);
  },
);

// API trả về 2 dạng: bọc trong ApiResponse {success, status, message, data} hoặc dữ liệu thô.
export function unwrap<T>(body: any): T {
  if (body && typeof body === 'object' && 'success' in body && 'status' in body) return body.data as T;
  return body as T;
}

export function errMsg(e: unknown): string {
  const err = e as AxiosError<any>;
  const body = err?.response?.data;
  if (typeof body === 'string' && body) return body;
  if (body?.message) return body.message;
  if (err?.response?.status === 403) return 'Bạn không có quyền thực hiện thao tác này';
  if (err?.response?.status === 401) return 'Vui lòng đăng nhập lại';
  return err?.message || 'Đã xảy ra lỗi, vui lòng thử lại';
}

// Chuẩn hoá các kiểu phân trang khác nhau của backend về { items, total }
export function toPaged<T>(data: any, key?: string): Paged<T> {
  if (!data) return { items: [], total: 0 };
  if (Array.isArray(data)) return { items: data, total: data.length };
  if (key && Array.isArray(data[key])) return { items: data[key], total: data.totalItems ?? data[key].length };
  const page = data as SpringPage<T>;
  if (Array.isArray(page.content)) return { items: page.content, total: page.totalElements ?? page.content.length };
  return { items: [], total: 0 };
}

type FormValue = string | number | boolean | File | Blob | Dayjs | null | undefined;

// Tạo multipart/form-data cho các endpoint dùng @ModelAttribute
export function toForm(values: Record<string, FormValue | FormValue[]>): FormData {
  const fd = new FormData();
  const append = (key: string, v: FormValue) => {
    if (v === undefined || v === null || v === '') return;
    if (dayjs.isDayjs(v)) fd.append(key, v.format('YYYY-MM-DDTHH:mm:ss'));
    else if (v instanceof Blob) fd.append(key, v);
    else fd.append(key, String(v));
  };
  Object.entries(values).forEach(([key, v]) => {
    if (Array.isArray(v)) v.forEach((item) => append(key, item));
    else append(key, v);
  });
  return fd;
}
