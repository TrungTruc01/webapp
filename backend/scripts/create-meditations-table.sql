-- Create meditations table
CREATE TABLE IF NOT EXISTS meditations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  duration INT NOT NULL COMMENT 'Duration in minutes',
  level ENUM('dễ', 'trung bình', 'khó') NOT NULL,
  type ENUM('thiền tập trung', 'thiền thư giãn', 'thiền hít thở', 'thiền chánh niệm', 'thiền yoga') NOT NULL,
  status ENUM('hiển thị', 'ẩn') NOT NULL DEFAULT 'hiển thị',
  audio_url VARCHAR(500) NULL COMMENT 'URL to audio file',
  image_url VARCHAR(500) NULL COMMENT 'URL to image file',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_name (name),
  INDEX idx_type (type),
  INDEX idx_level (level),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert sample data
INSERT INTO meditations (name, description, duration, level, type, status, audio_url, image_url) VALUES
('Thiền chánh niệm cơ bản', 'Bài thiền giúp bạn tập trung vào hơi thở và hiện tại', 10, 'dễ', 'thiền chánh niệm', 'hiển thị', '/audio/meditation1.mp3', '/images/meditation1.jpg'),
('Thiền thư giãn sâu', 'Thiền giúp thư giãn toàn bộ cơ thể và tâm trí', 20, 'trung bình', 'thiền thư giãn', 'hiển thị', '/audio/meditation2.mp3', '/images/meditation2.jpg'),
('Thiền hít thở nâng cao', 'Kỹ thuật hít thở giúp cân bằng năng lượng', 15, 'khó', 'thiền hít thở', 'ẩn', '/audio/meditation3.mp3', '/images/meditation3.jpg'),
('Thiền tập trung tâm trí', 'Rèn luyện khả năng tập trung và kiểm soát tâm trí', 25, 'trung bình', 'thiền tập trung', 'hiển thị', '/audio/meditation4.mp3', '/images/meditation4.jpg'),
('Thiền yoga buổi sáng', 'Kết hợp yoga và thiền cho năng lượng tích cực', 30, 'dễ', 'thiền yoga', 'hiển thị', '/audio/meditation5.mp3', '/images/meditation5.jpg');
