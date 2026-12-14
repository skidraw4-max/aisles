import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import postcss from 'postcss';

const FILES = [
  'src/app/(jury)/jury/jury.module.css',
  'src/app/(jury)/jury/admin/admin.module.css',
  'src/app/(jury)/jury/legal/legal.module.css',
  'src/components/jury/jury-entry.module.css',
  'src/components/jury/jury-legal-footer.module.css',
  'src/components/jury/invitation.module.css',
];
const OLD = /#6258e8|#5146d6|#efeaff|#e6ebf5|#eef2f8|#d5deea/gi;

test('old violet and blue-gray literals are gone except the running status color', () => {
  const found: string[] = [];
  for (const file of FILES) {
    readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
      if (/--jury-st-running:\s*#6258E8/i.test(line)) return;
      if (OLD.test(line)) found.push(`${file}:${index + 1}`);
      OLD.lastIndex = 0;
    });
  }
  assert.deepEqual(found, []);
});

test('the login button uses the action teal, and the running status color stays', () => {
  const entry = readFileSync('src/components/jury/jury-entry.module.css', 'utf8');
  assert.match(entry, /\.loginPrimary\s*\{[^}]*background:\s*#0C4F56/);
  assert.match(entry, /\.loginPrimary:hover\s*\{[^}]*background:\s*#08383E/);
  const jury = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  assert.match(jury, /--jury-st-running:\s*#6258E8/);
  for (const token of ['pass', 'partial', 'fail']) assert.match(jury, new RegExp(`--jury-st-${token}:`));
});

test('dashboard panel and empty state have one rule each', () => {
  const root = postcss.parse(readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8'));
  for (const selector of ['.dashboardFrame .panel', '.dashboardFrame .emptyState']) {
    let count = 0;
    root.walkRules((rule) => {
      const parent = rule.parent;
      if (parent && parent.type === 'atrule') return;
      if (rule.selectors.map((s) => s.trim().replace(/\s+/g, ' ')).includes(selector)) count += 1;
    });
    assert.equal(count, 1, selector);
  }
});

test('first-run path colors come from variables', () => {
  const entry = readFileSync('src/components/jury/jury-entry.module.css', 'utf8');
  const root = postcss.parse(entry);
  for (const selector of ['.path li', ".path li[aria-current='step']", '.manualLink']) {
    let found = false;
    root.walkRules((rule) => {
      if (!rule.selectors.includes(selector)) return;
      found = true;
      rule.walkDecls((decl) => {
        if (/^(color|border-top)$/.test(decl.prop)) assert.doesNotMatch(decl.value, /#[0-9a-fA-F]{3,8}\b/, `${selector} ${decl.prop}`);
      });
    });
    assert.ok(found, selector);
  }
  assert.match(entry, /--entry-line:\s*#E3D5C4/);
  assert.match(entry, /--entry-muted:\s*#5C5348/);
  assert.match(entry, /--entry-ink:\s*#142033/);
  assert.match(entry, /--entry-action:\s*#0C4F56/);
});
