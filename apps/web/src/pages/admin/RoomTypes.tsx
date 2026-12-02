import { useState } from 'react';
import { App, Button, Card, Checkbox, Col, Form, Image, Input, InputNumber, Modal, Popconfirm, Row, Space, Switch, Table, Tag, Tooltip } from 'antd';
import { DeleteOutlined, EditOutlined, EyeInvisibleOutlined, PlusOutlined, UndoOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { roomTypeApi, toForm } from '@/api';
import { errMsg } from '@/api/client';
import type { Amenities, RoomType } from '@/api/types';
import { ImageUploader, PageHeader, filesOf } from '@/components/common';
import { AmenityList } from '@/components/tags';
import { AMENITIES } from '@/lib/constants';
import { PLACEHOLDER_IMG, vnd } from '@/lib/format';

export default function RoomTypes() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const { data = [], isLoading } = useQuery({ queryKey: ['room-types', 'all'], queryFn: roomTypeApi.listAll });
  const [editing, setEditing] = useState<RoomType | null | undefined>(undefined);
  const [existing, setExisting] = useState<string[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);

  const open = (t: RoomType | null) => {
    setEditing(t);
    setExisting(t?.images || []);
    form.resetFields();
    if (t) form.setFieldsValue({ ...t, amenities: AMENITIES.filter((a) => t[a.key]).map((a) => a.key) });
  };

  const save = useMutation({
    mutationFn: (v: any) => {
      const amen = Object.fromEntries(AMENITIES.map((a) => [a.key, (v.amenities || []).includes(a.key)])) as Record<keyof Amenities, boolean>;
      const fd = toForm({
        name: v.name,
        details: v.details,
        price: v.price,
        area: v.area,
        bedCount: v.bedCount,
        maxOccupancy: v.maxOccupancy,
        ...amen,
        images: filesOf(v.images),
      });
      return editing ? roomTypeApi.update(editing.id, fd) : roomTypeApi.create(fd);
    },
    onSuccess: () => {
      message.success('Đã lưu loại phòng');
      setEditing(undefined);
      qc.invalidateQueries({ queryKey: ['room-types'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: roomTypeApi.remove,
    onSuccess: () => {
      message.success('Đã xoá loại phòng');
      qc.invalidateQueries({ queryKey: ['room-types'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const setHidden = useMutation({
    mutationFn: (v: { id: number; hidden: boolean }) => roomTypeApi.update(v.id, toForm({ isDeleted: v.hidden })),
    onSuccess: (_, v) => {
      message.success(v.hidden ? 'Đã ngừng kinh doanh loại phòng' : 'Đã mở bán lại');
      qc.invalidateQueries({ queryKey: ['room-types'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const removeImg = async (src: string) => {
    try {
      await roomTypeApi.removeImage(src);
      setExisting((l) => l.filter((x) => x !== src));
      qc.invalidateQueries({ queryKey: ['room-types'] });
    } catch (e) {
      message.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Loại phòng"
        subtitle="Hạng phòng, giá niêm yết, tiện nghi và hình ảnh hiển thị cho khách"
        extra={
          <>
            <Space>
              <Switch checked={showDeleted} onChange={setShowDeleted} /> Hiện loại đã ngừng
            </Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>
              Thêm loại phòng
            </Button>
          </>
        }
      />
      <Card>
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={data.filter((t) => showDeleted || !t.isDeleted)}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: 'Ảnh',
              render: (_, t) => <Image src={t.images?.[0] || PLACEHOLDER_IMG} width={80} height={56} style={{ objectFit: 'cover', borderRadius: 6 }} />,
            },
            {
              title: 'Tên',
              dataIndex: 'name',
              render: (v, t) => (
                <>
                  <b>{v}</b> {t.isDeleted && <Tag color="red">Ngừng KD</Tag>}
                </>
              ),
            },
            { title: 'Giá/đêm', dataIndex: 'price', render: vnd, sorter: (a, b) => a.price - b.price },
            { title: 'Diện tích', dataIndex: 'area', render: (v) => (v ? `${v} m²` : '—') },
            { title: 'Giường', dataIndex: 'bedCount' },
            { title: 'Sức chứa', dataIndex: 'maxOccupancy' },
            { title: 'Tiện nghi', width: 280, render: (_, t) => <AmenityList value={t} max={3} /> },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, t) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => open(t)} />
                  {t.isDeleted ? (
                    <Tooltip title="Mở bán lại">
                      <Button size="small" icon={<UndoOutlined />} onClick={() => setHidden.mutate({ id: t.id, hidden: false })} />
                    </Tooltip>
                  ) : (
                    <Popconfirm title="Ngừng kinh doanh (ẩn khỏi trang đặt phòng)?" onConfirm={() => setHidden.mutate({ id: t.id, hidden: true })}>
                      <Tooltip title="Ngừng kinh doanh">
                        <Button size="small" icon={<EyeInvisibleOutlined />} />
                      </Tooltip>
                    </Popconfirm>
                  )}
                  <Popconfirm title="Xoá vĩnh viễn? Chỉ xoá được khi không còn phòng nào thuộc loại này." onConfirm={() => remove.mutate(t.id)}>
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
        title={editing ? `Sửa: ${editing.name}` : 'Thêm loại phòng'}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        okText="Lưu"
        cancelText="Huỷ"
        confirmLoading={save.isPending}
        width={760}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="name" label="Tên loại phòng" rules={[{ required: true }]}>
                <Input placeholder="VD: Deluxe King" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="price" label="Giá / đêm (VND)" rules={[{ required: true }]}>
                <InputNumber<number>
                  min={0}
                  step={50000}
                  style={{ width: '100%' }}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                  parser={(v) => Number((v || '').replace(/\./g, ''))}
                />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="area" label="Diện tích (m²)">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="bedCount" label="Số giường">
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="maxOccupancy" label="Sức chứa">
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="details" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="amenities" label="Tiện nghi">
            <Checkbox.Group style={{ width: '100%' }}>
              <Row>
                {AMENITIES.map((a) => (
                  <Col xs={12} md={8} key={a.key}>
                    <Checkbox value={a.key}>{a.label}</Checkbox>
                  </Col>
                ))}
              </Row>
            </Checkbox.Group>
          </Form.Item>
          <Form.Item name="images" label="Hình ảnh">
            <ImageUploader existing={existing} onRemoveExisting={editing ? removeImg : undefined} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
