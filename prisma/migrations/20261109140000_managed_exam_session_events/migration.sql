-- CreateTable
CREATE TABLE "managed_exam_session_events" (
    "id" TEXT NOT NULL,
    "managedExamId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "kind" VARCHAR(40) NOT NULL,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "managed_exam_session_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "managed_exam_session_events_managedExamId_createdAt_idx" ON "managed_exam_session_events"("managedExamId", "createdAt");

-- CreateIndex
CREATE INDEX "managed_exam_session_events_studentId_idx" ON "managed_exam_session_events"("studentId");

-- AddForeignKey
ALTER TABLE "managed_exam_session_events" ADD CONSTRAINT "managed_exam_session_events_managedExamId_fkey" FOREIGN KEY ("managedExamId") REFERENCES "managed_exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "managed_exam_session_events" ADD CONSTRAINT "managed_exam_session_events_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
