# Backend & Database Todo

## Phase 0 - Stabilization & Security
- [x] Secure `session-photo` upload endpoint with real JWT auth.
- [x] Validate `classId` existence before saving session uploads.
- [x] Add `HEAD` support to `admin/classes` API for frontend health checks.
- [x] Remove debug ingest/fetch noise from `server.ts`.
- [x] Keep upload type/size checks deterministic on upload endpoints.

## Phase 1 - Contracts & Validation
- [x] Add shared API response helper in `lib/api/response.ts`.
- [x] Add schema validators in `lib/api/validators.ts`.
- [x] Validate admin class creation payload with Zod.
- [x] Validate admin user creation payload with Zod.
- [x] Move OTP rate limiting from memory to DB-driven checks.

## Phase 2 - Domain Completion (Progress/Exams/Analytics)
- [x] Extend Prisma schema with `Exam`, `ExamResult`, `TopicProgress`, `AdminAuditLog`.
- [x] Add migration SQL for new domain tables and indexes.
- [x] Update `admin/stats` API to calculate pass rate from exam results.
- [x] Update `student/progress` API to use `topic_progress` and `exam_results`.
- [x] Update `parent/child/:childId/stats` API to return real exam/upcoming data.

## Phase 3 - Enrollment & Operations
- [x] Add admin class enrollment API (`GET/POST/DELETE`).
- [x] Add parent-child unlink API (`DELETE /api/parent/children/:childId`).
- [x] Add audit log events for role updates.
- [x] Add audit log event for parent-child link by admin.

## Phase 4 - Tests & Observability
- [x] Add readiness health API at `/api/health/ready` with DB check.
- [x] Add minimal structured logger utility in `lib/logger.ts`.
- [ ] Add integration tests for enrollment/exams/progress endpoints (see `todo-v3` فاز ۸).
- [x] Curriculum tree unit test: `npm run test:integration`.
- [ ] Add e2e scenario for parent dashboard with real exam data.

## Phase 5 - Production Hardening
- [x] Add upload retention cleanup script (`scripts/cleanup-uploads.js`).
- [x] Add backend runbook (`docs/backend-runbook.md`) for deploy/rollback/backup.
- [ ] Add distributed Redis-based rate limiting.
- [ ] Add automated backup job wiring and restore verification pipeline.
