# Schema audit v4

آخرین به‌روزرسانی: migration `20260421190000_v4_ai_rag_exams`.

## مدل → UI / API

| Model | Admin | Student | Parent | API |
|-------|-------|---------|--------|-----|
| User | `/admin/users` | dashboard | dashboard | auth, users |
| ManagedExam | `/admin/exams` | `/student/exams` | — | admin/student exams |
| ManagedExamEnrollment | exams form | filter list | — | POST exams + student GET |
| ManagedExamResult | monitoring, results | submit/progress | — | progress heartbeat |
| AppSetting | `/admin/settings/ai` | — | — | `/api/admin/settings/ai` |
| FaqEntry | `/admin/faq` | — | — | `/api/admin/faq` |
| RagChunk | (via FAQ/pack) | advise/analyze RAG | analyze RAG | `lib/ai/rag/*` |
| AiUsageLog | — | — | — | rate-limited AI routes |
| TopicProgress | `/admin/progress` | progress, advise | parent analyze | progress APIs |
| QuestionPack | `/admin/packs` | — | — | ingest on POST pack |

## شکاف‌های بسته‌شده در v4

- تنظیمات AI در DB + UI
- RAG pgvector + FAQ + pack ingest
- Student `/api/ai/advise`
- Admin `/api/ai/chat`
- Exam enrollment + live progress

## شکاف‌های باقی (فاز بعد)

- Copilot با read-only SQL + audit
- Transcript کلاس → RAG
- HNSW index دستی پس از scale
- Dashboard ادمین — verify mock exam progress cards

## Migration

`npx prisma migrate deploy` — شامل extension vector (IF NOT EXISTS).
