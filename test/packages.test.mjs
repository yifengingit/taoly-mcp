import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { calculateChart, relationsOf, asGanZhi } = require('@taoly/bazi');
const { chartTimeOf } = require('@taoly/calendar');
const { baziChart } = require('@taoly/mcp');

const pillarsOf = result => [...result.chart.chart.professional.pillars.map(p => p.ganZhi), result.chart.chart.professional.daYuns[0].ganZhi];

test('casts on the clock time when no birthplace is given', () => {
  assert.deepEqual(pillarsOf(baziChart({ gender: 'Male', year: 1995, month: 3, day: 10, hour: 10, minute: 30 })),
    ['乙亥', '己卯', '庚子', '辛巳', '庚午', '乙酉', '戊寅']);
});

test('moves the hour pillar to true solar time at the birthplace', () => {
  const result = baziChart({ gender: 'Female', year: 1995, month: 3, day: 10, hour: 10, minute: 30, place: { name: '乌鲁木齐', longitude: 87.6, utcOffset: 8 } });
  assert.equal(result.time.basis, 'true-solar');
  assert.deepEqual(pillarsOf(result), ['乙亥', '己卯', '庚子', '庚辰', '庚午', '丙戌', '庚辰']);
});

test('asks about summer time before casting a mainland birth in 1986-1991', () => {
  const birth = { gender: 'Male', year: 1990, month: 5, day: 15, hour: 10, minute: 30 };
  assert.deepEqual(baziChart(birth), { status: 'needs-answer', question: 'dst', clock: 'summer' });
  assert.deepEqual(pillarsOf(baziChart({ ...birth, dst: 'yes' })), ['庚午', '辛巳', '庚辰', '辛巳', '壬申', '癸未', '壬午']);
});

test('casts only what a date gives when the hour is unknown', () => {
  assert.equal(baziChart({ gender: 'Male', year: 1990, month: 5, day: 15 }).chart.status, 'unknown-time');
});

test('the library packages work on their own', () => {
  const time = chartTimeOf({ year: 1995, month: 3, day: 10, hour: 10, minute: 30 });
  assert.equal(time.status, 'ok');
  const chart = calculateChart({ gender: 'Male', ...time.chartTime, time: { hour: 10, minute: 30 } }, { referenceYear: 2026 });
  assert.equal(chart.status, 'complete');
  const kinds = relationsOf([{ slot: 'year', ganZhi: asGanZhi('甲子') }, { slot: 'month', ganZhi: asGanZhi('庚午') }]).map(r => r.kind);
  assert.ok(kinds.includes('六冲'), kinds.join());
});
