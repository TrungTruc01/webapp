-- Create user_meditation_sessions table to track meditation sessions
CREATE TABLE IF NOT EXISTS user_meditation_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  meditation_id INT NOT NULL,
  session_date DATE NOT NULL,
  duration_minutes INT NOT NULL,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_meditation_id (meditation_id),
  INDEX idx_session_date (session_date),
  INDEX idx_user_date (user_id, session_date),
  
  FOREIGN KEY (meditation_id) REFERENCES meditations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert sample meditation sessions data
INSERT INTO user_meditation_sessions (user_id, meditation_id, session_date, duration_minutes) VALUES
-- User A sessions (42 day streak)
('user_a', 1, '2024-01-01', 10),
('user_a', 2, '2024-01-02', 20),
('user_a', 1, '2024-01-03', 10),
('user_a', 3, '2024-01-04', 15),
('user_a', 1, '2024-01-05', 10),
('user_a', 2, '2024-01-06', 20),
('user_a', 1, '2024-01-07', 10),
('user_a', 2, '2024-01-08', 20),
('user_a', 1, '2024-01-09', 10),
('user_a', 3, '2024-01-10', 15),

-- User B sessions (31 day streak)
('user_b', 1, '2024-01-01', 10),
('user_b', 2, '2024-01-02', 20),
('user_b', 1, '2024-01-03', 10),
('user_b', 3, '2024-01-04', 15),
('user_b', 1, '2024-01-05', 10),

-- User C sessions (25 day streak)
('user_c', 1, '2024-01-01', 10),
('user_c', 2, '2024-01-02', 20),
('user_c', 1, '2024-01-03', 10),
('user_c', 3, '2024-01-04', 15),

-- Weekly data for current week (last 7 days)
('user_a', 1, CURDATE() - INTERVAL 6 DAY, 10),
('user_a', 2, CURDATE() - INTERVAL 5 DAY, 20),
('user_a', 1, CURDATE() - INTERVAL 4 DAY, 10),
('user_a', 3, CURDATE() - INTERVAL 3 DAY, 15),
('user_a', 1, CURDATE() - INTERVAL 2 DAY, 10),
('user_a', 2, CURDATE() - INTERVAL 1 DAY, 20),
('user_a', 1, CURDATE(), 10),

('user_b', 1, CURDATE() - INTERVAL 6 DAY, 10),
('user_b', 2, CURDATE() - INTERVAL 5 DAY, 20),
('user_b', 1, CURDATE() - INTERVAL 4 DAY, 10),
('user_b', 3, CURDATE() - INTERVAL 3 DAY, 15),
('user_b', 1, CURDATE() - INTERVAL 2 DAY, 10),
('user_b', 2, CURDATE() - INTERVAL 1 DAY, 20),
('user_b', 1, CURDATE(), 10),

('user_c', 1, CURDATE() - INTERVAL 6 DAY, 10),
('user_c', 2, CURDATE() - INTERVAL 5 DAY, 20),
('user_c', 1, CURDATE() - INTERVAL 4 DAY, 10),
('user_c', 3, CURDATE() - INTERVAL 3 DAY, 15),
('user_c', 1, CURDATE() - INTERVAL 2 DAY, 10),
('user_c', 2, CURDATE() - INTERVAL 1 DAY, 20),
('user_c', 1, CURDATE(), 10);
