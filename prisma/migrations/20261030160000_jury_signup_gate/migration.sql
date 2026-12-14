-- Jury signup approval. Existing accounts are grandfathered APPROVED.
CREATE TYPE "JurySignupStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "JurySignupGate" (
    "userId" TEXT NOT NULL,
    "status" "JurySignupStatus" NOT NULL,
    "rejectionReason" VARCHAR(500),
    "notifiedAt" TIMESTAMP(3),
    "decidedAt" TIMESTAMP(3),
    "decidedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JurySignupGate_pkey" PRIMARY KEY ("userId")
);

CREATE INDEX "JurySignupGate_status_idx" ON "JurySignupGate"("status");

ALTER TABLE "JurySignupGate"
ADD CONSTRAINT "JurySignupGate_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "JurySignupGate" ("userId", "status", "createdAt", "updatedAt")
SELECT "id", 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "User"
ON CONFLICT ("userId") DO NOTHING;

ALTER TABLE "JurySignupGate" ENABLE ROW LEVEL SECURITY;
