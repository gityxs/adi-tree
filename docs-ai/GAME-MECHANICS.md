# GAME-MECHANICS.md · 游戏规则与公式（v0.2.2）

> 只讲**游戏怎么算**。实现真相在 `js/layers/core.js`；改数值/公式后同步 `ui-text.js` 说明页与本文件。
> 命名/简称见 `GLOSSARY.md`；工程约定见 `AGENTS.md`；引擎能力见 `TMT-functions.md`。

## 1. 四类数量口径

| 口径 | 用途（只在这一处用） | 实现 |
|---|---|---|
| `pcs` | 只表示买到第几个，**不进公式** | `ADI_pcs(layer,id)` |
| `effPcs` | 效果公式只认它 | `ADI_effPcs` = pcs + 增益 |
| `pricePcs` | 价格公式只认它 | `ADI_pricePcs` = pcs − 减项 |
| `amt` | 生产公式只认它 | 各层自存字段（如 `player.a.prodN`） |

初始 `effPcs = pricePcs = pcs`。每个值 = **一个函数 + 三段**：加减 → 乘除 → 乘方；变化项直接写在函数体里，不再包子函数。有底数的幂（底数/指数为常量、函数或变量）归**乘除**；属于某加数内部构成的幂归**加减**；只有"无底数、作用于最终结果"的幂归**乘方**——本项目暂无，乘方步全空。写公式必须标口径（`价格 = …^pricePcs`、`效果 = …^effPcs`、`产量 = amt × …`），禁写裸「数量」。

## 2. 反物质层 `a`

链：A1D 产反物质；A(n)D 产 A(n−1)D（n=2…8）。
`ADMult = MultpP^effPcs`；**产量 = 数量 × ADMult × Tkspd**；**数量 = effPcs + 上一维度本 tick 生产累积**（存 `player.a.prod1…8`）；同 tick 先算完全部增量再统一累加。

**A0D（第 0 维度，PU1.1 解锁）**：数量存 `player.a.prod0`（初值 1，解锁后 ≥1）；**自产 = 数量^0.5 × 全体倍率^0.5 × diff**，**不吃 Tickspeed**；数量乘进 Tickspeed 倍率。A0D 倍率 = `(DBMult × C2B × C3B × C7B × Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.5`；IC4B 达成后再整体 `^1.05`。其中 PU0.1 全体项 = `1+0.1×8维总有效数`（需买 PU0.1）。**不吃** C3C 惩罚 / IC4C / 专属倍率（`MultpP^effPcs` / PU0.1 自己那项 / DSMult / IC7C Rep）。

| 维度 | MultpP | Startcost | Basecost | Basescale |
|---|---|---|---|---|
| A1D | 2.125 | 10 | 1e2 | 3 |
| A2D | 2.25 | 100 | 1e3 | 4 |
| A3D | 2.375 | 1e4 | 1e4 | 6 |
| A4D | 2.5 | 1e7 | 1e6 | 9 |
| A5D | 2.625 | 1e11 | 1e9 | 13 |
| A6D | 2.75 | 1e15 | 1e12 | 18 |
| A7D | 2.875 | 1e20 | 1e15 | 24 |
| A8D | 3 | 1e25 | 1e20 | 31 |

- **价格**：`A[n]Dcost = Startcost × Basecost^pricePcs × Basescale^((pricePcs ÷ 7)^2)`，每维独立常量与函数。
- **Tkspd**：MultpP 1.13 / Startcost 1 / Basecost 20 / Basescale 3。
  效果 = `Tkspd_upg_effect^effPcs`，`Tkspd_upg_effect = (1.13 + C9B + Geffect1 + PU1.2加值) × Geffect2`（G=0 且无加成时 1.145）；
  价格 = `1 × 20^pricePcs × 3^((pricePcs ÷ 7)^2)`。
