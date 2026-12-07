[![al-devstack dashboard](./frontend/src/assets/dashboard-banner.webp)](https://al-devstack.vercel.app)

# al-devstack: Full-Stack GIS Telemetry & AI Interviewer for freeCodeCamp

[![CI Quality Gate](https://github.com/livanov-as/al-devstack/actions/workflows/ci.yml/badge.svg)](https://github.com/livanov-as/al-devstack/actions/workflows/ci.yml)
[![Desktop Lighthouse](https://img.shields.io/badge/Lighthouse_Desktop-99%2F100%2F100%2F100-10b981?logo=lighthouse&logoColor=white)](https://al-devstack.vercel.app)
[![Mobile Lighthouse](https://img.shields.io/badge/Lighthouse_Mobile-79%2F100%2F100%2F100-0ea5e9?logo=lighthouse&logoColor=white)](https://al-devstack.vercel.app)
[![Security Headers](https://img.shields.io/badge/Security-CSP_%7C_COOP_%7C_XFO-34d399)](https://al-devstack.vercel.app)
   
A production-grade full-stack GIS telemetry dashboard, automated self-healing scraping pipeline, and bilingual (`EN` / `RU`) AI Technical Interviewer designed to visualize and validate real-time learning progress on freeCodeCamp v9.

🌐 **Live Production:** [https://al-devstack.vercel.app](https://al-devstack.vercel.app) *(one-click **Explore Sandbox (Demo Mode)** available with zero registration)*

📋 *Русская версия документации доступна по [этой ссылке](./README.ru.md).*

---

### 🏗️ System Architecture & Data Flow

```properties
[ freeCodeCamp Profile ] (Target User)
         │ (Headless Playwright + AI Self-Healing Selectors)
         ▼
[ Parser Engine ] (Python 3.11 / Async Core / GitHub Actions)
         │ (Bulk Ops / Upsert + Signed Cache-Flush Webhook)
         ▼
[ Database Layer ] (MongoDB Atlas / Cluster 'al-devstack')
         ▲
         │ (Mongoose ODM / Aggregation Facets / p-queue AI Gateway)
[ Backend API Server ] (NestJS 10 / TypeScript / Socket.io / OpenAPI)
         ▲
         │ (REST API + Isolated WS Rooms + HttpOnly JWT Cookies)
[ Frontend Web App ] (React 19 / Vite 8 / Tailwind v4 / PWA / Vercel)
```

---

### ✨ Key Engineering Capabilities

* **Interactive GIS Progress Matrix**: Maps freeCodeCamp v9 curriculum tracks across 6 continents + the unlockable *Full-Stack Secret Island* with trophy milestones, keyboard navigation (`aria-live`), and toggleable `strictLessonProgress` math.
* **Multi-User RBAC & FinOps Governance**:
  * **3 Role Tiers**: `ADMIN`, `USER`, and `DEMO_USER` (`recruiter-tech-lead`).
  * **Atomic FIFO Slot Eviction**: Standard `USER` accounts are capped at **10 active slots** via transactional MongoDB FIFO rotation (`AuthService`) to preserve `$0` Atlas tier limits.
  * **Zero-Cost RAM Sandbox (`DEMO_USER`)**: All dashboard widgets, simulated telemetry replay, Admin FinOps preview, and preset AI interviews are served from RAM (`DemoTelemetryService`) with `AuthGuard` blocking database mutations (`403 Forbidden`).
* **Isolated Dual-Mode AI Gateway (`Ollama` + `OpenRouter Free`)**:
  * **Strict AI Sandboxing**: AI agents operate strictly as isolated microservices/adapters with zero access to source code modification—handling only JSON selector configs, MongoDB metadata enrichment, and interactive interviews.
  * **Hardware & Quota Protection**: All LLM calls pass through a serialized `p-queue` (`concurrency: 1`) with `keep_alive: 0` & `num_ctx: 2048` locally (3 GB VRAM safety) and `OpenRouter Free` in production (zero RAM overhead on Railway).
  * **AI Tech Interviewer**: Bilingual (`EN` / `RU`) adaptive mock interviewer grounded in the user's 31-day completed tasks, featuring typewriter streaming, `1–10` scoring, and dual-layer IP + `localStorage` daily quota protection for sandbox live LLM calls.
  * **AI Task Enricher**: Background worker tagging completed lessons with technical skill hashtags and `1–10` difficulty ratings.
  * **Self-Healing Scraper (`parser/selectors.json`)**: Automatically detects DOM layout shifts on freeCodeCamp, repairs CSS selectors via LLM, persists them, and retries extraction without human intervention.
* **Real-Time WebSockets & PWA**: User-isolated Socket.io rooms (`user:<username>`, `admins`) authenticated via short-lived `/api/auth/ws-token` tickets, offline-ready `vite-plugin-pwa`, and strict security headers (`CSP`, `COOP`, `X-Frame-Options`, `X-Content-Type-Options`).

---

### 🚀 Quick Start (Local Infrastructure Orchestration)

The repository supports two Docker Compose deployment modes:

#### Option A: Fast Run from Docker Hub (Pre-Built Production Images)
Launch the entire stack immediately without compiling source code locally:
```bash
docker compose -f docker-compose.hub.yml up -d
```

#### Option B: Local Build from Source (Development / Build Mode)
Build and run all containers directly from local source files:
```bash
docker compose up -d --build
```

* **Frontend UI:** `http://localhost:3000`
* **Backend API & Swagger Docs:** `http://localhost:5000/api` & `http://localhost:5000/api-docs`

#### 🔑 Local Docker Admin Login & Scraper Behavior
* Register in the UI with `livanov-as` (or whatever username you set in `ADMIN_INITIAL_USERNAME`) to automatically receive the **`ADMIN`** role.
* Inside Docker (`IS_DOCKER_ENV=true`), scraper pagination depth is capped at `MAX_PAGES_LIMIT = 30` per sync cycle for predictable local execution.

#### 🤖 Configuring the Dual-Mode AI Gateway (3 Modes)
1. **Zero-Config Demo Mode (No LLM Required)**: Click **Explore Sandbox (Demo Mode)** on the login screen to test the preset RAM interview scenarios at zero token cost.
2. **Local Ollama (Optimized for 3 GB VRAM)**:
   * Pull the lightweight coding model (`ollama pull qwen2.5-coder:1.5b`) and enable **"Expose Ollama to the network"** in Ollama settings so containers can reach `host.docker.internal:11434/v1`.
   * Default compose values (`AI_PROVIDER=ollama`, `keep_alive: 0`, `num_ctx: 2048`) work out of the box.
3. **Cloud OpenRouter Free Tier**:
   * Set `AI_PROVIDER=cloud`, `AI_BASE_URL=https://openrouter.ai/api/v1`, `AI_API_KEY=<your_key>`, and `AI_MODEL=google/gemma-4-31b-it:free` in `.env`.

---

### 📊 FinOps, Performance & Container Optimization

* **Zero-Budget Cloud Footprint**: Hosted on Vercel (Frontend), Railway (Backend within `$1.00/mo` micro-tier), MongoDB Atlas `M0`, and GitHub Actions.
* **Lighthouse Audits**:
  * **Desktop**: `99–100` Performance / `100` Accessibility / `100` Best Practices / `100` SEO.
  * **Mobile (Moto G Power, Slow 4G)**: `79` Performance (`1.9s` FCP/LCP, `80ms` TBT, `204 KiB` transfer) / `100` Accessibility / `100` Best Practices / `100` SEO.
* **Multi-Stage Docker Image Slimming**:

| Service Container | Base Runtime Image | Deployment / Registry | Build Type | Initial Size | Optimized Size | Resource Saving |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **frontend** | Nginx 1.25-alpine | Vercel (Static) / Docker Hub | Multi-stage | ~450 MB | **49 MB** | **-89.1%** |
| **backend** | Node.js 20-alpine | Railway / Docker Hub | Multi-stage | ~320 MB | **210 MB** | **-34.4%** |
| **parser** | Python 3.11-slim (Bookworm) | GitHub Actions / Docker Hub | Single-browser | ~2.9 GB | **1.54 GB** | **-46.9%** |

---

### 🧪 Automated Testing & CI Quality Gate

Every push and pull request to `main` runs 3 parallel jobs in `.github/workflows/ci.yml` (**21/21 automated tests** + ESLint + production builds):
* **Backend (`Vitest` — 14 tests)**: `CryptoService` (JWT signing/expiration, PBKDF2, `timingSafeEqual`), `AuthGuard` (RBAC & `DEMO_USER` mutation lockout), and `AppService` (tenant isolation, GIS math, progress reset).
* **Parser (`pytest` — 4 tests)**: Certification & timeline HTML parsing, FinOps pagination limits, and AI selector self-healing.
* **Frontend (`Vitest + React Testing Library` — 3 tests)**: `AuthForm` rendering and `DEMO_USER` vs `ADMIN` RBAC locking in `ResetProgressModal` and `AdminModal`.

---

### 🗺️ Project Roadmap

#### Future Enhancements

- [ ] **Single Source of Truth (`GEO_MAPPING`) & Strict TypeScript Refactoring**: Eliminate hardcoded lesson thresholds in `DemoTelemetryService` by deriving all metrics from `GEO_MAPPING` and replace remaining `any` annotations across frontend and backend with strict interfaces and DTOs.
- [ ] **Persistent Redis Cache-Aside & Distributed Rate Limiter (Railway `$5/mo` Free Tier)**: Migrate in-memory GIS caches (`TTL: 7d` aligned with weekly cron + webhook invalidation), persistent `DEMO_USER` admin snapshots (no-TTL), and AI Interviewer daily quotas (`TTL: 24h`) to Redis with automatic RAM fallback.
- [ ] **Admin Panel `INC / TOT` Mode Toggle & 7-Day Activity Sparkline**: Add `INCREMENTAL` / `TOTAL` parser mode selection for manual user syncs and compact 7-day activity sparklines in the cluster registry table.
- [ ] **UI/UX Smooth Transitions & Polish**: Add smooth CSS fade-out transitions for the sync overlay, gentle GIS map reveal animations, and prevent table spinner flicker during cache flushes.

<details>
<summary>✅ <strong>Completed Milestones (Archive)</strong></summary>

<br>

- [x] **Zero-Cost Cloud Architecture & Docker Orchestration**: Production deployment across Vercel, Railway, MongoDB Atlas, and GitHub Actions with dual `docker-compose` setups.
- [x] **Full-Stack TypeScript & NestJS 10 Migration**: Strict typing across frontend and backend (`NestJS 10`, `Mongoose`, `React 19`, `Vite 8`, `Tailwind v4`).
- [x] **Interactive OpenAPI Documentation**: Live Swagger sandbox mounted at `/api-docs`.
- [x] **Multi-User RBAC & FIFO Capacity Governance**: HttpOnly JWT cookies, `ADMIN` / `USER` / `DEMO_USER` isolation, and atomic 10-slot FIFO rotation.
- [x] **Admin Control Panel & Personal Sector Reset**: Live FinOps cluster metrics, manual GitHub Actions sync dispatch, cascade deletion, and certificate-preserving sector reset with `strictLessonProgress`.
- [x] **Real-Time WebSockets & Client Caching**: User-scoped Socket.io rooms (`user:<username>`) paired with TanStack Query cache invalidation.
- [x] **Dual-Mode AI Agents**: Local Ollama + OpenRouter Free gateway powering the bilingual AI Tech Interviewer, AI Task Enricher, and Self-Healing Playwright Parser.
- [x] **Automated CI & Security Hardening**: 21/21 unit/component tests in GitHub Actions, `vite-plugin-pwa`, full `A11Y` compliance, and strict `CSP` / `COOP` / `XFO` headers.

</details>
