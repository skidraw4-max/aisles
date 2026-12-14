import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { accountDialogMayClose } from './account-connect-dialog-state';

const view = readFileSync('src/app/(jury)/jury/service-links-view.tsx', 'utf8');
const panel = readFileSync('src/app/(jury)/jury/service-links-panel.tsx', 'utf8');
const dialog = readFileSync('src/app/(jury)/jury/account-connect-dialog.tsx', 'utf8');
const form = readFileSync('src/app/(jury)/jury/ReadOnlyAccountCredentialForm.tsx', 'utf8');
const page = readFileSync('src/app/(jury)/jury/services/[connectionId]/page.tsx', 'utf8');

test('observation keeps the account dialog open', () => {
  assert.equal(accountDialogMayClose(true), false);
  assert.equal(accountDialogMayClose(false), true);
});

test('account registration opens the existing stepper in a dialog', () => {
  assert.match(view, /accountForm \?/);
  assert.match(view, /<AccountConnectDialog/);
  assert.match(panel, /accountForm=\{accountForm\}/);
  assert.match(panel, /ReadonlyAccountSection/);
  assert.match(panel, /connectionId=\{screen\.id\}/);
  assert.match(panel, /accessMethod=\{screen\.accessMethod\}/);
  assert.match(dialog, /읽기 전용 계정 연결/);
  assert.match(dialog, /showModal/);
  assert.match(dialog, /onCancel/);
  assert.match(dialog, /accountDialogMayClose\(locked\)/);
  assert.match(dialog, /preventDefault/);
  assert.match(form, /useAccountDialogLock\(observationPending\)/);
  assert.match(page, /<ReadonlyAccountSection tenantId=\{actor\.tenantId\} connectionId=\{connectionId\} accessMethod=\{accessMethod\} view="form" anchors \/>/);
});
