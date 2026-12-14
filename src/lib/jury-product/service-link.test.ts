import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  activeKindTaken,
  backfillServiceLinks,
  connectionForKind,
  connectionKindFor,
  connectionStatusLines,
  groupByService,
  screenAccessUrl,
  serviceDeletePending,
} from './service-link';

test('connection kind follows github key, then read-only account', () => {
  assert.equal(connectionKindFor({ serviceKey: 'github-99', accessMethod: 'OAUTH' }), 'GITHUB');
  assert.equal(connectionKindFor({ serviceKey: 'github-99', accessMethod: 'READ_ONLY_ACCOUNT' }), 'GITHUB');
  assert.equal(connectionKindFor({ serviceKey: 'shop', accessMethod: 'READ_ONLY_ACCOUNT' }), 'SCREEN');
  assert.equal(connectionKindFor({ serviceKey: 'shop', accessMethod: 'GA4_VIEWER' }), 'OTHER');
});

test('backfill keeps connection ids and does not merge rows', () => {
  const plan = backfillServiceLinks([
    { id: 'c1', tenantId: 't', displayName: 'skidraw4-max', serviceKey: 'github-9', accessMethod: 'OAUTH' },
    { id: 'c2', tenantId: 't', displayName: 'skidraw4-max', serviceKey: 'shop', accessMethod: 'READ_ONLY_ACCOUNT' },
  ]);
  assert.deepEqual(plan.map((row) => row.connectionId), ['c1', 'c2']);
  assert.deepEqual(plan.map((row) => row.serviceId), ['c1', 'c2']);
  assert.deepEqual(plan.map((row) => row.connectionKind), ['GITHUB', 'SCREEN']);
  assert.equal(new Set(plan.map((row) => row.service.id)).size, 2);
});

test('one active kind per service, disconnected rows do not block', () => {
  const rows = [
    { serviceId: 's1', serviceKey: 'github-1', accessMethod: 'OAUTH', status: 'CONNECTED' },
    { serviceId: 's1', serviceKey: 'screen-old', accessMethod: 'READ_ONLY_ACCOUNT', status: 'DISCONNECTED' },
  ];
  assert.equal(activeKindTaken(rows, 's1', 'GITHUB'), true);
  assert.equal(activeKindTaken(rows, 's1', 'SCREEN'), false);
});

test('screen url keeps origin and path and drops secrets', () => {
  const parsed = screenAccessUrl('https://shop.example.com/app/');
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.url, 'https://shop.example.com/app');
  assert.equal(screenAccessUrl('https://user:pw@shop.example.com').ok, false);
  assert.equal(screenAccessUrl('https://shop.example.com/app?token=secret').ok, false);
  assert.equal(screenAccessUrl('javascript:alert(1)').ok, false);
});

test('review selection and list grouping stay on the matching connection', () => {
  const rows = [
    { connectionId: 'g', serviceId: 's', serviceKey: 'github-1', accessMethod: 'OAUTH', status: 'CONNECTED', connectionKind: 'GITHUB' },
    { connectionId: 'scr', serviceId: 's', serviceKey: 'screen-1', accessMethod: 'READ_ONLY_ACCOUNT', status: 'CONNECTED', connectionKind: 'SCREEN' },
    { connectionId: 'other', serviceId: 's2', serviceKey: 'file', accessMethod: 'FILE_UPLOAD', status: 'CONNECTED', connectionKind: 'OTHER' },
  ];
  assert.equal(connectionForKind(rows, 'GITHUB')?.connectionId, 'g');
  assert.equal(connectionForKind(rows, 'SCREEN')?.connectionId, 'scr');
  assert.deepEqual(groupByService(rows).map((group) => group.rows.map((row) => row.connectionId)), [['g', 'scr'], ['other']]);
  assert.deepEqual(connectionStatusLines(rows.slice(0, 2)), [
    { label: 'GitHub 저장소 연결', state: '연결됨' },
    { label: '화면 접근 연결', state: '연결됨' },
  ]);
  assert.deepEqual(serviceDeletePending([{ id: 'g', status: 'CONNECTED' }, { id: 'old', status: 'DISCONNECTED' }]).map((row) => row.id), ['g']);
});

test('migration backfill does not rewrite credential refs and unique-indexes active kinds', () => {
  const sql = readFileSync('prisma/migrations/20261110170000_jury_service_link/migration.sql', 'utf8');
  assert.match(sql, /INSERT INTO "JuryService"/);
  assert.match(sql, /WHERE c\."serviceId" IS NULL/);
  assert.match(sql, /WHEN c\."serviceKey" LIKE 'github-%' THEN 'GITHUB'/);
  assert.match(sql, /WHEN c\."accessMethod" = 'READ_ONLY_ACCOUNT' THEN 'SCREEN'/);
  assert.match(sql, /"serviceId", "connectionKind"/);
  assert.match(sql, /"status" <> 'DISCONNECTED'/);
  assert.doesNotMatch(sql, /credentialRef/);
  assert.doesNotMatch(sql, /UPDATE "JuryEvidence"|UPDATE "JuryReviewRequest"/);
});

test('create paths keep github and screen on separate connections', () => {
  const github = readFileSync('src/lib/jury-product/services/github/store.ts', 'utf8');
  const screen = readFileSync('src/lib/jury-product/service-link-store.ts', 'utf8');
  const page = readFileSync('src/app/(jury)/jury/services/[connectionId]/page.tsx', 'utf8');
  assert.match(github, /connectionKind: 'GITHUB'/);
  assert.match(github, /juryService\.create/);
  assert.match(screen, /connectionKind: 'SCREEN'/);
  assert.match(screen, /accessMethod: 'READ_ONLY_ACCOUNT'/);
  assert.match(screen, /screen-\$\{id\}/);
  assert.match(screen, /deleteOne/);
  assert.match(screen, /githubUninstallNeeded/);
  assert.doesNotMatch(screen, /deleteInstallation|octokit/);
  assert.match(page, /screenTarget\.id/);
  assert.match(page, /startGithubRepositoryReview|GithubRefreshStatus/);
});
