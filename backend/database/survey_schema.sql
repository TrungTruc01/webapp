-- Survey & Analytics Database Schema
-- Được thiết kế để giống với mô tả trong erd_tables_schema.html

CREATE DATABASE IF NOT EXISTS tzone
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tzone;

-- ===========================
-- 1. USERS
-- ===========================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  firebase_uid VARCHAR(64) UNIQUE NULL,
  username VARCHAR(30) UNIQUE NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  password VARCHAR(255) NOT NULL,
  gender VARCHAR(20) DEFAULT NULL,
  accepted_terms TINYINT(1) DEFAULT 0,
  birthday DATE DEFAULT NULL,
  height_cm DECIMAL(5,2) DEFAULT NULL,
  weight_kg DECIMAL(5,2) DEFAULT NULL,
  avatar_url VARCHAR(255) DEFAULT NULL,
  goal VARCHAR(255) DEFAULT NULL,
  role VARCHAR(20) DEFAULT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_firebase_uid (firebase_uid),
  INDEX idx_users_email (email),
  INDEX idx_users_username (username)
);

-- ===========================
-- 2. NUTRITION FOODS
-- ===========================
CREATE TABLE IF NOT EXISTS nutrition_foods (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) DEFAULT NULL,
  calories INT DEFAULT NULL,
  protein DECIMAL(5,2) DEFAULT NULL,
  carbs DECIMAL(5,2) DEFAULT NULL,
  fat DECIMAL(5,2) DEFAULT NULL,
  fiber DECIMAL(5,2) DEFAULT NULL,
  serving_size VARCHAR(100) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===========================
-- 3. NUTRITION LOGS
-- ===========================
CREATE TABLE IF NOT EXISTS nutrition_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  meal_type VARCHAR(50) DEFAULT NULL,
  food_name VARCHAR(100) DEFAULT NULL,
  calories INT DEFAULT NULL,
  protein DECIMAL(5,2) DEFAULT NULL,
  fat DECIMAL(5,2) DEFAULT NULL,
  carbs DECIMAL(5,2) DEFAULT NULL,
  date DATE DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_nutrition_logs_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_nutrition_logs_user (user_id)
);

-- ===========================
-- 4. CHALLENGES
-- ===========================
CREATE TABLE IF NOT EXISTS challenges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  type VARCHAR(50) DEFAULT NULL,
  target_value INT DEFAULT NULL,
  target_unit VARCHAR(20) DEFAULT NULL,
  duration_days INT DEFAULT NULL,
  difficulty VARCHAR(50) DEFAULT NULL,
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL,
  reward_points INT DEFAULT NULL,
  is_active TINYINT(1) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===========================
-- 5. USER CHALLENGES
-- ===========================
CREATE TABLE IF NOT EXISTS user_challenges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  challenge_id INT NOT NULL,
  progress_value INT DEFAULT NULL,
  progress_percent TINYINT DEFAULT NULL,
  status VARCHAR(50) DEFAULT NULL,
  points INT DEFAULT NULL,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_challenges_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_challenges_challenge
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  INDEX idx_uc_user (user_id),
  INDEX idx_uc_challenge (challenge_id)
);

-- ===========================
-- 6. ACHIEVEMENTS
-- ===========================
CREATE TABLE IF NOT EXISTS achievements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) DEFAULT NULL,
  title VARCHAR(100) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  icon_url VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===========================
-- 7. USER ACHIEVEMENTS
-- ===========================
CREATE TABLE IF NOT EXISTS user_achievements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  achievement_id INT NOT NULL,
  unlocked_at TIMESTAMP NULL,
  CONSTRAINT fk_user_achievements_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_achievements_achievement
    FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
  INDEX idx_user_achievements_user (user_id),
  INDEX idx_user_achievements_achievement (achievement_id)
);

-- ===========================
-- 8. USER PROFILES
-- ===========================
CREATE TABLE IF NOT EXISTS user_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  fitness_level VARCHAR(50) DEFAULT NULL,
  total_points INT DEFAULT NULL,
  total_workouts INT DEFAULT NULL,
  total_distance DECIMAL(10,2) DEFAULT NULL,
  total_calories INT DEFAULT NULL,
  streak_days INT DEFAULT NULL,
  max_streak_days INT DEFAULT NULL,
  notification_enabled TINYINT(1) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_profiles_user (user_id)
);

-- ===========================
-- 9. WORKOUTS
-- ===========================
CREATE TABLE IF NOT EXISTS workouts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  category VARCHAR(100) DEFAULT NULL,
  duration INT DEFAULT NULL,
  calories INT DEFAULT NULL,
  image_url VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===========================
