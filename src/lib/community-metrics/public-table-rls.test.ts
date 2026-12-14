import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const TABLES = ['GameScore', 'PostStance', 'PostViewDaily', 'CommentNotifyThrottle'] as const;

test('community tables enable RLS and drop public API grants', () => {
  const sql = readFileSync('prisma/migrations/20261127140000_lock_public_community_tables/migration.sql', 'utf8');
  for (const table of TABLES) {
    assert.match(sql, new RegExp(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`));
    assert.match(sql, new RegExp(`REVOKE ALL ON TABLE "${table}" FROM anon, authenticated`));
  }
  assert.doesNotMatch(sql, /service_role/);
  assert.doesNotMatch(sql, /CREATE POLICY/i);
  assert.doesNotMatch(sql, /JuryService|"User"|"Post"/);
});
