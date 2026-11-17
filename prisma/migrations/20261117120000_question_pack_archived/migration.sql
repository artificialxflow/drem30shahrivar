-- AlterTable
ALTER TABLE "question_packs" ADD COLUMN "archived" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "question_packs_archived_idx" ON "question_packs"("archived");