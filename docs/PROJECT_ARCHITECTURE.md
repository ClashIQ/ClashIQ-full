# ExamArena — Project Architecture

> **Status:** Draft v1.0 — Awaiting approval before implementation begins.

---

## 1. Overview

ExamArena is a competitive exam gaming platform for Indian government exam aspirants. It consists of two fully independent frontend applications backed by a planned Go REST + WebSocket API.

```
exam-arena/
├── mobile/          ← React Native (Expo) student application
├── admin/           ← React (Vite) admin web dashboard
├── docs/            ← All architecture and API documentation
└── EXAMARENA_SPEC.md
```

---

## 2. Workspace Analysis

| Item | Status |
|---|---|
| `/mobile` project | ❌ Does not exist — must be created |
| `/admin` project | ❌ Does not exist — must be created |
| `/docs` folder | ✅ Created now |
| Shared type packages | ❌ Not yet defined |
| Backend (Go API) | 🔜 Future — mock layer used initially |

---

## 3. Final Folder Structure

### 3.1 Root

```
exam-arena/
├── mobile/
├── admin/
├── docs/
│   ├── PROJECT_ARCHITECTURE.md   ← this file
│   ├── DEVELOPMENT_ROADMAP.md
│   ├── API_CONTRACT.md
│   └── DESIGN_SYSTEM.md
└── EXAMARENA_SPEC.md
```

### 3.2 Mobile App (`/mobile`) — React Native + Expo + TypeScript

```
mobile/
├── app/                         ← Expo Router file-based routes
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── splash.tsx
│   │   ├── welcome.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (onboarding)/
│   │   ├── _layout.tsx
│   │   ├── select-category.tsx
│   │   ├── select-exam.tsx
│   │   └── select-language.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx          ← Bottom tab navigator
│   │   ├── home.tsx
│   │   ├── battle/
│   │   │   ├── index.tsx
│   │   │   ├── matchmaking.tsx
│   │   │   ├── question.tsx
│   │   │   └── result.tsx
│   │   ├── practice/
│   │   │   ├── index.tsx
│   │   │   ├── subject.tsx
│   │   │   ├── topic.tsx
│   │   │   ├── question.tsx
│   │   │   └── summary.tsx
│   │   ├── leaderboard.tsx
│   │   └── profile/
│   │       ├── index.tsx
│   │       └── settings.tsx
│   └── _layout.tsx              ← Root layout
├── src/
│   ├── components/
│   │   ├── common/              ← Button, Card, Input, Loader, Badge
│   │   ├── battle/              ← QuestionCard, Timer, ScoreBoard
│   │   ├── home/                ← DuelCard, PerformanceSummary
│   │   ├── leaderboard/         ← LeaderboardRow, RankBadge
│   │   └── profile/             ← StatCard, AchievementBadge
│   ├── services/
│   │   ├── api.client.ts
│   │   ├── auth.service.ts
│   │   ├── exam.service.ts
│   │   ├── battle.service.ts
│   │   ├── practice.service.ts
│   │   ├── leaderboard.service.ts
│   │   └── user.service.ts
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useBattle.ts
│   │   ├── useTimer.ts
│   │   └── useLeaderboard.ts
│   ├── store/
│   │   ├── auth.store.ts
│   │   ├── exam.store.ts
│   │   ├── battle.store.ts
│   │   └── ui.store.ts
│   ├── mock/
│   │   ├── users.mock.ts
│   │   ├── exams.mock.ts
│   │   ├── questions.mock.ts
│   │   ├── battles.mock.ts
│   │   └── leaderboard.mock.ts
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── exam.types.ts
│   │   ├── battle.types.ts
│   │   ├── question.types.ts
│   │   ├── user.types.ts
│   │   └── api.types.ts
│   ├── constants/
│   │   ├── theme.ts
│   │   ├── config.ts
│   │   └── exams.ts
│   └── utils/
│       ├── format.ts
│       ├── validation.ts
│       └── storage.ts
├── assets/
│   ├── fonts/
│   └── images/
├── app.json
├── babel.config.js
├── tsconfig.json
├── package.json
└── .env.example
```

### 3.3 Admin App (`/admin`) — React + Vite + TypeScript + Tailwind

```
admin/
├── src/
│   ├── pages/
│   │   ├── auth/LoginPage.tsx
│   │   ├── dashboard/DashboardPage.tsx
│   │   ├── exams/
│   │   │   ├── ExamsListPage.tsx
│   │   │   ├── ExamDetailPage.tsx
│   │   │   └── ExamFormPage.tsx
│   │   ├── questions/
│   │   │   ├── QuestionsListPage.tsx
│   │   │   ├── QuestionFormPage.tsx
│   │   │   └── QuestionImportPage.tsx
│   │   ├── users/
│   │   │   ├── UsersListPage.tsx
│   │   │   └── UserDetailPage.tsx
│   │   ├── battles/BattlesListPage.tsx
│   │   └── analytics/AnalyticsPage.tsx
│   ├── components/
│   │   ├── layout/              ← Sidebar, TopBar, PageHeader
│   │   ├── common/              ← Button, Input, Modal, Table, Badge
│   │   ├── charts/              ← Recharts wrappers
│   │   ├── forms/               ← FormField, Select
│   │   └── dashboard/           ← StatCard, ActivityFeed
│   ├── services/
│   │   ├── api.client.ts
│   │   ├── auth.service.ts
│   │   ├── exam.service.ts
│   │   ├── question.service.ts
│   │   ├── user.service.ts
│   │   ├── battle.service.ts
│   │   └── analytics.service.ts
│   ├── hooks/
│   ├── store/
│   ├── mock/
│   ├── types/
│   ├── constants/
│   ├── utils/
│   ├── router/
│   │   ├── index.tsx
│   │   └── ProtectedRoute.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── .env.example
```

