import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const require = createRequire(import.meta.url);
const client = new Client({ name: 'test', version: '0' });

before(() => client.connect(new StdioClientTransport({ command: process.execPath, args: [require.resolve('@taoly/mcp/dist/cli.js')] })));
after(() => client.close());

test('lists the four tools', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name), ['bazi_chart', 'ziwei_chart', 'bazi_hehun', 'zeri_days']);
});

const call = async (name, args) => JSON.parse((await client.callTool({ name, arguments: args })).content[0].text);

test('ziwei_chart, bazi_hehun and zeri_days answer over stdio', async () => {
  const ziwei = await call('ziwei_chart', { gender: 'Male', year: 1995, month: 3, day: 10, hour: 10, minute: 30 });
  assert.equal(ziwei.chart.status, 'complete');
  const birth = { year: 1995, month: 3, day: 10, hour: 10, minute: 30 };
  const match = await call('bazi_hehun', { man: birth, woman: birth });
  assert.deepEqual([match.match.mingGua.man.name, match.match.mingGua.woman.name], ['坤', '坎']);
  const days = await call('zeri_days', { from: { year: 2026, month: 12, day: 1 }, to: { year: 2026, month: 12, day: 31 }, event: '嫁娶' });
  assert.equal(days.status, 'ok');
  const unknown = await call('zeri_days', { from: { year: 2026, month: 12, day: 1 }, to: { year: 2026, month: 12, day: 31 }, event: '结婚' });
  assert.equal(unknown.status, 'invalid');
  assert.match(unknown.errors[0].reason, /嫁娶/);
});

test('bazi_chart returns the chart as JSON over stdio', async () => {
  const result = await client.callTool({ name: 'bazi_chart', arguments: { gender: 'Male', year: 1995, month: 3, day: 10, hour: 10, minute: 30 } });
  const { chart } = JSON.parse(result.content[0].text);
  assert.deepEqual(chart.chart.professional.pillars.slice(0, 4).map(p => p.ganZhi), ['乙亥', '己卯', '庚子', '辛巳']);
});

test('every tool names its rules, and an unclear birth time comes back with each chart', async () => {
  const birth = { year: 1995, month: 3, day: 10, hour: 23, minute: 30 };
  const bazi = await call('bazi_chart', { gender: 'Male', ...birth });
  assert.ok(bazi.rules.some(r => r.rule === 'day-from-midnight' && r.source.includes('命理探原')));
  assert.deepEqual(bazi.alternatives.map(a => a.why), [['day-from-zi-hour']]);
  assert.deepEqual([bazi, bazi.alternatives[0]].map(r => r.chart.chart.professional.pillars[2].ganZhi), ['庚子', '辛丑']);
  const term = await call('bazi_chart', { gender: 'Male', year: 1995, month: 3, day: 6, hour: 9, minute: 16 });
  assert.deepEqual(term.alternatives.map(a => a.why), [['other-side-of-term']]);
  const ziwei = await call('ziwei_chart', { gender: 'Male', ...birth });
  assert.ok(ziwei.rules.some(r => r.rule === 'day-from-zi-hour'));
  const match = await call('bazi_hehun', { man: birth, woman: birth });
  assert.deepEqual(match.alternatives.map(a => a.who), ['man', 'woman']);
  assert.ok(match.rules.man.length > 0 && match.match.rules.length > 0);
  const days = await call('zeri_days', { from: { year: 2026, month: 12, day: 1 }, to: { year: 2026, month: 12, day: 2 }, event: '嫁娶' });
  assert.ok(days.rules.length > 0);
});

test('bazi_chart refuses a date that does not exist', async () => {
  assert.equal((await call('bazi_chart', { gender: 'Male', year: 1995, month: 2, day: 30, hour: 10, minute: 30 })).status, 'invalid');
});

test('bazi_chart refuses an hour without a minute', async () => {
  const result = await client.callTool({ name: 'bazi_chart', arguments: { gender: 'Male', year: 1995, month: 3, day: 10, hour: 10 } });
  assert.equal(result.isError, true);
});
