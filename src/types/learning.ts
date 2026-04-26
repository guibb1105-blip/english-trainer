// LearningItem: 核心学习项（词/短语/句子）
export interface LearningItem {
  id: string;
  type: "word" | "phrase" | "sentence" | "dialogue";
  text_en: string;
  text_zh: string;
  pronunciation?: string;
  pos?: string; // part of speech: noun, verb, adj, etc.
  cefr_level?: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  domain: "general" | "logistics" | "daily" | "business" | "listening";
  tags: string[];
  source_type: "ai" | "open_wordlist" | "user_material" | "manual";
  source_note?: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  created_at: string;
  updated_at: string;
}

// Exercise: 题目
export interface Exercise {
  id: string;
  item_id: string;
  type:
    | "choice_en_to_zh"
    | "choice_zh_to_en"
    | "spelling"
    | "listening"
    | "shadowing";
  question: string;
  answer: string;
  options?: string[]; // for choice type, 4 options
  explanation?: string;
  audio_url?: string;
}

// ReviewState: 复习状态
export interface ReviewState {
  id: string;
  item_id: string;
  status: "new" | "learning" | "reviewing" | "mastered";
  last_reviewed_at: string | null;
  next_review_at: string | null;
  ease: number; // 2.5 default
  interval_days: number; // 1 default
  correct_count: number;
  wrong_count: number;
}

// ReviewLog: 复习记录
export interface ReviewLog {
  id: string;
  item_id: string;
  exercise_id: string;
  result: "again" | "hard" | "good" | "easy";
  answer_text?: string;
  is_correct: boolean;
  reviewed_at: string;
}

// Course: 课程包
export interface Course {
  id: string;
  name: string;
  description: string;
  domain: LearningItem["domain"];
  item_count: number;
  icon: string;
}

// ReviewResult: 复习按钮结果
export type ReviewResult = "again" | "hard" | "good" | "easy";

// SRS intervals in days
export const SRS_INTERVALS: Record<ReviewResult, number> = {
  again: 0.007, // ~10 minutes (expressed in days for simplicity)
  hard: 1,
  good: 3,
  easy: 7,
};

// Multiplier when answering correctly
export const SRS_MULTIPLIERS: Record<ReviewResult, number> = {
  again: 0,
  hard: 1.2,
  good: 2.0,
  easy: 3.0,
};