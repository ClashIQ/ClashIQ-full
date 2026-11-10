# ClashIQ Full

One repository for the ExamArena mobile app, administration dashboard, and Go API.

```text
ClashIQ-full/
  frontend/
    mobile/             Expo / React Native student app
    admin/              React / Vite administration dashboard
    docs/               Frontend architecture, API contract, and design system
    API_INTEGRATION_STATUS.md
  backend/              Go API, WebSocket server, and CLI tools
  database/migrations/  PostgreSQL migrations
  deploy/               Cloud Build configuration and deployment Dockerfile
  docs/architecture/    Backend architecture and API documentation
  Dockerfile            Backend production image
  docker-compose.yml    Local PostgreSQL and Redis
  package.json          Convenience commands for the whole repository
```

The frontend applications retain their own package files and lockfiles. The Go
module remains in `backend/`. Install frontend dependencies per application;
there are no root npm dependencies or npm workspaces.

## Setup

Install Node.js 24+, npm, Go 1.25+, and Docker with Compose. From this directory:

```sh
npm run install:frontend
```

For local API development, copy `backend/.env.example` to `backend/.env` and set
`DB_PASSWORD=postgrespassword` to match the supplied Compose database. Start the
database services, apply migrations, and run the API:

```sh
npm run db:up
npm run migrate
npm run backend
```

The API listens on port 8080 by default. Run the apps in separate terminals:

```sh
npm run mobile
npm run admin
```

For an Expo Go tunnel, sign in to Expo CLI using the same account as Expo Go:

```sh
cd frontend/mobile
npx expo login
cd ../..
npm run mobile:tunnel
```

## Frontend API configuration

The frontend defaults still point to the existing hosted API. To use the local
backend, copy the relevant `.env.example` to `.env.local` and set:

| File | Variable | Local value |
| --- | --- | --- |
| `frontend/admin/.env.local` | `VITE_API_URL` | `http://localhost:8080/api/v1` |
| `frontend/mobile/.env.local` | `EXPO_PUBLIC_API_URL` | `http://YOUR_COMPUTER_LAN_IP:8080/api/v1` |
| `frontend/mobile/.env.local` | `EXPO_PUBLIC_WS_URL` | `ws://YOUR_COMPUTER_LAN_IP:8080/ws` |

Keep the corresponding `USE_MOCK` setting `false` to use the API. A physical phone
needs a reachable computer address; its `localhost` is the phone itself. The Expo
tunnel serves the mobile app and does not expose your local backend. Restart the
frontend development server after changing environment variables.

## Checks

```sh
npm run test:backend
npm run check:mobile
npm run lint:mobile
npm run lint:admin
npm run build:admin
```

## Google sign-in

The student app supports native Google sign-in in development/production builds
and Google Identity Services on web. Configure your OAuth client IDs and backend
using [Google sign-in setup](docs/GOOGLE_SIGN_IN.md). For a native development
build, start Metro with `npm run mobile:dev:tunnel`. Expo Go supports the other
features and email/password login; Google sign-in requires an installed build.

## Deployment

Run Docker and Cloud Build from this repository root. Existing backend paths and
the build context are preserved:

```sh
docker build -f deploy/Dockerfile -t clashiq-api .
```

For Cloud Build, use `deploy/cloudbuild.yaml` and this repository's root as the
build context. Reconnect any trigger that currently watches the separate backend
repository to `ClashIQ/ClashIQ-full`. Frontend files and local secrets are
excluded from the backend Docker build context.

## Repository history

This repository preserves the original backend history and imports the complete
frontend history with a Git subtree merge under `frontend/`. Files are ordinary
tracked files, not submodules. The original GitHub repositories are recorded as
`backend-source` and `frontend-source` remotes for reference. `origin` points to
`https://github.com/ClashIQ/ClashIQ-full.git`, which now hosts the combined
project. Future frontend and backend changes belong in this repository.

See [frontend documentation](frontend/README.md),
[API integration status](frontend/API_INTEGRATION_STATUS.md), and
[backend architecture](docs/architecture/01-project-overview.md) for application
details. Older architecture proposals describe the original separate layouts;
the directory map above describes this combined repository.