- **免费购买**：AM > 1.79e308 → 买 AD/Ts 不扣费；IP > 1e1000 → 买 ID 不扣 IP。只免花费不免门槛（仍需 `points ≥ cost`，不足按钮灰、买满停）。里程碑锁存标记 `adiAmFree` / `adiIdFree`，数值回落不失效；前者在无限 / NG 重置清，后者只在 NG 清。
- **TB 保留 AM 里程碑**（inf 层，id 12）：TB 购买数达 30 → TB 重置保留反物质（`ADI_doTBReset` 传 `keepAM=ADI_tbKeepAM()`）。锁存标记 `adiTbKeepAM` 跨 TB / 星系 / 无限重置保留，只在 NG 重置清。与 C12B 保留 DB 可叠加。
- **保底**：A1D 数量 = 0 且反物质 < A1D 单价 → 每 tick 把反物质补到正好 1 个 A1D 的价格（只补钱，不代点购买）。
- **维度献祭 DS**：清 A1D–A7D 生产累积（购买次数保留，A8D 不动）；`DSMult = (log10(献祭前 A1D 数量) ÷ 7)^2`，只乘 A8D 倍率；初值 1。条件：有 A8D 且本次收益严格更高。
- **维度提升 DB**：花 A8D；重置所有维度 + Tkspd + DS + 反物质，保留 DB / TB / G 次数。`DBMult = 3^effPcs` 乘所有维度；价格 = `2 + 1.25×pricePcs + (0.2×pricePcs)^2`。
- **计数频率强化 TB**：花 A8D，需 1 NG 点。重置 DB 及之前一切（维度 / Tkspd / DS / DB / 反物质），保留 TB、星系与献祭次数；会被星系重置。**达成「TB 购买数达 30」里程碑后 TB 重置保留反物质**（见第 3 节）。无 MultpP，效果加在 Tkspd 有效购买数上：第一效果 `4×TB`，第二效果 `10×TB^0.75`（C12C 系数 −6）；即 `Tkspd 效果 = Tkspd_upg_effect^(Tkspd有效数 + 4×TB + 10×TB^0.75)`。价格 = `3 + 2×pricePcs + (0.4×pricePcs)^2`。
- **星系 G**：花 A8D；重置所有维度 + Tkspd + DS + DB + TB + 反物质，保留星系次数。`Geffect1 = 0.015×(1+G)^1.5`、`Geffect2 = 1.01^G`，只改 Tkspd 底数，不动维度倍率。价格 = `4.1 + 4.5×pricePcs + (0.8×pricePcs)^2`。
- **永久升级 PU**（买断，任何重置都不清）：
  - PU0.1（1e69）：所有维度倍率 × `(1 + 0.25×自己effPcs)^2 × (1 + 0.1×同种维度effPcs之和)`；对**反物质维度（A1D–A8D）与无限维度（ID1–ID8）各自独立生效**——两组各用自己的 effPcs 算自己那项、各自的 8 维 effPcs 之和算全体项（`ADI_pu11IdMult(i)` + `ADI_idTotalEffPcs()`）。
  - PU0.2（1.79e308 反物质）：所有反物质维度倍率 × `(log10(历史最高反物质))^0.75`。
  - PU1.1（**1e85 IP**，花 `player.inf.points`）：解锁第 0 反物质维度 A0D（见第 2 节），NG1 后显示。
  - PU1.2（**1e320 IP**，花 `player.inf.points`）：NG1 后显示；Tickspeed MultpP 加值 = `0.02 × 已购 PU 数量`（买 PU1.2 后生效，接进 `ADI_tsUpgEffect()`）。
  - 挂载顺序（A8D）：DSMult → DBMult → PU0.1 → PU0.2。
- **永不重置**：`player.timePlayed`、`player.maxPoints`、`player.devSpeed`。

## 3. 新游戏 NG

