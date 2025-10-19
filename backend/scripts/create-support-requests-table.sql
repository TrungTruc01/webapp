-- Create support_requests table
USE tzone_app;

CREATE TABLE IF NOT EXISTS support_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('new', 'in_progress', 'resolved', 'closed') DEFAULT 'new',
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    category ENUM('technical', 'account', 'billing', 'feature_request', 'bug_report', 'other') DEFAULT 'other',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    assigned_to INT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert some sample data
INSERT INTO support_requests (user_id, title, description, status, priority, category) VALUES
(1, 'Không thể đăng nhập', 'Tôi không thể đăng nhập vào tài khoản của mình', 'new', 'high', 'technical'),
(1, 'Yêu cầu tính năng mới', 'Có thể thêm tính năng theo dõi giấc ngủ không?', 'new', 'medium', 'feature_request'),
(1, 'Lỗi đồng bộ dữ liệu', 'Dữ liệu từ smartwatch không đồng bộ được', 'in_progress', 'high', 'bug_report');
