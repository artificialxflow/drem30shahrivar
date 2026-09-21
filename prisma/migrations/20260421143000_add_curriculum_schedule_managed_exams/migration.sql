-- CreateTable
CREATE TABLE "curriculum_items" (
    "id" TEXT NOT NULL,
    "parentId" TEXT,
    "type" VARCHAR(20) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "gradeKey" VARCHAR(50),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "curriculum_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_events" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "classGroup" VARCHAR(100),
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'scheduled',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "schedule_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "managed_exams" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "audience" VARCHAR(100) NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "questionPdfName" TEXT,
    "answerPdfName" TEXT,
    "answerKey" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'scheduled',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "managed_exams_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX "curriculum_items_type_gradeKey_idx" ON "curriculum_items"("type", "gradeKey");
CREATE INDEX "curriculum_items_parentId_idx" ON "curriculum_items"("parentId");
CREATE INDEX "schedule_events_startAt_endAt_idx" ON "schedule_events"("startAt", "endAt");
CREATE INDEX "schedule_events_createdById_idx" ON "schedule_events"("createdById");
CREATE INDEX "managed_exams_startAt_endAt_idx" ON "managed_exams"("startAt", "endAt");
CREATE INDEX "managed_exams_createdById_idx" ON "managed_exams"("createdById");