---

## 4. Independent Application Development

The mobile and admin apps share **no runtime code**. They are independently buildable and deployable.

| Concern | Mobile | Admin |
|---|---|---|
| Framework | React Native + Expo | React + Vite |
| UI layer | RN primitives | HTML + Tailwind CSS |
| Navigation | Expo Router (file-based) | React Router v6 |
| State | Zustand + TanStack Query | Zustand + TanStack Query |
| Dev command | `npx expo start` | `npm run dev` |
| Target | Students (Android/iOS) | Administrators (browser) |

> **Why not a shared monorepo?** For a beginner developer, duplicating types between apps is safer and more transparent than setting up Turborepo/nx workspace symlinks. Migrating to a monorepo is straightforward once the project matures.

---

## 5. Shared TypeScript Domain Model

These types are defined identically in both `mobile/src/types/` and `admin/src/types/` and map directly to future Go backend JSON response shapes.

### User
```typescript
interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'student' | 'admin';
  xp: number;
  level: number;
  rating: number;
  activeExamId: string | null;
  isActive: boolean;
  createdAt: string; // ISO 8601
}
```

### Exam
```typescript
interface Exam {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  languages: string[];
  isActive: boolean;
  subjects: Subject[];
  createdAt: string;
}
interface Subject { id: string; name: string; examId: string; topics: Topic[]; }
interface Topic   { id: string; subjectId: string; name: string; }
```

### Question
```typescript
type Difficulty = 'easy' | 'medium' | 'hard';
type Language   = 'en' | 'hi' | 'kn';
interface Question {
  id: string;
  text: string;
  options: Option[];
  correctOptionId: string;
  explanation: string;
  difficulty: Difficulty;
  language: Language;
  subjectId: string;
  topicId: string;
  examIds: string[]; // one question can belong to multiple exams
  createdAt: string;
}
interface Option { id: string; text: string; }
```

### Battle
```typescript
type BattleMode   = 'quick' | 'classic';
type BattleStatus = 'waiting' | 'active' | 'completed' | 'cancelled';
interface Battle {
  id: string;
  mode: BattleMode;
  examId: string; // ALWAYS recorded — historical battles preserve exam context
  status: BattleStatus;
  players: BattlePlayer[];
  questions: Question[];
  startedAt: string | null;
  completedAt: string | null;
  winnerId: string | null;
}
interface BattlePlayer {
  userId: string;
  user: User;
  score: number;
  xpEarned: number;
  ratingChange: number;
  answers: PlayerAnswer[];
}
interface PlayerAnswer {
  questionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;   // display only — backend is authoritative
  timeSpentMs: number;
}
```

---

## 6. API Integration Architecture

### Mock-First, Interface-Stable Pattern

```
UI Screen / Component
    ↓  renders data from
Custom Hook  (useExams, useBattle, …)
    ↓  calls
Service Function  (examService.getExams)
    ↓  TODAY: returns mock data after simulated delay
    ↓  FUTURE: calls Go REST API via Axios
api.client.ts  (Axios instance with JWT interceptor)
    ↓
Go Backend  REST + WebSocket  (future)
```

The `.env` flag `USE_MOCK=true` controls which path the service takes. Switching to the real backend requires only changing that flag and deploying the Go API.

---

## 7. Mock Data Strategy

| Feature | Mock Approach |
|---|---|
| Auth | Returns hardcoded user + token string |
| Exam/category list | Static JSON array (~15 exams across 4 categories) |
| Question bank | ~30 questions per major exam |
| Matchmaking | Simulated countdown + randomly selected opponent from mock users |
| Battle session | Local state machine — no WebSocket in Phase 1 |
| Battle result | Computed client-side from recorded answers |
| Leaderboard | Sorted mock user list |
| Practice | Subset of question bank |
| Admin dashboard | Static stat numbers + time-series chart data |

---

## 8. Architectural Rules

1. No `any` types — use `unknown` + type guards.
2. Mock data lives only in `/src/mock/` — never inline in components.
3. No hardcoded credentials — use `.env` + `.env.example`.
4. Mobile and admin are strictly separate — no shared runtime packages.
5. `activeExamId` is persisted in AsyncStorage/localStorage across sessions.
6. Battle records always store `examId` — historical battles preserve exam context.
7. Client-side scores are display-only — backend will be the authoritative source.
8. Every screen handles four states: loading, empty, error, success.
