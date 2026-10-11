-- AlterTable
ALTER TABLE "managed_exams" ADD COLUMN IF NOT EXISTS "showAnswerAfterEnd" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "managed_exams" ADD COLUMN IF NOT EXISTS "preventRetake" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "managed_exams" ADD COLUMN IF NOT EXISTS "includeInAverage" BOOLEAN NOT NULL DEFAULT true;
