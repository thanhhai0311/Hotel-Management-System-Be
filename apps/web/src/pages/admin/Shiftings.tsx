import { useMemo, useState } from 'react';
import { App, Button, Card, DatePicker, Form, Input, List, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import { LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import { shiftApi, shiftingApi, userApi } from '@/api';
import { errMsg } from '@/api/client';
import type { Shifting } from '@/api/types';
import { PageHeader } from '@/components/common';
import { useAuth } from '@/store/auth';

const COLORS = ['blue', 'green', 'purple', 'orange', 'cyan', 'magenta', 'gold'];

export default function Shiftings() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const { role, userId } = useAuth();
  const isAdmin = role === 'ADMIN';
  const [week, setWeek] = useState(dayjs().startOf('week'));
  const [mineOnly, setMineOnly] = useState(!isAdmin);
  const [editing, setEditing] = useState<Shifting | Partial<Shifting> | undefined>(undefined);

  const shifts = useQuery({ queryKey: ['shifts'], queryFn: shiftApi.list });
  const list = useQuery({ queryKey: ['shiftings'], queryFn: shiftingApi.list });
  const users = useQuery({ queryKey: ['users'], queryFn: () => userApi.list() });
  const now = useQuery({ queryKey: ['shiftings', 'now'], queryFn: () => shiftingApi.at(dayjs().format('YYYY-MM-DDTHH:mm:ss')), retry: false });

  const employees = useMemo(
    () => (users.data || []).filter((u) => u.accountId && u.roleName && u.roleName.toUpperCase() !== 'CUSTOMER'),
    [users.data],
  );
  const days = Array.from({ length: 7 }, (_, i) => week.add(i, 'day'));
  const colorOf = (idShift: number) => COLORS[(shifts.data || []).findIndex((s) => s.id === idShift) % COLORS.length];

  const rows = employees
    .filter((e) => !mineOnly || e.id === userId)
    .map((e) => ({
      ...e,
      cells: days.map((d) => (list.data || []).filter((s) => s.idEmployee === e.id && dayjs(s.day).isSame(d, 'day'))),
    }));

  const invalidate = () => qc.invalidateQueries({ queryKey: ['shiftings'] });
  const save = useMutation({
    mutationFn: (v: any) => {
      const body = { ...v, day: (v.day as Dayjs).format('YYYY-MM-DD') };
      return editing && 'id' in editing && editing.id ? shiftingApi.update(editing.id, body) : shiftingApi.create(body);
    },
    onSuccess: () => {
      message.success('Đã lưu phân ca');
      setEditing(undefined);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });
  const remove = useMutation({
    mutationFn: shiftingApi.remove,
    onSuccess: () => {
      message.success('Đã xoá phân ca');
      setEditing(undefined);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const open = (s: Partial<Shifting>) => {
    if (!isAdmin) return;
    setEditing(s);
    form.resetFields();
    form.setFieldsValue({ ...s, day: s.day ? dayjs(s.day) : undefined });
  };

  const shiftLabel = (id: number) => {
    const s = shifts.data?.find((x) => x.id === id);
    return s ? `${s.name} (${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)})` : `Ca #${id}`;
  };

  return (
    <>
      <PageHeader
        title="Lịch phân ca"
        subtitle={isAdmin ? 'Bấm vào ô để phân ca cho nhân viên' : 'Lịch làm việc của bạn và đồng nghiệp'}
        extra={
          <>
            <Button onClick={() => setMineOnly(!mineOnly)}>{mineOnly ? 'Xem tất cả' : 'Chỉ lịch của tôi'}</Button>
            {isAdmin && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => open({ day: dayjs().format('YYYY-MM-DD') })}>
                Phân ca
              </Button>
            )}
          </>
        }
      />
      <Card size="small" style={{ marginBottom: 16 }} title="Đang trong ca">
        {now.data?.length ? (
          <Space wrap>
            {now.data.map((s) => (
              <Tag key={s.id} color={colorOf(s.idShift)}>
                {s.employeeName} · {s.shiftName}
              </Tag>
            ))}
          </Space>
        ) : (
          <Typography.Text type="secondary">Không có ai trong ca vào lúc này</Typography.Text>
        )}
      </Card>
      <Card>
        <Space style={{ marginBottom: 16 }} wrap>
          <Button icon={<LeftOutlined />} onClick={() => setWeek(week.subtract(1, 'week'))} />
          <DatePicker picker="week" value={week} onChange={(d) => d && setWeek(d.startOf('week'))} format="[Tuần] w, YYYY" />
          <Button icon={<RightOutlined />} onClick={() => setWeek(week.add(1, 'week'))} />
          <Button onClick={() => setWeek(dayjs().startOf('week'))}>Tuần này</Button>
        </Space>
        <Table
          className="week-table"
          rowKey="id"
          bordered
          size="small"
          loading={list.isLoading || users.isLoading}
          dataSource={rows}
          pagination={false}
          scroll={{ x: 1000 }}
          columns={[
            {
              title: 'Nhân viên',
              fixed: 'left',
              width: 180,
              render: (_, e) => (
                <>
                  <b>{e.name}</b>
                  <br />
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {e.roleName}
                  </Typography.Text>
                </>
              ),
            },
            ...days.map((d, i) => ({
              title: (
                <span style={{ color: d.isSame(dayjs(), 'day') ? '#0b5ed7' : undefined }}>
                  {d.format('dd DD/MM')}
                </span>
              ),
              key: String(i),
              render: (_: unknown, e: (typeof rows)[number]) => (
                <div className="shift-cell" onClick={() => open({ idEmployee: e.id, day: d.format('YYYY-MM-DD') })}>
                  {e.cells[i].map((s) => (
                    <Tag
                      key={s.id}
                      color={colorOf(s.idShift)}
                      style={{ marginBottom: 4, cursor: 'pointer' }}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        open(s);
                      }}
                    >
                      {s.shiftName}
                    </Tag>
                  ))}
                </div>
              ),
            })),
          ]}
        />
        <List
          size="small"
          style={{ marginTop: 16 }}
          header={<b>Danh sách ca</b>}
          dataSource={shifts.data || []}
          renderItem={(s) => (
            <List.Item>
              <Tag color={colorOf(s.id)}>{s.name}</Tag> {s.startTime.slice(0, 5)} – {s.endTime.slice(0, 5)} {s.details && `· ${s.details}`}
            </List.Item>
          )}
        />
      </Card>
      <Modal
        open={editing !== undefined}
        title={editing && 'id' in editing && editing.id ? 'Sửa phân ca' : 'Phân ca'}
        onCancel={() => setEditing(undefined)}
        footer={[
          editing && 'id' in editing && editing.id ? (
            <Popconfirm key="d" title="Xoá phân ca?" onConfirm={() => remove.mutate((editing as Shifting).id)}>
              <Button danger>Xoá</Button>
            </Popconfirm>
          ) : null,
          <Button key="c" onClick={() => setEditing(undefined)}>
            Huỷ
          </Button>,
          <Button key="s" type="primary" loading={save.isPending} onClick={() => form.submit()}>
            Lưu
          </Button>,
        ]}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Form.Item name="idEmployee" label="Nhân viên" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={employees.map((e) => ({ value: e.id, label: `${e.name} (${e.roleName})` }))} />
          </Form.Item>
          <Form.Item name="day" label="Ngày" rules={[{ required: true }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="idShift" label="Ca làm" rules={[{ required: true }]}>
            <Select options={(shifts.data || []).filter((s) => s.isActive !== false).map((s) => ({ value: s.id, label: shiftLabel(s.id) }))} />
          </Form.Item>
          <Form.Item name="details" label="Ghi chú">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
