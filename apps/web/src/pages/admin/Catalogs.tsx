// Các danh mục đơn giản dùng CrudPage: vai trò, trạng thái phòng, nhóm dịch vụ, KM theo loại phòng, ca làm, địa điểm
import { useState } from 'react';
import { App, Button, Form, Image, Input, Select, Space, Switch, Tag, TimePicker, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import {
  imageApi,
  locationApi,
  promotionApi,
  roleApi,
  roomPromotionApi,
  roomStatusApi,
  roomTypeApi,
  serviceCategoryApi,
  shiftApi,
} from '@/api';
import { errMsg } from '@/api/client';
import type { Location, RoleItem, RoomPromotion, RoomStatus, ServiceCategory, Shift } from '@/api/types';
import { CrudPage } from '@/components/CrudPage';
import { RoomStatusTag } from '@/components/tags';
import { useAuth } from '@/store/auth';
import { HOTEL } from '@/lib/constants';
import { PLACEHOLDER_IMG } from '@/lib/format';

const nameDetails = (nameLabel: string) => (
  <>
    <Form.Item name="name" label={nameLabel} rules={[{ required: true }]}>
      <Input />
    </Form.Item>
    <Form.Item name="details" label="Mô tả">
      <Input.TextArea rows={3} />
    </Form.Item>
  </>
);

export const Roles = () => (
  <CrudPage<RoleItem>
    title="Vai trò"
    subtitle="Tên vai trò dùng để phân quyền: Admin, Staff, Customer..."
    queryKey="roles"
    list={roleApi.list}
    create={roleApi.create}
    update={roleApi.update}
    remove={roleApi.remove}
    columns={[
      { title: '#', dataIndex: 'id', width: 60 },
      { title: 'Tên', dataIndex: 'name', render: (v) => <Tag color="blue">{v}</Tag> },
      { title: 'Mô tả', dataIndex: 'details' },
    ]}
    form={nameDetails('Tên vai trò')}
  />
);

export const RoomStatuses = () => (
  <CrudPage<RoomStatus>
    title="Trạng thái phòng"
    subtitle="Lưu ý: hệ thống dùng ID 1 = Available, 2 = Occupied, 4 = Maintenance trong nghiệp vụ nhận/trả phòng"
    queryKey="room-statuses"
    list={roomStatusApi.list}
    create={roomStatusApi.create}
    update={roomStatusApi.update}
    remove={roomStatusApi.remove}
    columns={[
      { title: '#', dataIndex: 'id', width: 60 },
      { title: 'Tên', dataIndex: 'name', render: (v) => <RoomStatusTag name={v} /> },
      { title: 'Mã', dataIndex: 'name' },
      { title: 'Mô tả', dataIndex: 'details' },
    ]}
    form={nameDetails('Mã trạng thái')}
  />
);

export const ServiceCategories = () => (
  <CrudPage<ServiceCategory>
    title="Nhóm dịch vụ"
    queryKey="service-categories"
    list={serviceCategoryApi.list}
    create={serviceCategoryApi.create}
    update={serviceCategoryApi.update}
    remove={serviceCategoryApi.remove}
    columns={[
      { title: '#', dataIndex: 'id', width: 60 },
      { title: 'Tên nhóm', dataIndex: 'name', render: (v) => <b>{v}</b> },
      { title: 'Mô tả', dataIndex: 'details' },
    ]}
    form={nameDetails('Tên nhóm dịch vụ')}
  />
);

export function RoomPromotions() {
  const types = useQuery({ queryKey: ['room-types'], queryFn: roomTypeApi.list });
  const promos = useQuery({ queryKey: ['promotions'], queryFn: promotionApi.list });
  return (
    <CrudPage<RoomPromotion>
      title="KM theo loại phòng"
      subtitle="Gán chương trình khuyến mãi cho loại phòng — khách được giảm giá khi đặt phòng thuộc loại đó"
      queryKey="room-promotions"
      list={roomPromotionApi.list}
      create={roomPromotionApi.create}
      update={roomPromotionApi.update}
      remove={roomPromotionApi.remove}
      columns={[
        { title: '#', dataIndex: 'id', width: 60 },
        { title: 'Loại phòng', dataIndex: 'roomTypeName', render: (v) => <b>{v}</b> },
        {
          title: 'Khuyến mãi',
          dataIndex: 'promotionName',
          render: (v, r) => (
            <>
              {v} <span className="discount-badge">-{promos.data?.find((p) => p.id === r.promotionId)?.discount ?? '?'}%</span>
            </>
          ),
        },
        { title: 'Ghi chú', dataIndex: 'details' },
      ]}
      form={
        <>
          <Form.Item name="roomTypeId" label="Loại phòng" rules={[{ required: true }]}>
            <Select options={(types.data || []).filter((t) => !t.isDeleted).map((t) => ({ value: t.id, label: t.name }))} />
          </Form.Item>
          <Form.Item name="promotionId" label="Khuyến mãi" rules={[{ required: true }]}>
            <Select options={(promos.data || []).map((p) => ({ value: p.id, label: `${p.name} (-${p.discount}%)` }))} />
          </Form.Item>
          <Form.Item name="details" label="Ghi chú">
            <Input />
          </Form.Item>
        </>
      }
    />
  );
}

export function Shifts() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const isAdmin = useAuth((s) => s.role === 'ADMIN');
  const toggle = useMutation({
    mutationFn: (s: Shift) => shiftApi.setActive(s.id, !s.isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shifts'] }),
    onError: (e) => message.error(errMsg(e)),
  });
  const toTime = (t?: string) => (t ? dayjs(t, ['HH:mm:ss', 'HH:mm']) : undefined);
  return (
    <CrudPage<Shift>
      title="Ca làm việc"
      subtitle="Khung giờ ca: sáng, chiều, đêm..."
      queryKey="shifts"
      list={shiftApi.list}
      create={isAdmin ? shiftApi.create : undefined}
      update={isAdmin ? shiftApi.update : undefined}
      remove={isAdmin ? shiftApi.remove : undefined}
      toValues={(s) => ({ ...s, startTime: toTime(s.startTime), endTime: toTime(s.endTime) })}
      fromValues={(v) => ({
        ...v,
        startTime: (v.startTime as Dayjs).format('HH:mm:ss'),
        endTime: (v.endTime as Dayjs).format('HH:mm:ss'),
        isActive: v.isActive ?? true,
      })}
      columns={[
        { title: 'Tên ca', dataIndex: 'name', render: (v) => <b>{v}</b> },
        { title: 'Bắt đầu', dataIndex: 'startTime', render: (v: string) => v?.slice(0, 5) },
        { title: 'Kết thúc', dataIndex: 'endTime', render: (v: string) => v?.slice(0, 5) },
        { title: 'Mô tả', dataIndex: 'details' },
        {
          title: 'Áp dụng',
          render: (_, s) => <Switch checked={s.isActive !== false} disabled={!isAdmin} onChange={() => toggle.mutate(s)} />,
        },
      ]}
      form={
        <>
          <Form.Item name="name" label="Tên ca" rules={[{ required: true }]}>
            <Input placeholder="Ca sáng" />
          </Form.Item>
          <Space size="middle">
            <Form.Item name="startTime" label="Bắt đầu" rules={[{ required: true }]}>
              <TimePicker format="HH:mm" minuteStep={15} />
            </Form.Item>
            <Form.Item name="endTime" label="Kết thúc" rules={[{ required: true }]}>
              <TimePicker format="HH:mm" minuteStep={15} />
            </Form.Item>
            <Form.Item name="isActive" label="Áp dụng" valuePropName="checked" initialValue>
              <Switch />
            </Form.Item>
          </Space>
          <Form.Item name="details" label="Mô tả">
            <Input />
          </Form.Item>
        </>
      }
    />
  );
}

// Ảnh thumbnail địa điểm: dán URL hoặc tải lên AWS S3 qua /api/images/upload
function ThumbnailInput({ value, onChange }: { value?: string; onChange?: (v: string) => void }) {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space.Compact style={{ width: '100%' }}>
        <Input value={value} onChange={(e) => onChange?.(e.target.value)} placeholder="https://..." />
        <Upload
          accept="image/*"
          showUploadList={false}
          beforeUpload={async (file) => {
            setLoading(true);
            try {
              onChange?.(await imageApi.upload(file));
            } catch (e) {
              message.error(errMsg(e));
            } finally {
              setLoading(false);
            }
            return false;
          }}
        >
          <Button icon={<UploadOutlined />} loading={loading}>
            Tải ảnh
          </Button>
        </Upload>
      </Space.Compact>
      {value && <Image src={value} width={160} style={{ borderRadius: 8 }} />}
    </Space>
  );
}

