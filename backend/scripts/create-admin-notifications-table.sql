-- Create admin_notifications table
CREATE TABLE IF NOT EXISTS admin_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info', 'success', 'warning', 'announcement', 'update') DEFAULT 'info',
  target ENUM('all', 'active', 'inactive', 'specific') DEFAULT 'all',
  target_users JSON NULL,
  link VARCHAR(500) NULL,
  icon VARCHAR(10) DEFAULT '🔔',
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent_by VARCHAR(100) DEFAULT 'admin',
  read_count INT DEFAULT 0,
  total_sent INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO admin_notifications (title, message, type, target, icon, read_count, total_sent) VALUES
('Cập nhật hệ thống', 'Hệ thống đã được nâng cấp với nhiều tính năng mới', 'update', 'all', '🔔', 45, 100),
('Tính năng mới', 'Đã thêm tính năng quản lý thử thách cho người dùng', 'announcement', 'all', '✨', 32, 100),
('Bảo trì hệ thống', 'Hệ thống sẽ bảo trì từ 23:00 - 01:00', 'warning', 'all', '🛠️', 28, 100),
('Khuyến nghị tập luyện', 'Duy trì chạy 3 lần/tuần để có sức khỏe tốt', 'success', 'active', '🏃', 15, 50),
('Mẹo dinh dưỡng', 'Uống đủ nước mỗi ngày giúp cơ thể khỏe mạnh', 'info', 'all', '🥗', 67, 100),
('Nhắc nhở thiền', 'Thiền 10 phút mỗi sáng giúp tinh thần thư thái', 'info', 'all', '🧘', 23, 100);
