# Taoly 排盘工具包

开源的八字排盘引擎，外加一个 MCP 服务，让 Claude、Cursor 等 AI 助手能直接排出准确的命盘。

AI 模型自己推算干支、节气和真太阳时，常常算错。这个工具包把排盘交给确定的代码：同一个出生时间，永远得到同一张盘。它和 [Taoly](https://taoly.app/?utm_source=github) 网站用的是同一套排盘代码。

## 包

| 包 | 做什么 |
|---|---|
| [`@taoly/calendar`](packages/calendar) | 把出生证上的钟表时间换成排盘用的时刻：真太阳时（经度 + 均时差），中国大陆 1986–1991 年、日本 1948–1951 年的夏令时 |
| [`@taoly/bazi`](packages/bazi) | 八字排盘：四柱、胎元、命宫、大运（含起运岁数）、十神、藏干、纳音、十二长生、空亡、神煞，以及干支的合、冲、刑、害、破、会、伏吟 |
| [`@taoly/mcp`](packages/mcp) | MCP 服务，提供 `bazi_chart` 工具 |

节气和农历底层用 [lunar-typescript](https://github.com/6tail/lunar-typescript)。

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

- 子时：晚子时（23:00 以后）日柱不换日。
- 干支关系的取法，出处写在 `packages/bazi/src/relations-data.ts` 开头的注释里。

## 开发

```bash
npm install
npm test   # 构建三个包，再跑包的测试和一次真实的 MCP 调用
```

`packages/calendar/src` 和 `packages/bazi/src` 由 Taoly 网站的代码单向复制过来（目录里有 `.engine-copy` 标记），每次同步整个替换。要改排盘结果，请开 issue，不要直接改这两个目录。

## 许可

MIT
