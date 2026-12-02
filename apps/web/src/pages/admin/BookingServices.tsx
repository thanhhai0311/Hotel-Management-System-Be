import { useMemo, useState } from 'react';
import { App, Button, Card, InputNumber, Modal, Popconfirm, Segmented, Select, Space, Table, Tooltip, Typography } from 'antd';
import { DeleteOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { bookingApi, bookingServiceApi } from '@/api';
import { errMsg } from '@/api/client';
import type { Booking } from '@/api/types';
import { AddServicesModal, useRefreshBookings } from '@/components/booking';
import { PageHeader } from '@/components/common';
import { ServiceStatusTag } from '@/components/tags';
import { SERVICE_STATUS } from '@/lib/constants';
import { bookingState, fmtDateTime, vnd } from '@/lib/format';

export default function BookingServices() {
  const { message } = App.useApp();
  const refresh = useRefreshBookings();
  const list = useQuery({ queryKey: ['booking-services'], queryFn: bookingServiceApi.list });
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: bookingApi.list });
  const [status, setStatus] = useState<string>('all');
  const [pick, setPick] = useState(false);
  const [bookingId, setBookingId] = useState<number>();
  const [svcFor, setSvcFor] = useState<Booking | null>(null);

  const bookingById = useMemo(() => new Map((bookings.data || []).map((b) => [b.id, b])), [bookings.data]);
  const active = (bookings.data || []).filter((b) => ['upcoming', 'inHouse'].includes(bookingState(b)));
  const rows = (list.data || []).filter((s) => status === 'all' || String(s.status) === status);

  const onOk = (msg: string) => ({
    onSuccess: () => {
      message.success(msg);
      refresh();
    },
    onError: (e: unknown) => message.error(errMsg(e)),
  });
  const setQty = useMutation({ mutationFn: (v: { id: number; q: number }) => bookingServiceApi.setQuantity(v.id, v.q), ...onOk('Đã cập nhật số lượng') });
  const cancel = useMutation({ mutationFn: bookingServiceApi.cancel, ...onOk('Đã huỷ dịch vụ') });
  const remove = useMutation({ mutationFn: bookingServiceApi.remove, ...onOk('Đã xoá') });

  return (
    <>
      <PageHeader
        title="Dịch vụ phòng"
        subtitle="Order dịch vụ (ăn uống, giặt là, spa...) cho phòng đang lưu trú — tự động cộng vào hoá đơn"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setPick(true)}>
            Gọi dịch vụ
          </Button>
        }
      />
      <Card>
        <Segmented
          style={{ marginBottom: 16 }}
          value={status}
          onChange={(v) => setStatus(v as string)}
          options={[
            { value: 'all', label: 'Tất cả' },
            ...Object.entries(SERVICE_STATUS).map(([k, v]) => ({ value: k, label: v.label })),
          ]}
        />
        <Table
          rowKey="id"
          loading={list.isLoading}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: '#', dataIndex: 'id' },
            { title: 'Thời gian', dataIndex: 'createdTime', render: fmtDateTime },
            {
              title: 'Phòng / Khách',
              render: (_, s) => {
                const b = bookingById.get(s.bookingRoomId);
                return b ? (
                  <>
                    <b>P.{b.roomNumber}</b> <Typography.Text type="secondary">{b.customerName}</Typography.Text>
                  </>
                ) : (
                  `Booking #${s.bookingRoomId}`
                );
              },
            },
            { title: 'Dịch vụ', dataIndex: 'serviceName' },
            { title: 'Đơn giá', render: (_, s) => `${vnd(s.price)}${s.unit ? ` / ${s.unit}` : ''}` },
            {
              title: 'Số lượng',
              render: (_, s) =>
                s.status === 0 ? (
                  <InputNumber
                    size="small"
                    min={1}
                    max={99}
                    defaultValue={s.quantity}
                    onBlur={(e) => {
                      const q = Number(e.target.value);
                      if (q && q !== s.quantity) setQty.mutate({ id: s.id, q });
                    }}
                  />
                ) : (
                  s.quantity
                ),
            },
            { title: 'Thành tiền', dataIndex: 'totalPrice', render: (v) => <b>{vnd(v)}</b> },
            { title: 'Trạng thái', dataIndex: 'status', render: (v) => <ServiceStatusTag status={v} /> },
            {
              title: 'Thao tác',
              render: (_, s) => (
                <Space>
                  {s.status === 0 && (
                    <Popconfirm title="Huỷ dịch vụ này?" onConfirm={() => cancel.mutate(s.id)}>
                      <Tooltip title="Huỷ">
                        <Button size="small" icon={<StopOutlined />} />
                      </Tooltip>
                    </Popconfirm>
                  )}
                  <Popconfirm title="Xoá vĩnh viễn dòng này?" onConfirm={() => remove.mutate(s.id)}>
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>
      <Modal
        open={pick}
        title="Chọn phòng gọi dịch vụ"
        onCancel={() => setPick(false)}
        okText="Tiếp tục"
        okButtonProps={{ disabled: !bookingId }}
        onOk={() => {
          setSvcFor(bookingById.get(bookingId!) || null);
          setPick(false);
          setBookingId(undefined);
        }}
      >
        <Select
          showSearch
          style={{ width: '100%' }}
          placeholder="Số phòng hoặc tên khách"
          optionFilterProp="label"
          value={bookingId}
          onChange={setBookingId}
          options={active.map((b) => ({
            value: b.id,
            label: `P.${b.roomNumber} · ${b.customerName} (${bookingState(b) === 'inHouse' ? 'đang ở' : 'sắp đến'})`,
          }))}
        />
      </Modal>
      <AddServicesModal booking={svcFor} onClose={() => setSvcFor(null)} />
    </>
  );
}