-- 10. WORKOUT LOGS
-- ===========================
CREATE TABLE IF NOT EXISTS workout_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  template_id INT DEFAULT NULL,
  exercise_name VARCHAR(255) DEFAULT NULL,
  exercise_category VARCHAR(100) DEFAULT NULL,
  duration INT DEFAULT NULL,
  calories INT DEFAULT NULL,
  difficulty VARCHAR(50) DEFAULT NULL,
  heart_rate_avg INT DEFAULT NULL,
  heart_rate_max INT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workout_logs_user (user_id)
);

-- ===========================
-- 11. MEDITATIONS
-- ===========================
CREATE TABLE IF NOT EXISTS meditations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  duration INT DEFAULT NULL,
  level VARCHAR(50) DEFAULT NULL,
  type VARCHAR(100) DEFAULT NULL,
  status VARCHAR(50) DEFAULT NULL,
  audio_url VARCHAR(255) DEFAULT NULL,
  image_url VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===========================
-- 12. USER MEDITATIONS
-- ===========================
CREATE TABLE IF NOT EXISTS user_meditations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  meditation_id INT NOT NULL,
  completed_at TIMESTAMP NULL,
  CONSTRAINT fk_user_meditations_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_meditations_meditation
    FOREIGN KEY (meditation_id) REFERENCES meditations(id) ON DELETE CASCADE,
  INDEX idx_user_meditations_user (user_id),
  INDEX idx_user_meditations_meditation (meditation_id)
);

-- ===========================
-- 13. USER SURVEYS (Survey chính)
-- ===========================
CREATE TABLE IF NOT EXISTS user_surveys (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id VARCHAR(255) NOT NULL,

  -- Bước 1 - Giới tính & Tuổi
  gender ENUM('male', 'female', 'other', 'prefer_not_to_say') NOT NULL,
  age INT NOT NULL,

  -- Bước 2 - Thông tin cơ thể
  height_cm INT NOT NULL,
  weight_kg DECIMAL(5,2) NOT NULL,
  bmi DECIMAL(4,1)
    GENERATED ALWAYS AS (
      ROUND(weight_kg / ((height_cm/100) * (height_cm/100)), 1)
    ) STORED,

  -- Bước 3 - Mức độ hoạt động
  activity_level ENUM('sedentary', 'light', 'moderate', 'active', 'very_active') NOT NULL,

  -- Bước 4 - Thói quen ăn uống
  diet_type ENUM('normal', 'vegetarian', 'vegan', 'keto', 'low_carb', 'other') NOT NULL,
  eating_habits JSON,
  food_allergies TEXT,

  -- Bước 5 - Mục tiêu sức khỏe
  goals JSON,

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

  INDEX idx_user_id (user_id),
  INDEX idx_survey_completed (survey_completed),
  INDEX idx_created_at (created_at),
  UNIQUE KEY unique_user_survey (user_id)
);

-- ===========================
-- 14. VIEWS SURVEY
-- ===========================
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
  JSON_LENGTH(eating_habits) AS eating_habits_count,
  JSON_LENGTH(goals) AS goals_count,
  preferred_workout_days,
  preferred_time,
  survey_completed,
  survey_skipped,
  completed_at,
  created_at,
  updated_at
FROM user_surveys;

CREATE OR REPLACE VIEW survey_gender_stats AS
SELECT
  gender,
  COUNT(*) AS total_count,
  SUM(CASE WHEN survey_completed = TRUE THEN 1 ELSE 0 END) AS completed_count,
  SUM(CASE WHEN survey_skipped = TRUE THEN 1 ELSE 0 END) AS skipped_count,
  ROUND(AVG(age), 1) AS avg_age,
  ROUND(AVG(bmi), 1) AS avg_bmi
FROM user_surveys
GROUP BY gender;

CREATE OR REPLACE VIEW survey_activity_stats AS
SELECT
  activity_level,
  COUNT(*) AS total_count,
  SUM(CASE WHEN survey_completed = TRUE THEN 1 ELSE 0 END) AS completed_count,
  ROUND(AVG(age), 1) AS avg_age,
  ROUND(AVG(bmi), 1) AS avg_bmi
FROM user_surveys
GROUP BY activity_level;

CREATE OR REPLACE VIEW survey_goals_stats AS
SELECT
  JSON_UNQUOTE(JSON_EXTRACT(goals, '$[0]')) AS primary_goal,
  COUNT(*) AS count
FROM user_surveys
WHERE goals IS NOT NULL
  AND JSON_LENGTH(goals) > 0
GROUP BY JSON_UNQUOTE(JSON_EXTRACT(goals, '$[0]'))
ORDER BY count DESC;
