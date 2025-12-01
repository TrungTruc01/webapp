-- ===========================
-- DATABASE: T-ZONE APP
-- Version: 3.0 (Updated to match current web app structure)
-- ===========================
CREATE DATABASE IF NOT EXISTS tzone_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tzone_app;

-- ===========================
-- 1. NGƯỜI DÙNG (Users)
-- ===========================
CREATE TABLE users (
    id VARCHAR(255) PRIMARY KEY,
    firebase_uid VARCHAR(64) UNIQUE NULL,
    username VARCHAR(30) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    password VARCHAR(255) NOT NULL,
    gender ENUM('male', 'female', 'other') DEFAULT 'other',
    accepted_terms BOOLEAN DEFAULT FALSE,
    birthday DATE DEFAULT NULL,
    -- Height/weight fields used by admin dashboard & analytics
    height DECIMAL(5,2) DEFAULT NULL,
    weight DECIMAL(5,2) DEFAULT NULL,
    -- Legacy/body-measure fields kept for backwards compatibility
    height_cm DECIMAL(5,2) DEFAULT NULL,
    weight_kg DECIMAL(5,2) DEFAULT NULL,
    avatar_url VARCHAR(255) DEFAULT NULL,
    goal VARCHAR(255) DEFAULT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_firebase_uid (firebase_uid),
    INDEX idx_users_email (email),
    INDEX idx_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 2. USER PROFILES (User Profiles)
-- ===========================
CREATE TABLE user_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    fitness_level ENUM('beginner', 'intermediate', 'advanced') DEFAULT 'beginner',
    total_points INT DEFAULT 0,
    total_workouts INT DEFAULT 0,
    total_distance DECIMAL(10,2) DEFAULT 0,
    total_calories INT DEFAULT 0,
    streak_days INT DEFAULT 0,
    max_streak_days INT DEFAULT 0,
    notification_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_profiles_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 3. THÔNG TIN CÁ NHÂN (Personal Info)
-- ===========================
CREATE TABLE personal_info (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    occupation VARCHAR(100),
    activity_level ENUM('low', 'medium', 'high') DEFAULT 'medium',
    health_condition TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 4. BÀI TẬP (Workouts)
-- ===========================
CREATE TABLE workouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    category ENUM('cardio', 'strength', 'flexibility', 'balance') DEFAULT 'cardio',
    duration INT DEFAULT 0,
    calories INT DEFAULT 0,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 5. WORKOUT LOGS (Workout Logs)
-- ===========================
CREATE TABLE workout_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    template_id INT DEFAULT NULL,
    exercise_name VARCHAR(255) NOT NULL,
    exercise_category VARCHAR(100) DEFAULT 'Cardio',
    duration INT DEFAULT 0,
    calories INT DEFAULT 0,
    difficulty VARCHAR(50) DEFAULT 'Cơ bản',
    heart_rate_avg INT DEFAULT NULL,
    heart_rate_max INT DEFAULT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_workout_logs_user_id (user_id),
    INDEX idx_workout_logs_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 6. ACTIVITY LOGS (Activity Logs)
-- ===========================
CREATE TABLE activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    type ENUM('running','workout','meditation','nutrition','general') DEFAULT 'general',
    title VARCHAR(150) DEFAULT NULL,
    date DATETIME NOT NULL,
    duration_minutes INT DEFAULT 0,
    distance_km DECIMAL(6,2) DEFAULT 0,
    steps INT DEFAULT NULL,
    calories INT DEFAULT NULL,
    -- Điểm quy đổi cho bảng xếp hạng
    points_earned INT DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_activity_user_date (user_id, date),
    INDEX idx_activity_type_date (type, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 7. RUN ACTIVITIES (Running Sessions)
-- ===========================
CREATE TABLE run_activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 8. DINH DƯỠNG (Nutrition)
-- ===========================
CREATE TABLE nutrition_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 9. NUTRITION FOODS (Nutrition Foods Database)
-- ===========================
CREATE TABLE nutrition_foods (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category ENUM('protein', 'carb', 'fat', 'vegetable', 'fruit', 'dairy', 'grain') NOT NULL DEFAULT 'protein',
    calories INT NOT NULL DEFAULT 0,
    protein DECIMAL(5,2) NOT NULL DEFAULT 0,
    carbs DECIMAL(5,2) NOT NULL DEFAULT 0,
    fat DECIMAL(5,2) NOT NULL DEFAULT 0,
    fiber DECIMAL(5,2) DEFAULT 0,
    serving_size VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nutrition_foods_category (category),
    INDEX idx_nutrition_foods_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 10. THIỀN (Meditations)
-- ===========================
CREATE TABLE meditations (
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
    INDEX idx_meditations_name (name),
    INDEX idx_meditations_type (type),
    INDEX idx_meditations_level (level),
    INDEX idx_meditations_status (status),
    INDEX idx_meditations_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 11. USER MEDITATIONS (User Meditation Completions)
-- ===========================
CREATE TABLE user_meditations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    meditation_id INT NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (meditation_id) REFERENCES meditations(id) ON DELETE CASCADE,
    INDEX idx_user_meditations_user_id (user_id),
    INDEX idx_user_meditations_meditation_id (meditation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 12. USER MEDITATION SESSIONS (Meditation Sessions Tracking)
-- ===========================
CREATE TABLE user_meditation_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    meditation_id INT NOT NULL,
    session_date DATE NOT NULL,
    duration_minutes INT NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_meditation_sessions_user_id (user_id),
    INDEX idx_user_meditation_sessions_meditation_id (meditation_id),
    INDEX idx_user_meditation_sessions_session_date (session_date),
    INDEX idx_user_meditation_sessions_user_date (user_id, session_date),
    FOREIGN KEY (meditation_id) REFERENCES meditations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 13. THÁCH THỨC (Challenges)
-- ===========================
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 14. USER CHALLENGES (User Challenge Progress)
-- ===========================
CREATE TABLE user_challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 15. BẢNG XẾP HẠNG (Rankings)
-- ===========================
CREATE TABLE rankings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    total_points INT DEFAULT 0,
    total_workouts INT DEFAULT 0,
    total_distance DECIMAL(6,2) DEFAULT 0,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_rank_points (total_points DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 16. BÁO CÁO (Reports)
-- ===========================
CREATE TABLE reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    total_calories INT DEFAULT 0,
    total_duration INT DEFAULT 0,
    total_distance DECIMAL(6,2) DEFAULT 0,
    report_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_report (user_id, report_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 17. USER REPORTS (User Daily Reports)
-- ===========================
CREATE TABLE user_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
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
    UNIQUE KEY unique_user_date (user_id, report_date),
    INDEX idx_user_reports_user_date (user_id, report_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 18. USER STATS (User Statistics)
-- ===========================
CREATE TABLE user_stats (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    weekly_percentage TINYINT DEFAULT 0,
    total_steps_week INT DEFAULT 0,
    total_distance_week DECIMAL(6,2) DEFAULT 0,
    total_calories_week INT DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_stats_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 19. THÔNG BÁO (Notifications)
-- ===========================
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    title VARCHAR(100),
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notifications_user_id (user_id),
    INDEX idx_notifications_is_read (is_read),
    INDEX idx_notifications_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 20. ADMIN NOTIFICATIONS (Admin Notifications)
-- ===========================
CREATE TABLE admin_notifications (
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
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_admin_notifications_type (type),
    INDEX idx_admin_notifications_target (target),
    INDEX idx_admin_notifications_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 21. THIẾT BỊ THÔNG MINH (Smartwatch Data)
-- ===========================
CREATE TABLE smartwatch_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    heart_rate INT DEFAULT NULL,
    steps INT DEFAULT 0,
    sleep_hours DECIMAL(4,2) DEFAULT 0,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_watch_user_time (user_id, recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 22. CÀI ĐẶT (Settings)
-- ===========================
CREATE TABLE settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    dark_mode BOOLEAN DEFAULT TRUE,
    notification_enabled BOOLEAN DEFAULT TRUE,
    language VARCHAR(10) DEFAULT 'vi',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_settings (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 23. USER SURVEYS (Onboarding Survey)
-- ===========================
CREATE TABLE user_surveys (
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
    INDEX idx_user_surveys_user_id (user_id),
    INDEX idx_user_surveys_survey_completed (survey_completed),
    INDEX idx_user_surveys_created_at (created_at),
    
    -- Unique constraint để mỗi user chỉ có 1 survey
    UNIQUE KEY unique_user_survey (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 24. SURVEY HISTORY (Survey Change History)
-- ===========================
CREATE TABLE survey_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(255) NOT NULL,
    survey_id INT NOT NULL,
    action ENUM('created', 'updated', 'completed', 'skipped') NOT NULL,
    changes JSON, -- Lưu các thay đổi
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (survey_id) REFERENCES user_surveys(id) ON DELETE CASCADE,
    INDEX idx_survey_history_user_id (user_id),
    INDEX idx_survey_history_survey_id (survey_id),
    INDEX idx_survey_history_action (action),
    INDEX idx_survey_history_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 25. ACHIEVEMENTS (Achievements)
-- ===========================
CREATE TABLE achievements (
    id VARCHAR(128) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    icon_url VARCHAR(500),
    tier ENUM('bronze','silver','gold','platinum','diamond') DEFAULT 'bronze',
    category ENUM('running','workout','nutrition','meditation','streak','social') DEFAULT 'running',
    reward_points INT DEFAULT 0,
    requirements JSON NULL,
    unlock_condition VARCHAR(500),
    unlocked_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 26. USER ACHIEVEMENTS (User Achievement Unlocks)
-- ===========================
CREATE TABLE user_achievements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(128) NOT NULL,
    achievement_id VARCHAR(128) NOT NULL,
    unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_achievement (user_id, achievement_id),
    INDEX idx_user_achievements_user_id (user_id),
    INDEX idx_user_achievements_achievement_id (achievement_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 26. SUPPORT REQUESTS (User Support Tickets for Admin Dashboard)
-- ===========================
CREATE TABLE IF NOT EXISTS support_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    username VARCHAR(100) DEFAULT NULL,
    email VARCHAR(150) DEFAULT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT,
    category ENUM('technical', 'account', 'billing', 'feature_request', 'bug_report', 'other') DEFAULT 'other',
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    status ENUM('new', 'in_progress', 'resolved', 'closed') DEFAULT 'new',
    response TEXT NULL,
    responded_by VARCHAR(100) NULL,
    responded_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_support_status (status),
    INDEX idx_support_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional: legacy support_tickets table used only for cleanup helpers
CREATE TABLE IF NOT EXISTS support_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    username VARCHAR(100) DEFAULT NULL,
    email VARCHAR(150) DEFAULT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT,
    category VARCHAR(50) DEFAULT 'other',
    priority VARCHAR(50) DEFAULT 'medium',
    status VARCHAR(50) DEFAULT 'new',
    response TEXT NULL,
    responded_by VARCHAR(100) NULL,
    responded_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_support_tickets_status (status),
    INDEX idx_support_tickets_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 27. GUIDES (Onboarding & Help Content)
-- ===========================
CREATE TABLE IF NOT EXISTS guides (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) DEFAULT 'getting-started',
    content LONGTEXT,
    video_url VARCHAR(500) DEFAULT NULL,
    image_url VARCHAR(500) DEFAULT NULL,
    tags JSON NULL,
    `order` INT DEFAULT 0,
    is_published BOOLEAN DEFAULT FALSE,
    views INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- 28. MEDIA LIBRARY (Reusable Media for Guides/Workouts)
-- ===========================
CREATE TABLE IF NOT EXISTS media_library (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    type ENUM('video','audio','image','document') NOT NULL DEFAULT 'video',
    url TEXT NOT NULL,
    description TEXT,
    tags JSON,
    category VARCHAR(100) DEFAULT 'general',
    duration INT DEFAULT 0,
    size INT DEFAULT 0,
    uploaded_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===========================
-- DỮ LIỆU MẪU (Sample Data)
-- ===========================

-- Sample user
INSERT INTO users (id, firebase_uid, username, full_name, email, password, gender, accepted_terms, role)
VALUES ('user_demo_001', 'demo-uid-001', 'nguyen_van_a', 'Nguyễn Văn A', 'user@tzone.com', '$2b$10$examplehash', 'male', TRUE, 'user')
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- Sample workout
INSERT INTO workouts (title, description, category, duration, calories)
VALUES ('Chạy bộ buổi sáng', 'Khởi động nhẹ, cải thiện tim mạch.', 'cardio', 30, 200)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- Sample challenge
INSERT INTO challenges (title, description, type, target_value, target_unit, duration_days, difficulty, reward_points)
VALUES ('30 phút mỗi ngày', 'Duy trì thói quen tập thể dục liên tục 7 ngày', 'general', 30, 'minutes', 7, 'easy', 100)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- Sample meditation
INSERT INTO meditations (name, description, duration, level, type, status, audio_url, image_url)
VALUES ('Thiền chánh niệm cơ bản', 'Bài thiền giúp bạn tập trung vào hơi thở và hiện tại', 10, 'dễ', 'thiền chánh niệm', 'hiển thị', '/audio/meditation1.mp3', '/images/meditation1.jpg')
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- Sample nutrition food
INSERT INTO nutrition_foods (name, category, calories, protein, carbs, fat, fiber, serving_size, description)
VALUES ('Ức gà', 'protein', 165, 31, 0, 3.6, 0, '100g', 'Nguồn protein chất lượng cao')
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- Minimal seed for user_stats for demo user
INSERT INTO user_stats (user_id, weekly_percentage, total_steps_week, total_distance_week, total_calories_week)
SELECT id, 0, 0, 0, 0 FROM users WHERE firebase_uid = 'demo-uid-001'
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- ===========================
-- VIEWS (Views for easier querying)
-- ===========================

-- View thống kê survey theo giới tính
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

-- View thống kê survey theo mức độ hoạt động
CREATE OR REPLACE VIEW survey_activity_stats AS
SELECT 
    activity_level,
    COUNT(*) as total_count,
    SUM(CASE WHEN survey_completed = TRUE THEN 1 ELSE 0 END) as completed_count,
    ROUND(AVG(age), 1) as avg_age,
    ROUND(AVG(bmi), 1) as avg_bmi
FROM user_surveys
GROUP BY activity_level;

-- View thống kê survey theo mục tiêu
CREATE OR REPLACE VIEW survey_goals_stats AS
SELECT 
    JSON_UNQUOTE(JSON_EXTRACT(goals, '$[0]')) as primary_goal,
    COUNT(*) as count
FROM user_surveys
WHERE goals IS NOT NULL AND JSON_LENGTH(goals) > 0
GROUP BY JSON_UNQUOTE(JSON_EXTRACT(goals, '$[0]'))
ORDER BY count DESC;
