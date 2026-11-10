export type ExamCategoryId = 'SSC' | 'Railway' | 'Banking' | 'StateGovt';

export interface ExamCategory {
  id: ExamCategoryId;
  label: string;
  icon: string; // Ionicons name
}

export interface Exam {
  id: string;
  name: string;
  shortName: string;
  category: ExamCategoryId;
  description: string;
  subjectsCount: number;
  estimatedAspirants: string; // e.g. "12L+"
  languages: string[];
  isPopular?: boolean;
}

export interface ExamCategoryGroup {
  category: ExamCategory;
  exams: Exam[];
}

