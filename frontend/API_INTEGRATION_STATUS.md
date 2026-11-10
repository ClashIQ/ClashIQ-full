# ExamArena — API Integration Status

> Master tracking sheet for frontend integration with the Go backend (`/api/v1`).
> **Aligned with Insomnia Collection `v10.0.0` (Argon2id auth, `preferred_language`, `refresh_token` in body/header, `game_mode: QUICK_DUEL/CLASSIC_DUEL`, `invite_code`, `response_time_ms`, atomic JSON bulk import).**
> **Status Meanings:**
> - `NOT STARTED`: No frontend service/screen connected yet.
> - `IMPLEMENTED`: TypeScript API client and service layer created with accurate payload types.
> - `WAITING FOR CONTRACT`: Endpoint identified, but awaiting complete request/response schema.
> - `CONNECTED`: UI Screen/Component wired up to the API service with loading, error, and empty states.
> - `VERIFIED`: End-to-end verified with live backend running and returning real responses.

---

## 1. Authentication (`/api/v1/auth`)

| Method | Endpoint | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | `authApi.register()` | `src/app/auth/register.tsx` | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/auth/email/send-otp` | `authApi.sendEmailOtp()` | `EmailVerificationModal`, `UnverifiedEmailBanner` | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/auth/email/verify-otp` | `authApi.verifyEmailOtp()` | `EmailVerificationModal` | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/auth/google` | `authApi.googleSignIn()` | `GoogleSignInButton` (`login.tsx`, `register.tsx`) | CONNECTED | Yes | Pending OAuth client configuration and native device test |
| `POST` | `/api/v1/auth/login` | `authApi.login()` | `src/app/auth/login.tsx` | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/auth/refresh` | `authApi.refreshToken()` | `apiClient` Interceptor | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/auth/logout` | `authApi.logout()` | `src/app/(tabs)/profile.tsx` | CONNECTED | Yes | Pending Live Host |

Google sign-in uses the native Google SDK on Android/iOS development builds and
Google Identity Services on web. Fake-token fallbacks have been removed. See
[Google sign-in setup](../docs/GOOGLE_SIGN_IN.md) for OAuth clients and build steps.

---

## 2. User & Active Exam Isolation (`/api/v1/users`)

| Method | Endpoint | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/users/me` | `userApi.getProfile()` | `AuthContext`, `(tabs)/index.tsx`, `profile.tsx` | CONNECTED | Yes | Pending Live Host |
| `PATCH` | `/api/v1/users/me` | `userApi.updateProfile()` | `src/app/(tabs)/profile.tsx` | CONNECTED | Yes | Pending Live Host |
| `PATCH` | `/api/v1/users/me/active-exam` | `userApi.switchActiveExam()` | `src/app/select-exam.tsx` | CONNECTED | Yes | Pending Live Host |

---

## 3. Exams Catalog (`/api/v1/exams`)

| Method | Endpoint | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/exams` | `examApi.getAllExams()`, `adminExamApi.getAllExams()` | Mobile `select-exam.tsx`, Admin `ExamsListPage.tsx` | CONNECTED | Yes | Pending Live Host |
| `GET` | `/api/v1/exams/{id}` | `examApi.getExamById()` | Exam Details View | IMPLEMENTED | Yes | Pending Live Host |
| `GET` | `/api/v1/exams/{id}/subjects` | `examApi.getExamSubjects()` | Practice Setup Screen | IMPLEMENTED | Yes | Pending Live Host |
| `GET` | `/api/v1/exams/{id}/sections` | `examApi.getExamSections()` | Exam Syllabus View | IMPLEMENTED | Yes | Pending Live Host |

---

## 4. Question Management (`/api/v1/questions`)

| Method | Endpoint | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/questions` | `adminQuestionApi.createQuestion()` | Admin Question Create | IMPLEMENTED | Yes | Pending Live Host |
| `GET` | `/api/v1/questions` | `adminQuestionApi.getQuestions()` | Admin `QuestionsListPage.tsx` | CONNECTED | Yes | Pending Live Host |
| `GET` | `/api/v1/questions/{id}` | `adminQuestionApi.getQuestionById()` | Admin Question Detail | IMPLEMENTED | Yes | Pending Live Host |
| `POST` | `/api/v1/questions/bulk-import` | `adminQuestionApi.bulkImport()` | Admin Bulk Import Modal | CONNECTED | Yes | Pending Live Host |
| `PATCH` | `/api/v1/questions/{id}/publish` | `adminQuestionApi.publishQuestion()` | Admin Question Row Action | IMPLEMENTED | Yes | Pending Live Host |
| `PATCH` | `/api/v1/questions/{id}/archive` | `adminQuestionApi.archiveQuestion()` | Admin Question Row Action | IMPLEMENTED | Yes | Pending Live Host |

