import { readFileSync } from 'node:fs';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { pickDays } from '@taoly/zeri';
import { baziChart, hehunOf, ziweiChartOf } from './chart';

const { version } = JSON.parse(readFileSync(path.join(__dirname, '../package.json'), 'utf8')) as { version: string };

const int = (min: number, max: number) => z.number().int().min(min).max(max);
const place = z.object({
  name: z.string().default('').describe('Optional label, e.g. a city name'),
  longitude: z.number().min(-180).max(180).describe('Degrees east positive'),
  utcOffset: z.number().min(-12).max(14).describe('Standard time offset in hours, e.g. 8 for Beijing'),
  region: z.enum(['JP', 'TW', 'HK', 'MO']).optional().describe('Set for Japan, Taiwan, Hong Kong or Macau; leave out for mainland China'),
}).optional().describe('Birthplace, for true solar time. Leave out to cast on the clock time as given');
const dst = z.enum(['yes', 'no', 'unsure']).optional().describe('Answer to a "dst" question');
const fold = z.enum(['first', 'second']).optional().describe('Answer to a "fold" question');
/** A birth with a known hour, as read off the birth certificate. */
const clock = {
  year: int(1900, 2100), month: int(1, 12), day: int(1, 31),
  hour: int(0, 23).describe('Clock hour, 0-23'), minute: int(0, 59),
  place, dst, fold,
};
const date = z.object({ year: int(1900, 2100), month: int(1, 12), day: int(1, 31) });
const json = (result: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(result) }] });
const ELEMENTS = ['木', '火', '土', '金', '水'] as const;

const NEEDS_ANSWER = `When the result has status "needs-answer", ask the user the question it names and call again with the answer:
"dst" means the clock may have been on summer time (answer dst: yes / no / unsure), "fold" means that hour happened twice
(answer fold: first / second).`;

const ZIWEI = `Cast a 紫微斗数 (Zi Wei Dou Shu) chart from a birth time, read the same way as bazi_chart (add the birthplace for
true solar time). The chart has 命宫, 身宫, 五行局, the twelve palaces with their stems and branches, the major, minor and
adjective stars with brightness (庙旺) and birth-year 四化, four sets of twelve spirits, and twelve 大限. Give luckYear to add
that year's 流年, 小限 and twelve 流月. Born at 23:00 or later, 紫微 counts the next day (八字 does not); "notices" says so.
${NEEDS_ANSWER}`;

const HEHUN = `Match two people (八字合婚) from their birth times, read the same way as bazi_chart. Returns facts with book
citations and no score or verdict: both 命卦 (东四命 / 西四命, after 《阳宅十书》), where each chart's 比劫、食伤、财、官杀
sit (the 夫星 / 子星 of 《神峰通考》), and each chart's five-element counts. Give a person's xiYong (喜用 elements, judged
beforehand) to see how many of them the other chart holds (《命理探原》). Both birth hours are needed.
${NEEDS_ANSWER} The result then also names "who".`;

const ZERI = `Pick days for an event (择日) in a date range of up to 366 days. A day is picked when its 宜 lists the event, its 忌
does not, and its branch does not clash (冲) the birth-year branch of anyone in people. Days that suit the event but clash
someone are listed apart under "clashes". Each day carries 宜忌, 建除, 值神 (黄道 or not), the clash and the 农历 date.
The 宜忌 come from the 6tail lunar table (compiled from a web almanac, not computed from 《协纪辨方书》); "rules" says so.
event must be a word from that table, e.g. 嫁娶, 纳采, 订盟, 移徙, 入宅, 开市, 交易, 出行, 安床, 修造, 动土, 安葬; an unknown word
returns the full list.`;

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
      place, dst, fold,
      referenceYear: int(1, 9999).optional().describe('Year to read 流年 for; defaults to the current year'),
    },
  }, async ({ hour, minute, ...rest }) => {
    if ((hour === undefined) !== (minute === undefined)) {
      return { isError: true, content: [{ type: 'text', text: 'Give hour and minute together, or leave both out.' }] };
    }
    const result = hour === undefined ? baziChart(rest) : baziChart({ ...rest, hour, minute: minute! });
    return json(result);
  });

  server.registerTool('ziwei_chart', {
    title: '紫微斗数排盘',
    description: ZIWEI,
    inputSchema: {
      gender: z.enum(['Male', 'Female']).describe('Needed for the direction of 大限'),
      ...clock,
      luckYear: int(1900, 2100).optional().describe('Year to show 流年, 小限 and 流月 for'),
    },
  }, async input => json(ziweiChartOf(input)));

  const side = z.object({
    ...clock,
    xiYong: z.array(z.enum(ELEMENTS)).min(1).max(5).optional().describe('This person\'s 喜用 five elements, if already judged'),
  });
  server.registerTool('bazi_hehun', {
    title: '八字合婚',
    description: HEHUN,
    inputSchema: {
      man: side.describe('The man\'s birth'),
      woman: side.describe('The woman\'s birth'),
      referenceYear: int(1, 9999).optional().describe('Year to read 流年 for; defaults to the current year'),
    },
  }, async input => json(hehunOf(input)));

  server.registerTool('zeri_days', {
    title: '择日',
    description: ZERI,
    inputSchema: {
      from: date.describe('First day of the range'),
      to: date.describe('Last day of the range, at most 366 days after from'),
      event: z.string().describe('What the day is for, as a 宜忌 word, e.g. 嫁娶'),
      people: z.array(z.object({
        year: int(1900, 2100), month: int(1, 12), day: int(1, 31),
        hour: int(0, 23).optional(), minute: int(0, 59).optional(),
      })).max(10).optional().describe('Birth dates of the people involved; give the hour if born on the day of 立春'),
    },
  }, async input => json(pickDays(input)));
  return server;
}
