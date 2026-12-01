# GLOSSARY.md · 命名唯一真相源

> **指代协议**：对话、代码注释、说明页、文档提到实体一律用这里的标准名。遇到「这个/那个/上面的」先复述成标准名再动手。
> 每个给三要素：**中文名 / 英文名 / 简称**。层 id、节点字母、`ADI_` 函数名与存档字段为兼容存档**不改名**，只统一中文显示名。
> 规则与公式细节见 `GAME-MECHANICS.md`；函数位置按名字 Ctrl+F `js/layers/core.js`；工程约定见 `AGENTS.md`。

## 1. 层（layer）

侧边栏层（`row:"side"`）：

| 中文名 | 英文名 | 简称 / id | 位置 | 说明 |
|---|---|---|---|---|
| 统计 | statistic | Stat / `stat` | 1 | 只读数据页（反物质 / 每秒产量 / 游玩时间），不参与计算 |
| 自动化 | Automation | Auto / `auto` | 2 | 22 个挑战解锁的开关（C1–C13 / IC1–IC8，NG 不重置） |
| 新游戏 | New Game | NG / `ng` | 3 | 重置层：清除 `stat`/`pu`/`ng`/`auto` 外一切，每次 +1 NG 点 |
| 永久升级 | Permanent Upgrade | PU / `pu` | 4 | 买断（PU0.1 / PU0.2 花反物质；PU1.1 花 1e85 IP；PU1.2 花 1e320 IP） |

树层（`row` / `displayRow` 从 0 起）：

| 中文名 | 英文名 | 简称 / id | 位置 | 说明 |
|---|---|---|---|---|
| 反物质 | Antimatter | AM / `a` | 0 / 0 | 主资源层，资源 = `player.points` |
| 挑战 | Challenge | C / `ch` | 0 / 1 | 普通挑战 C1–C13 |
| 无限 | Infinity | I / `inf` | 1 / 0 | 重置层：清反物质层全部，**不动挑战层**，换 IP |
| 复制品 | Replicanti | Rep / `rep` | 1 / 1 | 资源 `player.rep.points`（初值 1）；每间隔秒 × 复制能力；倍率 `(lg(10+Rep))^3` 接进 ID |
| 无限挑战 | Infinity Challenge | IC / `ic` | 1 / 2 | IC1–IC8，目标 `1e(308×n²)` |

约定：层一律写「标准名 + id」（如「反物质层（`a`）」）；顺序由 `position` 决定；连线由 `branches` 决定（纯视觉）：`a → C / I`、`inf → Rep`、`rep → IC`。`inf` / `rep` / `ic` 在 1 NG 点里程碑前 `layerShown()` 返回 false，其余层始终显示。

## 2. 挑战 / 里程碑 / 重置

- 挑战写 `C<n>`（普通）/ `IC<n>`（无限），禁写 `c13`、`13挑战`。
- 四种标注不可互换：`C[n]B`（完成奖励，永久）/ `C[n]C`（进行中限制）/ `IC[n]B` / `IC[n]C`。
- **NG 里程碑**（NG Milestone）：1 NG 点与 2 NG 点两项，文本相同「解锁很多新的内容」；1 NG 点实际解锁 `inf`/`rep`/`ic` 显示、Nerf1.1 + Nerf1.2 + Nerf1.3 生效、PU1.1 / PU1.2 显示，2 NG 点无额外机制。
- **A0D**（第 0 反物质维度）：PU1.1 解锁；数量存 `player.a.prod0`（≥1）；自产 = `数量^0.5 × 全体倍率^0.5`，不吃 Tickspeed；其数量乘进 Tickspeed 倍率。

