-- Jury operator console. Does not change JurySignupGate rows.
CREATE TYPE "JuryOperatorRole" AS ENUM ('SUPER_ADMIN');
CREATE TYPE "JuryDepositStatus" AS ENUM ('REQUESTED', 'CONFIRMED', 'MISMATCH', 'CANCELLED');
CREATE TYPE "JuryPassStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');

CREATE TABLE "JuryOperator" (
    "userId" TEXT NOT NULL,
    "role" "JuryOperatorRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "JuryOperator_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "JuryDepositRequest" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "amountKrw" INTEGER NOT NULL,
    "orgCode" VARCHAR(40) NOT NULL,
    "depositorName" VARCHAR(80) NOT NULL,
    "reviewQuota" INTEGER NOT NULL,
    "passStartsAt" TIMESTAMP(3) NOT NULL,
    "passEndsAt" TIMESTAMP(3) NOT NULL,
    "status" "JuryDepositStatus" NOT NULL DEFAULT 'REQUESTED',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "decidedByUserId" TEXT,
    CONSTRAINT "JuryDepositRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "JuryAccessPass" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "status" "JuryPassStatus" NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "reviewQuota" INTEGER NOT NULL,
    "reviewUsed" INTEGER NOT NULL DEFAULT 0,
    "depositId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "JuryAccessPass_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "JuryTenantAllowance" (
    "tenantId" TEXT NOT NULL,
    "freeReviewQuota" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "JuryTenantAllowance_pkey" PRIMARY KEY ("tenantId")
);

CREATE TABLE "JuryAdminAudit" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "action" VARCHAR(40) NOT NULL,
    "targetUserId" TEXT,
    "targetTenantId" TEXT,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "JuryAdminAudit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "JuryDepositRequest_tenantId_idx" ON "JuryDepositRequest"("tenantId");
CREATE INDEX "JuryDepositRequest_status_idx" ON "JuryDepositRequest"("status");
CREATE UNIQUE INDEX "JuryAccessPass_depositId_key" ON "JuryAccessPass"("depositId");
CREATE INDEX "JuryAccessPass_tenantId_status_idx" ON "JuryAccessPass"("tenantId", "status");
CREATE INDEX "JuryAdminAudit_createdAt_idx" ON "JuryAdminAudit"("createdAt");
CREATE INDEX "JuryAdminAudit_actorUserId_idx" ON "JuryAdminAudit"("actorUserId");

ALTER TABLE "JuryOperator" ADD CONSTRAINT "JuryOperator_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JuryDepositRequest" ADD CONSTRAINT "JuryDepositRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "JuryTenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JuryAccessPass" ADD CONSTRAINT "JuryAccessPass_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "JuryTenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JuryAccessPass" ADD CONSTRAINT "JuryAccessPass_depositId_fkey" FOREIGN KEY ("depositId") REFERENCES "JuryDepositRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "JuryTenantAllowance" ADD CONSTRAINT "JuryTenantAllowance_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "JuryTenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "JuryOperator" ("userId", "role")
SELECT "id", 'SUPER_ADMIN'
FROM "User"
WHERE "id" = '488be3d9-aaf6-45ec-8966-b07315570b13'
ON CONFLICT ("userId") DO NOTHING;

ALTER TABLE "JuryOperator" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "JuryDepositRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "JuryAccessPass" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "JuryTenantAllowance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "JuryAdminAudit" ENABLE ROW LEVEL SECURITY;
