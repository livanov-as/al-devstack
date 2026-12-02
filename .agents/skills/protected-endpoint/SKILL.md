---
name: protected-endpoint
description: Step-by-step protocol for adding a new RBAC-protected NestJS endpoint with strict tenant isolation and DEMO_USER RAM sandbox protection.
---

# Skill: Adding a Protected Backend Endpoint

Follow this exact checklist whenever creating a new HTTP route in `backend/src/`:

## 1. Guard & Role Enforcement
- Apply `@UseGuards(AuthGuard)` on the controller or route handler.
- Extract the authenticated identity via `@Req() req: Request` (`req.user.username` and `req.user.role`).
- Never accept `username` from query params or request body for user-scoped queries.
- If the endpoint mutates cluster state or triggers external processes (e.g., GitHub Actions dispatch), explicitly verify `req.user.role === UserRole.ADMIN` and throw `ForbiddenException` otherwise.

## 2. Sandbox Isolation (`DEMO_USER`)
- Check `if (req.user.role === UserRole.DEMO_USER)` before touching Mongoose models.
- For `GET` routes: return deterministic in-memory data from `DemoTelemetryService` (`backend/src/demo/demo-telemetry.service.ts`) with zero MongoDB queries.
- For mutating routes (`POST` / `PUT` / `PATCH` / `DELETE`): `AuthGuard` blocks `DEMO_USER` by default with `403 Forbidden`. If a sandbox-safe mutation is intentionally allowed (like `ai/interview`), whitelist the path in `AuthGuard` and serve RAM-only responses without writing to MongoDB.

## 3. ESM Import & Validation Rules
- Append `.js` to all relative TypeScript imports (`import { FooService } from './foo.service.js'`).
- Validate and sanitize user inputs before querying MongoDB or calling external APIs.

## 4. Verification
- Add or update unit tests in `backend/src/app.service.spec.ts` covering:
  1. `401 Unauthorized` without session cookie.
  2. `DEMO_USER` isolation (no MongoDB write / RAM response).
  3. Standard `USER` or `ADMIN` happy path.
- Run `cd backend && npm run lint && npm test && npm run build`.