| 中文名 | 英文名 | 简称 | 层 | 清什么（口径级） | 收益 / 花费 |
|---|---|---|---|---|---|
| 维度献祭 | Dimensional Sacrifice | DS | `a` | A1D–A7D 生产累积（购买次数保留，A8D 不动） | `DSMult = (log10(A1D数量)÷7)^2`，只乘 A8D |
| 维度提升 | Dimension Boost | DB | `a` | 所有维度（次数+累积）、Tkspd、反物质归 0、DS 归 1；保留 DB/TB/G 次数与 dsCount | 花 A8D；`DBMult = 3^effPcs`，乘所有维度 |
| 计数频率强化 | Tickspeed Boost | TB | `a` | DB 及之前一切（次数+累积、Tkspd、DS、DB、反物质归 0）；保留 TB/星系/献祭次数 | 花 A8D；效果加在 Tkspd 有效购买数：`4×TB + 10×TB^0.75`；NG1 解锁；被星系重置 |
| 星系 | Galaxy | G | `a` | 所有维度、Tkspd、DS 归 1、DB 归 0、TB 归 0、反物质归 0 | 花 A8D；只抬 Tkspd 底数 `Geffect1/2` |
| 保底 | Anti-stall | — | `a` | 不重置 | 没有 A1D 又买不起时，反物质补到 1 个 A1D 的价格 |
| 新游戏 | New Game | NG | `ng` | 除 `stat`/`pu`/`ng`/`auto` 外所有层 | 每次 +1 NG 点 |
| 无限 | Infinity | I | `inf` | 反物质层全部（次数+累积、Tkspd、DS、DB、星系、反物质归 0）；不动挑战层 | 门槛 AM ≥ 1.79e308；得 IP |

约定：「清什么」写到口径一级（清数量 / 清购买次数 / 清点数），收益写明乘在谁身上（DS 只乘 A8Dmult）。

### 2.1 永久升级（PU）

| 编号 | 名称 | 价格 | 效果 |
|---|---|---|---|
| PU0.1 | 维度自强 | 1e69 反物质 | 所有维度倍率 ×`(1 + 0.25×自己effPcs)^2 × (1 + 0.1×同种维度总有效购买数)` |
| PU0.2 | 历史之力 | 1.79e308 反物质 | 所有反物质维度倍率 ×`(log10(历史最高反物质))^0.75`，显示在按钮上 |
| PU1.1 | 第零维度 | 1e85 IP | 解锁 A0D：自产 `数量^0.5 × 全体倍率^0.5`、不吃 Ts，数量 ×进 Ts 倍率；NG1 后显示 |
| PU1.2 | 效果待 YG 定名 | 1e320 IP | 1 NG 点后显示，花 `player.inf.points`；Tickspeed MultpP 加值 = `0.02×已购 PU 数量` |

- 显示名（YG 2026-11-27 重编号）：PU0.1 / PU0.2 / PU1.1 / PU1.2（原称 PU1.1 / PU1.2 / PU2.1 / PU2.2）。**存档 id 与函数名不改**：id `11`=PU0.1、`12`=PU0.2、`21`=PU1.1、`22`=PU1.2；`ADI_pu11Mult` 仍是 PU0.1、`ADI_pu12Effect`/`ADI_pu12Mult` 仍是 PU0.2。显示名统一走 `ADI_puDisplayName(id)`。
- 买断制，任何重置都不清 `player.pu.upgrades`；PU0.1/PU0.2 花反物质（`currencyInternalName: "points"`），PU1.1 / PU1.2 花 IP（`currencyInternalName: "points"` + `currencyLayer: "inf"`，即 `player.inf.points`）。
- **NG 门槛口径**：已购买 PU 数 ≥ 需求数；需求按 NG 次数逐档指定 `[2, 4, 6, 9]`（索引 = 已完成 NG 次数，表尾沿用至 YG 给下一档）；四个 PU 均已定价（含 PU1.2 的 1e320 IP）。

### 2.2 削弱（Nerf）

| 编号 | 生效条件 | 对象 / 公式 |
|---|---|---|
| Nerf1.1 | 1 NG 点里程碑 | AD Basecost ×`(5×2^序号)^(NG点)`（`ADI_nerf11Mult(i)`）；Tkspd Basecost ×`3^(NG点)`（`ADI_nerf11TsMult()`）；未达成 ×1 |
| Nerf1.2 | 1 NG 点里程碑（NG=0 自动退化为原式） | IP gain = `10^(log10(当前反物质) ÷ (300+20×NG点^2))`（`ADI_infIPGain()`） |
| Nerf1.3 | 1 NG 点里程碑 | 星系（id33）：**价格购买数 ×1.11**（`ADI_pricePcs`，作用于 pricePcs）；未达成 ×1 |

Nerf 编号与 PU 不同源（`Nerf1.1` ≠ `PU1.1`）。公式由 YG 给，只改 core.js 对应函数体并接进目标公式。

## 3. 资源

