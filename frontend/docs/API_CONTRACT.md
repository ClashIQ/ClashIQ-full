# ExamArena — API Contract

> **Status:** Draft v1.0 — Defines the interface between frontend and future Go backend.
> Frontend mock services must return data matching these exact shapes.

---

## Base URL

```
REST:      http://localhost:8080/api/v1
WebSocket: ws://localhost:8080/ws
```

## Authentication

All protected endpoints require:
```
Authorization: Bearer <accessToken>
```

Tokens are JWTs. Access token expires in 15 minutes. Refresh token expires in 7 days.

---

## Standard Response Envelope

### Success
```json
{
  "success": true,
  "data": { ... },
  "meta": { "page": 1, "perPage": 20, "total": 150 }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email is required",
    "details": { "field": "email", "reason": "required" }
  }
}
```

---

## Auth Endpoints

### POST /auth/register
Request:
```json
{ "name": "Ravi Kumar", "email": "ravi@example.com", "password": "SecurePass123" }
```
Response `201`:
```json
{
  "user": { "id": "u1", "name": "Ravi Kumar", "email": "ravi@example.com", "role": "student", "xp": 0, "level": 1, "rating": 1000, "activeExamId": null, "isActive": true, "createdAt": "2026-11-03T07:00:00Z", "avatarUrl": null },
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

### POST /auth/login
Request:
```json
{ "email": "ravi@example.com", "password": "SecurePass123" }
```
Response `200`: same shape as register response.

### POST /auth/refresh
Request:
```json
{ "refreshToken": "eyJ..." }
```
Response `200`:
```json
{ "accessToken": "eyJ...", "refreshToken": "eyJ..." }
```

### POST /auth/logout
Request: empty body, requires Authorization header.
Response `200`:
```json
{ "success": true }
```

### POST /auth/forgot-password
Request:
```json
{ "email": "ravi@example.com" }
```
Response `200`:
```json
{ "message": "Reset link sent to email" }
```

---

## Exam Endpoints

### GET /exam-categories
Response `200`:
```json
[
  { "id": "cat-ssc", "name": "SSC", "slug": "ssc", "iconUrl": null },
  { "id": "cat-railway", "name": "Railway", "slug": "railway", "iconUrl": null },
  { "id": "cat-banking", "name": "Banking", "slug": "banking", "iconUrl": null },
  { "id": "cat-state", "name": "State", "slug": "state", "iconUrl": null }
]
```

### GET /exams?categoryId=cat-ssc
Response `200`:
```json
[
  { "id": "exam-cgl", "categoryId": "cat-ssc", "name": "SSC CGL", "slug": "ssc-cgl", "description": "Combined Graduate Level", "languages": ["en", "hi"], "isActive": true, "subjects": [...], "createdAt": "2026-01-01T00:00:00Z" }
]
```

### GET /exams/:id
Response `200`: Single exam object with full subjects + topics.

### POST /exams (admin)
Request:
```json
{ "categoryId": "cat-ssc", "name": "SSC JE", "slug": "ssc-je", "description": "Junior Engineer", "languages": ["en", "hi"], "isActive": true }
```
Response `201`: Created exam object.

### PATCH /exams/:id (admin)
Request: Partial exam fields.
Response `200`: Updated exam object.

### PATCH /exams/:id/status (admin)
Request:
```json
{ "isActive": false }
```
Response `200`: Updated exam object.

---

## Question Endpoints

### GET /questions?examId=exam-cgl&subjectId=sub-1&page=1&perPage=20
Response `200`:
```json
{
  "data": [
    {
      "id": "q1",
      "text": "What is the capital of Karnataka?",
      "options": [
        { "id": "o1", "text": "Mumbai" },
        { "id": "o2", "text": "Bengaluru" },
        { "id": "o3", "text": "Chennai" },
        { "id": "o4", "text": "Hyderabad" }
      ],
      "correctOptionId": "o2",
      "explanation": "Bengaluru is the capital city of Karnataka.",
      "difficulty": "easy",
      "language": "en",
      "subjectId": "sub-gk",
      "topicId": "top-india",
      "examIds": ["exam-cgl", "exam-chsl"],
      "createdAt": "2026-01-01T00:00:00Z"
    }
  ],
  "meta": { "page": 1, "perPage": 20, "total": 300 }
}
```

### POST /questions (admin)
Request: Full question object minus id and createdAt.
Response `201`: Created question.

### PATCH /questions/:id (admin)
Request: Partial question fields.
Response `200`: Updated question.

### DELETE /questions/:id (admin)
Response `200`:
```json
{ "success": true }
```

### POST /questions/import (admin)
Content-Type: `multipart/form-data`
Field: `file` (CSV)
Response `200`:
```json
{ "imported": 45, "skipped": 2, "errors": [] }
```

---

## User Endpoints

### GET /users/me
Response `200`: Current user object.

### PATCH /users/me
Request:
```json
{ "name": "Ravi K", "activeExamId": "exam-cgl" }
```
Response `200`: Updated user object.

### GET /users/me/battles?page=1&perPage=10
Response `200`:
```json
{
  "data": [ { ...battle object... } ],
  "meta": { "page": 1, "perPage": 10, "total": 52 }
}
```

### GET /users (admin)
Query params: `search`, `isActive`, `page`, `perPage`
Response `200`: Paginated user list.

### GET /users/:id (admin)
Response `200`: Single user with stats.

### PATCH /users/:id/status (admin)
Request:
```json
{ "isActive": false }
```
Response `200`: Updated user.

---

## Battle Endpoints

### POST /battles/matchmake
Request:
```json
{ "examId": "exam-cgl", "mode": "quick" }
```
Response `200`:
```json
{ "battleId": "battle-123", "wsUrl": "ws://localhost:8080/ws/battle/battle-123" }
```

### GET /battles/:id
Response `200`: Full battle object.

### GET /battles?examId=exam-cgl&page=1 (admin)
Response `200`: Paginated battle list.

---

## Leaderboard Endpoints

### GET /leaderboard?scope=global&period=weekly&page=1&perPage=50
Query params:
- `scope`: `global` | `exam`
- `examId`: required if scope is `exam`
- `period`: `weekly` | `monthly` | `allTime`

Response `200`:
```json
{
  "data": [
    {
      "rank": 1,
      "userId": "u5",
      "user": { ...user object... },
      "xp": 4500,
      "rating": 1420,
      "battlesPlayed": 87,
      "winRate": 0.72
    }
  ],
  "meta": { "page": 1, "perPage": 50, "total": 12400 }
}
```

---

## Analytics Endpoints (Admin)

### GET /analytics/overview
Response `200`:
```json
{
  "totalUsers": 12400,
  "activeUsers": 3200,
  "totalBattles": 48000,
  "totalQuestions": 8500
}
```

### GET /analytics/exam-participation
Response `200`:
```json
[
  { "examId": "exam-cgl", "examName": "SSC CGL", "users": 4200 },
  { "examId": "exam-ibps-po", "examName": "IBPS PO", "users": 2800 }
]
```

### GET /analytics/user-growth?period=monthly&months=6
Response `200`:
```json
[
  { "month": "2026-06", "newUsers": 340, "totalUsers": 10200 }
]
```

### GET /analytics/battle-stats
Response `200`:
```json
{
  "battlesPerDay": [ { "date": "2026-11-01", "count": 280 } ],
  "avgQuestionsPerBattle": 7.4,
  "quickVsClassicRatio": { "quick": 0.62, "classic": 0.38 }
}
```

---

## WebSocket — Battle Session

URL: `ws://localhost:8080/ws/battle/:battleId`
Headers: `Authorization: Bearer <accessToken>`

