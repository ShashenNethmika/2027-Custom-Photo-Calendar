'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadCtx() {
  const root = path.join(__dirname, '..');
  const ctx = {
    window: { Momento: {} },
    document: { documentElement: { lang: 'en' }, body: { classList: { toggle() {}, add() {}, remove() {} } }, getElementById: () => null },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    console, Date, Math, Intl, URL, Set, Map, Number, String, Array, Object, Boolean, RegExp, JSON
  };
  ctx.window.document = ctx.document;
  ctx.globalThis = ctx;
  const load = rel => vm.runInNewContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
  load('assets/js/translations.js');
  load('assets/js/storage.js');
  load('assets/js/events.js');
  return ctx.window.Momento;
}

const M = loadCtx();
const { normaliseEvent, normaliseTask, normaliseHabit, sanitizeUrl, escapeHtml, mergeCategories } = M.utils;

// XSS escaping & URL sanitisation
assert.strictEqual(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
assert.strictEqual(sanitizeUrl('javascript:alert(1)'), '');
assert.strictEqual(sanitizeUrl('https://example.com/meeting'), 'https://example.com/meeting');

// Custom category preservation
const cats = mergeCategories([{ id: 'fitness', name: 'Fitness', color: '#228855' }]);
const ev = normaliseEvent({ date: '2027-03-10', title: 'Gym', category: 'fitness', startTime: '06:30', endTime: '07:30', allDay: false }, cats);
assert.strictEqual(ev.category, 'fitness');
assert.strictEqual(ev.startTime, '06:30');
assert.strictEqual(ev.allDay, false);

// Reject invalid event
assert.strictEqual(normaliseEvent({ date: '2027-02-29', title: 'Bad date' }, cats), null);
assert.strictEqual(normaliseEvent({ date: '2027-05-01', title: '   ' }, cats), null);

// Sinhala text preserved untouched
const siEv = normaliseEvent({ date: '2027-04-14', title: 'සිංහල අලුත් අවුරුද්ද', details: 'ගෙදර උත්සවය' }, cats);
assert.strictEqual(siEv.title, 'සිංහල අලුත් අවුරුද්ද');

// Reschedule preserves multi-day duration
const state = { events: [normaliseEvent({ id: 'e1', date: '2027-06-10', endDate: '2027-06-12', title: 'Conf' }, cats)] };
assert.strictEqual(M.events.rescheduleEvent(state, 'e1', '2027-07-01'), true);
assert.strictEqual(state.events[0].date, '2027-07-01');
assert.strictEqual(state.events[0].endDate, '2027-07-03');

// Task & habit normalisation
const tk = normaliseTask({ title: 'Submit report', dueDate: '2027-05-15', priority: 'urgent' }, cats);
assert.strictEqual(tk.priority, 'urgent');
const hb = normaliseHabit({ name: 'Read 30 min', completions: { '2027-01-01': true, '2027-02-30': true } });
assert.strictEqual(hb.completions['2027-01-01'], true);
assert.strictEqual(hb.completions['2027-02-30'], undefined, 'Invalid completion date stripped');

console.log('PASS: events.test.js (all assertions passed)');
