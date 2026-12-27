'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadCtx() {
  const root = path.join(__dirname, '..');
  const ctx = {
    window: { Momento: {} },
    document: { documentElement: { lang: 'en' }, body: { classList: { toggle() {}, add() {}, remove() {} } } },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    console, Date, Math, Intl, URL, Set, Map, Number, String, Array, Object, Boolean, RegExp, JSON
  };
  ctx.window.document = ctx.document;
  ctx.globalThis = ctx;
  const load = rel => vm.runInNewContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
  load('assets/js/translations.js');
  load('assets/js/storage.js');
  load('assets/js/backup.js');
  return ctx.window.Momento;
}

const M = loadCtx();

// 1. Legacy v1 migration (`custom-photo-calendar`, `notes`, `fit`, `zoom`)
const legacyV1 = JSON.stringify({
  format: 'custom-photo-calendar',
  version: 1,
  year: 2027,
  notes: {
    '2027-01-15': 'Pongal family visit',
    '2027-04-14': 'Avurudu celebration',
    '2027-02-29': 'Invalid date should be skipped'
  },
  settings: { title: 'My Old 2027', fit: 'contain', zoom: '130', accent: '#344f70' },
  coverPhoto: 'data:image/png;base64,iVBORw0KGgo='
});
const emptyState = M.storage.createEmptyState();
const parsedV1 = M.backup.parseAndValidateBackup(legacyV1, legacyV1.length, emptyState);
assert.strictEqual(parsedV1.events.length, 2, 'Valid legacy notes migrated, invalid skipped');
assert.strictEqual(parsedV1.invalidEventCount, 1);
assert.strictEqual(parsedV1.settings.photoFit, 'contain', 'Legacy fit mapped to photoFit');
assert.strictEqual(parsedV1.settings.photoZoom, '130', 'Legacy zoom mapped to photoZoom');
assert.ok(parsedV1.coverPhoto.startsWith('data:image/png;base64,'));
assert.ok(parsedV1.formatLabel.includes('Legacy'));

// 2. Duplicate detection on Merge
const currentWithDup = M.storage.createEmptyState();
currentWithDup.events.push(M.utils.normaliseEvent({ date: '2027-01-15', title: 'Pongal family visit' }));
const parsedDup = M.backup.parseAndValidateBackup(legacyV1, legacyV1.length, currentWithDup);
assert.strictEqual(parsedDup.stats.evAdd, 1);
assert.strictEqual(parsedDup.stats.evSkip, 1);

// 3. Invalid JSON & wrong year rejected safely
assert.throws(() => M.backup.parseAndValidateBackup('{bad json', 10, emptyState), /invalid JSON/i);
assert.throws(() => M.backup.parseAndValidateBackup(JSON.stringify({ format: 'momento-calendar-backup', year: 2026, events: [] }), 60, emptyState), /2026/);
assert.throws(() => M.backup.parseAndValidateBackup('{}', 30 * 1024 * 1024, emptyState), /25 MB/);

console.log('PASS: storage.test.js & backup.test.js (all migration/validation/dedupe assertions passed)');
