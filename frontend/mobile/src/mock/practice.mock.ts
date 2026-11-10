import type { Question, DifficultyLevel } from '@/types/practice.types';

export interface SubjectOption {
  id: string;
  name: string;
  icon: string;
  topics: string[];
}

export const PRACTICE_SUBJECTS: SubjectOption[] = [
  {
    id: 'reasoning',
    name: 'General Intelligence & Reasoning',
    icon: 'bulb-outline',
    topics: ['All Topics', 'Number Analogy', 'Number Series', 'Coding-Decoding', 'Syllogism'],
  },
  {
    id: 'quant',
    name: 'Quantitative Aptitude',
    icon: 'calculator-outline',
    topics: ['All Topics', 'Ratio and Proportion', 'Time, Speed and Distance', 'Percentage & Profit', 'Algebra'],
  },
  {
    id: 'english',
    name: 'English Comprehension',
    icon: 'book-outline',
    topics: ['All Topics', 'Spotting Errors', 'Vocabulary & Synonyms', 'Sentence Improvement'],
  },
  {
    id: 'ga',
    name: 'General Awareness',
    icon: 'globe-outline',
    topics: ['All Topics', 'Indian Polity', 'Modern History', 'General Science'],
  },
];

export const MOCK_PRACTICE_QUESTIONS: Question[] = [
  {
    id: 'q1',
    exam_code: 'SSC_CGL',
    subject: 'General Intelligence & Reasoning',
    topic: 'Number Analogy',
    difficulty: 'EASY',
    question_text: 'Select the number that can replace the question mark (?) in the following analogy: 7 : 50 :: 9 : ?',
    options: [
      { label: 'A', text: '72', is_correct: false },
      { label: 'B', text: '80', is_correct: false },
      { label: 'C', text: '82', is_correct: true },
      { label: 'D', text: '90', is_correct: false },
    ],
    explanation: 'The relationship is n² + 1. For the first pair, 7² + 1 = 49 + 1 = 50. Applying the same rule to 9 gives 9² + 1 = 81 + 1 = 82. Therefore, option C is correct.',
  },
  {
    id: 'q2',
    exam_code: 'SSC_CGL',
    subject: 'General Intelligence & Reasoning',
    topic: 'Number Series',
    difficulty: 'EASY',
    question_text: 'What will come in place of the question mark (?) in the series? 3, 8, 18, 38, 78, ?',
    options: [
      { label: 'A', text: '156', is_correct: false },
      { label: 'B', text: '158', is_correct: true },
      { label: 'C', text: '160', is_correct: false },
      { label: 'D', text: '154', is_correct: false },
    ],
    explanation: 'Each term is obtained by multiplying the previous term by 2 and adding 2. 3 × 2 + 2 = 8; 8 × 2 + 2 = 18; 18 × 2 + 2 = 38; 38 × 2 + 2 = 78. Therefore, the next term is 78 × 2 + 2 = 158. Option B is correct.',
  },
  {
    id: 'q3',
    exam_code: 'SSC_CGL',
    subject: 'General Intelligence & Reasoning',
    topic: 'Coding-Decoding',
    difficulty: 'MEDIUM',
    question_text: 'In a certain code language, MANGO is written as NBOHP. How will GRAPE be written in that language?',
    options: [
      { label: 'A', text: 'HSBQF', is_correct: true },
      { label: 'B', text: 'HTBQF', is_correct: false },
      { label: 'C', text: 'FSBQF', is_correct: false },
      { label: 'D', text: 'HSCQF', is_correct: false },
    ],
    explanation: 'Each letter in the word is shifted forward by 1 (+1 in alphabetical order). G(+1)=H, R(+1)=S, A(+1)=B, P(+1)=Q, E(+1)=F. Thus, GRAPE is coded as HSBQF. Option A is correct.',
  },
  {
    id: 'q4',
    exam_code: 'SSC_CGL',
    subject: 'Quantitative Aptitude',
    topic: 'Ratio and Proportion',
    difficulty: 'MEDIUM',
    question_text: 'If A : B = 3 : 5 and B : C = 4 : 7, then what is the ratio of A : C?',
    options: [
      { label: 'A', text: '12 : 35', is_correct: true },
      { label: 'B', text: '3 : 7', is_correct: false },
      { label: 'C', text: '15 : 28', is_correct: false },
      { label: 'D', text: '21 : 20', is_correct: false },
    ],
    explanation: 'Make B common in both ratios: A : B = 12 : 20 and B : C = 20 : 35. Therefore, A : B : C = 12 : 20 : 35, giving A : C = 12 : 35. Option A is correct.',
  },
  {
    id: 'q5',
    exam_code: 'SSC_CGL',
    subject: 'Quantitative Aptitude',
    topic: 'Time, Speed and Distance',
    difficulty: 'MEDIUM',
    question_text: 'A train 240 m long passes a pole in 12 seconds. How long will it take to pass a platform 360 m long at the same speed?',
    options: [
      { label: 'A', text: '18 seconds', is_correct: false },
      { label: 'B', text: '24 seconds', is_correct: false },
      { label: 'C', text: '30 seconds', is_correct: true },
      { label: 'D', text: '36 seconds', is_correct: false },
    ],
    explanation: 'Speed = 240 m / 12 s = 20 m/s. Total distance to cross platform = 240 + 360 = 600 m. Time = 600 / 20 = 30 seconds. Option C is correct.',
  },
  {
    id: 'q6',
    exam_code: 'SSC_CGL',
    subject: 'English Comprehension',
    topic: 'Spotting Errors',
    difficulty: 'EASY',
    question_text: 'Identify the segment containing a grammatical error: "Neither the teacher (A) / nor the students (B) / was present in the meeting (C) / No error (D)"',
    options: [
      { label: 'A', text: 'Neither the teacher', is_correct: false },
      { label: 'B', text: 'nor the students', is_correct: false },
      { label: 'C', text: 'was present in the meeting', is_correct: true },
      { label: 'D', text: 'No error', is_correct: false },
    ],
    explanation: 'When two subjects are joined by "neither... nor", the verb agrees with the subject closest to it. Here "students" is plural, so the verb should be "were present", not "was present". Option C contains the error.',
  },
  {
    id: 'q7',
    exam_code: 'SSC_CGL',
    subject: 'General Awareness',
    topic: 'Indian Polity',
    difficulty: 'HARD',
    question_text: 'Which Article of the Constitution of India provides for the adjudication of disputes relating to waters of inter-state rivers or river valleys?',
    options: [
      { label: 'A', text: 'Article 260', is_correct: false },
      { label: 'B', text: 'Article 262', is_correct: true },
      { label: 'C', text: 'Article 263', is_correct: false },
      { label: 'D', text: 'Article 280', is_correct: false },
    ],
    explanation: 'Article 262 of the Indian Constitution empowers Parliament to provide for the adjudication of any dispute or complaint with respect to the use, distribution, or control of the waters of any inter-state river or river valley. Option B is correct.',
  },
];

export function getFilteredPracticeQuestions(
  subjectName: string,
  topicName: string,
  difficulty: DifficultyLevel
): Question[] {
  let list = MOCK_PRACTICE_QUESTIONS;

  if (subjectName && subjectName !== 'All') {
    const subjectFiltered = list.filter((q) => q.subject.toLowerCase() === subjectName.toLowerCase());
    if (subjectFiltered.length > 0) {
      list = subjectFiltered;
    }
  }

  if (topicName && topicName !== 'All Topics') {
    const topicFiltered = list.filter((q) => q.topic.toLowerCase() === topicName.toLowerCase());
    if (topicFiltered.length > 0) {
      list = topicFiltered;
    }
  }

  // Filter difficulty if matches exist, otherwise keep broader pool
  const diffFiltered = list.filter((q) => q.difficulty === difficulty);
  if (diffFiltered.length > 0) {
    return diffFiltered;
  }

  return list;
}

