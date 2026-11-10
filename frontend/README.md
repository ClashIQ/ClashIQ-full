# ExamArena — Competitive Exam Gaming Platform

> This directory is the frontend portion of the combined ClashIQ repository.
> Commands below run from `frontend/`; the Go service is in `../backend/`.
> See the [repository README](../README.md) for setup and commands from the root.

ExamArena is a real-time competitive exam preparation platform designed for Indian government exam aspirants (SSC, Railway, Banking, and State examinations). The platform combines exam practice with esports-style gamification: real-time 1v1 duels, ranked matchmaking, subject mastery tracks, and comprehensive performance analytics.

The repository is organized as two fully decoupled, independent frontend applications sharing a standardized domain model and API contract, backed by comprehensive architectural documentation.

---

## Architecture Overview

ExamArena avoids monorepo overhead and dependency lock contention by separating the student mobile experience and administrative portal into standalone codebases:

```
ExamArena/
├── mobile/                   # React Native student mobile application (Expo)
│   ├── assets/               # Fonts, icons, and splash screens
│   ├── src/
│   │   ├── app/              # Expo Router file-based screens and layouts
│   │   ├── components/       # Common, battle, home, and profile components
│   │   ├── constants/        # Design system tokens (theme.ts)
│   │   ├── hooks/            # Custom hooks
│   │   ├── mock/             # Simulated data layer
│   │   ├── services/         # API client & domain service calls
│   │   ├── store/            # Client state stores
│   │   ├── types/            # Domain TypeScript models
│   │   └── utils/            # Shared formatting and validators
│   ├── app.json              # Expo application configuration
│   ├── package.json          # Mobile dependencies & scripts
│   └── tsconfig.json         # Strict TypeScript configuration
│
├── admin/                    # React web administration dashboard (Vite)
│   ├── public/               # Public static web assets
│   ├── src/
│   │   ├── components/       # Layout (Sidebar, TopBar) & UI primitives
│   │   ├── constants/        # Theme tokens matching design system
│   │   ├── pages/            # Dashboard, Exams, Questions, Battles, Analytics
│   │   ├── router/           # React Router route tree
│   │   ├── App.tsx           # Application entry point
│   │   ├── main.tsx          # DOM bootstrap
│   │   └── index.css         # Tailwind directives & global styling
│   ├── index.html            # Vite HTML template
│   ├── package.json          # Admin dependencies & scripts
│   ├── tailwind.config.ts    # Design system palette configuration
│   ├── tsconfig.json         # Strict TypeScript configuration
│   └── vite.config.ts        # Vite configuration & path aliases
│
├── docs/                     # Foundation & Architecture Specifications
│   ├── PROJECT_ARCHITECTURE.md # Folder structure, decoupling rules, domain models
│   ├── DEVELOPMENT_ROADMAP.md  # 12-phase development plan & exit criteria
│   ├── API_CONTRACT.md         # REST endpoints & WebSocket duel protocol
│   └── DESIGN_SYSTEM.md        # Dark gaming theme & token specifications
│
└── README.md                 # Root documentation (this file)
```

---

## Technology Stack

| Concern | Mobile Application (`/mobile`) | Admin Dashboard (`/admin`) |
|---|---|---|
| **Framework** | React Native (Expo) | React 19 (Vite 8) |
| **Language** | TypeScript (Strict) | TypeScript (Strict) |
| **Routing** | Expo Router (File-based) | React Router |
| **Styling** | React Native StyleSheet + Design Tokens | Tailwind CSS |
| **Icons** | `@expo/vector-icons` | `lucide-react` |
| **Target Platform** | Android & iOS (via Expo Go / Dev Client), Web preview | Modern Desktop Web (Chrome, Firefox, Safari, Edge) |

---

## Prerequisites & Required Software

Before running either application, verify that your development environment includes:

1. **Node.js**: `v20.0.0` or higher (`v24.x` recommended)
   ```bash
   node --version
   ```
2. **npm**: `v10.0.0` or higher
   ```bash
   npm --version
   ```
3. **Expo Go** (Optional for mobile physical device testing): Available on Google Play Store and Apple App Store.

---

## Installation Guide

Each application manages its own dependencies independently. Install dependencies for each project:

### 1. Mobile Application Dependencies

```bash
cd mobile
npm install
```

### 2. Admin Application Dependencies

```bash
cd admin
npm install
```

---

## Running the Applications

### Starting the Mobile Application (`/mobile`)

Navigate to `/mobile` and start the Expo development server:

```bash
cd mobile
npm run start
```

#### Available Options in Expo Terminal:
- Press **`a`** to open on an Android emulator or connected device via USB.
- Press **`i`** to open on iOS simulator (macOS required).
- Press **`w`** to run web preview in your default browser.
- Scan the printed QR code with **Expo Go** (Android) or the Camera app (iOS) to test on a physical phone.

#### Typecheck & Bundling Verification:
```bash
# Run TypeScript validation:
npx tsc --noEmit

# Test production web bundle:
npx expo export --platform web
```

---

### Starting the Admin Application (`/admin`)

Navigate to `/admin` and run the development server:

```bash
cd admin
npm run dev
```

The application will start immediately at `http://localhost:5173/`.

#### Typecheck & Production Build:
```bash
# Run TypeScript compilation:
npx tsc -b

# Run optimized Vite production build:
npm run build

# Preview production build locally:
npm run preview
```

---

## Design System Reference

Both applications adhere strictly to the design system specified in [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md):

- **Primary Canvas Background**: `#0A0F1E` (Dark navy gaming canvas)
- **Secondary Surface / Cards**: `#111827`
- **Elevated Inputs / Tertiary**: `#1F2937`
- **Admin Sidebar**: `#0F172A`
- **Admin Surface**: `#1E293B`
- **Primary CTA (Electric Blue)**: `#3B82F6`
- **Gamification Accent (XP Purple)**: `#8B5CF6`
- **Success / Correct**: `#10B981`
- **Error / Incorrect**: `#EF4444`
- **Warning / Timer**: `#F59E0B`

---

## Development Roadmap & Next Steps

ExamArena development follows the approved 12-phase plan documented in [`docs/DEVELOPMENT_ROADMAP.md`](docs/DEVELOPMENT_ROADMAP.md):

- [x] **Phase 0 — Project Scaffolding**: Mobile & admin independent applications created, themed, routed, and verified.
- [ ] **Phase 1 — Shared Foundation**: TypeScript domain types, mock data generation, and API client stubs.
- [ ] **Phase 2 — Mobile Design System & Auth Screens**: Reusable UI components & authentication flow.
- [ ] **Phase 3 — Mobile Onboarding**: Exam and category selection persistence.
- [ ] **Phase 4 — Mobile Home & Navigation**: Tab bar and dashboard widgets.
- [ ] **Phase 5 — Mobile Battle Feature**: Matchmaking, duel questions, and result summaries.
- [ ] **Phase 6 — Mobile Practice Mode**: Topic-wise practice with explanations.
- [ ] **Phase 7 — Mobile Leaderboard & Profile**: Global and exam-specific rankings.
- [ ] **Phase 8 — Admin Layout Shell & Auth**: Secure dashboard entry.
- [ ] **Phase 9 — Admin Exam Management**: Exam and category CRUD interfaces.
- [ ] **Phase 10 — Admin Questions, Users & Analytics**: Question bank management and live battle telemetry.
- [ ] **Phase 11 — Polish & QA**: Cross-platform verification, accessibility, and zero-any audit.
- [ ] **Phase 12 — Go Backend Integration Prep**: Swapping `USE_MOCK=true` for production Go REST and WebSocket services.

