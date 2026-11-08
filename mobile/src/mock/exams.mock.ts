import type { ExamCategory, Exam } from '@/types/exam.types';

export const EXAM_CATEGORIES: ExamCategory[] = [
  { id: 'SSC', label: 'SSC', icon: 'school-outline' },
  { id: 'Railway', label: 'Railway', icon: 'train-outline' },
  { id: 'Banking', label: 'Banking', icon: 'card-outline' },
  { id: 'StateGovt', label: 'State Govt', icon: 'business-outline' },
];

export const EXAMS: Exam[] = [
  // SSC
  {
    id: 'ssc_cgl',
    name: 'SSC CGL',
    shortName: 'CGL',
    category: 'SSC',
    description: 'Combined Graduate Level — for Group B & C posts in Central Govt.',
    subjectsCount: 4,
    estimatedAspirants: '32L+',
    languages: ['English', 'Hindi'],
    isPopular: true,
  },
  {
    id: 'ssc_chsl',
    name: 'SSC CHSL',
    shortName: 'CHSL',
    category: 'SSC',
    description: 'Combined Higher Secondary Level — for LDC, DEO, PA/SA posts.',
    subjectsCount: 4,
    estimatedAspirants: '25L+',
    languages: ['English', 'Hindi'],
    isPopular: true,
  },
  {
    id: 'ssc_mts',
    name: 'SSC MTS',
    shortName: 'MTS',
    category: 'SSC',
    description: 'Multi-Tasking Staff — 10th pass eligible; Group C non-gazetted posts.',
    subjectsCount: 2,
    estimatedAspirants: '45L+',
    languages: ['English', 'Hindi'],
  },
  {
    id: 'ssc_gd',
    name: 'SSC GD Constable',
    shortName: 'GD',
    category: 'SSC',
    description: 'General Duty Constable in CAPFs, SSF, NIA, and SSB.',
    subjectsCount: 4,
    estimatedAspirants: '60L+',
    languages: ['English', 'Hindi'],
    isPopular: true,
  },

  // Railway
  {
    id: 'rrb_ntpc',
    name: 'RRB NTPC',
    shortName: 'NTPC',
    category: 'Railway',
    description: 'Non-Technical Popular Categories — graduate-level railway posts.',
    subjectsCount: 3,
    estimatedAspirants: '1.2Cr+',
    languages: ['English', 'Hindi', 'Regional'],
    isPopular: true,
  },
  {
    id: 'rrb_group_d',
    name: 'RRB Group D',
    shortName: 'Group D',
    category: 'Railway',
    description: 'Track maintainer, helper, porter & other Level-1 posts.',
    subjectsCount: 4,
    estimatedAspirants: '1.5Cr+',
    languages: ['English', 'Hindi', 'Regional'],
    isPopular: true,
  },
  {
    id: 'rrb_alp',
    name: 'RRB ALP',
    shortName: 'ALP',
    category: 'Railway',
    description: 'Assistant Loco Pilot — ITI/diploma holders in technical trade.',
    subjectsCount: 4,
    estimatedAspirants: '42L+',
    languages: ['English', 'Hindi', 'Regional'],
  },

  // Banking
  {
    id: 'ibps_po',
    name: 'IBPS PO',
    shortName: 'IBPS PO',
    category: 'Banking',
    description: 'Probationary Officer in Public Sector Banks — Scale I officer.',
    subjectsCount: 5,
    estimatedAspirants: '10L+',
    languages: ['English', 'Hindi'],
    isPopular: true,
  },
  {
    id: 'ibps_clerk',
    name: 'IBPS Clerk',
    shortName: 'IBPS Clerk',
    category: 'Banking',
    description: 'Clerical cadre posts in multiple nationalised banks.',
    subjectsCount: 3,
    estimatedAspirants: '8L+',
    languages: ['English', 'Hindi'],
  },
  {
    id: 'sbi_po',
    name: 'SBI PO',
    shortName: 'SBI PO',
    category: 'Banking',
    description: 'Probationary Officer in State Bank of India — premier banking exam.',
    subjectsCount: 5,
    estimatedAspirants: '20L+',
    languages: ['English', 'Hindi'],
    isPopular: true,
  },
  {
    id: 'sbi_clerk',
    name: 'SBI Clerk',
    shortName: 'SBI Clerk',
    category: 'Banking',
    description: 'Junior Associates (Customer Support & Sales) in SBI.',
    subjectsCount: 3,
    estimatedAspirants: '15L+',
    languages: ['English', 'Hindi'],
  },

  // State Govt
  {
    id: 'karnataka_govt',
    name: 'Karnataka Govt Exams',
    shortName: 'KA Govt',
    category: 'StateGovt',
    description: 'Various Group A/B/C posts under Karnataka State Government.',
    subjectsCount: 5,
    estimatedAspirants: '5L+',
    languages: ['Kannada', 'English'],
  },
  {
    id: 'kpsc',
    name: 'KPSC',
    shortName: 'KPSC',
    category: 'StateGovt',
    description: 'Karnataka Public Service Commission — Gazetted Probationer & FDA/SDA.',
    subjectsCount: 6,
    estimatedAspirants: '3L+',
    languages: ['Kannada', 'English'],
    isPopular: true,
  },
  {
    id: 'karnataka_police',
    name: 'Karnataka Police',
    shortName: 'KA Police',
    category: 'StateGovt',
    description: 'Police Constable & Sub-Inspector posts under Karnataka Police Dept.',
    subjectsCount: 4,
    estimatedAspirants: '4L+',
    languages: ['Kannada', 'English'],
  },
];

export function getExamsByCategory(categoryId: string): Exam[] {
  return EXAMS.filter((e) => e.category === categoryId);
}

export function getExamById(id: string): Exam | undefined {
  return EXAMS.find((e) => e.id === id);
}

