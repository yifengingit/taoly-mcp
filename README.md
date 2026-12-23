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
- `dst`：当时钟表有没有因夏令时拨快，知道就写。`fold`：夏令时结束那天重复的一小时，是第一次还是第二次。
- `referenceYear`：读哪一年的流年，默认今年。

输出是 JSON，除了命盘还有两栏：

- `rules`：这次用了哪些规则，每条有白话说明和出处。
- `alternatives`：同一个出生时间的其他排法，各附整张盘，`why` 列出原因。几个原因同时有时，每种组合都给一张：

| `why` 里的原因 | 什么时候有 | 主盘怎么排 | 另一张怎么排 |
|---|---|---|---|
| `no-summer-time` | 当时法定实行夏令时，不确定钟表有没有拨快 | 扣 1 小时 | 不扣 |
| `day-from-zi-hour` | 23 点以后出生（按排盘用的时间） | 日柱算当天 | 日柱算第二天 |
| `other-side-of-term` | 出生那一分钟离交节太近，分不清前后 | 按节气表 | 换到交节的另一边 |

没说明夏令时的，`alternatives` 里会带 `askUser: "dst"`，请助手去问用户。只有两种情况没有结果、先反问（`needs-answer`）：夏令时开始那天被跳过的一小时，和说了用夏令时、但没说是结束那天重复一小时里的第几次。

「太近」是指：出生的那一分钟，前后各留 10 秒，里面有交节的时刻。节气表和 JPL Horizons 比过（1900–2100 年每 5 年取一整年，共 984 个节气）：到 2050 年最多差 6.5 秒；2055 年以后逐渐变大，2100 年差 119 秒，所以 2050 年以后前后各留 120 秒。

### `ziwei_chart` 工具

输入和 `bazi_chart` 一样（时辰必填），也带 `rules`；`alternatives` 只有夏令时一种。可选 `luckYear`：给了就附上那一年的流年、小限和十二个流月。23 点以后出生，紫微按第二天排，结果的 `notices` 会写明。

### `bazi_hehun` 工具

输入男方 `man`、女方 `woman` 两个出生时间，格式和 `bazi_chart` 一样（时辰必填）。任何一方有别的排法时，`alternatives` 会附上换掉那一方之后的结果，`who` 写明是谁。输出三样事实，每样带书名和篇名：

- 命卦：两人各是哪一卦、东四命还是西四命、是否同组。出自《阳宅十书》〈论福元〉；书里讲的是夫妻同住怎么安排，没说不同组不能成婚。
- 十神：两人四柱里比劫、食伤、财星、官杀的位置。《神峰通考》〈男女合婚说〉讲男命比劫重配女命食伤重，看女命夫星、子星；「重」没有数量标准，所以只列位置。
- 五行：两人八个字的五行个数。可以给一方的 `xiYong`（喜用五行），工具会列出另一方有几个这个五行、几个生它的五行，依《命理探原》〈论男女合婚〉。喜用本身不由工具判断。

不收：吕才合婚（古籍里找不到配宫表）、八败骨髓破等生年月凶煞（古代命书已斥为谬说）、生肖配对、日柱天合地合、纳音配婚、打分（都查不到古籍出处）。

### `zeri_days` 工具

输入日期范围（最多 366 天）、事项（宜忌表里的词，如嫁娶、移徙、入宅、开市），可选当事人的出生日期。挑出宜这件事、忌里没有它、日支不冲任何当事人生年地支的日子；宜但冲了人的日子另列。

- 宜忌来自 lunar-typescript 的宜忌表。作者说明它整理自 2345 万年历，不是按《协纪辨方书》推算，结果里照实标注。
- 只看生年、不看八字用神：《协纪辨方书》卷三十三〈论相主〉说「從來皆論生年不論生日」。
- 生年按立春换年。出生在立春当天又没给时辰的，或者正好生在立春那一分钟的，前后两个生年都避开。

## 在代码里用

```bash
npm install @taoly/bazi
```

```ts
import { readBazi } from '@taoly/bazi';

const reading = readBazi({
  gender: 'Female', year: 1995, month: 3, day: 10, hour: 10, minute: 30,
  place: { name: '乌鲁木齐', longitude: 87.6, utcOffset: 8 },
}, { referenceYear: 2026 });

if ('chart' in reading && reading.chart.status === 'complete') {
  reading.time;         // 真太阳时 08:09
  reading.chart.chart.professional.pillars; // 乙亥 己卯 庚子 庚辰 …
  reading.rules;        // 用了哪些规则，各有出处
  reading.alternatives; // 这个时间没有别的排法，是空的
}
```

`readZiwei`（`@taoly/ziwei`）和 `readHehun`（`@taoly/hehun`）用法相同。已经自己换算好时间的，直接用 `calculateChart`、`ziweiChart`、`hehun`，它们只排盘，不带 `rules` 和 `alternatives`（`hehun` 有自己的 `rules`）。

`time.termTime` 是同一时刻的北京时间。年柱、月柱、大运按节气交接，节气表按北京时间记，所以这几样用它来读；日柱和时柱跟着出生地的太阳走，用 `time.chartTime`。

## 口径

- 子时：八字晚子时（23:00 以后）日柱不换日；紫微按第二天排。
- 换年：八字、合婚的命卦、择日的生年按立春；紫微按正月初一。
- 干支关系的取法，出处写在 `packages/bazi/src/relations-data.ts` 开头的注释里。
- 每个工具的结果都带 `rules`：用了哪条规则、出自哪里。

## 开发

```bash
npm install
npm test   # 构建全部包，再跑包的测试和真实的 MCP 调用
```

除 `packages/mcp` 以外，各包的 `src` 都由 Taoly 网站的代码单向复制过来（目录里有 `.engine-copy` 标记），每次同步整个替换。要改排盘结果，请开 issue，不要直接改这些目录。

## 许可

MIT
