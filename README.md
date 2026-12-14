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
[ Database & Cache Layer ] (MongoDB Atlas 'al-devstack' + Redis Cache-Aside / Railway)
         ▲
         │ (Mongoose ODM / $facet Aggregations / ioredis / p-queue AI Gateway)
[ Backend API Server ] (NestJS 10 / TypeScript / Socket.io / OpenAPI / Railway)
         ▲
         │ (REST API + Isolated WS Rooms + HttpOnly JWT Cookies)
[ Frontend Web App ] (React 19 / Vite 8 / Tailwind v4 / PWA / Vercel)
```

#### Real-Time Telemetry & Cache-Aside Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Client (React 19 PWA)
    participant API as NestJS API (Railway)
    participant Redis as Redis Cache (Railway)
    participant DB as MongoDB Atlas
    participant GHA as Parser (GitHub Actions)

    User->>API: POST /api/auth/login
    API-->>User: Set-Cookie: al_session (HttpOnly JWT)
    User->>API: GET /api/auth/ws-token & Socket.io Handshake
    API-->>User: Join isolated room user:<username>

    User->>API: GET /api/progress/geo-stats
    API->>Redis: GET geo:stats:<username>
    alt Cache HIT (TTL 7d)
        Redis-->>API: Cached GIS JSON
        API-->>User: 200 OK (X-Cache: HIT)
    else Cache MISS
        API->>DB: $facet aggregation across 6 sectors
        DB-->>API: Aggregated stats
        API->>Redis: SETEX geo:stats:<username> (7d)
        API-->>User: 200 OK (X-Cache: MISS)
    end

    Note over GHA,API: Scheduled Cron or Admin INC/TOT Dispatch
    GHA->>DB: Bulk Upsert v9 progress & certificates
    GHA->>API: POST /api/progress/cache-flush (Bearer Token)
    API->>Redis: DEL geo:stats:<username>
    API-->>User: WS Emit "telemetry_updated" -> TanStack Query Invalidate
```

---

### ✨ Key Engineering Capabilities

* **Interactive GIS Progress Matrix**: Maps freeCodeCamp v9 curriculum tracks across 6 continents + the unlockable *Full-Stack Secret Island* driven by a single source of truth (`GEO_MAPPING`), trophy milestones, keyboard navigation (`aria-live`), and toggleable `strictLessonProgress` math.
* **Persistent Redis Cache-Aside & Graceful Fallback (`RedisCacheService`)**:
  * **GIS Aggregation Cache (`TTL: 7 days`)**: Eliminates redundant MongoDB Atlas `$facet` aggregations, aligned with weekly cron cycles and instant webhook/reset invalidation.
  * **Zero-Atlas Sandbox Persistence (`demo:snapshot:*`, no TTL)**: Persists admin-learned demo snapshots across container restarts and serverless sleep cycles.
  * **Distributed Rate Limiting (`quota:ai:*`, `TTL: 24h`)**: Tracks daily AI Interviewer quotas across IP/user namespaces and automatically degrades to an in-memory `Map` (`FALLBACK` mode) if Redis is unreachable.
* **Multi-User RBAC, Admin Core & FinOps Governance**:
  * **3 Role Tiers**: `ADMIN`, `USER`, and `DEMO_USER` (`recruiter-tech-lead`).
  * **Atomic FIFO Slot Eviction**: Standard `USER` accounts are capped at **10 active slots** via transactional MongoDB FIFO rotation (`AuthService`) to preserve `$0` Atlas tier limits.
  * **Admin Control Panel**: Live FinOps cluster & Redis status metrics, 7-day activity sparklines per user, `INC` / `TOT` parser mode toggle for manual GitHub Actions dispatches, and cascade user deletion.
* **Isolated Dual-Mode AI Gateway (`Ollama` + `OpenRouter Free`)**:
  * **Strict AI Sandboxing**: AI agents operate strictly as isolated microservices/adapters with zero access to source code modification—handling only JSON selector configs, MongoDB metadata enrichment, and interactive interviews.
  * **Hardware & Quota Protection**: All LLM calls pass through a serialized `p-queue` (`concurrency: 1`) with `keep_alive: 0` & `num_ctx: 2048` locally (3 GB VRAM safety) and `OpenRouter Free` in production (zero RAM overhead on Railway).
  * **AI Tech Interviewer & Task Enricher**: Bilingual (`EN` / `RU`) adaptive mock interviewer grounded in 31-day completed tasks (`1–10` grading + typewriter streaming), plus background skill-tag & difficulty enrichment.
  * **Self-Healing Scraper (`parser/selectors.json`)**: Automatically detects DOM layout shifts on freeCodeCamp, repairs CSS selectors via LLM, persists them, and retries extraction without human intervention.
