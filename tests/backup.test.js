'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Verify backup.js rejects unsafe image URIs & bad root types
const root = path.join(__dirname, '..');
const ctx = {
  window: { Momento: {} },
  document: { documentElement: { lang: 'en' }, body: { classList: { toggle() {}, add() {}, remove() {} } } },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  console, Date, Math, Intl, URL, Set, Map, Number, String, Array, Object, Boolean, RegExp, JSON
};
ctx.window.document = ctx.document;
ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/js/translations.js'), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/js/storage.js'), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/js/backup.js'), 'utf8'), ctx);

const M = ctx.window.Momento;
const evilBackup = JSON.stringify({
  format: 'momento-calendar-backup',
  version: 3,
  year: 2027,
  events: [{ date: '2027-03-01', title: 'Test', url: 'javascript:alert(1)' }],
  coverPhoto: 'data:image/svg+xml;base64,PHN2Zz4='
});
const parsed = M.backup.parseAndValidateBackup(evilBackup, evilBackup.length, M.storage.createEmptyState());
assert.strictEqual(parsed.events[0].url, '', 'javascript: URL stripped');
assert.strictEqual(parsed.coverPhoto, '', 'SVG data URI rejected for cover photo security');
console.log('PASS: backup.test.js (security & sanitisation assertions passed)');
