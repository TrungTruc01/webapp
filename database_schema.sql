-- T-ZONE DATABASE SCHEMA
-- Thiết kế cơ sở dữ liệu đơn giản cho hệ thống T-Zone (Phần Người dùng)

CREATE DATABASE IF NOT EXISTS tzone CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tzone;

-- Bảng người dùng
CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    avatar_url VARCHAR(255),
    total_xp INT DEFAULT 0,
    level INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng bài tập
CREATE TABLE exercises (
    exercise_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    difficulty VARCHAR(20),
    duration INT,
    image_url VARCHAR(255)
);

-- Bảng bài thiền
CREATE TABLE meditations (
    meditation_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    duration INT NOT NULL,
    audio_url VARCHAR(255),
    category VARCHAR(50)
);

-- Bảng hoạt động chạy bộ
CREATE TABLE running_sessions (
    session_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    distance DECIMAL(10,2) NOT NULL,
    duration INT NOT NULL,
    calories_burned INT,
    start_time TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Bảng thực phẩm
CREATE TABLE foods (
    food_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    calories INT NOT NULL,
    protein DECIMAL(5,2),
    carbs DECIMAL(5,2),
    fat DECIMAL(5,2)
);

-- Bảng nhật ký dinh dưỡng
CREATE TABLE nutrition_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    food_id INT NOT NULL,
    meal_type VARCHAR(20),
    servings DECIMAL(5,2) DEFAULT 1,
    logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (food_id) REFERENCES foods(food_id)
);

-- Bảng thử thách
CREATE TABLE challenges (
    challenge_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    challenge_type VARCHAR(50),
    target_value DECIMAL(10,2),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL
);

-- Bảng tham gia thử thách
CREATE TABLE user_challenges (
    user_challenge_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    challenge_id INT NOT NULL,
    current_progress DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'joined',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (challenge_id) REFERENCES challenges(challenge_id)
);

-- Bảng thành tích
CREATE TABLE achievements (
    achievement_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    icon_url VARCHAR(255),
    xp_reward INT DEFAULT 0
);

-- Bảng thành tích người dùng
CREATE TABLE user_achievements (
    user_achievement_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    achievement_id INT NOT NULL,
    unlocked_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (achievement_id) REFERENCES achievements(achievement_id)
);

-- Bảng bảng xếp hạng
CREATE TABLE rankings (
    ranking_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    ranking_type VARCHAR(50),
    score DECIMAL(10,2),
    rank_position INT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Bảng báo cáo
CREATE TABLE reports (
    report_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    report_date DATE NOT NULL,
    total_distance DECIMAL(10,2),
    total_calories INT,
    total_duration INT,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Bảng hồ sơ người dùng
CREATE TABLE user_profiles (
    profile_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(10),
    height DECIMAL(5,2),
    weight DECIMAL(5,2),
    bio TEXT,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Bảng tin nhắn AI
CREATE TABLE ai_messages (
    message_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    sender VARCHAR(10) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Index
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_running_user ON running_sessions(user_id);
CREATE INDEX idx_nutrition_user ON nutrition_logs(user_id);
CREATE INDEX idx_user_challenges ON user_challenges(user_id);
