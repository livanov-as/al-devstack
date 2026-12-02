---
name: pre-push-audit
description: Mandatory pre-push verification checklist covering automated tests, linters, builds, secret leakage prevention, and Docker/CI contract alignment.
---

# Skill: Pre-Push Quality & Security Audit

Run this protocol before committing and pushing changes to `main`:

## 1. Secret & Credential Hygiene
- Run `git status` and `git diff` to ensure `.env`, `backend/.env`, `frontend/.env`, `parser/.env`, MongoDB URIs, JWT secrets, or API keys are NEVER staged.
- Verify `.env.example` files contain placeholder values only.

## 2. Automated Quality Gates (Mirrors `.github/workflows/ci.yml`)
Execute all three service pipelines locally:

```bash
# Backend (ESLint + Vitest 14 tests + NestJS production build)
cd backend && npm run lint && npm test && npm run build

# Frontend (ESLint + Vitest RTL tests + TypeScript & Vite build)
cd frontend && npm run lint && npm test && npm run build

# Parser (Pytest unit suite)
cd parser && pytest -v
```

## 3. Infrastructure & Container Parity
- If `Dockerfile` or dependencies changed in `backend/`, `frontend/`, or `parser/`, verify `docker compose config` passes without warnings and rebuild/push updated images (`andreisl/al-backend`, `andreisl/al-frontend`, `andreisl/al-parser`) to Docker Hub.
- Ensure `docker-compose.yml` (local source build) and `docker-compose.hub.yml` (pre-built Docker Hub images) remain consistent in ports, environment variables, and service names.

## 4. Commit Convention
- Write concise, imperative English commit messages using Conventional Commits (`feat:`, `fix:`, `ci:`, `docs:`, `style:`, `refactor:`, `test:`).
