import { useMemo, useState } from 'react';
import { App, Button, Card, Form, Image, Input, InputNumber, Modal, Popconfirm, Select, Space, Table } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { roomApi, roomStatusApi, roomTypeApi, toForm } from '@/api';
import { errMsg } from '@/api/client';
import type { Room } from '@/api/types';
import { ImageUploader, PageHeader, filesOf } from '@/components/common';
import { RoomStatusTag } from '@/components/tags';
import { HOTEL, ROOM_STATUS } from '@/lib/constants';
import { PLACEHOLDER_IMG, vnd } from '@/lib/format';

export default function Rooms() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const rooms = useQuery({ queryKey: ['rooms'], queryFn: roomApi.list });
  const types = useQuery({ queryKey: ['room-types'], queryFn: roomTypeApi.list });
  const statuses = useQuery({ queryKey: ['room-statuses'], queryFn: roomStatusApi.list });
  const [editing, setEditing] = useState<Room | null | undefined>(undefined);
  const [existing, setExisting] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<number>();

  const rows = useMemo(
    () =>
      [...(rooms.data || [])]
        .filter((r) => !q || String(r.roomNumber).includes(q.trim()))
        .filter((r) => !typeFilter || r.roomType?.id === typeFilter)
        .sort((a, b) => a.roomNumber - b.roomNumber),
    [rooms.data, q, typeFilter],
  );

  const open = (r: Room | null) => {
    setEditing(r);
    setExisting(r?.imageUrls || []);
    form.resetFields();
    if (r)
      form.setFieldsValue({
        roomNumber: r.roomNumber,
        details: r.details,
        idRoomType: r.roomType?.id,
        idRoomStatus: statuses.data?.find((s) => s.name === r.roomStatusName)?.id,
      });
    else form.setFieldsValue({ idRoomStatus: statuses.data?.find((s) => s.name === 'Available')?.id });
  };

  const save = useMutation({
    mutationFn: (v: any) => {
      const fd = toForm({
        roomNumber: v.roomNumber,
        details: v.details,
        idHotel: HOTEL.id,
        idRoomType: v.idRoomType,
        idRoomStatus: v.idRoomStatus,
        images: filesOf(v.images),
      });
      return editing ? roomApi.update(editing.id, fd) : roomApi.create(fd);
    },
    onSuccess: () => {
      message.success(editing ? 'Đã cập nhật phòng' : 'Đã thêm phòng');
      setEditing(undefined);
      qc.invalidateQueries({ queryKey: ['rooms'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: roomApi.remove,
    onSuccess: () => {
      message.success('Đã xoá phòng');
      qc.invalidateQueries({ queryKey: ['rooms'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const removeImg = async (src: string) => {
    try {
      await roomApi.removeImage(src);
      setExisting((l) => l.filter((x) => x !== src));
      qc.invalidateQueries({ queryKey: ['rooms'] });
    } catch (e) {
      message.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Phòng"
        subtitle={`${rooms.data?.length ?? 0} phòng`}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>
            Thêm phòng
          </Button>
        }
      />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input prefix={<SearchOutlined />} placeholder="Số phòng" allowClear value={q} onChange={(e) => setQ(e.target.value)} />
          <Select
            allowClear
            placeholder="Loại phòng"
            style={{ width: 200 }}
            value={typeFilter}
            onChange={setTypeFilter}
            options={(types.data || []).map((t) => ({ value: t.id, label: t.name }))}
          />
        </Space>
        <Table
          rowKey="id"
          loading={rooms.isLoading}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: 'Ảnh',
              render: (_, r) => (
                <Image src={r.imageUrls?.[0] || PLACEHOLDER_IMG} width={72} height={52} style={{ objectFit: 'cover', borderRadius: 6 }} />
              ),
            },
            { title: 'Số phòng', dataIndex: 'roomNumber', render: (v) => <b>{v}</b>, sorter: (a, b) => a.roomNumber - b.roomNumber },
            { title: 'Loại phòng', render: (_, r) => r.roomType?.name },
            { title: 'Giá/đêm', render: (_, r) => vnd(r.roomType?.price) },
            {
              title: 'Trạng thái',
              dataIndex: 'roomStatusName',
              render: (v) => <RoomStatusTag name={v} />,
              filters: Object.entries(ROOM_STATUS).map(([k, v]) => ({ value: k, text: v.label })),
              onFilter: (v, r) => r.roomStatusName === v,
            },
            { title: 'Ghi chú', dataIndex: 'details', ellipsis: true },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, r) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} />
                  <Popconfirm title={`Xoá phòng ${r.roomNumber}?`} onConfirm={() => remove.mutate(r.id)}>
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>
      <Modal
        open={editing !== undefined}
        title={editing ? `Sửa phòng ${editing.roomNumber}` : 'Thêm phòng'}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        okText="Lưu"
        cancelText="Huỷ"
        confirmLoading={save.isPending}
        width={640}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Space size="middle" style={{ display: 'flex' }} align="start">
            <Form.Item name="roomNumber" label="Số phòng" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: 140 }} />
            </Form.Item>
            <Form.Item name="idRoomType" label="Loại phòng" rules={[{ required: true }]} style={{ flex: 1 }}>
              <Select options={(types.data || []).filter((t) => !t.isDeleted).map((t) => ({ value: t.id, label: `${t.name} · ${vnd(t.price)}` }))} />
            </Form.Item>
          </Space>
          <Form.Item name="idRoomStatus" label="Trạng thái" rules={[{ required: true }]}>
            <Select options={(statuses.data || []).map((s) => ({ value: s.id, label: ROOM_STATUS[s.name]?.label || s.name }))} />
          </Form.Item>
          <Form.Item name="details" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="images" label="Hình ảnh">
            <ImageUploader existing={existing} onRemoveExisting={editing ? removeImg : undefined} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
