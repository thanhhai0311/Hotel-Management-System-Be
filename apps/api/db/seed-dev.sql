-- CHỈ DÙNG CHO MÔI TRƯỜNG DEV/LOCAL.
-- Đặt mật khẩu "123456" cho các tài khoản mẫu có sẵn trong db.sql để có thể đăng nhập thử:
--   admin@gmail.com      (Admin)
--   hai@gmail.com        (Staff)
--   over2505@gmail.com   (Customer)
USE `railway`;
UPDATE `account`
SET `password` = '$2a$10$1vNJy8n..HdhDCdhhZqlmOsTi1IFplkX4Ho64KPjWYWQciIoYPSyy', `isActive` = 1
WHERE `email` IN ('admin@gmail.com', 'hai@gmail.com', 'over2505@gmail.com');
