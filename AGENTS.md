# AGENTS.md — Repository Engineering Standards & AI Context

This document defines mandatory architectural rules, security invariants, coding conventions, and verification workflows for human developers and AI coding agents working on **al-devstack**.

---

## 1. Production Environment Matrix

- **Frontend**: React 19 + Vite 8 + Tailwind CSS v4 + TanStack Query + PWA (`https://al-devstack.vercel.app`)
- **Backend API**: NestJS 10 + Mongoose + Socket.io (`https://al-devstack-production.up.railway.app`)
- **Database**: MongoDB Atlas (Cluster: `al-devstack`)
- **Scraper Pipeline**: Python 3.11 + Playwright + BeautifulSoup4 + AI Self-Healing (`GitHub Actions`)
- **AI Gateway**: Dual-mode adapter (`AI_PROVIDER=ollama` local 3GB VRAM with `keep_alive: 0`, `num_ctx: 2048`; `AI_PROVIDER=cloud` OpenRouter Free cascade)

---

## 2. Core Architectural & Security Invariants

1. **Strict Tenant Isolation**:
   - Every authenticated HTTP request relies on `AuthGuard` (`al_session` HttpOnly JWT cookie), which attaches `req.user = { username, role }`.
   - Every database query in `AppService` or `AiController` MUST scope reads and writes by `req.user.username`. Never trust client-supplied usernames for user-scoped operations.
   - WebSocket connections (`ProgressGateway`) authenticate via signed `/api/auth/ws-token` tickets and isolate sockets into `user:<username>` (plus `admins` room for `UserRole.ADMIN`).

2. **Sandbox Read-Only & FinOps Protection (`DEMO_USER`)**:
   - `recruiter-tech-lead` (`UserRole.DEMO_USER`) MUST NEVER trigger MongoDB Atlas writes or unnecessary reads for dashboard widgets.
   - All telemetry for `DEMO_USER` (`geo-stats`, `calendar`, `timeline`, `certificates`, `admin/users`, preset AI interviews) is served exclusively from RAM via `DemoTelemetryService`.
   - `AuthGuard` blocks `POST`, `PUT`, `DELETE`, and `PATCH` requests from `DEMO_USER` with `403 Forbidden` (explicitly allowing only `ai/interview` and `progress/cache-flush`).
   - Live LLM calls in Demo Mode are strictly rate-limited per IP and per day (`AiService`), while RAM preset scenarios remain unlimited.

3. **FinOps Capacity Governance**:
   - Standard `USER` accounts are capped at **10 active slots** via atomic MongoDB transaction FIFO eviction (`AuthService.executeFifoRotation`).
   - Scraper pagination depth is capped at `MAX_PAGES_LIMIT = 30` for `USER` and Docker environments (`parser/main.py`).

4. **Frontend Security Headers (`frontend/vercel.json`)**:
   - Keep `Content-Security-Policy`, `Cross-Origin-Opener-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy` intact whenever adding external domains or WebSocket URLs.

5. **Persistent Redis Cache-Aside & Graceful Fallback (`RedisCacheService`)**:
   - All caching and rate-limiting layers (`backend/src/cache/redis-cache.service.ts`) MUST route through `RedisCacheService`, which automatically degrades to an in-memory `Map` (`FALLBACK` mode) if `REDIS_URL` is unreachable.
   - Strictly preserve key namespace prefixes:
     - `geo:stats:<username>` — User GIS aggregation cache (`TTL: 7 days`, invalidated on parser webhook flush, progress reset, or `strictLessonProgress` toggle).
     - `demo:snapshot:geo`, `demo:snapshot:tasks`, `demo:snapshot:certs` — Persistent admin-learned sandbox snapshots (no TTL) surviving container restarts without MongoDB Atlas reads.
     - `quota:ai:demo:<YYYY-MM-DD>:<username>:<ip>` & `quota:ai:user:<YYYY-MM-DD>:<username>` — Daily AI Tech Interviewer FinOps rate limiters (`TTL: 24 hours`).

---

## 3. Coding Style & Formatting Rules

- **Language**: All code comments, commit messages, logs, and technical identifiers MUST be written strictly in **English**.
- **Frontend (`frontend/`)**:
  - Prettier rules (`.prettierrc`): no semicolons (`"semi": false`), single quotes (`"singleQuote": true`), trailing commas (`"trailingComma": "all"`), `printWidth: 80`, `prettier-plugin-tailwindcss`.
  - Keep React Contexts in `*Context.ts` and Providers in `*Provider.tsx` (`export default function ...`) to preserve Vite Fast Refresh compliance (`0 warnings`).
  - All UI copy MUST be added symmetrically to both `en` and `ru` dictionaries in `frontend/src/context/translations.ts` matching `TranslationKeys`.
- **Backend (`backend/`)**:
  - ESM NodeNext imports MUST include `.js` extensions on relative TypeScript imports (e.g., `import { AppService } from './app.service.js'`).
  - `no-await-in-loop` is enabled as a warning; use `/* eslint-disable no-await-in-loop */` only for intentional sequential fallback cascades.
- **Parser (`parser/`)**:
  - Keep CSS selectors externalized in `parser/selectors.json` so `heal_selectors_with_ai` can repair and persist DOM changes automatically.

---

## 4. Mandatory Quality Gates Before `git push`

Every change MUST pass all local checks (mirrored in `.github/workflows/ci.yml`):

```bash
# Backend
cd backend && npm run lint && npm test && npm run build

# Frontend
cd frontend && npm run lint && npm test && npm run build

# Parser
cd parser && pytest -v
```

---

## 5. Agent Skills Index

Reusable step-by-step workflows are located under `.agents/skills/`:
- `.agents/skills/protected-endpoint/SKILL.md` — Adding a RBAC-protected NestJS endpoint with `DEMO_USER` RAM isolation.
- `.agents/skills/i18n-sync/SKILL.md` — Adding bilingual (`EN` / `RU`) UI strings safely.
- `.agents/skills/pre-push-audit/SKILL.md` — Running full quality, security, and container consistency checks before pushing.
