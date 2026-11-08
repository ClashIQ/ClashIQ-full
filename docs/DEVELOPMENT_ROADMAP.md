# ExamArena — Development Roadmap

> **Status:** Draft v1.0 — Awaiting approval before implementation begins.

---

## Phase 0 — Project Scaffolding
**Goal:** Both apps run and render a placeholder screen.

### Mobile
- [ ] `npx create-expo-app mobile --template blank-typescript`
- [ ] Install dependencies: expo-router, zustand, @tanstack/react-query, axios, zod, react-hook-form, react-native-reanimated
- [ ] Configure Expo Router (entry point, app.json)
- [ ] Add tsconfig paths
- [ ] Add `.env.example`
- [ ] Create folder structure (components, services, hooks, store, mock, types, constants, utils)
- [ ] Add global theme constants
- [ ] Verify `npx expo start` runs without errors

### Admin
- [ ] `npm create vite@latest admin -- --template react-ts`
- [ ] Install dependencies: react-router-dom, zustand, @tanstack/react-query, axios, tailwindcss, recharts, react-hook-form, zod
- [ ] Configure Tailwind CSS
- [ ] Configure React Router
- [ ] Add `.env.example`
- [ ] Create folder structure
- [ ] Verify `npm run dev` runs without errors

**Exit criteria:** Both apps boot and display a placeholder. No TypeScript errors.

---

## Phase 1 — Shared Foundation
**Goal:** Types, mock data, and service layer established for both apps.

- [ ] Write all TypeScript types (user, exam, question, battle, leaderboard, api)
- [ ] Write mock data files (users, exams, questions, battles, leaderboard)
- [ ] Write API client (Axios instance + interceptors) for mobile
- [ ] Write API client for admin
- [ ] Write all service files returning mock data
- [ ] Write Zustand stores (auth, exam, battle, ui)
- [ ] Write utility functions (format, validation schemas, storage helpers)
- [ ] Verify no TypeScript errors in either project

**Exit criteria:** All types compile. Services return correctly typed mock data. Stores initialized.

---

## Phase 2 — Mobile: Design System & Auth Screens
**Goal:** Core design tokens defined. Auth flow (splash → welcome → login/register) complete.

- [ ] Define theme constants (colors, spacing, typography, border radius)
- [ ] Build common components: Button, TextInput, Card, Loader, Badge, Avatar
- [ ] Splash screen (logo + animation)
- [ ] Welcome screen (app tagline, login/register CTAs)
- [ ] Login screen (email + password, form validation, mock login)
- [ ] Register screen (name, email, password, confirm password, mock register)
- [ ] Forgot password screen (email input)
- [ ] Auth Zustand store wired to auth service
- [ ] Token stored in SecureStore
- [ ] Navigation guard: redirect to onboarding if no active exam, else home

**Exit criteria:** User can complete full auth flow on device/emulator without crashes.

---

## Phase 3 — Mobile: Onboarding Flow
**Goal:** User selects their exam after first login.

- [ ] Category selection screen (SSC, Railway, Banking, State — card grid)
- [ ] Exam selection screen (filtered by category)
- [ ] Language selection screen (if exam supports multiple languages)
- [ ] Save selection to exam.store + AsyncStorage
- [ ] Redirect to home tab after selection
- [ ] Allow changing active exam from profile settings

**Exit criteria:** Exam selection persists across app restarts. Switching exams works from profile.

---

## Phase 4 — Mobile: Home & Navigation
**Goal:** Main tab navigator working. Home screen fully rendered with mock data.

- [ ] Bottom tab navigator (Home, Battle, Practice, Leaderboard, Profile)
- [ ] Home screen:
  - [ ] Greeting with user name
  - [ ] Active exam display
  - [ ] XP bar + level
  - [ ] Quick Duel card (5 questions)
  - [ ] Classic Duel card (10 questions)
  - [ ] Practice shortcut card
  - [ ] Recent battles list
  - [ ] Performance summary (win rate, XP this week)

**Exit criteria:** Tab navigation works. Home screen displays all sections. No TypeScript errors.

---

## Phase 5 — Mobile: Battle Feature
**Goal:** Full mock battle experience — matchmaking through result.

- [ ] Battle lobby screen (mode selection)
- [ ] Matchmaking screen (simulated 3-second countdown + opponent reveal)
- [ ] Question screen:
  - [ ] Question text
  - [ ] Four answer options (A/B/C/D cards)
  - [ ] Countdown timer per question (20 seconds)
  - [ ] Answer lock on selection
  - [ ] Score counter (player vs opponent)
  - [ ] Progress indicator (question N of total)
- [ ] Battle result screen:
  - [ ] Winner/loser banner
  - [ ] Score comparison
  - [ ] XP earned + rating change
  - [ ] Correct/incorrect answers review
  - [ ] Play again / go home buttons
- [ ] Battle state machine in Zustand (idle → matchmaking → active → complete)
- [ ] Quick Duel: 5 questions, Classic Duel: 10 questions

**Exit criteria:** Full mock battle playable end-to-end. Timer works. Results display correctly.

---

## Phase 6 — Mobile: Practice Feature
**Goal:** Practice mode with explanations.

- [ ] Subject selection screen
- [ ] Topic selection screen
- [ ] Question screen (single question, no timer)
- [ ] Correct/incorrect feedback with explanation
- [ ] Track answers (correct count, incorrect count, skipped)
- [ ] Practice summary screen

**Exit criteria:** Practice session completable. Explanations shown for each answer.

---

## Phase 7 — Mobile: Leaderboard & Profile
**Goal:** Leaderboard and profile screens complete.

