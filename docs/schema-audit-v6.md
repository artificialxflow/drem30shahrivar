# Schema audit v6

Migration: `20261107000000_v6_emami_parity` (پس از deploy).

## مدل → UI / API (جدید / گسترش)

| Model | Admin | API |
|-------|-------|-----|
| User (+major, gradeKey, userKind) | users, filters exam/leaderboard | auth, admin users |
| QuestionPack (+major, counts, answerKeyJson) | `/admin/packs` grouped | `GET/POST /api/admin/packs` |
| ManagedExam (+exam flags) | `/admin/exams` | `POST /api/admin/exams` |
| ManagedExamPack | exam detail / create | nested in exam POST |
| ManagedExamResult (+bookletIndex) | monitoring | student progress |
| StudentStudyPlan | `/admin/schedules` | `/api/admin/schedules` |
| StudentAssignment | badge status | plans API |
| StudyBook / StudyBookItem | `/admin/books` | `/api/admin/books` |
| AttendanceRecord (+check in/out) | `/admin/attendance` | attendance API |
| ServiceCatalogItem / Ledger / Installment | `/admin/accounting` | accounting API |

مدل‌های v4 بدون حذف: [`schema-audit-v4.md`](schema-audit-v4.md).

## Migration

`npx prisma migrate deploy`
