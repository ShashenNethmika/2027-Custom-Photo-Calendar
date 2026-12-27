'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Smoke test offline exporter loads cleanly with zero CDN references
const root = path.join(__dirname, '..');
const exporterSrc = fs.readFileSync(path.join(root, 'assets/js/export.js'), 'utf8');
assert.ok(!/cdnjs|jsdelivr|unpkg|html2canvas/i.test(exporterSrc), 'export.js must be 100% offline with zero CDN/html2canvas dependency');

const ctx = {
  window: { Momento: {} },
  document: { documentElement: { lang: 'en' }, body: { classList: { toggle() {}, add() {}, remove() {} } } },
  console, Date, Math, Intl, URL, Set, Map, Number, String, Array, Object, Boolean, RegExp, JSON
};
ctx.window.document = ctx.document;
vm.runInNewContext(exporterSrc, ctx, { filename: 'export.js' });
assert.strictEqual(typeof ctx.window.Momento.exporter.renderToBlob, 'function');
assert.strictEqual(typeof ctx.window.Momento.exporter.exportImage, 'function');
assert.strictEqual(typeof ctx.window.Momento.exporter.printCalendar, 'function');
console.log('PASS: export.test.js (zero-CDN offline Canvas renderer verified)');
