import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const require = createRequire(import.meta.url);
const client = new Client({ name: 'test', version: '0' });

before(() => client.connect(new StdioClientTransport({ command: process.execPath, args: [require.resolve('@taoly/mcp/dist/cli.js')] })));
after(() => client.close());

test('lists bazi_chart', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name), ['bazi_chart']);
});

test('bazi_chart returns the chart as JSON over stdio', async () => {
  const result = await client.callTool({ name: 'bazi_chart', arguments: { gender: 'Male', year: 1995, month: 3, day: 10, hour: 10, minute: 30 } });
  const { chart } = JSON.parse(result.content[0].text);
  assert.deepEqual(chart.chart.professional.pillars.slice(0, 4).map(p => p.ganZhi), ['乙亥', '己卯', '庚子', '辛巳']);
});

test('bazi_chart refuses an hour without a minute', async () => {
  const result = await client.callTool({ name: 'bazi_chart', arguments: { gender: 'Male', year: 1995, month: 3, day: 10, hour: 10 } });
  assert.equal(result.isError, true);
});
