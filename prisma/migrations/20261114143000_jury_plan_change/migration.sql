-- Plan change and fixed top-up. Existing deposits stay product purchases.
CREATE TYPE "JuryDepositKind" AS ENUM ('PLAN', 'UPGRADE', 'SCHEDULE', 'TOPUP');

ALTER TABLE "JuryDepositRequest" ADD COLUMN "kind" "JuryDepositKind" NOT NULL DEFAULT 'PLAN';
ALTER TABLE "JuryDepositRequest" ADD COLUMN "targetPassId" TEXT;

ALTER TABLE "JuryAccessPass" ADD COLUMN "planId" VARCHAR(20);

UPDATE "JuryAccessPass" AS p
SET "planId" = d."planId"
FROM "JuryDepositRequest" AS d
WHERE p."depositId" = d.id
  AND p."planId" IS NULL
  AND d."planId" IS NOT NULL;

ALTER TABLE "JuryDepositRequest"
  ADD CONSTRAINT "JuryDepositRequest_targetPassId_fkey"
  FOREIGN KEY ("targetPassId") REFERENCES "JuryAccessPass"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "JuryDepositRequest_targetPassId_idx" ON "JuryDepositRequest"("targetPassId");
