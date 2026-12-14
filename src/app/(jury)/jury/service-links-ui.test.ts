import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const view = readFileSync('src/app/(jury)/jury/service-links-view.tsx', 'utf8');
const panel = readFileSync('src/app/(jury)/jury/service-links-panel.tsx', 'utf8');

test('service link forms keep the same fields and actions', () => {
  assert.match(view, /addScreenConnectionAction/);
  assert.match(view, /deleteServiceGroupAction/);
  assert.match(view, /name="serviceId"/);
  assert.match(view, /name="canonicalUrl"/);
  assert.match(view, /name="accessUrl"/);
  assert.match(view, /name="confirmName"/);
  assert.match(view, /name="connectionId"/);
  assert.doesNotMatch(view, /<button(?![^>]*className=\{buttonClass)/);
  assert.doesNotMatch(panel, /styles\.field/);
});
