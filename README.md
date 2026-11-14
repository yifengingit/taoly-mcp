# 四个静态小工具站（人生K线 · 外链矩阵）

四份**内容互不相同**的单文件工具页，分别部署到四个不同的免费静态托管。全部为纯静态 HTML：内联 CSS + 原生 JS，无外部依赖、无构建步骤、无统计代码，每页仅页脚一处指向 `https://lifeklines.com` 的链接。

## 一览

| 目录 | 站点主题 | 建议落地平台 | 最终地址示例 |
|---|---|---|---|
| `terms/` | 命理术语速查（60+ 词条，搜索 + 分类 + 藏干表） | GitHub Pages | `https://<用户名>.github.io/mingli-terms/` |
| `solartime/` | 排盘时间换算器（北京时间 → 经度校正地方时） | Netlify | `https://mingli-solartime.netlify.app/` |
| `jieqi/` | 节气与换年换月速查（2024–2027 二十四节气） | Vercel | `https://jieqi-quickref.vercel.app/` |
| `jiazi/` | 六十甲子纳音速查（60 张卡片，点击展开） | Cloudflare Pages | `https://jiazi.pages.dev/` |

```
static-sites/
├── terms/index.html      命理术语速查
├── solartime/index.html  排盘时间换算器
├── jieqi/index.html      节气与换年换月速查
├── jiazi/index.html      六十甲子纳音速查
└── README.md
```

## 各站内容

**1. terms · 命理术语速查**
天干 10、地支 12、五行 5、十神 10、十二长生 12、基础概念 13，共 62 条，每条一句白话解释。顶部搜索框即时过滤（支持术语、拼音、释义三种命中），分类胶囊可叠加筛选，命中处高亮。页尾折叠「地支藏干对照表」，补齐藏干（人元）这一块。

**2. solartime · 排盘时间换算器**
输入公历日期、时刻（北京时间）与出生地经度，输出经度校正后的地方平太阳时、校正分钟数、对应时辰，并展开完整计算过程。
公式：`校正分钟数 = (经度 − 120) × 4`、`地方平太阳时 = 北京时间 + 校正分钟数`。
校验样例：北京时间 16:45、东经 116.4° → `(116.4 − 120) × 4 = −14.4 分` → **16:30:36**。
页面明确说明**只做经度校正、不含均时差**（均时差全年约 −14～+16 分钟），并提醒 1986–1991 年夏令时需先减 1 小时。计算用 `Date.UTC` 固定按 UTC+8 处理，不受访问者本机时区影响。

**3. jieqi · 节气与换年换月速查**
2024、2025、2026、2027 四年的 24 节气日期与北京时间，按年切换；标出立春（换年）与十二「节」（换月）所对应的干支月（含小寒、大寒所属的上一年丑月），并高亮当前所处节气。
数据来源：**香港天文台公布的二十四节气表**（UTC+8，与北京时间同偏移，精确到分），已与 DE421 星历独立复算结果逐条核对，误差均在 1 分钟内、取整到分后完全一致。

**4. jiazi · 六十甲子纳音速查**
60 个干支组合的网格卡片，两两一对共用纳音（30 种）。点击卡片就地展开：纳音与五行、所属旬、旬空、序位、一句释义。支持关键词搜索与五行筛选，卡片左侧色条按五行着色。

## 部署

四个站都是「一个 index.html 就是一个站」，任何静态托管都能直接跑。下面是各自最短路径。

### 站 1 → GitHub Pages

网页操作（最省事）：

1. 新建仓库：GitHub → New repository → 名称如 `mingli-terms` → **Public** → Create。
2. 进入仓库 → **Add file → Upload files** → 把 `terms/index.html` 拖进去 → Commit。
3. 仓库 **Settings → Pages** → Source 选 **Deploy from a branch** → Branch 选 `main`、目录选 `/ (root)` → Save。
4. 等 1–2 分钟，访问 `https://<用户名>.github.io/mingli-terms/`。

命令行等价操作：

```bash
cd static-sites/terms
git init && git add index.html
git commit -m "feat: 命理术语速查"
gh repo create mingli-terms --public --source=. --push
gh api --method POST repos/{owner}/mingli-terms/pages \
  -f "source[branch]=main" -f "source[path]=/"
```

注意：免费账号要求仓库为 Public；`index.html` 必须在仓库根目录（或 Pages 指定的目录）才会成为首页；自定义域名在 Settings → Pages → Custom domain 填。

### 站 2 → Netlify（拖拽）

