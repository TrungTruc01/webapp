export interface SurveyData {
  // Bước 1 - Giới tính & Tuổi
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  age: number;
  
  // Bước 2 - Thông tin cơ thể
  height_cm: number;
  weight_kg: number;
  bmi?: number; // Tính toán tự động
  
  // Bước 3 - Mức độ hoạt động
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  
  // Bước 4 - Thói quen ăn uống & dị ứng
  diet_type: 'normal' | 'vegetarian' | 'vegan' | 'keto' | 'low_carb' | 'other';
  eating_habits: string[];
  food_allergies?: string;
  
  // Bước 5 - Mục tiêu sức khỏe
  goals: string[];
  
  // Bước 6 - Kế hoạch & thói quen (tùy chọn)
  preferred_workout_days?: number;
  preferred_time?: 'morning' | 'afternoon' | 'evening' | 'night';
  
  // Metadata
  completed_at?: Date;
  survey_completed: boolean;
  survey_skipped: boolean;
}

export interface SurveyStep {
  id: number;
  title: string;
  description: string;
  component: string;
  required: boolean;
}

export interface SurveyState {
  currentStep: number;
  totalSteps: number;
  data: Partial<SurveyData>;
  isVisible: boolean;
  isCompleted: boolean;
  isSkipped: boolean;
}
