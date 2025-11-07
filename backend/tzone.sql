-- Copied schema for convenience
-- See original at project root or t-zone/database/tzone.sql
CREATE DATABASE IF NOT EXISTS tzone_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tzone_app;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    firebase_uid VARCHAR(64) UNIQUE NULL,
    username VARCHAR(30) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    password VARCHAR(255) NOT NULL,
    gender ENUM('male', 'female', 'other') DEFAULT 'other',
    accepted_terms BOOLEAN DEFAULT FALSE,
    birthday DATE DEFAULT NULL,
    height_cm DECIMAL(5,2) DEFAULT NULL,
    weight_kg DECIMAL(5,2) DEFAULT NULL,
    avatar_url VARCHAR(255) DEFAULT NULL,
    goal VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_firebase_uid (firebase_uid)
);

CREATE TABLE personal_info (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    occupation VARCHAR(100),
    activity_level ENUM('low', 'medium', 'high') DEFAULT 'medium',
    health_condition TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE workouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    category ENUM('cardio', 'strength', 'flexibility', 'balance') DEFAULT 'cardio',
    duration INT DEFAULT 0,
    calories INT DEFAULT 0,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Generic activity logs to mirror Firestore `activity_logs`
CREATE TABLE activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type ENUM('running','workout','meditation','nutrition','general') DEFAULT 'general',
    title VARCHAR(150) DEFAULT NULL,
    date DATETIME NOT NULL,
    duration_minutes INT DEFAULT 0,
    distance_km DECIMAL(6,2) DEFAULT 0,
    steps INT DEFAULT NULL,
    calories INT DEFAULT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_activity_user_date (user_id, date),
    INDEX idx_activity_type_date (type, date)
);

-- Running sessions to mirror Firestore `running_sessions`
CREATE TABLE run_activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    start_time DATETIME DEFAULT NULL,
    end_time DATETIME DEFAULT NULL,
    duration_seconds INT DEFAULT 0,
    distance_km DECIMAL(6,2) DEFAULT 0,
    steps INT DEFAULT NULL,
    calories INT DEFAULT NULL,
    avg_pace DECIMAL(5,2) DEFAULT NULL,
    notes VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_run_user_endtime (user_id, end_time)
);

CREATE TABLE nutrition_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    meal_type ENUM('breakfast', 'lunch', 'dinner', 'snack') DEFAULT 'lunch',
    food_name VARCHAR(100),
    calories INT DEFAULT 0,
    protein DECIMAL(5,2) DEFAULT 0,
    fat DECIMAL(5,2) DEFAULT 0,
    carbs DECIMAL(5,2) DEFAULT 0,
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_nutrition_user_date (user_id, date)
);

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

CREATE TABLE challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    type ENUM('running','meditation','workout','nutrition','general','cardio') DEFAULT 'general',
    target_value INT DEFAULT 0,
    target_unit VARCHAR(20) DEFAULT 'workouts',
    duration_days INT DEFAULT 0,
    difficulty ENUM('easy','medium','hard') DEFAULT 'easy',
    start_date DATE,
    end_date DATE,
    reward_points INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE user_challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    challenge_id INT NOT NULL,
    progress_value INT DEFAULT 0,
    progress_percent TINYINT DEFAULT 0,
    status ENUM('in_progress', 'completed', 'failed') DEFAULT 'in_progress',
    points INT DEFAULT 0,
    completed_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
    INDEX idx_uc_user_status (user_id, status),
    INDEX idx_uc_completed_at (completed_at)
);

CREATE TABLE rankings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_points INT DEFAULT 0,
    total_workouts INT DEFAULT 0,
    total_distance DECIMAL(6,2) DEFAULT 0,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_rank_points (total_points DESC)
);

CREATE TABLE reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_calories INT DEFAULT 0,
    total_duration INT DEFAULT 0,
    total_distance DECIMAL(6,2) DEFAULT 0,
    report_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_report (user_id, report_date)
);

CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(100),
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE smartwatch_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    heart_rate INT DEFAULT NULL,
    steps INT DEFAULT 0,
    sleep_hours DECIMAL(4,2) DEFAULT 0,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_watch_user_time (user_id, recorded_at)
);

CREATE TABLE settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    dark_mode BOOLEAN DEFAULT TRUE,
    notification_enabled BOOLEAN DEFAULT TRUE,
    language VARCHAR(10) DEFAULT 'vi',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE user_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    report_date DATE NOT NULL,
    total_steps INT DEFAULT 0,
    total_distance DECIMAL(6,2) DEFAULT 0,
    total_calories INT DEFAULT 0,
    total_duration INT DEFAULT 0,
    heart_rate_avg INT DEFAULT NULL,
    heart_rate_max INT DEFAULT NULL,
    sleep_hours DECIMAL(4,2) DEFAULT 0,
    activity_type VARCHAR(50) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_date (user_id, report_date)
);

-- User stats to mirror Firestore `user_stats`
CREATE TABLE user_stats (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    weekly_percentage TINYINT DEFAULT 0,
    total_steps_week INT DEFAULT 0,
    total_distance_week DECIMAL(6,2) DEFAULT 0,
    total_calories_week INT DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_stats_user (user_id)
);

-- Survey results to support onboarding survey synced from Firestore
CREATE TABLE user_surveys (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    gender VARCHAR(20) DEFAULT NULL,
    age INT DEFAULT NULL,
    height_cm DECIMAL(5,2) DEFAULT NULL,
    weight_kg DECIMAL(5,2) DEFAULT NULL,
    bmi DECIMAL(5,2) DEFAULT NULL,
    activity_level VARCHAR(20) DEFAULT NULL,
    diet_type VARCHAR(50) DEFAULT NULL,
    eating_habits JSON DEFAULT NULL,
    food_allergies VARCHAR(255) DEFAULT NULL,
    goals JSON DEFAULT NULL,
    preferred_workout_days INT DEFAULT NULL,
    preferred_time VARCHAR(20) DEFAULT NULL,
    survey_completed BOOLEAN DEFAULT FALSE,
    survey_skipped BOOLEAN DEFAULT FALSE,
    completed_at DATETIME DEFAULT NULL,
    synced_to_backend BOOLEAN DEFAULT TRUE,
    synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_survey (user_id)
);

-- Achievements and user achievements to mirror Firestore `achievements`
CREATE TABLE achievements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    icon_url VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_achievements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    achievement_id INT NOT NULL,
    unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_achievement (user_id, achievement_id)
);

INSERT INTO users (firebase_uid, username, full_name, email, password, gender)
VALUES ('demo-uid-001', 'nguyen_van_a', 'Nguyễn Văn A', 'user@tzone.com', '$2b$10$examplehash', 'male');

INSERT INTO workouts (title, description, category, duration, calories)
VALUES ('Chạy bộ buổi sáng', 'Khởi động nhẹ, cải thiện tim mạch.', 'cardio', 30, 200);

INSERT INTO challenges (title, description, type, target_value, target_unit, duration_days, difficulty, reward_points)
VALUES ('30 phút mỗi ngày', 'Duy trì thói quen tập thể dục liên tục 7 ngày', 'general', 30, 'minutes', 7, 'easy', 100);

-- Minimal seed for user_stats for demo user
INSERT INTO user_stats (user_id, weekly_percentage, total_steps_week, total_distance_week, total_calories_week)
SELECT id, 0, 0, 0, 0 FROM users WHERE firebase_uid = 'demo-uid-001';


