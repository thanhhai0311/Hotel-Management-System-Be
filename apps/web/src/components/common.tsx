import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Button, Image, Popconfirm, Result, Space, Typography, Upload } from 'antd';
import type { UploadFile } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useAuth } from '@/store/auth';

export function PageHeader({ title, subtitle, extra }: { title: ReactNode; subtitle?: ReactNode; extra?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {title}
        </Typography.Title>
        {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
      </div>
      {extra && <Space wrap>{extra}</Space>}
    </div>
  );
}

export function RequireAuth({ roles, children }: { roles?: string[]; children: ReactNode }) {
  const { token, role } = useAuth();
  const loc = useLocation();
  if (!token) return <Navigate to={`/login?redirect=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (roles && !roles.includes(role || ''))
    return (
      <Result
        status="403"
        title="Không có quyền truy cập"
        subTitle="Tài khoản của bạn không được phép truy cập trang này."
        extra={<Button href="/">Về trang chủ</Button>}
      />
    );
  return <>{children}</>;
}

export const filesOf = (list?: UploadFile[]) =>
  (list || []).map((f) => f.originFileObj as File | undefined).filter((f): f is File => !!f);

// Ảnh đã có (URL, có thể xoá) + chọn ảnh mới (chưa upload, gửi cùng form multipart)
export function ImageUploader({
  value = [],
  onChange,
  existing = [],
  onRemoveExisting,
  max = 8,
  multiple = true,
}: {
  value?: UploadFile[];
  onChange?: (v: UploadFile[]) => void;
  existing?: string[];
  onRemoveExisting?: (src: string) => void;
  max?: number;
  multiple?: boolean;
}) {
  return (
    <div>
      {existing.length > 0 && (
        <Image.PreviewGroup>
          <Space wrap style={{ marginBottom: 8 }}>
            {existing.map((src) => (
              <div className="img-thumb" key={src}>
                <Image src={src} width={104} height={104} style={{ objectFit: 'cover', borderRadius: 8 }} />
                {onRemoveExisting && (
                  <Popconfirm title="Xoá ảnh này?" onConfirm={() => onRemoveExisting(src)}>
                    <Button size="small" danger shape="circle" icon={<DeleteOutlined />} className="img-thumb-del" />
                  </Popconfirm>
                )}
              </div>
            ))}
          </Space>
        </Image.PreviewGroup>
      )}
      <Upload
        listType="picture-card"
        multiple={multiple}
        accept="image/*"
        fileList={value}
        beforeUpload={() => false}
        onChange={({ fileList }) => onChange?.(fileList)}
      >
        {value.length < max && (
          <div>
            <PlusOutlined />
            <div style={{ marginTop: 6 }}>Chọn ảnh</div>
          </div>
        )}
      </Upload>
    </div>
  );
}
