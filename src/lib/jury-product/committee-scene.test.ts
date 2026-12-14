import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { COMMITTEE_SCENES, selectCommitteeScene, type CommitteeSceneSignals } from './committee-scene';

const unknown: CommitteeSceneSignals = {
  opinionDifferenceCount: 0,
  disputedPointCount: 0,
  revisedMemberCount: 0,
  missingEvidenceCount: null,
  partialClaimCount: null,
  unverifiedClaimCount: null,
  problemCount: null,
  uncheckedCount: null,
  scopeMetricCount: null,
  memberCount: null,
  conflictDetected: null,
  partialConfirmation: false,
  status: null,
};

const clean = {
  ...unknown,
  missingEvidenceCount: 0,
  partialClaimCount: 0,
  unverifiedClaimCount: 0,
  problemCount: 0,
  memberCount: 3,
  conflictDetected: false,
};

test('committee scene follows stored discussion signals and ignores the verdict', () => {
  assert.equal(selectCommitteeScene({ ...unknown, revisedMemberCount: 1, opinionDifferenceCount: 2 }), '08');
  assert.equal(selectCommitteeScene({ ...unknown, disputedPointCount: 1 }), '03');
  assert.equal(selectCommitteeScene({ ...unknown, conflictDetected: true }), '03');
  assert.equal(selectCommitteeScene({ ...unknown, missingEvidenceCount: 2 }), '04');
  assert.equal(selectCommitteeScene({ ...unknown, partialClaimCount: 1 }), '04');
  assert.equal(selectCommitteeScene({ ...unknown, unverifiedClaimCount: 1 }), '04');
  assert.equal(selectCommitteeScene({ ...unknown, problemCount: 1 }), '07');
  assert.equal(selectCommitteeScene({ ...unknown, partialConfirmation: true }), '10');
  assert.equal(selectCommitteeScene({ ...unknown, uncheckedCount: 8 }), '05');
  assert.equal(selectCommitteeScene({ ...unknown, scopeMetricCount: 12 }), '05');
  assert.equal(selectCommitteeScene({ ...clean, status: 'COMPLETED' }), '09');
  assert.equal(selectCommitteeScene({ ...clean, status: 'RUNNING' }), '01');
  assert.equal(selectCommitteeScene({ ...unknown, memberCount: 4 }), '06');
  assert.equal(selectCommitteeScene(unknown), '02');
  assert.equal(selectCommitteeScene({ ...clean, status: 'FAILED' }), '02');

  const source = readFileSync('src/lib/jury-product/committee-scene.ts', 'utf8');
  assert.doesNotMatch(source, /ACCEPT|VERIFY|REWORD/);
  assert.equal(COMMITTEE_SCENES.length, 10);
  for (const scene of COMMITTEE_SCENES) {
    assert.equal(existsSync(`public${scene.src}`), true, scene.src);
  }
});