- **门槛**：已购买 PU 数 ≥ 需求数；需求按 NG 次数逐档由 YG 指定 `ADI_NG_REQUIREMENTS = [2, 4, 6, 9]`（索引 = 已完成 NG 次数；超出表尾沿用最后一档，等 YG 给下一档）。四个 PU 都有价格（PU0.1/0.2 花反物质，PU1.1 花 1e85 IP，PU1.2 花 1e320 IP）。
- **收益**：每次 +1 NG 点（`ADI_NG_GAIN = 1`），`player.ng.points` 只增不减。
- **重置范围**：除 `stat`/`pu`/`ng`/`auto` 外所有已注册层全清（含反物质层、挑战、无限、复制品、无限挑战），新层自动纳入。`timePlayed`/`maxPoints`/`devSpeed` 天然保留；反物质归 0 后由保底补回；挑战状态置空。
- **里程碑（永久）**：1 NG 点与 2 NG 点两项，文本相同：「解锁很多新的内容」。1 NG 点实际解锁 `inf` / `rep` / `ic` 显示、Nerf1.1 / 1.2 / 1.3 生效、PU1.1（1e85 IP）/ PU1.2（1e320 IP）显示；2 NG 点里程碑暂无额外机制。
  - Nerf1.1：AD Basecost × `(5×2^序号)^(NG点)`（i=维度序号）；Tkspd Basecost × `3^(NG点)`。
  - Nerf1.2：`IP gain = 10^(log10(当前反物质) ÷ (300 + 20×NG点^2))`。
  - Nerf1.3：星系的**价格购买数 ×1.11**（`ADI_pricePcs("a",33)`，作用于 pricePcs）。

## 4. 无限 `inf`

- **门槛**：当前反物质 ≥ 1.79e308（取重置前的值，不取整）。
- **收益 IP**：`10^(log10(当前反物质) ÷ (300 + 20×NG点))`（即 Nerf1.2；引擎 `addPoints` 入账）。**任何挑战中（C1–C13 / IC1–IC8）无限重置都不获得 IP**，重置本身照常。
- **重置范围**：反物质层全部 + 反物质归 0；`rep` 数量与计时清空、升级保留；`inf.power` 清零、ID 数量回 `pricePcs`；不动挑战层及 `ic`/`pu`/`ng`/`stat`/`auto`。层级链 NG > I > AM，NG 清 IP。
- **无限次数**：`player.inf.times`，每次无限重置 +1、IU3.3 每秒再加本次可获次数的 1%；C13B 完成后本次可获次数 = 最高 DB^0.5（保底 1），否则 1。**永不重置**（含 NG 重置：清 inf 层前先存、清完还原）；统计界面显示。

## 5. 无限维度 ID / 无限升级

- **ID 常量**（照旧版 v0.1.20）：

| 维度 | MultpP | Startcost | Basecost | Basescale |
|---|---|---|---|---|
| ID1 | 15 | 1e8 | 1e3 | 4 |
| ID2 | 20 | 1e11 | 2e4 | 10 |
| ID3 | 25 | 1e16 | 1e6 | 30 |
| ID4 | 30 | 1e25 | 1e8 | 100 |
| ID5 | 35 | 1e40 | 3e12 | 400 |
| ID6 | 40 | 1e100 | 1e16 | 2.5e3 |
| ID7 | 45 | 1e150 | 1e24 | 4e4 |
| ID8 | 50 | 1e240 | 1e30 | 1e6 |

- **ID**：价格 = `Startcost × Basecost^pricePcs × Basescale^((pricePcs ÷ 7)^2)`；效果 = `MultpP^effPcs × (lg(10+Rep))^3 × PU0.1倍率`（PU0.1 对 ID 的两项，见第 4 节；需买 PU0.1）；产量 = `amt × IDmult`（**不吃 Tickspeed**）。IC1B：效果 ×`log10(Tickspeed 效果)`（对所有开启对应自动化的 ID 生效，跨 NG 保留）；IC6C：Rep 因子改除数；IC8C 不再让 ID 倍率 ×0。Infinity Power 效果：`ADMult × max(1, power)^2.5`（IC7C 指数 ÷5 → ^0.5；IC8C 指数 ×0 → 效果归 1；IC8B +0.5）。
- **IPB**（花 IP，价格用 `costPcs`）：

