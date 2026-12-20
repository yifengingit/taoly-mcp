# Taoly 排盘工具包

开源的八字、紫微斗数排盘引擎，外加合婚和择日，以及一个 MCP 服务，让 Claude、Cursor 等 AI 助手能直接排出准确的命盘。

AI 模型自己推算干支、节气和真太阳时，常常算错。这个工具包把排盘交给确定的代码：同一个出生时间，永远得到同一张盘。它和 [Taoly](https://taoly.app/?utm_source=github) 网站用的是同一套排盘代码。

## 包

| 包 | 做什么 |
|---|---|
| [`@taoly/calendar`](packages/calendar) | 把出生证上的钟表时间换成排盘用的时刻：真太阳时（经度 + 均时差），中国大陆 1986–1991 年、日本 1948–1951 年的夏令时 |
| [`@taoly/bazi`](packages/bazi) | 八字排盘：四柱、胎元、命宫、大运（含起运岁数）、十神、藏干、纳音、十二长生、空亡、神煞，以及干支的合、冲、刑、害、破、会、伏吟 |
| [`@taoly/ziwei`](packages/ziwei) | 紫微斗数排盘：命宫、身宫、五行局、十二宫、主星辅星杂曜（庙旺、生年四化）、四套十二神、大限、流年、小限、流月 |
| [`@taoly/hehun`](packages/hehun) | 八字合婚：命卦（东四命 / 西四命）、夫星子星与比劫食伤、五行互补。只列事实和古籍出处，不打分 |
| [`@taoly/zeri`](packages/zeri) | 择日与黄历：每天的宜忌、建除、值神、冲煞；按事项挑日子，避开冲当事人生年的日子 |
| [`@taoly/mcp`](packages/mcp) | MCP 服务，提供 `bazi_chart`、`ziwei_chart`、`bazi_hehun`、`zeri_days` 四个工具 |

所有包用同一个版本号。节气和农历底层用 [lunar-typescript](https://github.com/6tail/lunar-typescript)，紫微的星曜安法用 [iztro](https://github.com/SylarLong/iztro)，两者都是 MIT 许可。

## 在 AI 助手里用

在 MCP 配置里加上（Claude Desktop 是 `claude_desktop_config.json`）：

```json
{
  "mcpServers": {
    "taoly": { "command": "npx", "args": ["-y", "@taoly/mcp"] }
  }
}
```

Claude Code 用一行命令：

```bash
claude mcp add taoly -- npx -y @taoly/mcp
```

然后直接问：「1995 年 3 月 10 日上午 10 点半出生在乌鲁木齐的女生，八字是什么？」

### `bazi_chart` 工具

输入出生证上的钟表时间和性别。可选：

- `place`：出生地的经度和时区。给了就按真太阳时排，并检查当年当地有没有夏令时。
- 不给 `hour` 和 `minute`：时辰不详，只排年、月、日三柱。
- `dst` / `fold`：回答工具反问的夏令时问题。
- `referenceYear`：读哪一年的流年，默认今年。

输出是 JSON。出生时间正好落在夏令时里时，工具不会猜，而是返回 `needs-answer`，请助手先问用户「当时钟表拨快了没有」。

### `ziwei_chart` 工具

输入和 `bazi_chart` 一样（时辰必填）。可选 `luckYear`：给了就附上那一年的流年、小限和十二个流月。23 点以后出生，紫微按第二天排，结果的 `notices` 会写明。

### `bazi_hehun` 工具

输入男方 `man`、女方 `woman` 两个出生时间，格式和 `bazi_chart` 一样（时辰必填）。输出三样事实，每样带书名和篇名：

- 命卦：两人各是哪一卦、东四命还是西四命、是否同组。出自《阳宅十书》〈论福元〉；书里讲的是夫妻同住怎么安排，没说不同组不能成婚。
- 十神：两人四柱里比劫、食伤、财星、官杀的位置。《神峰通考》〈男女合婚说〉讲男命比劫重配女命食伤重，看女命夫星、子星；「重」没有数量标准，所以只列位置。
- 五行：两人八个字的五行个数。可以给一方的 `xiYong`（喜用五行），工具会列出另一方有几个这个五行、几个生它的五行，依《命理探原》〈论男女合婚〉。喜用本身不由工具判断。

不收：吕才合婚（古籍里找不到配宫表）、八败骨髓破等生年月凶煞（古代命书已斥为谬说）、生肖配对、日柱天合地合、纳音配婚、打分（都查不到古籍出处）。

### `zeri_days` 工具

输入日期范围（最多 366 天）、事项（宜忌表里的词，如嫁娶、移徙、入宅、开市），可选当事人的出生日期。挑出宜这件事、忌里没有它、日支不冲任何当事人生年地支的日子；宜但冲了人的日子另列。

- 宜忌来自 lunar-typescript 的宜忌表。作者说明它整理自 2345 万年历，不是按《协纪辨方书》推算，结果里照实标注。
- 只看生年、不看八字用神：《协纪辨方书》卷三十三〈论相主〉说「從來皆論生年不論生日」。
- 生年按立春换年。出生在立春当天又没给时辰的，前后两个生年都避开。

## 在代码里用

```bash
npm install @taoly/calendar @taoly/bazi
```

```ts
import { chartTimeOf } from '@taoly/calendar';
import { calculateChart } from '@taoly/bazi';

const time = chartTimeOf({
  year: 1995, month: 3, day: 10, hour: 10, minute: 30,
  place: { name: '乌鲁木齐', longitude: 87.6, utcOffset: 8 },
});
if (time.status === 'ok') {
  const t = time.chartTime; // 真太阳时 08:09
  const chart = calculateChart(
    { gender: 'Female', year: t.year, month: t.month, day: t.day,
      time: { hour: t.hour, minute: t.minute, second: t.second }, termTime: time.termTime },
    { referenceYear: 2026 },
  );
  // chart.chart.professional.pillars → 乙亥 己卯 庚子 庚辰 …
}
```

`termTime` 是同一时刻的北京时间。年柱、月柱、大运按节气交接，节气表按北京时间记，所以这几样用它来读；日柱和时柱跟着出生地的太阳走，用 `chartTime`。

## 口径

- 子时：八字晚子时（23:00 以后）日柱不换日；紫微按第二天排。
- 换年：八字、合婚的命卦、择日的生年按立春；紫微按正月初一。
- 干支关系的取法，出处写在 `packages/bazi/src/relations-data.ts` 开头的注释里。
- 合婚、择日每个结果都带 `rules`：用了哪条规则、出自哪本书。

## 开发

```bash
npm install
npm test   # 构建全部包，再跑包的测试和真实的 MCP 调用
```

除 `packages/mcp` 以外，各包的 `src` 都由 Taoly 网站的代码单向复制过来（目录里有 `.engine-copy` 标记），每次同步整个替换。要改排盘结果，请开 issue，不要直接改这些目录。

## 许可

MIT
