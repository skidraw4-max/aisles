ALTER TABLE "JuryAccessPass" ALTER COLUMN "endsAt" DROP NOT NULL;
ALTER TABLE "JuryDepositRequest" ALTER COLUMN "passEndsAt" DROP NOT NULL;

UPDATE "JuryAccessPass"
SET status = 'ACTIVE', "updatedAt" = CURRENT_TIMESTAMP
WHERE status = 'EXPIRED' AND "reviewQuota" > "reviewUsed";
