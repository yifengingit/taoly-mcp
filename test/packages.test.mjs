import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { calculateChart, relationsOf, asGanZhi } = require('@taoly/bazi');
const { chartTimeOf } = require('@taoly/calendar');
const { baziChart, hehunOf, ziweiChartOf } = require('@taoly/mcp');
const { ziweiChart } = require('@taoly/ziwei');
const { pickDays, zeriDay } = require('@taoly/zeri');
const { mingGuaOf } = require('@taoly/hehun');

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

test('takes legal summer time off a mainland birth in 1986-1991, attaches the other chart and asks', () => {
  const birth = { gender: 'Male', year: 1990, month: 5, day: 15, hour: 10, minute: 30 };
  const reading = baziChart(birth);
  assert.deepEqual(reading.chart, baziChart({ ...birth, dst: 'yes' }).chart);
  assert.deepEqual(reading.alternatives.map(a => [a.why, a.askUser]), [[['no-summer-time'], 'dst']]);
  assert.deepEqual(reading.alternatives[0].chart, baziChart({ ...birth, dst: 'no' }).chart);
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

const urumqi = { name: '乌鲁木齐', longitude: 87.6, utcOffset: 8 };

test('ziwei casts on true solar time when a birthplace is given', () => {
  const result = ziweiChartOf({ gender: 'Female', year: 1995, month: 3, day: 10, hour: 10, minute: 30, place: urumqi });
  assert.equal(result.time.basis, 'true-solar');
  assert.deepEqual([result.time.chartTime.hour, result.time.chartTime.minute], [8, 9]);
  const t = result.time.chartTime;
  const direct = ziweiChart({ gender: 'Female', year: t.year, month: t.month, day: t.day, time: { hour: t.hour, minute: t.minute, second: t.second }, termTime: result.time.termTime });
  assert.deepEqual(result.chart, direct);
  assert.equal(result.chart.status, 'complete');
  assert.equal(result.chart.chart.palaces.length, 12);
});

test('ziwei counts a birth after 23:00 on the next day and says so', () => {
  const result = ziweiChartOf({ gender: 'Male', year: 1995, month: 3, day: 10, hour: 23, minute: 30, luckYear: 2026 });
  assert.ok(result.chart.chart.notices.includes('late-zi-next-day'));
  assert.ok(result.chart.horoscope);
});

test('zeri picks 宜 days that do not clash anyone, and cites 6tail for the table', () => {
  const result = pickDays({ from: { year: 2026, month: 12, day: 1 }, to: { year: 2026, month: 12, day: 31 }, event: '嫁娶', people: [{ year: 1994, month: 6, day: 1 }] });
  assert.equal(result.status, 'ok');
  assert.ok(result.picks.length > 0);
  for (const day of result.picks) assert.ok(day.yi.includes('嫁娶') && day.chong.zhi !== '戌');
  for (const { day } of result.clashes) assert.equal(day.chong.zhi, '戌');
  assert.match(result.rules[0].source, /2345/);
  assert.deepEqual(zeriDay({ year: 2026, month: 12, day: 20 }).chong, { zhi: '戌', shengXiao: '狗', ganZhi: '壬戌' });
});

test('hehun lists 命卦 and says whose summer time to ask about', () => {
  assert.deepEqual(mingGuaOf(1990, 'man'), { number: 1, name: '坎', group: '东四命', yuan: '下元', year: 1990 });
  const man = { year: 1995, month: 3, day: 10, hour: 10, minute: 30 };
  const woman = { year: 1990, month: 5, day: 15, hour: 8, minute: 30, place: { name: '北京', longitude: 116.4, utcOffset: 8 } };
  const asked = hehunOf({ man, woman });
  assert.deepEqual(asked.alternatives.map(a => [a.who, a.why, a.askUser]), [['woman', ['no-summer-time'], 'dst']]);
  const result = hehunOf({ man: { ...man, xiYong: ['金'] }, woman: { ...woman, dst: 'yes' } });
  assert.equal(result.match.status, 'ok');
  assert.equal(result.match.mingGua.man.name, '坤');
  assert.equal(result.match.wuXing.forMan.xiYong[0], '金');
});
