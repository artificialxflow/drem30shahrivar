-- pgvector (already enabled on production DB — safe to repeat)
CREATE EXTENSION IF NOT EXISTS vector;

-- AlterTable managed_exam_results — live session fields
ALTER TABLE "managed_exam_results" ADD COLUMN IF NOT EXISTS "startedAt" TIMESTAMP(3);
ALTER TABLE "managed_exam_results" ADD COLUMN IF NOT EXISTS "lastHeartbeatAt" TIMESTAMP(3);
ALTER TABLE "managed_exam_results" ADD COLUMN IF NOT EXISTS "currentQuestionIndex" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "managed_exam_results" ADD COLUMN IF NOT EXISTS "answersDraft" JSONB;
ALTER TABLE "managed_exam_results" ALTER COLUMN "status" SET DEFAULT 'in_progress';

-- CreateTable managed_exam_enrollments
CREATE TABLE IF NOT EXISTS "managed_exam_enrollments" (
    "id" TEXT NOT NULL,
    "managedExamId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "packId" VARCHAR(100),
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "managed_exam_enrollments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "managed_exam_enrollments_managedExamId_studentId_key"
  ON "managed_exam_enrollments"("managedExamId", "studentId");
CREATE INDEX IF NOT EXISTS "managed_exam_enrollments_studentId_idx"
  ON "managed_exam_enrollments"("studentId");

ALTER TABLE "managed_exam_enrollments" DROP CONSTRAINT IF EXISTS "managed_exam_enrollments_managedExamId_fkey";
ALTER TABLE "managed_exam_enrollments" ADD CONSTRAINT "managed_exam_enrollments_managedExamId_fkey"
  FOREIGN KEY ("managedExamId") REFERENCES "managed_exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "managed_exam_enrollments" DROP CONSTRAINT IF EXISTS "managed_exam_enrollments_studentId_fkey";
ALTER TABLE "managed_exam_enrollments" ADD CONSTRAINT "managed_exam_enrollments_studentId_fkey"
  FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable app_settings
CREATE TABLE IF NOT EXISTS "app_settings" (
    "id" TEXT NOT NULL,
    "key" VARCHAR(100) NOT NULL,
    "valueEncrypted" TEXT NOT NULL,
    "updatedById" VARCHAR(100),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "app_settings_key_key" ON "app_settings"("key");

-- CreateTable faq_entries
CREATE TABLE IF NOT EXISTS "faq_entries" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "scope" VARCHAR(50) NOT NULL DEFAULT 'public',
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "faq_entries_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "faq_entries_published_scope_idx" ON "faq_entries"("published", "scope");

-- CreateTable rag_chunks
CREATE TABLE IF NOT EXISTS "rag_chunks" (
    "id" TEXT NOT NULL,
    "sourceType" VARCHAR(50) NOT NULL,
    "sourceId" VARCHAR(100),
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "faqEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "rag_chunks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "rag_chunks_sourceType_sourceId_idx" ON "rag_chunks"("sourceType", "sourceId");
CREATE INDEX IF NOT EXISTS "rag_chunks_faqEntryId_idx" ON "rag_chunks"("faqEntryId");

ALTER TABLE "rag_chunks" DROP CONSTRAINT IF EXISTS "rag_chunks_faqEntryId_fkey";
ALTER TABLE "rag_chunks" ADD CONSTRAINT "rag_chunks_faqEntryId_fkey"
  FOREIGN KEY ("faqEntryId") REFERENCES "faq_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "rag_chunks" ADD COLUMN IF NOT EXISTS "embedding" vector(1536);

-- CreateTable ai_usage_logs
CREATE TABLE IF NOT EXISTS "ai_usage_logs" (
    "id" TEXT NOT NULL,
    "userId" VARCHAR(100) NOT NULL,
    "endpoint" VARCHAR(100) NOT NULL,
    "provider" VARCHAR(20) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_usage_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ai_usage_logs_userId_createdAt_idx" ON "ai_usage_logs"("userId", "createdAt");
