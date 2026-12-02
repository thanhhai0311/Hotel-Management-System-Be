import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Col, DatePicker, InputNumber, Row, Typography } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';

// Ô tìm phòng trống theo ngày nhận/trả phòng → /search?checkIn&checkOut&guests
export function DateSearch({
  checkIn,
  checkOut,
  guests = 2,
}: {
  checkIn?: string | null;
  checkOut?: string | null;
  guests?: number;
}) {
  const nav = useNavigate();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([
    checkIn ? dayjs(checkIn) : dayjs(),
    checkOut ? dayjs(checkOut) : dayjs().add(1, 'day'),
  ]);
  const [g, setG] = useState(guests);
  const n = range[1].startOf('day').diff(range[0].startOf('day'), 'day');

  const go = () =>
    nav(`/search?checkIn=${range[0].format('YYYY-MM-DD')}&checkOut=${range[1].format('YYYY-MM-DD')}&guests=${g}`);

  return (
    <Row gutter={[12, 12]} align="bottom">
      <Col xs={24} md={13}>
        <Typography.Text type="secondary">Nhận phòng — Trả phòng ({n} đêm)</Typography.Text>
        <DatePicker.RangePicker
          size="large"
          style={{ width: '100%' }}
          format="ddd, DD/MM/YYYY"
          value={range}
          allowClear={false}
          disabledDate={(d) => d.isBefore(dayjs().startOf('day'))}
          onChange={(v) => {
            if (!v?.[0] || !v?.[1]) return;
            // Bảo đảm tối thiểu 1 đêm
            setRange([v[0], v[1].isAfter(v[0], 'day') ? v[1] : v[0].add(1, 'day')]);
          }}
        />
      </Col>
      <Col xs={12} md={5}>
        <Typography.Text type="secondary">Số khách</Typography.Text>
        <InputNumber size="large" min={1} max={20} value={g} onChange={(v) => setG(v || 1)} style={{ width: '100%' }} />
      </Col>
      <Col xs={12} md={6}>
        <Button type="primary" size="large" block icon={<SearchOutlined />} onClick={go}>
          Tìm phòng
        </Button>
      </Col>
    </Row>
  );
}
