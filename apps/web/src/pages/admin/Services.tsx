import { useState } from 'react';
import { App, Button, Card, Col, Form, Image, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Switch, Table } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { serviceApi, serviceCategoryApi, toForm } from '@/api';
import { errMsg } from '@/api/client';
import type { HotelService } from '@/api/types';
import { ImageUploader, PageHeader, filesOf } from '@/components/common';
import { HOTEL } from '@/lib/constants';
import { PLACEHOLDER_IMG, vnd } from '@/lib/format';

export default function Services() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const { data = [], isLoading } = useQuery({ queryKey: ['services'], queryFn: serviceApi.list });
  const cats = useQuery({ queryKey: ['service-categories'], queryFn: serviceCategoryApi.list });
  const [editing, setEditing] = useState<HotelService | null | undefined>(undefined);
  const [existing, setExisting] = useState<string[]>([]);
  const [cat, setCat] = useState<number>();

  const open = (s: HotelService | null) => {
    setEditing(s);
    setExisting(s?.imageUrls || []);
    form.resetFields();
    form.setFieldsValue(s ? { ...s, idCategory: s.categoryId, isAvaiable: s.isAvaiable !== 0 } : { isAvaiable: true });
  };

  const invalidate = () => qc.invalidateQueries({ queryKey: ['services'] });

  const save = useMutation({
    mutationFn: (v: any) => {
      const fd = toForm({
        name: v.name,
        details: v.details,
        price: v.price,
        unit: v.unit,
        isAvaiable: v.isAvaiable ? 1 : 0,
        idHotel: HOTEL.id,
        idCategory: v.idCategory,
        images: filesOf(v.images),
      });
      return editing ? serviceApi.update(editing.id, fd) : serviceApi.create(fd);
    },
    onSuccess: () => {
      message.success('Đã lưu dịch vụ');
      setEditing(undefined);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const toggle = useMutation({
    mutationFn: (s: HotelService) => serviceApi.update(s.id, toForm({ isAvaiable: s.isAvaiable === 0 ? 1 : 0 })),
    onSuccess: invalidate,
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: serviceApi.remove,
    onSuccess: () => {
      message.success('Đã xoá dịch vụ');
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const removeImg = async (src: string) => {
    try {
      await serviceApi.removeImage(src);
      setExisting((l) => l.filter((x) => x !== src));
      invalidate();
    } catch (e) {
      message.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Dịch vụ"
        subtitle="Ăn uống, giặt là, spa, đưa đón... — khách có thể gọi khi đang lưu trú"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>
            Thêm dịch vụ
          </Button>
        }
      />
      <Card>
        <Select
          allowClear
          placeholder="Lọc theo nhóm dịch vụ"
          style={{ width: 240, marginBottom: 16 }}
          value={cat}
          onChange={setCat}
          options={(cats.data || []).map((c) => ({ value: c.id, label: c.name }))}
        />
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={data.filter((s) => !cat || s.categoryId === cat)}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: 'Ảnh',
              render: (_, s) => <Image src={s.imageUrls?.[0] || PLACEHOLDER_IMG} width={64} height={48} style={{ objectFit: 'cover', borderRadius: 6 }} />,
            },
            { title: 'Tên dịch vụ', dataIndex: 'name', render: (v) => <b>{v}</b> },
            { title: 'Nhóm', dataIndex: 'categoryName' },
            { title: 'Giá', render: (_, s) => `${vnd(s.price)}${s.unit ? ` / ${s.unit}` : ''}`, sorter: (a, b) => a.price - b.price },
            {
              title: 'Đang phục vụ',
              render: (_, s) => <Switch checked={s.isAvaiable !== 0} loading={toggle.isPending && toggle.variables?.id === s.id} onChange={() => toggle.mutate(s)} />,
            },
            { title: 'Mô tả', dataIndex: 'details', ellipsis: true },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, s) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => open(s)} />
                  <Popconfirm title="Xoá dịch vụ?" onConfirm={() => remove.mutate(s.id)}>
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
        title={editing ? `Sửa: ${editing.name}` : 'Thêm dịch vụ'}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        okText="Lưu"
        cancelText="Huỷ"
        confirmLoading={save.isPending}
        width={680}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Row gutter={16}>
            <Col xs={24} md={14}>
              <Form.Item name="name" label="Tên dịch vụ" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item name="idCategory" label="Nhóm dịch vụ" rules={[{ required: true }]}>
                <Select options={(cats.data || []).map((c) => ({ value: c.id, label: c.name }))} />
              </Form.Item>
            </Col>
            <Col xs={12} md={10}>
              <Form.Item name="price" label="Đơn giá (VND)" rules={[{ required: true }]}>
                <InputNumber min={0} step={10000} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} md={7}>
              <Form.Item name="unit" label="Đơn vị">
                <Input placeholder="suất, kg, lần..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={7}>
              <Form.Item name="isAvaiable" label="Đang phục vụ" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="details" label="Mô tả">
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
