-- Survey System Database Schema
-- Tạo bảng để lưu trữ dữ liệu khảo sát người dùng
CREATE DATABASE IF NOT EXISTS tzone CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tzone;
-- Bảng chính lưu thông tin khảo sát
CREATE TABLE IF NOT EXISTS user_surveys (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(255) NOT NULL,
    
    -- Bước 1 - Giới tính & Tuổi
    gender ENUM('male', 'female', 'other', 'prefer_not_to_say') NOT NULL,
    age INT NOT NULL,
    
    -- Bước 2 - Thông tin cơ thể
    height_cm INT NOT NULL,
    weight_kg DECIMAL(5,2) NOT NULL,
    bmi DECIMAL(4,1) GENERATED ALWAYS AS (ROUND(weight_kg / ((height_cm/100) * (height_cm/100)), 1)) STORED,
    
    -- Bước 3 - Mức độ hoạt động
    activity_level ENUM('sedentary', 'light', 'moderate', 'active', 'very_active') NOT NULL,
    
    -- Bước 4 - Thói quen ăn uống
    diet_type ENUM('normal', 'vegetarian', 'vegan', 'keto', 'low_carb', 'other') NOT NULL,
    eating_habits JSON, -- Lưu array các thói quen ăn uống
    food_allergies TEXT,
    
    -- Bước 5 - Mục tiêu sức khỏe
    goals JSON, -- Lưu array các mục tiêu
    
    -- Bước 6 - Kế hoạch tập luyện (tùy chọn)
    preferred_workout_days INT DEFAULT NULL,
    preferred_time ENUM('morning', 'afternoon', 'evening', 'night') DEFAULT NULL,
    
    -- Metadata
    survey_completed BOOLEAN DEFAULT FALSE,
    survey_skipped BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMP NULL,
    skipped_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes
    INDEX idx_user_id (user_id),
    INDEX idx_survey_completed (survey_completed),
    INDEX idx_created_at (created_at),
    
    -- Unique constraint để mỗi user chỉ có 1 survey
    UNIQUE KEY unique_user_survey (user_id)
);

-- Bảng lưu lịch sử thay đổi survey (optional)
CREATE TABLE IF NOT EXISTS survey_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(255) NOT NULL,
    survey_id INT NOT NULL,
    action ENUM('created', 'updated', 'completed', 'skipped') NOT NULL,
    changes JSON, -- Lưu các thay đổi
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (survey_id) REFERENCES user_surveys(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_survey_id (survey_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at)
);

-- Bảng thống kê survey (optional)
CREATE TABLE IF NOT EXISTS survey_statistics (
    id INT PRIMARY KEY AUTO_INCREMENT,
    date DATE NOT NULL,
    total_surveys INT DEFAULT 0,
    completed_surveys INT DEFAULT 0,
    skipped_surveys INT DEFAULT 0,
    avg_completion_time INT DEFAULT 0, -- seconds
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE KEY unique_date (date),
    INDEX idx_date (date)
);

-- Insert sample data (optional)
INSERT INTO user_surveys (
    user_id, gender, age, height_cm, weight_kg, activity_level, 
    diet_type, eating_habits, goals, survey_completed
) VALUES (
    'sample-user-1', 'male', 25, 175, 70.5, 'moderate',
    'normal', '["cook_at_home", "meal_prep"]', '["weight_loss", "muscle_gain"]', TRUE
) ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- Views để dễ query
CREATE OR REPLACE VIEW survey_summary AS
SELECT 
    user_id,
    gender,
    age,
    height_cm,
    weight_kg,
    bmi,
    activity_level,
    diet_type,
    JSON_LENGTH(eating_habits) as eating_habits_count,
    JSON_LENGTH(goals) as goals_count,
    preferred_workout_days,
    preferred_time,
    survey_completed,
    survey_skipped,
    completed_at,
    created_at,
    updated_at
FROM user_surveys;

-- View thống kê theo giới tính
CREATE OR REPLACE VIEW survey_gender_stats AS
SELECT 
    gender,
    COUNT(*) as total_count,
    SUM(CASE WHEN survey_completed = TRUE THEN 1 ELSE 0 END) as completed_count,
    SUM(CASE WHEN survey_skipped = TRUE THEN 1 ELSE 0 END) as skipped_count,
    ROUND(AVG(age), 1) as avg_age,
    ROUND(AVG(bmi), 1) as avg_bmi
FROM user_surveys
GROUP BY gender;

-- View thống kê theo mức độ hoạt động
CREATE OR REPLACE VIEW survey_activity_stats AS
SELECT 
    activity_level,
    COUNT(*) as total_count,
    SUM(CASE WHEN survey_completed = TRUE THEN 1 ELSE 0 END) as completed_count,
    ROUND(AVG(age), 1) as avg_age,
    ROUND(AVG(bmi), 1) as avg_bmi
FROM user_surveys
GROUP BY activity_level;

-- View thống kê theo mục tiêu
CREATE OR REPLACE VIEW survey_goals_stats AS
SELECT 
    JSON_UNQUOTE(JSON_EXTRACT(goals, '$[0]')) as primary_goal,
    COUNT(*) as count
FROM user_surveys
WHERE goals IS NOT NULL AND JSON_LENGTH(goals) > 0
GROUP BY JSON_UNQUOTE(JSON_EXTRACT(goals, '$[0]'))
ORDER BY count DESC;