### Client → Server Messages
```json
// Submit answer
{ "type": "SUBMIT_ANSWER", "payload": { "questionId": "q1", "optionId": "o2", "timeSpentMs": 8400 } }

// Player ready
{ "type": "PLAYER_READY" }
```

### Server → Client Messages
```json
// Battle started
{ "type": "BATTLE_START", "payload": { "battle": { ...battle object... } } }

// Next question
{ "type": "QUESTION", "payload": { "question": { ...question... }, "questionIndex": 0, "totalQuestions": 5 } }

// Score update
{ "type": "SCORE_UPDATE", "payload": { "scores": { "u1": 2, "u2": 1 } } }

// Battle complete
{ "type": "BATTLE_COMPLETE", "payload": { "result": { ...battle result... } } }

// Opponent disconnected
{ "type": "OPPONENT_DISCONNECTED" }
```

> **Phase 1 Note:** WebSocket functionality is simulated locally in Phase 1. The WebSocket client stub will be written in Phase 12 (Backend Integration Prep).

---

## HTTP Error Codes Used

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized — token missing or invalid |
| 403 | Forbidden — insufficient role |
| 404 | Not Found |
| 409 | Conflict (e.g. email already registered) |
| 422 | Unprocessable Entity |
| 500 | Internal Server Error |