| 编号 | 效果 | 价格 | 接入点 |
|---|---|---|---|
| IPB1.1 | DBMult 底数 × `(1 + 0.2×effPcs^0.75)` | `6^(1+costPcs)` | `ADI_dbMult()` |
| IPB1.2 | ADMult 底数 × `(1 + 0.15×effPcs)` | `10^(costPcs²)` | 8 个 `ADI_A<n>Dmult()` |
| IPB1.3 | IP gain × `2^effPcs` | `16^(costPcs^1.1)` | `ADI_infIPGain()` |

- **IU**（固定价一次性买断，3×3，花 IP）：

| 编号 | 效果 | 价格 | 接入点 |
|---|---|---|---|
| IU1.1 | AD 倍率 × `(log10(10 + 4×游玩分钟))^2` | 100 | 8 个 ADMult |
| IU1.2 | AD 价格 ÷ `(1+IP)` | 325 | 8 个 ADcost |
| IU1.3 | TB 第一效果系数 4→6 | 2880 | `ADI_tbEff1()` |
| IU2.1 | AD 的 effPcs + `2×log10(1+无限次数)` | 666 | `ADI_effPcs("a",11–24)` |
| IU2.2 | Tkspd × `2^(完成挑战数)`；完成数 = 普通数 + 2×IC 数 | 4444 | `ADI_tsMult()` |
| IU2.3 | AD 倍率 × `IP^0.1 × (log10(100+IP))^2` | 114514 | 8 个 ADMult |
| IU3.1 | Tkspd 有效数量 + `8×星系有效数量` | 1e270 | `ADI_tsEffPcs()` |
| IU3.2 | DB / TB / G 的 effPcs + `0.4×(log10(10+IP))^0.4` | 1e233 | `ADI_effPcs("a",32/33/34)` |
| IU3.3 | 每秒自动获得本次可获无限次数的 1% | 1e8 | `inf.update(diff)` |

  按钮显示口径：效果一律以「当前：」开头；小于 1 的价格系数（IU1.2）显示**倒数**（即实际除数，避免精度不足显示 0.00）；加项类（IU2.1 / IU3.1 / IU3.2）显示 `+[n]`；IU3.3 显示 `+[n]/s`。


- 资源初值 **1**（重置后按 1 计），计时器按秒累加；两条升级花 IP。
- **间隔** = `2 × (1 + 0.01×lg(1+Rep)) × 2^(lg(1+Rep)/500) × 0.95^effPcs` 秒；**能力** = `1 + effPcs/100`；每间隔秒 Rep 数量 × 能力。
- 价格：RepU1 = `10^(70 + 16×pricePcs + (pricePcs÷7)^2)`；RepU2 = `10^(70 + 8×pricePcs + 0.2×(pricePcs÷7)^1.5)`。
- **Rep 倍率** = `(lg(10+Rep))^3`，乘进每个 ID 倍率。
- 无限重置清数量与计时、等级保留（IC7B 完成后不清）；NG 重置会清。

## 7. 挑战

普通挑战 C1–C13：目标统一 `1.79e308`，进/出都走完整反物质层重置（不送 IP / 无限次数）；完成 B 奖励永久生效，C1B–C12B 解锁自动化。

