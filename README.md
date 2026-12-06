# SecOps Team Portal

A private, invite-only security findings and team coordination portal for a Discord-authenticated security research team. Members submit vulnerability reports against external third-party systems, and the Owner triages, verifies, and manages access through a unified dark-mode interface.

> **Scope Note:** Target systems referenced in findings are external third-party assets. This portal never connects to, scans, probes, or fetches user-supplied target URLs.

---

## Preview

### Landing Portal
![Landing Portal](docs/media/landing-portal.png)

### Vulnerability & Bug Disclosures Feed
![Vulnerability & Bug Disclosures Feed](docs/media/findings-feed.png)

### Video Walkthrough
<video src="https://github.com/Zorax-Dev/SecOps-Team-Portal/raw/main/docs/media/demo-walkthrough.mp4" controls width="100%"></video>

> If the inline player does not render in your browser, view or download the video directly: [demo-walkthrough.mp4](docs/media/demo-walkthrough.mp4)

---

## Features

- **Discord OAuth2 + PKCE Authentication**
  - Server-side guild membership and role verification via Discord REST API (`server/auth/discord.ts`).
  - `HttpOnly`, `SameSite=Lax` session cookies backed by SHA-256-hashed database session records (`server/auth/session.ts`).
  - Account lifecycle states: `PENDING`, `ACTIVE`, `SUSPENDED`, and `REJECTED`.
- **Vulnerability Findings (`/findings`)**
  - Structured reporting (`title`, `target`, `targetType`, `affectedAsset`, `vulnType`, `suggestedSeverity`, `summary`, `stepsToReproduce`, `impact`, `suggestedFix`, tags, and up to 6 image attachments).
  - **Private by default:** Only the reporter and the Owner can view `PRIVATE` findings; unauthorized access returns `404`.
  - **Field-level encryption:** `stepsToReproduce`, `impact`, and `suggestedFix` are encrypted at rest with AES-256-GCM (`server/services/crypto.ts`).
  - **Secret & PII guard:** Rejects common private keys and API token patterns before persistence.
  - **Status lifecycle & audit trail:** `NEW` → `NEEDS_INFO` ↔ `TRIAGED` → `CONFIRMED` → `FIXED` → `CLOSED` (plus `DUPLICATE` and `REJECTED`), with event history and comment threads.
- **Real-Time Team Chat (`/chat`)**
  - Socket.IO channels authenticated at handshake via session cookie (`server/realtime/socket.ts`).
  - Live messaging, image attachments, reactions, typing indicators, and Owner channel management.
- **Owner Console (`/owner`)**
  - Pending member approvals, role/status management (approve, reject, suspend, reinstate), triage queue, announcements, and append-only audit logs.
- **Member Profiles (`/u/:handle`)**
  - Discord identity, editable bio/timezone/links, submission stats, and recent team-visible findings.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, React Router DOM, TanStack Query, Tailwind CSS, Radix UI, Three.js (`@react-three/fiber`, `@react-three/drei`), Motion, Lucide Icons
- **Backend:** Node.js, Express 5, TypeScript (`tsx`), Socket.IO, Prisma ORM, Zod, Arctic (Discord OAuth2)
- **Security & Media:** Helmet, `express-rate-limit`, `cors`, `cookie-parser`, Multer, `file-type`, Sharp, `rehype-sanitize`, Pino
- **Testing:** Vitest, Supertest

---

## Security Architecture

- **Authorization (`server/policy.ts`):** Every route and Socket.IO event enforces `can(user, action, resource)`.
- **Transport & Headers (`server/index.ts`):** Helmet security headers (`frame-ancestors 'none'`, `object-src 'none'`, strict `Referrer-Policy` and `COOP`), allowlisted CORS origins, and Origin/Referer validation on state-changing `/api` requests.
- **Rate Limiting:** Global API limiter (`300 req/min`) plus route-level limits on auth, uploads, and mutations.
- **File Uploads:** Magic-byte verification (`file-type`), SVG rejection, size/dimension limits, and image re-encoding via `sharp` to strip EXIF metadata.
- **Encryption:** AES-256-GCM field encryption using a 32-byte hex `FINDINGS_ENCRYPTION_KEY`.
- **Test Mode Guard (`server/env.ts`):** `AUTH_TEST_MODE` is strictly forbidden in `NODE_ENV=production` (the server refuses to boot if enabled), and `/__test/login` is only mounted in non-production localhost environments.

---

## Project Structure

```text
├── prisma/                 # Prisma schema (SQLite dev / PostgreSQL prod)
├── public/                 # Static assets
├── server/
│   ├── auth/               # Discord OAuth2, session management, auth middleware
│   ├── data/               # Prisma client & database seed
│   ├── realtime/           # Socket.IO server & handshake auth
│   ├── routes/             # Express API routers (auth, findings, chat, owner, profile)
│   ├── services/           # AES-256-GCM crypto, storage, Discord bot REST helper
│   ├── env.ts              # Zod environment validation & origin allowlist
│   ├── index.ts            # Express + HTTP + Socket.IO entrypoint
│   └── policy.ts           # Central RBAC/ABAC can() policy
├── src/
│   ├── components/         # UI, glass, solid, and visual effect components
│   ├── features/           # Auth, Findings, Chat, Owner, Profile pages
│   ├── layouts/            # AppShell, Sidebar, PublicLayout
│   ├── lib/                # API client & utilities
│   └── three/              # 3D landing visual canvas
└── tests/                  # Vitest + Supertest integration & policy tests
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- `pnpm` (recommended)
- A Discord application (Client ID, Client Secret, Bot Token, Guild ID)

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required environment variables (see `.env.example`):

| Variable | Description |
| --- | --- |
| `PORT` | Server port (default `3000`) |
| `NODE_ENV` | `development`, `production`, or `test` |
| `DATABASE_URL` | Database connection string |
| `DISCORD_CLIENT_ID` | Discord OAuth2 application client ID |
| `DISCORD_CLIENT_SECRET` | Discord OAuth2 application client secret |
| `DISCORD_BOT_TOKEN` | Discord bot token for guild/role verification |
| `DISCORD_REDIRECT_URI` | Exact OAuth2 callback URL (e.g. `http://localhost:3000/api/auth/callback`) |
| `DISCORD_GUILD_ID` | Target Discord server ID |
| `ALLOWED_ROLE_IDS` | Optional comma-separated Discord role IDs for auto-approval |
| `OWNER_DISCORD_ID` | Discord user ID of the portal Owner |
| `FINDINGS_ENCRYPTION_KEY` | 64-character hex string (32 bytes) for AES-256-GCM |
| `SESSION_SECRET` | Random secret (minimum 32 characters) |
| `AUTH_TEST_MODE` | `false` in production; `true` only for local automated QA |

Generate secure keys locally:

```bash
node -e "console.log('FINDINGS_ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('SESSION_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Initialize Database & Seed (Dev)

```bash
pnpm prisma:generate
pnpm prisma:push
pnpm seed
```

### 4. Run in Development

```bash
pnpm dev
```

### 5. Production Build & Host

```bash
pnpm build
pnpm start
```

The Node server serves both the API/WebSocket endpoints and the built client from `dist/`. Verify health at `GET /health`.

### 6. Run Tests

```bash
pnpm test
```

> Note: Integration tests in `tests/` expect a local test server running with `NODE_ENV=development` and `AUTH_TEST_MODE=true`.
