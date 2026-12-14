-- Domain persona selection. Empty values keep the existing five-member review.
ALTER TABLE "JuryTenant" ADD COLUMN "domainPersonaId" VARCHAR(40);
ALTER TABLE "JuryServiceConnection" ADD COLUMN "domainPersonaMode" VARCHAR(20) NOT NULL DEFAULT 'INHERIT';
ALTER TABLE "JuryServiceConnection" ADD COLUMN "domainPersonaId" VARCHAR(40);
ALTER TABLE "JuryReviewRequest" ADD COLUMN "domainPersonaId" VARCHAR(40);
