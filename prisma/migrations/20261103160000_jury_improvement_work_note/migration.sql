-- User-written improvement notes. Nullable, unused by review judgment.
ALTER TABLE "JuryImprovementTask" ADD COLUMN "userPriority" TEXT;
ALTER TABLE "JuryImprovementTask" ADD COLUMN "userChangeNote" TEXT;
ALTER TABLE "JuryImprovementTask" ADD COLUMN "userCompletedOn" TIMESTAMP(3);
ALTER TABLE "JuryImprovementTask" ADD COLUMN "userReferenceUrl" TEXT;
ALTER TABLE "JuryImprovementTask" ADD COLUMN "userMemo" TEXT;
