import { ReactNode, useMemo, useState } from 'react';
import { App, Button, Card, Form, Input, Modal, Popconfirm, Space, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { errMsg } from '@/api/client';
import { PageHeader } from './common';

// Trang CRUD dùng chung cho các danh mục đơn giản (JSON body)
export interface CrudPageProps<T extends { id: number }> {
  title: string;
  subtitle?: string;
  queryKey: string;
  list: () => Promise<T[]>;
  create?: (v: any) => Promise<unknown>;
  update?: (id: number, v: any) => Promise<unknown>;
  remove?: (id: number) => Promise<unknown>;
  columns: TableColumnsType<T>;
  form: ReactNode;
  toValues?: (r: T) => any;
  fromValues?: (v: any) => any;
  searchText?: (r: T) => string;
  extraActions?: (r: T) => ReactNode;
  modalWidth?: number;
}

export function CrudPage<T extends { id: number }>(p: CrudPageProps<T>) {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const [editing, setEditing] = useState<T | null | undefined>(undefined); // undefined = đóng, null = tạo mới
  const [q, setQ] = useState('');
  const { data = [], isLoading } = useQuery({ queryKey: [p.queryKey], queryFn: p.list });

  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    if (!kw) return data;
    return data.filter((r) => (p.searchText ? p.searchText(r) : JSON.stringify(r)).toLowerCase().includes(kw));
  }, [data, q, p]);

  const save = useMutation({
    mutationFn: async (v: any) => {
      const body = p.fromValues ? p.fromValues(v) : v;
      return editing ? p.update!(editing.id, body) : p.create!(body);
    },
    onSuccess: () => {
      message.success(editing ? 'Đã cập nhật' : 'Đã thêm mới');
      setEditing(undefined);
      qc.invalidateQueries({ queryKey: [p.queryKey] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => p.remove!(id),
    onSuccess: () => {
      message.success('Đã xoá');
      qc.invalidateQueries({ queryKey: [p.queryKey] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const open = (r: T | null) => {
    setEditing(r);
    form.resetFields();
    if (r) form.setFieldsValue(p.toValues ? p.toValues(r) : r);
  };

  const hasActions = p.update || p.remove || p.extraActions;
  const columns: TableColumnsType<T> = [
    ...p.columns,
    ...(hasActions
      ? [
          {
            title: 'Thao tác',
            key: '_actions',
            fixed: 'right' as const,
            width: 120,
            render: (_: unknown, r: T) => (
              <Space>
                {p.extraActions?.(r)}
                {p.update && <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} />}
                {p.remove && (
                  <Popconfirm title="Xác nhận xoá?" onConfirm={() => remove.mutate(r.id)}>
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                )}
              </Space>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={p.title}
        subtitle={p.subtitle}
        extra={
          p.create && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>
              Thêm mới
            </Button>
          )
        }
      />
      <Card>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Tìm kiếm..."
          style={{ maxWidth: 320, marginBottom: 16 }}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Table<T> rowKey="id" loading={isLoading} dataSource={rows} columns={columns} scroll={{ x: 'max-content' }} />
      </Card>
      <Modal
        title={editing ? `Cập nhật ${p.title.toLowerCase()}` : `Thêm ${p.title.toLowerCase()}`}
        open={editing !== undefined}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
        okText="Lưu"
        cancelText="Huỷ"
        width={p.modalWidth}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          {p.form}
        </Form>
      </Modal>
    </>
  );
}
