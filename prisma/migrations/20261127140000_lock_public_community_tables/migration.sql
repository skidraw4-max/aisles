-- Community tables stay server-only. Prisma connects as postgres, which bypasses RLS.
-- No policy means anon and authenticated cannot see or change rows.

ALTER TABLE "GameScore" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PostStance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PostViewDaily" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CommentNotifyThrottle" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "GameScore" FROM anon, authenticated;
REVOKE ALL ON TABLE "PostStance" FROM anon, authenticated;
REVOKE ALL ON TABLE "PostViewDaily" FROM anon, authenticated;
REVOKE ALL ON TABLE "CommentNotifyThrottle" FROM anon, authenticated;
