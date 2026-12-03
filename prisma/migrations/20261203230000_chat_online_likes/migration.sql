-- AlterTable
ALTER TABLE "ChatMessage" ADD COLUMN     "likeNotified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "recipientLiked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "senderLiked" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "onlineAt" TIMESTAMP(3),
ADD COLUMN     "showOnline" BOOLEAN NOT NULL DEFAULT true;

