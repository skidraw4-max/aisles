-- Committee-review allowance. Screen audits do not spend a review.
ALTER TABLE "JuryTenantAllowance" ADD COLUMN "freeReviewUsed" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "JuryDepositRequest" ADD COLUMN "planId" VARCHAR(20);

CREATE TYPE "JuryReviewChargeStatus" AS ENUM ('HELD', 'COMMITTED', 'RELEASED');
CREATE TYPE "JuryReviewChargeSource" AS ENUM ('FREE', 'PASS');

CREATE TABLE "JuryReviewCharge" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "source" "JuryReviewChargeSource" NOT NULL,
    "passId" TEXT,
    "status" "JuryReviewChargeStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "settledAt" TIMESTAMP(3),
    CONSTRAINT "JuryReviewCharge_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JuryReviewCharge_reviewRequestId_key" ON "JuryReviewCharge"("reviewRequestId");
CREATE INDEX "JuryReviewCharge_tenantId_status_idx" ON "JuryReviewCharge"("tenantId", "status");
CREATE UNIQUE INDEX "JuryDepositRequest_one_requested" ON "JuryDepositRequest"("tenantId") WHERE status = 'REQUESTED';

ALTER TABLE "JuryReviewCharge" ADD CONSTRAINT "JuryReviewCharge_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "JuryTenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JuryReviewCharge" ADD CONSTRAINT "JuryReviewCharge_passId_fkey" FOREIGN KEY ("passId") REFERENCES "JuryAccessPass"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "JuryReviewCharge" ENABLE ROW LEVEL SECURITY;
