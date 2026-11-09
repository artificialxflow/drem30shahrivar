ALTER TABLE "student_study_plans" ADD COLUMN IF NOT EXISTS "advisorUserId" TEXT;
CREATE INDEX IF NOT EXISTS "student_study_plans_advisorUserId_idx" ON "student_study_plans"("advisorUserId");
ALTER TABLE "student_study_plans" DROP CONSTRAINT IF EXISTS "student_study_plans_advisorUserId_fkey";
ALTER TABLE "student_study_plans" ADD CONSTRAINT "student_study_plans_advisorUserId_fkey" FOREIGN KEY ("advisorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
