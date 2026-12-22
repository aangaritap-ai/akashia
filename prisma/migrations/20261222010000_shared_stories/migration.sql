-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "sharedMessageId" TEXT,
ALTER COLUMN "imageUrl" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Story_sharedMessageId_idx" ON "Story"("sharedMessageId");

-- AddForeignKey
ALTER TABLE "Story" ADD CONSTRAINT "Story_sharedMessageId_fkey" FOREIGN KEY ("sharedMessageId") REFERENCES "MemorialMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

