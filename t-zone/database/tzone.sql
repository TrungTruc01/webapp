-- ===========================
-- DATABASE: T-ZONE APP
-- Version: 2.0 (Full Features)
-- ===========================
CREATE DATABASE IF NOT EXISTS tzone_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tzone_app;

-- ===========================
-- 1. NGƯỜI DÙNG
-- ===========================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    gender ENUM('male', 'female', 'other') DEFAULT 'other',
    birthday DATE DEFAULT NULL,
    height DECIMAL(5,2) DEFAULT NULL,
    weight DECIMAL(5,2) DEFAULT NULL,
    avatar_url VARCHAR(255) DEFAULT NULL,
    goal VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===========================
-- 2. THÔNG TIN CÁ NHÂN (Personal Info)
-- ===========================
CREATE TABLE personal_info (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    occupation VARCHAR(100),
    activity_level ENUM('low', 'medium', 'high') DEFAULT 'medium',
    health_condition TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- 3. BÀI TẬP (Workout)
-- ===========================
CREATE TABLE workouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    category ENUM('cardio', 'strength', 'flexibility', 'balance') DEFAULT 'cardio',
    duration INT DEFAULT 0, -- phút
    calories INT DEFAULT 0,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===========================
-- 4. LỊCH SỬ CHẠY / HOẠT ĐỘNG (RunActivity / RunHistory)
-- ===========================
CREATE TABLE run_activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    distance_km DECIMAL(6,2) DEFAULT 0,
    duration_minutes INT DEFAULT 0,
    calories_burned INT DEFAULT 0,
    avg_pace DECIMAL(5,2) DEFAULT NULL,
    date DATE DEFAULT CURRENT_DATE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- 5. CHỈNH SỬA HỒ SƠ (EditProfile)
-- ===========================
-- Sử dụng bảng users (đã bao gồm thông tin cơ bản)
-- Không cần tạo riêng

-- ===========================
-- 6. DINH DƯỠNG (Nutrition)
-- ===========================
CREATE TABLE nutrition_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    meal_type ENUM('breakfast', 'lunch', 'dinner', 'snack') DEFAULT 'lunch',
    food_name VARCHAR(100),
    calories INT DEFAULT 0,
    protein DECIMAL(5,2) DEFAULT 0,
    fat DECIMAL(5,2) DEFAULT 0,
    carbs DECIMAL(5,2) DEFAULT 0,
    date DATE DEFAULT CURRENT_DATE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- 7. THIỀN (Meditation)
-- ===========================
CREATE TABLE meditations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    duration_minutes INT DEFAULT 0,
    description TEXT,
    audio_url VARCHAR(255),
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_meditations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    meditation_id INT NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (meditation_id) REFERENCES meditations(id) ON DELETE CASCADE
);

-- ===========================
-- 8. THÁCH THỨC (Challenges)
-- ===========================
CREATE TABLE challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    target_value INT DEFAULT 0,
    unit ENUM('km', 'minutes', 'calories', 'workouts') DEFAULT 'workouts',
    start_date DATE,
    end_date DATE,
    reward_points INT DEFAULT 0
);

CREATE TABLE user_challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    challenge_id INT NOT NULL,
    progress_value INT DEFAULT 0,
    status ENUM('in_progress', 'completed', 'failed') DEFAULT 'in_progress',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
);

-- ===========================
-- 9. BẢNG XẾP HẠNG (Ranking)
-- ===========================
CREATE TABLE rankings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_points INT DEFAULT 0,
    total_workouts INT DEFAULT 0,
    total_distance DECIMAL(6,2) DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- 10. BÁO CÁO & THỐNG KÊ (Reports / ReportsCalendar)
-- ===========================
CREATE TABLE reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_calories INT DEFAULT 0,
    total_duration INT DEFAULT 0,
    total_distance DECIMAL(6,2) DEFAULT 0,
    report_date DATE DEFAULT CURRENT_DATE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- 11. THÔNG BÁO (Notifications)
-- ===========================
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(100),
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- 12. THIẾT BỊ THÔNG MINH (Smartwatch)
-- ===========================
CREATE TABLE smartwatch_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    heart_rate INT DEFAULT NULL,
    steps INT DEFAULT 0,
    sleep_hours DECIMAL(4,2) DEFAULT 0,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- 13. CÀI ĐẶT (Settings)
-- ===========================
CREATE TABLE settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    dark_mode BOOLEAN DEFAULT TRUE,
    notification_enabled BOOLEAN DEFAULT TRUE,
    language VARCHAR(10) DEFAULT 'vi',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================
-- DỮ LIỆU MẪU
-- ===========================
INSERT INTO users (full_name, email, password, gender)
VALUES ('Nguyễn Văn A', 'user@tzone.com', '$2b$10$examplehash', 'male');

INSERT INTO workouts (title, description, category, duration, calories)
VALUES ('Chạy bộ buổi sáng', 'Khởi động nhẹ, cải thiện tim mạch.', 'cardio', 30, 200);

INSERT INTO challenges (title, description, target_value, unit, reward_points)
VALUES ('30 phút mỗi ngày', 'Duy trì thói quen tập thể dục liên tục 7 ngày', 30, 'minutes', 100);