| 中文名 | 英文名 | 简称 | 存档字段 | 说明 |
|---|---|---|---|---|
| 反物质 | Antimatter | AM | `player.points` | A1D 生产 |
| 反物质维度 | Antimatter Dimension | A1D–A8D | 购买次数 `player.a.buyables[11–24]`；生产累积 `player.a.prod1…prod8` | 数量现算 = effPcs + 生产累积，不单独存；A1D→AM，A(n)D→A(n−1)D |
| 计数频率 | Tickspeed | Tkspd | `player.a.buyables[31]` | 8 个维度产量都乘它 |
| 计数频率强化 | Tickspeed Boost | TB | `player.a.buyables[34]` | 无 MultpP；把 Tkspd 有效购买数加 `4×TB + 10×TB^0.75` |
| 新游戏点 | New Game Point | NG | `player.ng.points`（`type:"static"`） | 每次 NG +1，永不减少 |
| 无限点数 | Infinity Point | IP | `player.inf.points` | 无限重置产物；NG 会清（层级链 NG > I > AM） |
| 无限维度 | Infinity Dimension | ID1–ID8 | 生产累积 `player.inf.idAmt1…idAmt8`；购买次数 `player.inf.buyables[21–28]` | 花 IP；链式产 Infinity Power；产量 = amt × IDmult |
| Infinity Power | Infinity Power | IPW / power | `player.inf.power` | ADMult ×`max(1,power)^2.5`（IC7C 指数 ÷5 → ^0.5）；无限重置清零 |
| 无限升级 | Infinity Buyable | IPB1.1–1.3 | `player.inf.buyables[11–13]` | 花 IP；改 DBMult / ADMult 底数 / IP gain |
| 无限升级 | Infinity Upgrade | IU1.1–3.3 | `player.inf.upgrades[11–19]` | 固定 IP 价一次性买断；9 项效果见 `GAME-MECHANICS.md` §5 |
| 无限次数 | Infinity Times | IT | `player.inf.times` | 每次无限重置 +1；IU2.1 输入，IU3.3 每秒 +1%；**永不重置**（NG 也保留），统计界面显示 |

**IP（无限点数）/ IT（无限次数）/ IPW（无限力量）是三个不同资源；C13（普通挑战）≠ IC3（无限挑战）。**

## 4. 四类数量（最高优先级口径）

| # | 中文名 | 英文名 | 简称 | 用途（只在这一处用） |
|---|---|---|---|---|
| ① | 购买次数 | purchase (count) | `pcs` | 只表示买到第几个，不直接进价格/效果公式 |
| ② | 有效购买数 | effective purchase | `effPcs` | 效果计算（效果公式只认它） |
| ③ | 价格购买数 | price purchase | `pricePcs` | 价格增长（价格公式只认它） |
| ④ | 数量 | amount | `amt` | 维度生产（生产公式只认它） |

初始 `effPcs = pricePcs = pcs`；②③ 只允许在 `ADI_effPcs` / `ADI_pricePcs` 一个函数体内改，变化项不再包子函数；④ 不是 buyable 等级，各层自存。禁写 `数量^pcs`、`价格用 effPcs`、`效果用 amt`，也不许用裸词「数量」指代其中任何一个。

## 5. 运算顺序与「不许再包函数」

顺序固定：**加减 → 乘除 → 乘方**。

- **有底数的幂一律写在乘除处**（底数/指数是常量、函数或变量都算）：`MultpP^effPcs`、`Basecost^pricePcs`、`3^effPcs`、`1.01^G`、`10×TB^0.75`、`(log10÷7)^2`、`10^(…)`。
- **乘方处只放「无底数、对最终结果生效」的幂**（`v = 整体.pow(x)`）——本项目暂无，所有「第三步：乘方」都是空的。
- 幂只是某个加数的内部构成时归**加减**处（DB / G / TB 价格里的 `(Scalebase×pricePcs)^2`）。
- 一个值 = 一个函数 + 三段代码；允许自造 `effPcs` / `pricePcs` / 升级效果这类「值」函数，**不允许**把变化项或单步运算再包成子函数（如 `ADI_effPcsBonus` 已按此原则删除）。仅当中间量被多处复用（如 DB 效果）才抽函数。
- sim 有源码级自检：扫「第三步：乘方」标记，其后函数体不得出现 `.pow(`。
