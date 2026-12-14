-- Service/connection split. Additive. Existing connection ids, credential refs, and review rows stay.
-- One JuryService per existing connection (no merge). Active kind uniqueness is partial so disconnected rows can remain.

CREATE TYPE "JuryConnectionKind" AS ENUM ('GITHUB', 'SCREEN', 'OTHER');

CREATE TABLE IF NOT EXISTS "JuryService" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "canonicalUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JuryService_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "JuryService_tenantId_idx" ON "JuryService"("tenantId");

ALTER TABLE "JuryServiceConnection" ADD COLUMN IF NOT EXISTS "serviceId" TEXT;
ALTER TABLE "JuryServiceConnection" ADD COLUMN IF NOT EXISTS "connectionKind" "JuryConnectionKind" NOT NULL DEFAULT 'OTHER';
ALTER TABLE "JuryServiceConnection" ADD COLUMN IF NOT EXISTS "accessUrl" TEXT;

INSERT INTO "JuryService" ("id", "tenantId", "displayName", "canonicalUrl", "createdAt", "updatedAt")
SELECT c."id", c."tenantId", c."displayName", NULL, c."createdAt", c."updatedAt"
FROM "JuryServiceConnection" c
WHERE NOT EXISTS (SELECT 1 FROM "JuryService" s WHERE s."id" = c."id");

UPDATE "JuryServiceConnection" c
SET
  "serviceId" = c."id",
  "connectionKind" = CASE
    WHEN c."serviceKey" LIKE 'github-%' THEN 'GITHUB'::"JuryConnectionKind"
    WHEN c."accessMethod" = 'READ_ONLY_ACCOUNT' THEN 'SCREEN'::"JuryConnectionKind"
    ELSE 'OTHER'::"JuryConnectionKind"
  END
WHERE c."serviceId" IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'JuryService_tenantId_fkey') THEN
    ALTER TABLE "JuryService"
      ADD CONSTRAINT "JuryService_tenantId_fkey"
      FOREIGN KEY ("tenantId") REFERENCES "JuryTenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'JuryServiceConnection_serviceId_fkey') THEN
    ALTER TABLE "JuryServiceConnection"
      ADD CONSTRAINT "JuryServiceConnection_serviceId_fkey"
      FOREIGN KEY ("serviceId") REFERENCES "JuryService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "JuryServiceConnection_serviceId_idx" ON "JuryServiceConnection"("serviceId");
CREATE INDEX IF NOT EXISTS "JuryServiceConnection_tenantId_serviceId_idx" ON "JuryServiceConnection"("tenantId", "serviceId");

CREATE UNIQUE INDEX IF NOT EXISTS "JuryServiceConnection_active_kind_key"
  ON "JuryServiceConnection" ("serviceId", "connectionKind")
  WHERE "serviceId" IS NOT NULL AND "status" <> 'DISCONNECTED';