* **Real-Time WebSockets, PWA & Zero-Cost Observability**:
  * User-isolated Socket.io rooms (`user:<username>`, `admins`) authenticated via `/api/auth/ws-token` tickets, offline-ready `vite-plugin-pwa`, and strict security headers (`CSP`, `COOP`, `X-Frame-Options`, `X-Content-Type-Options`).
  * **End-to-End Platform Observability ($0)**: Unified telemetry across **Railway Observability & RailQL** (structured NestJS/WebSocket logs, RAM/CPU metrics, `5xx` tracking, and HTTP `p95` latency), **Vercel Edge/Rewrite & Build Logs**, and **GitHub Actions Workflow Logs**.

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

* **Zero-Budget Cloud Footprint**: Hosted on Vercel (Frontend), Railway Free Tier (`$5.00/mo` included credits — actual usage `~$0.35–$0.70/mo` covering both NestJS API and single-node Redis), MongoDB Atlas `M0`, and GitHub Actions.
* **API Load Benchmark (`autocannon`, 50 concurrent connections / 10s on `/api/progress/geo-stats`)**:

| Cache State | Backend Execution Path | Median Latency (`p50`) | Throughput | MongoDB Atlas Reads |
| :--- | :--- | :--- | :--- | :--- |
| **`X-Cache: MISS`** | Live `$facet` aggregation across 6 regions | **940 ms** | Baseline (1 req) | Full index scan |
| **`X-Cache: HIT`** | Redis Cache-Aside (`ioredis` on Railway) | **328 ms** *(~2.9x faster)* | **132.2 Req/Sec** *(153 peak)* | **0 queries** |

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

Every push and pull request to `main` runs 3 parallel jobs in `.github/workflows/ci.yml` (**26/26 automated tests** + ESLint + production builds):
* **Backend (`Vitest` — 19 tests)**: `CryptoService` (JWT signing/expiration, PBKDF2, `timingSafeEqual`), `AuthGuard` (RBAC & `DEMO_USER` mutation lockout), `RedisCacheService` (TTL expiration, prefix invalidation, atomic counters, graceful RAM fallback), and `AppService` (tenant isolation, GIS math, progress reset).
* **Parser (`pytest` — 4 tests)**: Certification & timeline HTML parsing, FinOps pagination limits, and AI selector self-healing.
* **Frontend (`Vitest + React Testing Library` — 3 tests)**: `AuthForm` rendering and `DEMO_USER` vs `ADMIN` RBAC locking in `ResetProgressModal` and `AdminModal`.

---

### 🗺️ Roadmap & Future Enhancements

* **OAuth 2.0 Authentication (`Google` & `GitHub`)**: One-click sign-in via free OAuth apps (`$0` FinOps impact, preserving the 10-slot FIFO rotation) with `fccUsername` binding and lightweight pre-flight validation via the public freeCodeCamp JSON API to verify that **My profile**, **My timeline**, and **My certifications** are set to `Public` before queueing Playwright scrapes (while personal fields remain `Private`).
* **Voice Mode in AI Tech Interviewer (`Web Speech API`)**: Client-side speech-to-text answers (`SpeechRecognition`) and text-to-speech question playback (`window.speechSynthesis`) with zero server load or paid audio API overhead.
* **AI NestJS Log Inspector**: Lightweight background analyzer for slow MongoDB Atlas / Railway queries and Redis cache-hit ratios with automated index and TTL optimization tips.

<details>
<summary>✅ <strong>Completed Milestones (Archive)</strong></summary>

<br>

* **Zero-Cost Cloud Architecture & Docker Slimming**: Multi-stage Docker images (`-89%` frontend, `-34%` backend, `-47%` parser) deployed across Vercel, Railway, MongoDB Atlas `M0`, and GitHub Actions.
* **Strict Full-Stack TypeScript & Single Source of Truth**: Migration to NestJS 10, Mongoose, React 19, Vite 8, and Tailwind v4 with unified `GEO_MAPPING` domain constants, DRY UI primitives, and Swagger OpenAPI (`/api-docs`).
* **Persistent Redis Cache-Aside & Rate Limiter**: `ioredis` caching layer (`7d` GIS TTL, persistent `DEMO_USER` snapshots, `24h` AI quotas) with automatic RAM `Graceful Fallback` and ~2.9x faster API responses.
* **Multi-User RBAC, Admin Core & FinOps Governance**: HttpOnly JWT sessions, `ADMIN` / `USER` / `DEMO_USER` isolation, atomic 10-slot FIFO rotation, 7-day activity sparklines, `INC` / `TOT` sync mode toggle, and certificate-preserving sector reset.
* **Real-Time WebSockets & Smooth UX Polish**: User-scoped Socket.io rooms (`user:<username>`) via `/api/auth/ws-token` tickets, TanStack Query invalidation, sticky mobile tables, and smooth CSS fade transitions.
* **Dual-Mode AI Agents (`Ollama` + `OpenRouter Free`)**: Hardware-safe `p-queue` gateway powering the bilingual AI Tech Interviewer, background AI Task Enricher, and Self-Healing Playwright Parser (`parser/selectors.json`).
* **CI Quality Gate, PWA & Security Hardening**: 26/26 automated tests in GitHub Actions, offline `vite-plugin-pwa`, `100/100` Lighthouse Accessibility/SEO, and strict `CSP` / `COOP` / `XFO` headers.

</details>