export const Locations = () => (
  <CrudPage<Location>
    title="Địa điểm lân cận"
    subtitle="Điểm tham quan, ăn uống gần khách sạn — hiển thị ở trang chủ"
    queryKey="locations"
    list={locationApi.list}
    create={locationApi.create}
    update={locationApi.update}
    remove={locationApi.remove}
    fromValues={(v) => ({ ...v, hotelId: HOTEL.id })}
    modalWidth={640}
    columns={[
      {
        title: 'Ảnh',
        dataIndex: 'thumbnail',
        render: (v) => <Image src={v || PLACEHOLDER_IMG} width={72} height={52} style={{ objectFit: 'cover', borderRadius: 6 }} />,
      },
      { title: 'Tên', dataIndex: 'name', render: (v) => <b>{v}</b> },
      { title: 'Mô tả', dataIndex: 'description', ellipsis: true },
      {
        title: 'Website',
        dataIndex: 'websiteUrl',
        render: (v) =>
          v ? (
            <a href={v} target="_blank" rel="noopener noreferrer">
              Mở link
            </a>
          ) : (
            '—'
          ),
      },
    ]}
    form={
      <>
        <Form.Item name="name" label="Tên địa điểm" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="description" label="Mô tả">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item name="thumbnail" label="Ảnh đại diện">
          <ThumbnailInput />
        </Form.Item>
        <Form.Item name="websiteUrl" label="Website" rules={[{ type: 'url' }]}>
          <Input placeholder="https://..." />
        </Form.Item>
      </>
    }
  />
);