### Leaderboard
- [ ] Global leaderboard tab
- [ ] Exam-specific leaderboard tab
- [ ] Weekly / monthly / all-time filter
- [ ] Current user highlighted in list
- [ ] Rank, name, XP, rating, win rate columns

### Profile
- [ ] User info (name, email, avatar)
- [ ] Active exam display
- [ ] Stats: battles played, win rate, XP, rating, level
- [ ] Achievements section
- [ ] Battle history list
- [ ] Settings: change exam, logout

**Exit criteria:** Leaderboard and profile render correctly with mock data.

---

## Phase 8 — Admin: Design System & Auth
**Goal:** Admin app's layout shell and login screen.

- [ ] Tailwind theme config (dark navy palette, blue accent, purple accent)
- [ ] Login page
- [ ] Sidebar layout component
- [ ] Top bar component
- [ ] Protected route wrapper
- [ ] Common components: Button, Input, Table, Modal, Badge, StatCard

**Exit criteria:** Admin can log in and see the sidebar layout.

---

## Phase 9 — Admin: Dashboard & Exam Management
**Goal:** Dashboard and exam CRUD screens complete.

### Dashboard
- [ ] Total users stat card
- [ ] Active users stat card
- [ ] Total battles stat card
- [ ] Total questions stat card
- [ ] Exam-wise participation bar chart
- [ ] Recent activity feed
- [ ] User growth line chart

### Exam Management
- [ ] Exam categories list
- [ ] Create/edit exam category form
- [ ] Exams list (filterable by category)
- [ ] Create/edit exam form
- [ ] Activate/deactivate toggle

**Exit criteria:** Dashboard shows all stats. Exam CRUD works with mock data.

---

## Phase 10 — Admin: Question, User, Battle, Analytics
**Goal:** Remaining admin features complete.

### Questions
- [ ] Questions list with search and filters
- [ ] Create/edit question form (text, 4 options, correct answer, explanation, subject, topic, difficulty, language, exam association)
- [ ] Delete question (with confirmation)
- [ ] CSV import page

### Users
- [ ] Users list with search
- [ ] User detail view
- [ ] Activate/deactivate account

### Battles
- [ ] Battle records list
- [ ] Battle detail view (participants, questions, results)
- [ ] Filter by exam, date range

### Analytics
- [ ] Exam-wise users chart
- [ ] Most popular subjects chart
- [ ] Battle statistics chart
- [ ] User engagement metrics

**Exit criteria:** All admin sections functional with mock data. No TypeScript errors.

---

## Phase 11 — Polish & QA
**Goal:** Production-ready quality across both apps.

- [ ] Loading states on all screens
- [ ] Empty states on all list screens
- [ ] Error states + retry buttons
- [ ] Form validation messages (Zod)
- [ ] Responsive design check (mobile: various screen sizes; admin: 1280px+ and 1440px+)
- [ ] Animation polish (Reanimated on mobile)
- [ ] Accessibility check
- [ ] TypeScript strict mode — zero `any` usage
- [ ] Remove all console.log statements
- [ ] Final review of all screens against EXAMARENA_SPEC.md

---

## Phase 12 — Backend Integration Prep
**Goal:** Ready to swap mock layer for real Go API.

- [ ] All service functions use `USE_MOCK` flag
- [ ] WebSocket client stub written for battle feature
- [ ] Auth token refresh interceptor complete
- [ ] API error handling standardized
- [ ] Environment configs documented
- [ ] Handoff doc written for Go backend team

---

## Checklist — All Requirements from EXAMARENA_SPEC.md

### Mobile App
- [ ] Splash, Welcome, Login, Register, Forgot Password screens
- [ ] Exam category selection (SSC, Railway, Banking, State)
- [ ] Specific exam selection (CGL, CHSL, MTS, CPO, GD, NTPC, Group D, ALP, IBPS PO, IBPS Clerk, SBI PO, SBI Clerk, Karnataka State)
- [ ] Language preference selection
- [ ] Active exam persists across sessions
- [ ] Change active exam from profile
- [ ] Home: greeting, active exam, XP, level, duel cards, recent battles, performance summary
- [ ] Quick Duel: 5 questions
- [ ] Classic Duel: 10 questions
- [ ] Matchmaking screen with opponent info
- [ ] Countdown before battle starts
- [ ] Question screen with timer
- [ ] Answer options (A, B, C, D)
- [ ] Real-time score display
- [ ] Battle result: winner, XP earned, rating change
- [ ] Practice: subject → topic → questions → summary
- [ ] Practice explanations
- [ ] Leaderboard: global, exam-specific, weekly, monthly
- [ ] Profile: stats, battle history, achievements, settings
- [ ] Logout

### Admin App
- [ ] Admin login
- [ ] Dashboard: all 4 stat cards, charts, activity feed
- [ ] Exam categories: create, edit, list
- [ ] Exams: create, edit, activate/deactivate
- [ ] Questions: create, edit, delete, 4 options, correct answer, explanation, subject, topic, difficulty, language, exam association
- [ ] CSV question import
- [ ] Users: list, search, view, activate/deactivate
- [ ] Battles: list, filter, view details
- [ ] Analytics: all 4 chart types
- [ ] Configurable additional exams through admin panel

### Cross-Cutting
- [ ] TypeScript strict — no `any`
- [ ] Mock data in `/mock/` only
- [ ] API service layer cleanly separates concerns
- [ ] Zustand stores defined for all client state
- [ ] TanStack Query for all server state
- [ ] Form validation with Zod
- [ ] Loading / empty / error / success states everywhere
- [ ] No hardcoded credentials
- [ ] `.env.example` files present
- [ ] Battle history always records `examId`
- [ ] Dark gaming theme on mobile
- [ ] Professional SaaS theme on admin
