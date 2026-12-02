import { Space, Tag } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import type { Amenities, Booking } from '@/api/types';
import { AMENITIES, BOOKING_STATE, PAY_STATUS, ROOM_STATUS, SERVICE_STATUS } from '@/lib/constants';
import { bookingState } from '@/lib/format';

export const RoomStatusTag = ({ name }: { name?: string }) => {
  const s = ROOM_STATUS[name || ''];
  return <Tag color={s?.color}>{s?.label || name || '—'}</Tag>;
};

export const PayStatusTag = ({ name }: { name?: string }) => {
  const s = PAY_STATUS[name || ''];
  return <Tag color={s?.color}>{s?.label || name || '—'}</Tag>;
};

export const BookingStateTag = ({ booking }: { booking: Booking }) => {
  const s = BOOKING_STATE[bookingState(booking)];
  return <Tag color={s.color}>{s.label}</Tag>;
};

export const ServiceStatusTag = ({ status }: { status: number }) => {
  const s = SERVICE_STATUS[status];
  return <Tag color={s?.color}>{s?.label ?? status}</Tag>;
};

export const AmenityList = ({ value, max }: { value: Amenities; max?: number }) => {
  const list = AMENITIES.filter((a) => value[a.key]);
  const shown = max ? list.slice(0, max) : list;
  return (
    <Space size={[4, 4]} wrap>
      {shown.map((a) => (
        <Tag key={a.key} icon={<CheckOutlined />} bordered={false} color="blue">
          {a.label}
        </Tag>
      ))}
      {!!max && list.length > max && <Tag bordered={false}>+{list.length - max}</Tag>}
    </Space>
  );
};
