-- v6 emami parity

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "major" VARCHAR(50);
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "gradeKey" VARCHAR(50);
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "userKind" VARCHAR(20) NOT NULL DEFAULT 'student';
CREATE INDEX IF NOT EXISTS "users_major_gradeKey_idx" ON "users"("major", "gradeKey");

ALTER TABLE "curriculum_items" ADD COLUMN IF NOT EXISTS "major" VARCHAR(50);

ALTER TABLE "managed_exams" ADD COLUMN IF NOT EXISTS "countAbsence" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "managed_exams" ADD COLUMN IF NOT EXISTS "multiBooklet" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "managed_exams" ADD COLUMN IF NOT EXISTS "entranceDeadlineMinutes" INTEGER NOT NULL DEFAULT 15;
ALTER TABLE "managed_exams" ADD COLUMN IF NOT EXISTS "extraTimeSeconds" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "managed_exam_results" ADD COLUMN IF NOT EXISTS "currentBookletIndex" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "question_packs" ADD COLUMN IF NOT EXISTS "major" VARCHAR(50) NOT NULL DEFAULT 'تجربی';
ALTER TABLE "question_packs" ADD COLUMN IF NOT EXISTS "questionCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "question_packs" ADD COLUMN IF NOT EXISTS "durationMinutes" INTEGER NOT NULL DEFAULT 15;
ALTER TABLE "question_packs" ADD COLUMN IF NOT EXISTS "answerPdfName" VARCHAR(255);
ALTER TABLE "question_packs" ADD COLUMN IF NOT EXISTS "answerOriginalFileName" VARCHAR(255);
ALTER TABLE "question_packs" ADD COLUMN IF NOT EXISTS "answerKeyJson" JSONB;
DROP INDEX IF EXISTS "question_packs_grade_lesson_idx";
CREATE INDEX IF NOT EXISTS "question_packs_major_grade_lesson_idx" ON "question_packs"("major", "grade", "lesson");

ALTER TABLE "attendance_records" ADD COLUMN IF NOT EXISTS "checkInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "attendance_records" ADD COLUMN IF NOT EXISTS "checkOutAt" TIMESTAMP(3);
ALTER TABLE "attendance_records" ADD COLUMN IF NOT EXISTS "recordType" VARCHAR(30) NOT NULL DEFAULT 'daily';
CREATE INDEX IF NOT EXISTS "attendance_records_sessionDate_recordType_idx" ON "attendance_records"("sessionDate", "recordType");

CREATE TABLE IF NOT EXISTS "managed_exam_packs" (
    "id" TEXT NOT NULL,
    "managedExamId" TEXT NOT NULL,
    "questionPackId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "bookletIndex" INTEGER NOT NULL DEFAULT 1,
    "durationOverrideMinutes" INTEGER,
    CONSTRAINT "managed_exam_packs_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "managed_exam_packs_managedExamId_questionPackId_key" ON "managed_exam_packs"("managedExamId", "questionPackId");
CREATE INDEX IF NOT EXISTS "managed_exam_packs_managedExamId_sortOrder_idx" ON "managed_exam_packs"("managedExamId", "sortOrder");
ALTER TABLE "managed_exam_packs" ADD CONSTRAINT "managed_exam_packs_managedExamId_fkey" FOREIGN KEY ("managedExamId") REFERENCES "managed_exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "managed_exam_packs" ADD CONSTRAINT "managed_exam_packs_questionPackId_fkey" FOREIGN KEY ("questionPackId") REFERENCES "question_packs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "student_study_plans" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "major" VARCHAR(50),
    "gradeKey" VARCHAR(50),
    "startAt" TIMESTAMP(3) NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "student_study_plans_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "student_study_plans_studentId_idx" ON "student_study_plans"("studentId");
CREATE INDEX IF NOT EXISTS "student_study_plans_startAt_dueAt_idx" ON "student_study_plans"("startAt", "dueAt");
ALTER TABLE "student_study_plans" ADD CONSTRAINT "student_study_plans_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "student_assignments" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "dueAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "student_assignments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "student_assignments_planId_status_idx" ON "student_assignments"("planId", "status");
ALTER TABLE "student_assignments" ADD CONSTRAINT "student_assignments_planId_fkey" FOREIGN KEY ("planId") REFERENCES "student_study_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "study_books" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "defaultDurationHours" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "study_books_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "study_book_items" (
    "id" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "durationHours" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isSeparator" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "study_book_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "study_book_items_bookId_sortOrder_idx" ON "study_book_items"("bookId", "sortOrder");
ALTER TABLE "study_book_items" ADD CONSTRAINT "study_book_items_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "study_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "service_catalog_items" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "defaultPrice" INTEGER NOT NULL DEFAULT 0,
    "unit" VARCHAR(20) NOT NULL DEFAULT 'ریال',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "service_catalog_items_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "service_catalog_items_code_key" ON "service_catalog_items"("code");

CREATE TABLE IF NOT EXISTS "person_ledger_entries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "serviceId" TEXT,
    "amount" INTEGER NOT NULL,
    "note" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "person_ledger_entries_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "person_ledger_entries_userId_occurredAt_idx" ON "person_ledger_entries"("userId", "occurredAt");
ALTER TABLE "person_ledger_entries" ADD CONSTRAINT "person_ledger_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "person_ledger_entries" ADD CONSTRAINT "person_ledger_entries_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "service_catalog_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "installment_plans" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "installment_plans_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "installment_plans_userId_idx" ON "installment_plans"("userId");
ALTER TABLE "installment_plans" ADD CONSTRAINT "installment_plans_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "installment_payments" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "amount" INTEGER NOT NULL,
    "paidAt" TIMESTAMP(3),
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "installment_payments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "installment_payments_planId_dueAt_idx" ON "installment_payments"("planId", "dueAt");
ALTER TABLE "installment_payments" ADD CONSTRAINT "installment_payments_planId_fkey" FOREIGN KEY ("planId") REFERENCES "installment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
