import { useState } from 'react';
import { App, Button, Card, List, Popconfirm, Segmented, Select, Space } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewApi } from '@/api';
import { errMsg } from '@/api/client';
import { PageHeader } from '@/components/common';
import { ReviewItem } from '@/pages/public/Reviews';
import { REVIEW_TYPES } from '@/lib/constants';

export default function ReviewsAdmin() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [type, setType] = useState('');
  const [star, setStar] = useState<number>();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['reviews', 'admin', type, star, page],
    queryFn: () => reviewApi.search({ type: type || undefined, star, page: page - 1, size: 10 }),
  });
  const remove = useMutation({
    mutationFn: reviewApi.remove,
    onSuccess: () => {
      message.success('Đã xoá đánh giá');
      qc.invalidateQueries({ queryKey: ['reviews'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  return (
    <>
      <PageHeader title="Đánh giá" subtitle="Kiểm duyệt đánh giá của khách hàng" />
      <Card>
        <Space wrap style={{ marginBottom: 8 }}>
          <Segmented
            value={type}
            onChange={(v) => {
              setType(v as string);
              setPage(1);
            }}
            options={[{ value: '', label: 'Tất cả' }, ...Object.entries(REVIEW_TYPES).map(([value, label]) => ({ value, label }))]}
          />
          <Select
            allowClear
            placeholder="Số sao"
            style={{ width: 120 }}
            value={star}
            onChange={(v) => {
              setStar(v);
              setPage(1);
            }}
            options={[5, 4, 3, 2, 1].map((s) => ({ value: s, label: `${s} ★` }))}
          />
        </Space>
        <List
          loading={isLoading}
          dataSource={data?.items}
          pagination={{ current: page, total: data?.total, pageSize: 10, onChange: setPage }}
          renderItem={(r) => (
            <ReviewItem
              r={r}
              actions={[
                <Popconfirm key="d" title="Xoá đánh giá này?" onConfirm={() => remove.mutate(r.id)}>
                  <Button danger size="small" icon={<DeleteOutlined />}>
                    Xoá
                  </Button>
                </Popconfirm>,
              ]}
            />
          )}
        />
      </Card>
    </>
  );
}
