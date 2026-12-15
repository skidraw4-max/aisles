import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  JURY_OG_IMAGE_PATH,
  isJuryPublicPath,
  juryHostOpenGraphMetadata,
  requestHostname,
} from './jury-open-graph';

test('requestHostname prefers x-forwarded-host', () => {
  assert.equal(requestHostname('internal', 'jury.aisleshub.com, proxy'), 'jury.aisleshub.com');
  assert.equal(requestHostname('Jury.AislesHub.com:443', null), 'jury.aisleshub.com');
});

test('public paths cover landing, auth, and legal only', () => {
  assert.equal(isJuryPublicPath('/'), true);
  assert.equal(isJuryPublicPath('/jury'), true);
  assert.equal(isJuryPublicPath('/login'), true);
  assert.equal(isJuryPublicPath('/jury/login'), true);
  assert.equal(isJuryPublicPath('/legal/privacy'), true);
  assert.equal(isJuryPublicPath('/reviews'), false);
  assert.equal(isJuryPublicPath('/jury/reviews'), false);
});

test('jury host open graph points at the jury og asset', () => {
  const meta = juryHostOpenGraphMetadata('jury.aisleshub.com', '/');
  assert.ok(meta);
  assert.equal(String(meta.metadataBase), 'https://jury.aisleshub.com/');
  const og = meta.openGraph;
  assert.ok(og && !Array.isArray(og));
  assert.equal(og.siteName, 'AIsles Jury');
  assert.equal(og.images?.[0]?.url, JURY_OG_IMAGE_PATH);
  assert.equal(meta.twitter?.images?.[0]?.url, JURY_OG_IMAGE_PATH);
  assert.equal((meta.robots as { index?: boolean }).index, true);
});

test('jury console paths stay noindex while keeping the og asset', () => {
  const meta = juryHostOpenGraphMetadata('jury.aisleshub.com', '/reviews');
  assert.ok(meta);
  assert.equal((meta.robots as { index?: boolean }).index, false);
  assert.equal(meta.openGraph && !Array.isArray(meta.openGraph) ? meta.openGraph.images?.[0]?.url : null, JURY_OG_IMAGE_PATH);
});

test('jury host homepage carries the one-time site verification meta tag', () => {
  const layout = readFileSync('src/app/(jury)/jury/layout.tsx', 'utf8');
  assert.match(layout, /jury-site-verification/);
  assert.match(layout, /a6JwH3viv9oTNx8ncGaAAQRLPHUdiF0aAOUCX0wjosU/);
  assert.match(layout, /if \(!juryOg\) return base/);
  assert.match(layout, /x-pathname/);
});

test('hub host leaves jury og metadata unset', () => {
  assert.equal(juryHostOpenGraphMetadata('www.aisleshub.com'), null);
  assert.equal(juryHostOpenGraphMetadata('aisleshub.com'), null);
});
