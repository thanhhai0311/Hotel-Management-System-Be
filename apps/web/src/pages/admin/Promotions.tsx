import { useState } from 'react';
import { App, Button, Card, DatePicker, Form, Image, Input, InputNumber, Modal, Popconfirm, Space, Switch, Table, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import { promotionApi, toForm } from '@/api';
import { errMsg } from '@/api/client';
import type { Promotion } from '@/api/types';
import { ImageUploader, PageHeader, filesOf } from '@/components/common';
import { PLACEHOLDER_IMG, fmtDateTime, isPromotionLive } from '@/lib/format';

export default function Promotions() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const { data = [], isLoading } = useQuery({ queryKey: ['promotions'], queryFn: promotionApi.list });
  const [editing, setEditing] = useState<Promotion | null | undefined>(undefined);
  const [banner, setBanner] = useState<string[]>([]);
  const [dropBanner, setDropBanner] = useState(false);

  const open = (p: Promotion | null) => {
    setEditing(p);
    setBanner(p?.banner ? [p.banner] : []);
    setDropBanner(false);
    form.resetFields();
    form.setFieldsValue(
      p
        ? { ...p, range: [p.startTime ? dayjs(p.startTime) : null, p.endTime ? dayjs(p.endTime) : null] }
        : { isActive: true, discount: 10, range: [dayjs().startOf('day'), dayjs().add(30, 'day').endOf('day')] },
    );
  };

  const invalidate = () => qc.invalidateQueries({ queryKey: ['promotions'] });

  const save = useMutation({
    mutationFn: (v: any) => {
      const [start, end] = (v.range || []) as [Dayjs?, Dayjs?];
      const fd = toForm({
        name: v.name,
        details: v.details,
        discount: v.discount,
        startTime: start,
        endTime: end,
        isActive: !!v.isActive,
        banner: filesOf(v.banner)[0],
        deleteBanner: editing ? dropBanner : undefined,
      });
      return editing ? promotionApi.update(editing.id, fd) : promotionApi.create(fd);
    },
    onSuccess: () => {
      message.success('Đã lưu khuyến mãi');
      setEditing(undefined);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const toggle = useMutation({
    mutationFn: (p: Promotion) => promotionApi.setActive(p.id, !p.isActive),
    onSuccess: invalidate,
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: promotionApi.remove,
    onSuccess: () => {
      message.success('Đã xoá khuyến mãi');
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  return (
    <>
      <PageHeader
        title="Khuyến mãi"
        subtitle="Tạo chương trình giảm giá, sau đó gán cho loại phòng tại mục “KM theo loại phòng”"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>
            Thêm khuyến mãi
          </Button>
        }
      />
      <Card>
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={data}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: 'Banner',
              render: (_, p) => <Image src={p.banner || PLACEHOLDER_IMG} width={96} height={54} style={{ objectFit: 'cover', borderRadius: 6 }} />,
            },
            {
              title: 'Tên chương trình',
              dataIndex: 'name',
              render: (v, p) => (
                <>
                  <b>{v}</b> {isPromotionLive(p) && <Tag color="green">Đang chạy</Tag>}
                </>
              ),
            },
            { title: 'Giảm', dataIndex: 'discount', render: (v) => <span className="discount-badge">-{v}%</span> },
            { title: 'Bắt đầu', dataIndex: 'startTime', render: fmtDateTime },
            { title: 'Kết thúc', dataIndex: 'endTime', render: fmtDateTime },
            {
              title: 'Kích hoạt',
              render: (_, p) => <Switch checked={!!p.isActive} loading={toggle.isPending && toggle.variables?.id === p.id} onChange={() => toggle.mutate(p)} />,
            },
            {
              title: 'Thao tác',
              fixed: 'right',
              render: (_, p) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => open(p)} />
                  <Popconfirm title="Xoá khuyến mãi?" onConfirm={() => remove.mutate(p.id)}>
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
        title={editing ? `Sửa: ${editing.name}` : 'Thêm khuyến mãi'}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        okText="Lưu"
        cancelText="Huỷ"
        confirmLoading={save.isPending}
        width={640}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Form.Item name="name" label="Tên chương trình" rules={[{ required: true }]}>
            <Input placeholder="VD: Ưu đãi mùa hè" />
          </Form.Item>
          <Space size="middle" align="start" wrap>
            <Form.Item name="discount" label="Giảm giá (%)" rules={[{ required: true }]}>
              <InputNumber min={1} max={100} />
            </Form.Item>
            <Form.Item name="range" label="Thời gian áp dụng" rules={[{ required: true }]}>
              <DatePicker.RangePicker showTime={{ format: 'HH:mm' }} format="DD/MM/YYYY HH:mm" />
            </Form.Item>
            <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
          <Form.Item name="details" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="banner" label="Banner">
            <ImageUploader
              multiple={false}
              max={1}
              existing={dropBanner ? [] : banner}
              onRemoveExisting={() => setDropBanner(true)}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