---

## 5. Solo Practice Engine (`/api/v1/practice`)

| Method | Endpoint | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/practice/start` | `practiceApi.startSession()` | `src/app/(tabs)/practice.tsx` | CONNECTED | Yes | Pending Live Host |
| `GET` | `/api/v1/practice/{id}/next` | `practiceApi.getNextQuestion()` | `src/app/(tabs)/practice.tsx` | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/practice/{id}/answer` | `practiceApi.submitAnswer()` | `src/app/(tabs)/practice.tsx` | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/practice/{id}/complete` | `practiceApi.completeSession()` | `src/app/(tabs)/practice.tsx` | CONNECTED | Yes | Pending Live Host |

---

## 6. Matchmaking & Friend Challenges (`/api/v1/matchmaking` & `/api/v1/challenges`)

| Method | Endpoint | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/matchmaking/join` | `matchmakingApi.joinQueue()` | `src/app/battle.tsx` | CONNECTED | Yes | Pending Live Host |
| `DELETE` | `/api/v1/matchmaking/cancel` | `matchmakingApi.cancelQueue()` | `src/app/battle.tsx` | CONNECTED | Yes | Pending Live Host |
| `GET` | `/api/v1/matchmaking/status` | `matchmakingApi.getStatus()` | Matchmaking Fallback Poll | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/challenges/create` | `challengeApi.createChallenge()` | `FriendChallengeModal.tsx` | CONNECTED | Yes | Pending Live Host |
| `POST` | `/api/v1/challenges/join` | `challengeApi.joinChallenge()` | `FriendChallengeModal.tsx` | CONNECTED | Yes | Pending Live Host |

---

## 7. Authoritative Battle Engine (`/api/v1/battles` & `/ws`)

| Method | Endpoint / Event | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/battles/{id}` | `battleApi.getBattleById()` | Battle Summary View | IMPLEMENTED | Yes | Pending Live Host |
| `GET` | `/api/v1/battles/history` | `battleApi.getHistory()` | `src/app/(tabs)/profile.tsx` | CONNECTED | Yes | Pending Live Host |
| `WS Out` | `join_battle` | `battleSocket.send('join_battle')` | `src/app/battle.tsx` | CONNECTED | Yes | Pending Live Host |
| `WS Out` | `player_ready` | `battleSocket.sendPlayerReady()` | `src/app/battle.tsx` | CONNECTED | Yes | Pending Live Host |
| `WS Out` | `submit_answer` | `battleSocket.submitAnswer()` | `LiveBattleArena.tsx` | CONNECTED | Yes | Pending Live Host |
| `WS In` | `question_received` | `battleSocket.on('question_received')` | `LiveBattleArena.tsx` | CONNECTED | Yes | Pending Live Host |
| `WS In` | `opponent_progress` | `battleSocket.on('opponent_progress')` | `LiveBattleArena.tsx` | CONNECTED | Yes | Pending Live Host |
| `WS In` | `question_result` | `battleSocket.on('question_result')` | `LiveBattleArena.tsx` | CONNECTED | Yes | Pending Live Host |
| `WS In` | `battle_completed` | `battleSocket.on('battle_completed')` | `BattleResultsView.tsx` | CONNECTED | Yes | Pending Live Host |

---

## 8. Leaderboards & Analytics (`/api/v1/leaderboards` & `/api/v1/analytics`)

| Method | Endpoint | Frontend Service | Connected Screen | Status | Contract Verified? | Tested Against Live Backend? |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/leaderboards/global` | `leaderboardApi.getGlobalLeaderboard()` | `src/app/(tabs)/leaderboard.tsx` | CONNECTED | Yes | Pending Live Host |
| `GET` | `/api/v1/leaderboards/exams/{exam_id}` | `leaderboardApi.getExamLeaderboard()` | `src/app/(tabs)/leaderboard.tsx`, `index.tsx` | CONNECTED | Yes | Pending Live Host |
| `GET` | `/api/v1/analytics/me` | `analyticsApi.getMyAnalytics()` | `src/app/(tabs)/index.tsx`, `profile.tsx` | CONNECTED | Yes | Pending Live Host |
| `GET` | `/api/v1/analytics/topics` | `analyticsApi.getTopicAnalytics()` | Practice & Analytics | CONNECTED | Yes | Pending Live Host |
