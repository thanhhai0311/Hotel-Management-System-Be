import { useEffect, useState } from 'react';
import {
  App,
  Avatar,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Image,
  Input,
  List,
  Modal,
  Popconfirm,
  Progress,
  Rate,
  Row,
  Segmented,
  Space,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import type { UploadFile } from 'antd';
import { DeleteOutlined, EditOutlined, UserOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewApi, toForm } from '@/api';
import { errMsg } from '@/api/client';
import type { Review } from '@/api/types';
import { ImageUploader, PageHeader, filesOf } from '@/components/common';
import { useAuth } from '@/store/auth';
import { REVIEW_TYPES } from '@/lib/constants';
import { fmtDate } from '@/lib/format';

export function ReviewFormModal({ open, review, onClose }: { open: boolean; review?: Review | null; onClose: () => void }) {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const userId = useAuth((s) => s.userId);
  const [form] = Form.useForm();
  const [existing, setExisting] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(review ? { star: review.star, type: review.type, details: review.details } : { star: 5, type: 'HOTEL' });
    setExisting(review?.imageUrls || []);
  }, [open, review, form]);

  const save = useMutation({
    mutationFn: (v: { star: number; type: string; details: string; images?: UploadFile[] }) => {
      const fd = toForm({ star: v.star, type: v.type, details: v.details, idCustomer: userId, images: filesOf(v.images) });
      return review ? reviewApi.update(review.id, fd) : reviewApi.create(fd);
    },
    onSuccess: () => {
      message.success('Cảm ơn bạn đã đánh giá!');
      qc.invalidateQueries({ queryKey: ['reviews'] });
      onClose();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const removeImg = async (src: string) => {
    try {
      await reviewApi.removeImage(src);
      setExisting((l) => l.filter((x) => x !== src));
      qc.invalidateQueries({ queryKey: ['reviews'] });
    } catch (e) {
      message.error(errMsg(e));
    }
  };

  return (
    <Modal
      open={open}
      title={review ? 'Sửa đánh giá' : 'Viết đánh giá'}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText="Gửi đánh giá"
      cancelText="Huỷ"
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
        <Form.Item name="star" label="Mức độ hài lòng" rules={[{ required: true }]}>
          <Rate />
        </Form.Item>
        <Form.Item name="type" label="Đánh giá về">
          <Segmented options={Object.entries(REVIEW_TYPES).map(([value, label]) => ({ value, label }))} />
        </Form.Item>
        <Form.Item name="details" label="Nội dung" rules={[{ required: true, message: 'Hãy chia sẻ trải nghiệm của bạn' }]}>
          <Input.TextArea rows={4} maxLength={1000} showCount />
        </Form.Item>
        <Form.Item name="images" label="Hình ảnh" valuePropName="value">
          <ImageUploader existing={existing} onRemoveExisting={removeImg} max={6} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function ReviewItem({ r, actions }: { r: Review; actions?: React.ReactNode[] }) {
  return (
    <List.Item actions={actions}>
      <List.Item.Meta
        avatar={<Avatar icon={<UserOutlined />} />}
        title={
          <Space wrap>
            <b>{r.customerName || 'Khách hàng'}</b>
            <Rate disabled value={r.star} style={{ fontSize: 13 }} />
            <Tag>{REVIEW_TYPES[r.type] || r.type}</Tag>
            <Typography.Text type="secondary">{fmtDate(r.day)}</Typography.Text>
          </Space>
        }
        description={
          <>
            <Typography.Paragraph style={{ color: '#1f2937', marginBottom: 8 }}>{r.details}</Typography.Paragraph>
            {!!r.imageUrls?.length && (
              <Image.PreviewGroup>
                <Space wrap>
                  {r.imageUrls.map((src) => (
                    <Image key={src} src={src} width={88} height={88} style={{ objectFit: 'cover', borderRadius: 8 }} />
                  ))}
                </Space>
              </Image.PreviewGroup>
            )}
          </>
        }
      />
    </List.Item>
  );
}

export default function Reviews() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const { role, userId } = useAuth();
  const [type, setType] = useState<string>('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Review | null | undefined>(undefined);
  const isCustomer = role === 'CUSTOMER';

  const all = useQuery({ queryKey: ['reviews', 'stats'], queryFn: () => reviewApi.search({ page: 0, size: 1000 }) });
  const list = useQuery({
    queryKey: ['reviews', 'list', type, page],
    queryFn: () => reviewApi.search({ type: type || undefined, page: page - 1, size: 10 }),
  });
  const mine = useQuery({
    queryKey: ['reviews', 'mine', userId],
    queryFn: () => reviewApi.search({ customerId: userId!, page: 0, size: 100 }),
    enabled: isCustomer && !!userId,
  });
  const remove = useMutation({
    mutationFn: reviewApi.remove,
    onSuccess: () => {
      message.success('Đã xoá đánh giá');
      qc.invalidateQueries({ queryKey: ['reviews'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const stats = all.data?.items || [];
  const avg = stats.length ? stats.reduce((s, r) => s + r.star, 0) / stats.length : 0;

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <PageHeader
        title="Đánh giá của khách hàng"
        extra={
          isCustomer && (
            <Button type="primary" onClick={() => setEditing(null)}>
              Viết đánh giá
            </Button>
          )
        }
      />
      <Row gutter={[24, 24]}>
        <Col xs={24} md={8}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 48, fontWeight: 700, color: '#0b5ed7' }}>{avg.toFixed(1)}</div>
              <Rate disabled allowHalf value={Math.round(avg * 2) / 2} />
              <div>
                <Typography.Text type="secondary">{stats.length} đánh giá</Typography.Text>
              </div>
            </div>
            {[5, 4, 3, 2, 1].map((s) => {
              const c = stats.filter((r) => r.star === s).length;
              return (
                <Row key={s} align="middle" gutter={8}>
                  <Col flex="40px">{s} ★</Col>
                  <Col flex="auto">
                    <Progress percent={stats.length ? Math.round((c / stats.length) * 100) : 0} size="small" />
                  </Col>
                </Row>
              );
            })}
          </Card>
        </Col>
        <Col xs={24} md={16}>
          <Card>
            <Tabs
              items={[
                {
                  key: 'all',
                  label: 'Tất cả đánh giá',
                  children: (
                    <>
                      <Segmented
                        value={type}
                        onChange={(v) => {
                          setType(v as string);
                          setPage(1);
                        }}
                        options={[{ value: '', label: 'Tất cả' }, ...Object.entries(REVIEW_TYPES).map(([value, label]) => ({ value, label }))]}
                      />
                      <List
                        loading={list.isLoading}
                        dataSource={list.data?.items}
                        locale={{ emptyText: <Empty description="Chưa có đánh giá" /> }}
                        pagination={{ current: page, total: list.data?.total, pageSize: 10, onChange: setPage, hideOnSinglePage: true }}
                        renderItem={(r) => <ReviewItem r={r} />}
                      />
                    </>
                  ),
                },
                ...(isCustomer
                  ? [
                      {
                        key: 'mine',
                        label: 'Đánh giá của tôi',
                        children: (
                          <List
                            loading={mine.isLoading}
                            dataSource={mine.data?.items}
                            locale={{ emptyText: <Empty description="Bạn chưa có đánh giá nào" /> }}
                            renderItem={(r) => (
                              <ReviewItem
                                r={r}
                                actions={[
                                  <Button key="e" size="small" icon={<EditOutlined />} onClick={() => setEditing(r)} />,
                                  <Popconfirm key="d" title="Xoá đánh giá này?" onConfirm={() => remove.mutate(r.id)}>
                                    <Button size="small" danger icon={<DeleteOutlined />} />
                                  </Popconfirm>,
                                ]}
                              />
                            )}
                          />
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </Card>
        </Col>
      </Row>
      <ReviewFormModal open={editing !== undefined} review={editing} onClose={() => setEditing(undefined)} />
    </div>
  );
}