| 挑战 | 挑战效果 (C) | 完成奖励 (B) |
|---|---|---|
| C1 | A1D 数量^(0.5/效果数) ×0.5 | Startcost ÷4^完成数 + 自动 A1D |
| C2 | ADMult ÷3^序号 | ×(1 + DB×0.1 + TB×0.25 + G×0.5)^2 + 自动 A2D |
| C3 | 买维度/Ts 后倍率降至 0.1%，每秒 +0.1% | ×(1 + 0.1×本次无限秒数) + 自动 A3D |
| C4 | MultpP^0.75 | MultpP +0.1 + 自动 A4D |
| C5 | costPcs ×1.25 | Basecost ×0.95 + 自动 A5D |
| C6 | A7D/A8D 倍率 ×0；DB/星系改吃 A6D 且价格 ×2 | DB/TB/G Basecost ×0.95 + 自动 A6D |
| C7 | 奇数维度数量^(0.75/效果数) ×0.5 | ×`(Π(n=0..8) log10(100+AnD数量))^0.5` + 自动 A7D；A0D 倍率照旧调用该因子（整体再 ^0.5 → 实际 ^0.25） |
| C8 | DB/星系失效；献祭倍率相乘且重置所有维度（A1D–A8D 购买次数 + 生产累积全清，Tkspd/DB/G 不动） | 献祭倍率 ×(1+献祭前 A8D 有效数量)^3 + 自动 A8D |
| C9 | Ts 有效数 ×0.5（不取整） | Ts MultpP +0.01 + 自动 Ts |
| C10 | DB 效果失效；AD 价格 ÷ DBMult^2 | DB 保留当前反物质 + 自动 DB |
| C11 | 星系效果 ×0.2 | 星系第一效果系数 +0.005 + 自动星系 |
| C12 | TB 第一效果 ×0；第二效果系数 −6 | TB 保留 DB 数量 + 自动 TB |
| C13 | 偶数 AD 倍率 ×0；奇数维度链式生成；IU 全失效 | 被动 IP = 可获IP×0.01%/(lg(1e10+可获IP))^2；无限次数 = 最高 DB^0.5（保底 1） |

IC1–IC8：目标 `10^(308×n²)`，进出 fullReset；IC1C 同时生效 C1/C2/C3/C4/C5/C9/C11/C12（奖励不叠加）；每个 IC 完成 = 2 个额外普通完成数；挑战中无限重置无 IP。

| 挑战 | 挑战效果 (C) | 完成奖励 (B) |
|---|---|---|
| IC1 | 同步上述 8 条 CnC | 自动 I1D；ID 倍率 ×`log10(Tickspeed 效果)`（对开启对应自动化的 ID 生效） |
| IC2 | 只能自动献祭，间隔 `0.2×max(1,DS次数)` 秒；DS 倍率 ×`A1D^0.25`；DB/TB/G 有效数 ×0.25 | 自动 I2D/DS；DS 倍率 ×`A1D^0.02`；DS 不重置 |
| IC3 | Ts 有效数 ^0.75；Ts 效果 ×`1.1^G` | 自动 I3D；星系第二效果底数 +0.005 |
| IC4 | ADMult ^0.75 | 自动 I4D；ADMult ^1.05 |
| IC5 | DB/TB/G 价格 pcs ×1.5 | 自动 I5D；DB/TB/G 的效果 pcs ×1.05 |
| IC6 | 复制品升级效果 pcs = 10；Rep 因子改为除数 | 自动 I6D；复制速度 ×`(Ts有效数量^0.25)` |
| IC7 | Power 指数 ÷5（2.5→0.5）；ADMult ×`Rep^0.5` | 自动 I7D；复制品不被无限重置 |
| IC8 | 无限力量效果指数 ×0（效果归 1）；星系有效数 ×0.3；DB 有效数 = DB基础 × 星系有效数（星系已×0.3） | 自动 I8D；Power 指数 +0.5 |

> 自动化：A1D–A8D / Ts 每帧买满；DB/TB/G、DS、ID 每 0.05s 一轮，DB/TB/G 按 **G > TB > DB** 买满。C13B 被动 IP 属自动化，无限次数增加才是奖励。
