ALTER TABLE "student_study_plans" ADD COLUMN IF NOT EXISTS "examNotes" TEXT;
ALTER TABLE "student_study_plans" ADD COLUMN IF NOT EXISTS "teacherNotes" TEXT;

CREATE TABLE IF NOT EXISTS "student_plan_topics" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "curriculumItemId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_plan_topics_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "student_plan_topics_planId_sortOrder_idx" ON "student_plan_topics"("planId", "sortOrder");

ALTER TABLE "student_plan_topics" DROP CONSTRAINT IF EXISTS "student_plan_topics_planId_fkey";
ALTER TABLE "student_plan_topics" ADD CONSTRAINT "student_plan_topics_planId_fkey" FOREIGN KEY ("planId") REFERENCES "student_study_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
