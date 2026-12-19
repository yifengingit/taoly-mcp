import { readFileSync } from 'node:fs';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { baziChart } from './chart';

const { version } = JSON.parse(readFileSync(path.join(__dirname, '../package.json'), 'utf8')) as { version: string };

const int = (min: number, max: number) => z.number().int().min(min).max(max);

const DESCRIPTION = `Cast a 八字 (Four Pillars / BaZi) chart from a birth time.

Give the clock time as the person would read it off a birth certificate. Add the birthplace (longitude and UTC offset) to
correct for true solar time (真太阳时); mainland China 1986-1991 and Japan 1948-1951 summer time are then checked too.
Leave out hour and minute when the birth hour is unknown: only the year, month and day pillars are cast.

The result is JSON. When it has status "needs-answer", ask the user the question it names and call again with the answer:
"dst" means the clock may have been on summer time (answer dst: yes / no / unsure), "fold" means that hour happened twice
(answer fold: first / second). Otherwise "chart" holds the pillars (四柱、胎元、命宫), 大运 with 起运 age, 十神, 藏干, 纳音,
十二长生, 空亡, 神煞 and the classical 干支 relations (合、冲、刑、害、破、会、伏吟).`;

export function createServer(): McpServer {
  const server = new McpServer({ name: 'taoly', version });
  server.registerTool('bazi_chart', {
    title: '八字排盘',
    description: DESCRIPTION,
    inputSchema: {
      gender: z.enum(['Male', 'Female']).describe('Needed for the direction of 大运'),
      year: int(1, 9999), month: int(1, 12), day: int(1, 31),
      hour: int(0, 23).optional().describe('Clock hour, 0-23. Leave out with minute when the birth hour is unknown'),
      minute: int(0, 59).optional(),
      place: z.object({
        name: z.string().default('').describe('Optional label, e.g. a city name'),
        longitude: z.number().min(-180).max(180).describe('Degrees east positive'),
        utcOffset: z.number().min(-12).max(14).describe('Standard time offset in hours, e.g. 8 for Beijing'),
        region: z.enum(['JP', 'TW', 'HK', 'MO']).optional().describe('Set for Japan, Taiwan, Hong Kong or Macau; leave out for mainland China'),
      }).optional().describe('Birthplace, for true solar time. Leave out to cast on the clock time as given'),
      dst: z.enum(['yes', 'no', 'unsure']).optional().describe('Answer to a "dst" question'),
      fold: z.enum(['first', 'second']).optional().describe('Answer to a "fold" question'),
      referenceYear: int(1, 9999).optional().describe('Year to read 流年 for; defaults to the current year'),
    },
  }, async ({ hour, minute, ...rest }) => {
    if ((hour === undefined) !== (minute === undefined)) {
      return { isError: true, content: [{ type: 'text', text: 'Give hour and minute together, or leave both out.' }] };
    }
    const result = hour === undefined ? baziChart(rest) : baziChart({ ...rest, hour, minute: minute! });
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  });
  return server;
}
