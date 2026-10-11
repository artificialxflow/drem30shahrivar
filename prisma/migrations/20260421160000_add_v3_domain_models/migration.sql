-- CreateTable
CREATE TABLE "managed_exam_results" (
    "id" TEXT NOT NULL,
    "managedExamId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "score" DOUBLE PRECISION,
    "answers" JSONB,
    "status" VARCHAR(20) NOT NULL DEFAULT 'completed',
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "managed_exam_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quick_messages" (
    "id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quick_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_packs" (
    "id" TEXT NOT NULL,
    "grade" VARCHAR(50) NOT NULL,
    "lesson" VARCHAR(100) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "packages" INTEGER NOT NULL DEFAULT 0,
    "booklets" INTEGER NOT NULL DEFAULT 1,
    "coefficient" INTEGER NOT NULL DEFAULT 1,
    "missingCount" INTEGER NOT NULL DEFAULT 0,
    "fileName" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "question_packs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_records" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "classId" TEXT,
    "sessionTitle" VARCHAR(255),
    "sessionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" VARCHAR(20) NOT NULL DEFAULT 'present',
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "managed_exam_results_studentId_idx" ON "managed_exam_results"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "managed_exam_results_managedExamId_studentId_key" ON "managed_exam_results"("managedExamId", "studentId");

-- CreateIndex
CREATE INDEX "question_packs_grade_lesson_idx" ON "question_packs"("grade", "lesson");

-- CreateIndex
CREATE INDEX "attendance_records_studentId_sessionDate_idx" ON "attendance_records"("studentId", "sessionDate");

-- AddForeignKey
ALTER TABLE "managed_exam_results" ADD CONSTRAINT "managed_exam_results_managedExamId_fkey" FOREIGN KEY ("managedExamId") REFERENCES "managed_exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "managed_exam_results" ADD CONSTRAINT "managed_exam_results_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