1. 打开 <https://app.netlify.com/drop>。
2. 把 **`solartime` 整个文件夹**拖进页面（拖单个 html 不行，要拖目录或 zip）。
3. 得到随机域名，进 **Site configuration → Change site name** 改成 `mingli-solartime`，即 `https://mingli-solartime.netlify.app/`。

命令行等价：

```bash
cd static-sites/solartime
npx netlify-cli deploy --prod --dir .
```

拖拽部署没有 Git 关联，改内容后重新拖一次即可；想自动更新就改成 "Import from Git"，Build command 留空、Publish directory 填 `/`。

### 站 3 → Vercel

```bash
cd static-sites/jieqi
npx vercel --prod
```

首次运行会要求登录、确认项目名（如 `jieqi-quickref`）。Framework Preset 选 **Other**，Build Command 留空，Output Directory 用默认（`.`），Vercel 会把它当纯静态目录直接发布，域名形如 `https://jieqi-quickref.vercel.app/`。

也可以在 Vercel 控制台 **Add New → Project** 导入一个只含该 `index.html` 的 Git 仓库，同样把 Framework 设为 Other、Build 留空。

### 站 4 → Cloudflare Pages

控制台（最快）：

1. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Upload assets**。
2. 项目名填 `jiazi`，把 `jiazi` 文件夹（或打包的 zip）拖进去 → **Deploy site**。
3. 得到 `https://jiazi.pages.dev/`。

命令行：

```bash
cd static-sites/jiazi
npx wrangler pages deploy . --project-name=jiazi
```

Direct Upload 项目每次更新都要重新上传；若想 Git 自动部署，选 "Connect to Git"，Build command 留空、Build output directory 填 `/`。

### 想省事：四个站放一个仓库

除 GitHub Pages（一个仓库一个站点根）外，Netlify / Vercel / Cloudflare Pages 都可以把整个 `static-sites/` 目录一起发布，四个站分别走 `/terms/`、`/solartime/`、`/jieqi/`、`/jiazi/` 子路径。这样只有一处要维护，但四个平台分开部署更符合「四个独立小站、分散外链」的目的，推荐按上表分开放。

## 部署后自检清单

- [ ] 首页能直接打开，没有 404、没有构建报错
- [ ] 手机竖屏下不出现横向滚动条
- [ ] terms：输入「伤官」能过滤出结果，分类胶囊可切换
- [ ] solartime：`2026-03-15 16:45`、经度 `116.4` → 结果必须是 `16:30:36`，校正显示 `−14.4 分钟`
- [ ] jieqi：四个年份各 24 行，立春行有「换年」标记，十二「节」行有干支月
- [ ] jiazi：60 张卡片，点开显示纳音/旬/旬空
- [ ] 全页只有页脚一处外链（可用 `grep -c 'href="https://lifeklines.com"' index.html`，结果应为 1）
- [ ] 没有广告位、没有统计脚本

## 本地预览与校验

```bash
cd static-sites/terms && python3 -m http.server 8080
# 浏览器打开 http://localhost:8080
```

语法检查（把内联脚本抽出来交给 node）：

```bash
python3 - <<'PY'
import re, subprocess, pathlib
for f in pathlib.Path('static-sites').glob('*/index.html'):
    js = re.findall(r'<script[^>]*>(.*?)</script>', f.read_text(encoding='utf-8'), re.S)
    for i, code in enumerate(js):
        p = pathlib.Path(f'/tmp/{f.parent.name}_{i}.js'); p.write_text(code, encoding='utf-8')
        r = subprocess.run(['node', '--check', str(p)], capture_output=True, text=True)
        print(f.parent.name, 'OK' if r.returncode == 0 else r.stderr)
PY
```

已验证结果：四页 HTML 标签闭合正常，内联 JS 全部通过 `node --check`；用无头 Chromium 实测——terms 60 张卡片可筛选、solartime 输出 `16:30:36` 且越界经度会报错、jieqi 每年 24 行且 12 个「节」、jiazi 60 张卡片可展开；四页在 390px 宽度下均无横向溢出，控制台无报错。

## 维护提示

- **节气数据只做到 2027 年**，2028 年及以后不要凭印象补写，需重新按天文台数据生成；`jieqi/index.html` 里的数据是纯静态 JSON 结构（`YEARS` 对象），新增年份照抄一份改数值即可。
- 干支月是按「年干推月干」规则预生成的，若要加年份，记得 1 月的小寒/大寒归属**上一年**的干支年。
- 四个站不共享 CSS/JS，各自独立，改一个不会影响其它三个。
- 全站唯一外链是页脚的人生K线链接，新增内容时不要引入其它网址、字体 CDN 或统计代码。
