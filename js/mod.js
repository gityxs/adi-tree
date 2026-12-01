// ADI-Tree-by-LSP（TMT 2.7 引擎，含 break_eternity 大数）
// 铁律：所有数值 / 公式由 YG 指定。这里不放任何「平衡参数」，也不从旧项目照抄数值。
// 本文件只管 mod 级配置、文件加载顺序、版本号；机制常量与计算函数在 js/layers/core.js。

const modInfo = {
	name: "ADI-Tree-by-LSP",
	id: "adi-tree-by-lsp",   // localStorage 存档 key；与旧项目（lsps-adi-tree）完全隔离
	author: "LSP",
	pointsName: "反物质",
	// 加载顺序不能乱：core（常量+函数）→ ui-text（说明页文字）→ side（侧边栏层）
	// → 按树行 row1/row2/row3 → tree.js 最后
	modFiles: [
		"layers/core.js",
		"layers/ui-text.js",
		"layers/side.js",
		"layers/row1.js",
		"layers/row2.js",
		"layers/row3.js",
		"tree.js",
	],

	discordName: "",
	discordLink: "",
	initialStartPoints: new Decimal(10),
	offlineLimit: 1,
}

let VERSION = {
	// 与 git tag 同步；YG 未指定版本号时每次对话只递增最后一位
	num: "0.2.2",
	name: "ADI-Tree-by-LSP",
}

let changelog = `<h1>更新日志</h1><br>
	<h3>v0.2.2</h3><br>
	NG 门槛改为逐档指定（2/4/6/9，下一档等 YG 给）；两个 NG 里程碑文案改为「解锁很多新的内容」；PU1.2 效果接 Tickspeed MultpP +0.02×PU 数量；Nerf1.1 指数改 NG 点、Nerf1.2 分母改 300+20×NG点²；游戏内说明页所有星号改乘号。<br><br>
	<h3>v0.2.1</h3><br>
	UI：删除 PU 主页全部说明文字与四个升级的 tooltip（只保留升级按钮，纯文案）。<br><br>
	<h3>v0.2.0</h3><br>
	NG / PU 说明页按草稿重写；NG 里程碑文本改为「解锁一些新升级、新层级、新机制、新削弱、新永久升级」并新增 2 NG 点同文案里程碑；PU1.2 定价 1e320 IP（花 IP、效果仍待定）；统计页文案精简并补 PU 永久保留一句。<br><br>
	<h3>v0.1.119</h3><br>
	UI 文案：NG 主页只留 NG 点（本层色放大）与重置按钮下方一句说明，删除其余文案；自动化主页删解锁数与解锁说明，自动化说明页补两句总述；复制品说明页标题去「花 IP」（纯文案）。<br><br>
	<h3>v0.1.118</h3><br>
	UI 文案：IPB1.1 按钮显示加成后 DBBase、IPB1.2 显示 AD MultpP；说明页补 ID 的 Startcost/Basecost/Basescale、删 IPB 小标题；复制品主页精简为三句（数量与 ID 倍率放大并上本层色）、两个 Buyable tooltip 只留有效购买数；无限挑战主页删目标文案（纯文案）。<br><br>
	<h3>v0.1.117</h3><br>
	UI：IPB/ID tooltip 只显示有效购买数、IPB 公式移入说明页、ID 按钮文字放大、无限层两里程碑交换显示顺序（纯文案/样式）。<br><br>
	<h3>v0.1.116</h3><br>
	UI 文案：DB/TB/G tooltip 加有效购买数；8 个层级 tooltip 只留名称；13 个挑战元数据按说明页重写；无限界面顶端改三句、底端清空；无限说明删「买 ID 不扣 IP」（纯文案）。<br><br>
	<h3>v0.1.115</h3><br>
	UI 调整：一键买满 / Tickspeed / DS / DB / TB / G 按钮文本加大；顶端只留反物质与产量（反物质用本层级颜色、数字放大）；DB 按钮显示当前倍率（纯文案/样式）。<br><br>
	<h3>v0.1.114</h3><br>
	UI 调整：维度按钮字号调大、维度/Tickspeed tooltip 只显示有效购买数、A0D 解锁前不显示、DS/DB/TB/G tooltip 精简、里程碑去掉 tooltip 与括号说明（纯文案/样式）。<br><br>
	<h3>v0.1.113</h3><br>
	IC8C 星系效果数量 ×0.2 → ×0.3；策略模拟的无限挑战改为遍历轮（未完成 IC 依次试、失败下轮重试）。<br><br>
	<h3>v0.1.112</h3><br>
	策略模拟工具修正四个漏算：inf 层 update 恢复（Power 不再恒 0）、C13B 被动 IP 入账、自动 13 解锁后开启、诊断 id 修正（不改玩法数值）。<br><br>
	<h3>v0.1.111</h3><br>
	策略模拟工具更新：测试时 DB/TB 不重置、自动化只开不关、IP 够就买 ID、IC 按 DB/TB/G 停滞 1min 放弃。<br><br>
	<h3>v0.1.110</h3><br>
	策略模拟工具更新：无限后立刻买 IU/IPB/RepU；1 IU 或 3 次 IPB 触发一轮挑战轮（未完成普通挑战依次试 1min），轮结束后回到无限。<br><br>
	<h3>v0.1.109</h3><br>
	策略模拟工具补 NG 流程：买够 PU 立刻 NG、NG0 忽略 TB / 不做无限与 IC（修正「没 NG 就无限」的错误模拟）。<br><br>
	<h3>v0.1.108</h3><br>
	新增策略流程模拟工具 tools/sim_strategy.mjs（不改玩法数值）。<br><br>
	<h3>v0.1.107</h3><br>
	条件效果写法统一：ADI_puHas 改走原生 hasUpgrade；IU3.3 的 update 守卫改走 ADI_iuOn（修复 C13C 绕过）。<br><br>
	<h3>v0.1.106</h3><br>
	代码全量重命名：ADL→ADI；存档锁存字段 ad*→adi*；购买数/价格购买数/有效购买数局部变量加内容前缀。<br><br>
	<h3>v0.1.105</h3><br>
	C7B 改为 A0D–A8D 各取 log10(100+该维数量)，9 项叠乘后 ^0.5，对所有反物质维度生效。<br><br>
	<h3>v0.1.104</h3><br>
	按新草稿重写 C / 无限 / 复制品 / 无限挑战四页说明；统计页说明清空，Auto 说明只留执行频率。<br><br>
	<h3>v0.1.103</h3><br>
	9 个说明页统一 pre 左对齐排版：字体 15px、长行自动折行不再横向滚动；其余 8 页也转为紧凑清单格式。<br>
	PU 四个升级按钮统一尺寸/字号，PU1.2 改用标准 title+description 字段。<br><br>
	<h3>v0.1.102</h3><br>
		- AM 说明页严格按新草稿重排（乘号改 *），改用 &lt;pre&gt; + 等宽字体 + text-align:left 实现网页内左对齐，换行与全角空格缩进原样保留。纯文案改动，不改数值。<br>
	<h3>v0.1.101</h3><br>
		- 其余 8 个说明页（Stat / Auto / NG / PU / C / I / Rep / IC）统一改为 AM 层的紧凑清单格式，按代码补全此前缺的项（IPB1.3、Rep 因子、IC6/IC7 分支、C13C 的 c3Penalty 公式等），并修正三处过时文案（NG 保留层含 auto、Rep 页 IC6/IC7 已接入、C8B 用 A8D 数量非有效数量）。纯文案改动，不改数值。<br>
	<h3>v0.1.100</h3><br>
		- AM 层「说明」页重写为紧凑公式清单格式（口径 → effpcs/costpcs/amt → 倍率 → 价格 → DB/TB/G → Ts → A0D → 产量），按代码补全此前缺的 IU / IC / IPB / Power / C9B·C11B·C13C 等修正项，并修正草稿三处笔误（DSMult 用 log10(A1D数量)、G 无 IC8C、DB/TB/G 价格用 costpcs）。纯文案改动，不改数值。<br>
	<h3>v0.1.99</h3><br>
		- IU3.1 改为「Tkspd 有效数量 +8×星系有效数量」（原价格 ÷log10(100+AM)^2），价格改为 1e270 IP（原 9961）。加项在 C9C/IC3C 之前并入 Ts 有效数量。<br>
	<h3>v0.1.98</h3><br>
		- IU3.2 公式改为 0.4×(log10(10 + IP))^0.4（原 0.1×(log10(IP))^0.25）；IP=0 时加项为 0.4，不再按 0 处理。价格仍 1e233 IP。<br>
	<h3>v0.1.97</h3><br>
		- IU3.2 改为「DB / TB / G 有效数量 +0.1×(log10(IP))^0.25」（原 Startcost −1.5），价格改为 1e233 IP（原 1919810）。IP≤1 时加项按 0 处理。<br>
	<h3>v0.1.96</h3><br>
		- 无限层新增里程碑「TB 购买数达到 30」：达成后 TB 重置保留反物质数量（达成一次永久锁存，TB 次数被星系/无限重置清零也不失效，只在 NG 重置时清除）。里程碑状态在 TB 卡片悬停显示；与 C12B 保留 DB 可叠加。<br>
	<h3>v0.1.95</h3><br>
		- IC8C 改为：无限力量效果指数 ×0（效果归 1）、星系效果数量 ×0.2、DB 效果数量 ×星系效果数量；移除原「ID 倍率 ×0」。IC8B 完成奖励「自动 I8D + Power 指数 +0.5」不变。<br>
	<h3>v0.1.94</h3><br>
		- PU0.1 现对无限维度 ID1–ID8 也生效：与反物质维度同款两项，ID倍率 × (1+0.25×该ID effpcs)^2 × (1+0.1×8个ID effpcs总和)，两组各自独立求和（需买 PU0.1）。<br>
	<h3>v0.1.93</h3><br>
		- A0D 倍率清单重定：吃维度提升 DBMult、C2B、C3B、C7B、无限力量、PU0.1 第二个部分（全体项 1+0.1×8维总有效数，需买 PU0.1）、PU0.2、IU1.1、IU2.3 与 IC4B（整体 ^0.5 后再 ^1.05）；移除 C3C 惩罚，不吃 IC4C 与专属倍率。<br>
	<h3>v0.1.92</h3><br>
		- 性能：修复自动购买 DB 掉帧——免费模式（AM 超门槛）下维度与 Tickspeed 买满改用二分批量跳级，一次写入替代逐次循环最多 2000 次；并去掉 DB / 星系 / TB 购买时重复的全层 tmp 刷新。C10B 免费 + 自动 DB 场景 20 tick 从约 61ms 降到约 19ms，购买结果与逐次买满一致。<br>
	<h3>v0.1.91</h3><br>
		- 界面排版：A0D 显示块移到反物质层 Tickspeed 按钮左边；自动化页改为显式分组——Tickspeed + A1D–A8D 两行、自动献祭/DB/TB/G 一行、被动 IP + I1D–I8D 两行，组间空一行。<br>
	<h3>v0.1.90</h3><br>
		- PU1.1 实装：花 1e85 IP 解锁第 0 反物质维度 A0D（初始数量 1）。A0D 自产 = 数量^0.5 × (全体维度倍率)^0.5，不吃 Tickspeed；A0D 数量乘进 Tickspeed 倍率。全体倍率 = DBMult × PU0.2 × Power × IU1.1 × IU2.3 × C2B × C3B × C7B × C3C 惩罚，再整体 ^0.5；专属倍率不作用于 A0D。<br>
	<h3>v0.1.89</h3><br>
		- IC6 与 IC7 除自动化外的效果互换：IC6C 变「Rep 效果改除数 + 复制品升级 pcs=10」、IC6B 变「复制速度 ×Ts^0.25」；IC7C 变「Power 指数 ÷5 + ADMult ×Rep^0.5」、IC7B 变「无限重置保留复制品」。自动 I6D / 自动 I7D 不变。<br>
	<h3>v0.1.88</h3><br>
		- IC5C 价格 pcs ×1.5 的范围从 AD/Ts/DB/TB/G 缩小为 DB/TB/G；IPB1.1 系数 0.25→0.2。<br>
	<h3>v0.1.87</h3><br>
		- IPB1.1 效果改为 1+0.25×effPcs^0.75（原 ^0.5）；IPB1.2 改为 1+0.15×effPcs（原 1+0.1×effPcs^0.75）。<br>
	<h3>v0.1.86</h3><br>
		- IU1.2 改为 AD 价格 ÷(1+IP)（原 ÷(1+无限次数)^2）；IU1.3 加成 +1→+2（TB 第一效果系数 4→6）。<br>
	<h3>v0.1.85</h3><br>
		- 修复 8 张无限维度卡片的「倍率」只显示基础 IDMult（漏掉 Rep 因子与 IC1B），改为显示实际生效的完整倍率，与产量同源。<br>
	<h3>v0.1.84</h3><br>
		- IC1B 倍率改为对所有开启对应自动化的 ID 生效（原依赖 IC1 完成状态，NG 后失效）；IU2.3 公式改为 IP^0.1×(lg(100+IP))^2。<br>
	<h3>v0.1.83</h3><br>
		- 修复 C13B 的「本次无限最高 DB 峰值」被 DB / G / TB 重置清零的 bug（IU3.3 因此拿不到加成）；C3B 的本次无限计时一并保留。<br>
	<h3>v0.1.82</h3><br>
		- 无限升级按钮显示统一为「当前：」；小于 1 的价格系数（IU1.2 / IU3.1）改显示倒数避免精度问题；IU3.3 显示 +[n]/s。<br>
	<h3>v0.1.81</h3><br>
		- IU2.1 改为 effPcs + 2×log10(1+无限次数)；IU2.3 的 IP^0.1→IP^0.04；无限次数加入统计且永不重置（NG 也保留）；IU1.2/IU3.1 按钮显示倍率形式。<br>
	<h3>v0.1.80</h3><br>
		- C9B Tickspeed MultpP 加成 +0.02→+0.01；C11B 星系第一效果系数加成 +0.01→+0.005。<br>
	<h3>v0.1.79</h3><br>
		- C13B 被动 IP 改为 可获IP×0.01%/(lg(1e10+可获IP))^2；无限次数改为最高DB^0.5；IU3.3 基于本次可获无限次数。同步 DB 倍率 3、PU0.1 价格 1e69 与系数 0.25/0.1。<br>
	<h3>v0.1.78</h3><br>
		- 星系参数改 4.1/4.5/0.8；Nerf1.3 改为星系价格 pcs ×1.11；Rep 升级首价 1e70 IP；ID6-8 起始 1e100/1e150/1e240；无限力量 ^4→^2.5；IC3B 底数 +0.005；IC5B DB/TB/G 效果 pcs ×1.05；IC6C 力量指数 ÷5。<br>
	<h3>v0.1.77</h3><br>
		- Nerf1.3 的 Tickspeed 部分改为作用于最终效果 pcs（含 TB 加成），不再乘在自己的 effPcs 上。<br>
	<h3>v0.1.76</h3><br>
		- 取消 Nerf1.1 的价格购买数 ×1.05；新增 Nerf1.3：Tickspeed 与星系的效果购买数 ×0.9。<br>
	<h3>v0.1.75</h3><br>
		- Nerf1.1 新增：所有反物质维度与 Tickspeed 的价格购买数 ×1.05；AD/Ts/ID/Rep 价格 Basescale 除数 8→7；ID1–8 价格参数与 Rep 升级系数调整。<br>
	<h3>v0.1.74</h3><br>
		- AI 文档收敛为 1 份速览 + 3 份参考，删去交接与提示词模板；完整坑表转入 git 历史。<br>
	<h3>v0.1.73</h3><br>
		- AI 文档集中到 docs-ai 并精简约一半：常驻速览瘦身，规则/命名/交接/引擎手册按需查阅；同步修正维度价格与复制品口径的文本偏差。<br>
	<h3>v0.1.72</h3><br>
		- 游戏规则与公式迁至 docs/GAME-MECHANICS.md 并精简；HANDOFF 只保留交接与工程约定。<br>
	<h3>v0.1.71</h3><br>
		- 清理 HANDOFF 过时状态描述与已完成待办；更新日志只保留玩法/数值/机制变更。<br>
	<h3>v0.1.70</h3><br>
		- DB / TB / G 价格公式改为 Startcost + Basecost×pcs + (ScaleBase×pcs)^2；参数 DB 2/1.25/0.2、TB 3/2/0.4、G 5.05/4.25/0.75。<br>
	<h3>v0.1.69</h3><br>
		- C8C：献祭重置所有维度（A1D–A8D 购买次数 + 生产累积全清），倍率仍为 当前 × 获得。<br>
		- 任何挑战中（普通 / 无限）进行无限重置都不获得 IP；重置本身照常执行。<br>
		- 每个无限挑战完成数视为 2 个额外普通挑战完成数（IU2.2）。<br>
		- 常量：星系价格 4.5/3.5→4.25/3.75；PU0.2 指数 0.5→0.75。<br>
	<h3>v0.1.68</h3><br>
		- 修复：免费模式下 AD / Tickspeed 按钮价格改为与实际购买同源（原先多显示一级）。<br>
		- TB 第二效果指数 0.5 → 0.75（系数 10 不变）。<br>
	<h3>v0.1.67</h3><br>
		- 星系价格 Startcost 5→4.5 / Basecost 3→3.5。<br>
		- TB 第二效果 12×TB^0.75 → 10×TB^0.5（C12C 的 −6 不变）。<br>
		- IPB1.1 效果 0.5/0.25→0.25/0.5、价格改 6^(1+costPcs)；IPB1.2 效果 0.25/0.5→0.1/0.75。<br>
	<h3>v0.1.66</h3><br>
		- 修复：DB 重置后不再重复弹「里程碑达成」窗（本层重置保留里程碑数组）。<br>
		- 修复：一键买满恢复；免费=只免花费、不免价格门槛——反物质不足时按钮变灰、买满停在买得起的最高等级。<br>
	<h3>v0.1.65</h3><br>
		- 免费购买里程碑改为「达成一次即锁存」：AM 免费在无限重置 / NG 重置后失效，ID 免费只在 NG 重置后失效（本层重置不失效）。<br>
		- 免费模式下 AD/Ts 按钮价格改为显示当前购买数 +1 对应的价格。<br>
		- 复制品两条升级价格分母 (pcs÷10) 改为 (pcs÷8)。<br>
	<h3>v0.1.64</h3><br>
		- 同步常量：AD 各维 Basescale 2/3/4/5/6/7/8/9→3/4/6/9/13/18/24/31、价格分母 ÷10→÷8、Tkspd Basescale 2.5→3、PU0.1 系数 0.25/3/0.15→0.2/2/0.05。<br>
		- 反物质 >1.79e308 后 AD/Ts 按钮价格改为显示「下次买满会跳到的等级」的价格。<br>
		- IP >1e1000 后买 ID 不消耗 IP；免费购买效果做成里程碑（a 层 AM 免费 / inf 层 ID 免费）。<br>
	<h3>v0.1.63</h3><br>
		- AD / Tickspeed / ID 价格 Basescale 指数的 (pcs/5) 改为 (pcs/10)，即 Basescale^((pcs/10)^2)。<br>
	<h3>v0.1.62</h3><br>
		- Geffect1 改为 0.015 × (1+G)^1.5（G=0 时也有 0.015 加成）；C11B 的系数 +0.01 不变。<br>
		- 同步 YG 未提交的 PU0.1 数值：系数 0.2→0.25、指数 2→3、全体项系数 0.05→0.15（公式数值优先）。<br>
	<h3>v0.1.61</h3><br>
		- 星系第一效果系数 0.01→0.02（C11B 的 +0.01 奖励不变）。<br>
	<h3>v0.1.60</h3><br>
		- IU1.1 效果改为 (log10(10 + 4×游玩分钟数))^2。<br>
	<h3>v0.1.59</h3><br>
		- 复制品数量下限改为 1；ID 价格指数 ^1.7→^2；新增 NG1 开局存档（PU0.1 / PU1.1，最高反物质 1e400，游玩 1h）。<br>
	<h3>v0.1.58</h3><br>
		- 免费购买改为一次跳到当前反物质能买得起的最高 AD / Tickspeed 等级（二分求上限，不逐单位循环）；价格函数支持对假设等级求价。<br>
	<h3>v0.1.57</h3><br>
		- 反物质超过 1.79e308 后购买 AD / Tickspeed 不扣反物质（等于门槛仍扣）。自动化买满优化：买不起提前跳过、单次购买价格只算一次、每 tick 末尾只刷一次 tmp。<br>
	<h3>v0.1.56</h3><br>
		- AD / Tickspeed 价格 Basescale^((costpcs÷5)^1.7) 的指数改 ^2；DB / TB / G 的 ScaleBase ×2（0.05→0.1 / 0.1→0.2 / 0.2→0.4）。ID 价格仍为 ^1.7。<br>
	<h3>v0.1.55</h3><br>
		- 自动化提效：A1D–A8D / Tickspeed 买满改为每帧；重置类 / DS / ID 检查间隔 0.25s→0.05s；DB/TB/G 同时可买时按 G > TB > DB 顺序各自买满。<br>
	<h3>v0.1.54</h3><br>
		- Nerf1.1 改为 AD Basecost ×(5×2^序号)^(0.5+0.5NG)、Tickspeed Basecost ×3^(0.5+0.5NG)。<br>
	<h3>v0.1.53</h3><br>
		- IC1B 改为 ID倍率 ×log10(Tickspeed 效果)；Nerf1.1 改 AD Basecost ×(3×5^序号)^(1+0.5NG)、Tickspeed Basecost ×4^(1+0.5NG)；TB 系数 8→4 / 20→12、C12C −15→−6、IU1.3 +2→+1；同步 YG 新 IU 价格，9 张 IU 卡显示实际效果值。<br>
	<h3>v0.1.52</h3><br>
		- 维度提升（DB）不再重置 TB：保留 DB / TB / 星系次数与 dsCount。<br>
	<h3>v0.1.51</h3><br>
		- C13 被动 IP 归为自动化（开关开启即生效、跨 NG），无限次数增加才是挑战奖励。<br>
		- 无限挑战 IC1–IC8 实装：目标 1e(308×n²)；进行中限制与完成奖励按 YG 数值接入；自动 I1D–I8D / 自动 DS 加入自动化页（共 22 个开关）。<br>
	<h3>v0.1.50</h3><br>
		- 自动化层实装：C1–C13 完成时永久解锁对应开关（player.auto.owned），开关在自动化页显示并可随时开/关；auto 层加入 NG 保留层，已解锁自动化永久保留、挑战倍率奖励仍随 NG 失效。<br>
	<h3>v0.1.49</h3><br>
		- 同步 YG 改动：C2B 的 G 系数 1.5→0.5；NG / PU / AM / 无限 / 挑战说明页文案精简，挑战目标文案去空格；NG 里程碑文案补上 TB。<br>
	<h3>v0.1.43</h3><br>
		- C1C / C7C 数量口径改按效果 pcs（effPcs）：A1D 数量 = (pcs×0.5)^0.5，奇数维度数量 = (pcs×0.5)^0.75。<br>
	<h3>v0.1.42</h3><br>
		- 普通挑战 C1–C13 实装：13 张挑战卡（目标 1.79e308 反物质），进出做 fullReset（不给 IP / 无限次数）；完成数驱动自动购买与各项永久奖励。<br>
		- CnC：数量/效果数打折、倍率 ÷3^序号、买后倍率 0.1% 每秒 +0.1%、MultpP^0.75、costPcs ×1.25、A7D/A8D ×0、奇数维度链式、DB/星系失效、Ts 减半、TB 系数 −15、IU 全失效等。<br>
		- CnB：AD Startcost ÷4^完成数、倍率 ×(1+DB×0.1+TB×0.25+G×0.5)^2、自动 A1D–A8D/Ts/DB/G/TB、C13B 被动 IP 与无限次数获取（DB 峰值^0.75）。<br>
		- Rep 倍率按 YG 改动同步为 (lg(10+Rep))^3。<br>
	<h3>v0.1.41</h3><br>
		- 复制品 Rep 实装：初值 1，两条升级花 IP；间隔 2×(1+0.01×lg(1+Rep))×2^(lg(1+Rep)/500)×0.95^pcs，能力 1+pcs/100，每间隔秒数量×能力。<br>
		- 价格 RepU1 = 10^(50+20×pcs+(pcs÷10)^2)、RepU2 = 10^(50+10×pcs+0.2×(pcs÷10)^1.5)；Rep 倍率 (lg(10+Rep))^3 接进 ID 倍率。<br>
		- 无限重置清 Rep 数量与计时、等级保留。<br>
	<h3>v0.1.40</h3><br>
		- 无限维度产量按 YG 定：「效果就是 IDMult」，删除旧版 ADI_prodFactor() 带来的固定 ×2.5；产量 = amt × IDMult（仍不吃 Tickspeed）。<br>
		- 界面 tooltip「效果 = IDMult = MultpP^effPcs」、主页/说明同步。<br>
	<h3>v0.1.38</h3><br>
		- 9 个无限升级 IU1.1–3.3：固定价格、一次性买断（原生 upgrades，花 IP）；新增「无限次数」player.inf.times，每次无限重置 +1，IU3.3 还会每秒自动加 1%。<br>
		- 效果：IU1.1 AD倍率×log10(10+游玩分钟)；IU1.2 AD价÷(1+无限次数)^2；IU1.3 TB第一系数+2；IU2.1 AD effPcs+log10(1+无限次数)；IU2.2 Tkspd×2^完成挑战数；IU2.3 AD倍率×IP^0.1×log10(100+IP)；IU3.1 TS价÷log10(100+AM)^2；IU3.2 DB/TB/G Startcost−1.5；IU3.3 每秒自动次数。<br>
	<h3>v0.1.37</h3><br>
		- 无限升级 IPB1.1–1.3：花 IP 买，效果分别抬 DBMult 底数 ×(1+0.5×effPcs^0.25)、ADMult 底数 ×(1+0.25×effPcs^0.5)、IP gain ×2^effPcs。<br>
		- 价格：IPB1.1 = (1+costPcs)^(1+costPcs^0.75)、IPB1.2 = 10^(costPcs²)、IPB1.3 = 16^(costPcs^1.1)。<br>
	<h3>v0.1.36</h3><br>
		- 无限维度 ID1–ID8 实装：数值照旧版 v0.1.20（multpP 15..50、start/base/scale 逐维给定）。<br>
		- 价格 = Startcost × Basecost^pricePcs × Basescale^((pricePcs/5)^1.7)；效果 = IDMult = MultpP^effPcs；产量 = amt × IDMult（不吃 Tickspeed）。<br>
		- 链式生产 ID8→…→ID1→Infinity Power；AD 倍率 × max(1,power)^4；无限重置时等级保留、数量回到价格次数、power 清零。<br>
		- Rep / IC 相关倍率因子暂不接（对应层仍是占位）。<br>
	<h3>v0.1.35</h3><br>
		- 无限重置门槛落地：当前反物质 ≥ 1.79e308 才能重置（此前无条件）。<br>
		- IP 公式与重置范围不变：IP = 10^(log10(当前反物质) ÷ (300 + 20×NG点))；完全重置 AM 层，不重置挑战层。<br>
	<h3>v0.1.34</h3><br>
		- NG 重置门槛改为「已购买 PU 数 ≥ 需求数」：需求初值 = 当前已解锁 PU 数，每次 NG 后 += 本次新解锁的 PU 数（NG1 解锁 2 个 → 需求 2→4）。<br>
		- 价格待定的 PU 计入需求（YG 指定）——PU1.1/PU1.2 给价格前会卡住第二次 NG；NG 页与按钮改显示「已购 X / 需求 Y」。<br>
	<h3>v0.1.28</h3><br>
		- 新增 <b>TB（Tickspeed Boost / 计数频率强化）</b>：花 A8D 购买，按钮排在 DB 与星系之间。<br>
		- 解锁条件：<b>1 NG 点里程碑</b>；价格 = 2 + 2×costpcs + (1 + 0.1×costpcs)^2。<br>
		- 重置 <b>DB 及 DB 之前</b>的一切（维度 / Tkspd / DS / DB / 反物质），保留 TB 与星系；<b>星系会重置 TB</b>。<br>
		- 没有 MultpP；效果加在 Tkspd 的有效购买数上：第一效果 +8×TB，第二效果 +20×TB^0.5，按钮显示总效果。<br>
	<h3>v0.1.27</h3><br>
		- 无限（I）层实装：重置<b>反物质层（AM）的所有内容</b>（维度购买次数与生产累积、Tkspd、DS、DB、星系、反物质归 0），<b>不重置挑战层</b>。<br>
		- IP 收益 = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))，即 Nerf1.2 的公式（NG 点越多 IP 越少）。<br>
		- 无限层在「1 NG 点」里程碑后显示；门槛 YG 尚未给定，目前无条件可重置；IP 存在 player.inf.points，NG 会把它清掉。<br>
	<h3>v0.1.26</h3><br>
		- 永久升级重新编号（只改显示名，存档不动）：PU1.1/1.2 → <b>PU0.1/0.2</b>，PU2.1/2.2 → <b>PU1.1/1.2</b>。<br>
		- <b>Nerf1.1</b> 生效：AD 的 Basecost × (2 + 序号²)^(1 + NG点) —— 1 NG 点后所有维度变贵。<br>
		- <b>Nerf1.2</b> 生效：IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点)) —— 分母随 NG 点变大，IP 变少（无限层实装后接上）。<br>
	<h3>v0.1.25</h3><br>
		- NG 门槛实装：<b>已购买当前所有 PU</b> 才能 NG；价格待定的 PU 不计入门槛（避免死锁），NG 页会写出还差哪几个。<br>
		- NG 里程碑上线：<b>1 NG 点</b> → 无限 / 复制品 / 无限挑战 三层开始显示，Nerf1.1、Nerf1.2 开始生效，PU2.1、PU2.2 开始显示。<br>
		- Nerf1.1 / Nerf1.2 与 PU2.1 / PU2.2 先做占位（效果/价格待 YG 给定），Nerf 现为 ×1 且未挂载到任何公式。<br>
	<h3>v0.1.24</h3><br>
		- 新游戏（NG）层实装：每次 NG 重置 <b>+1 NG 点</b>；重置 stat / pu / ng 之外的所有层级（反物质全部内容、挑战、无限、复制品、无限挑战、自动化），反物质归 0 由保底补回。<br>
		- 保留项：游玩时间、历史最高反物质、已买的 PU、NG 点；NG 点存在 player.ng.ngPoints，任何重置都不减少。<br>
		- NG 点的用途与重置门槛 YG 尚未给定——目前只累计显示、无条件可点。<br>
	<h3>v0.1.23</h3><br>
		- Tickspeed 按钮新增一行「每个有效购买数 ×Tkspd_upg_effect」，悬停提示同步说明每级倍率。<br>
		- PU1.2 效果改为 (log10(历史最高反物质))^0.5（原来直接取 log10）。<br>
	<h3>v0.1.21</h3><br>
		- PU1.1 追加一项：(1 + 0.05 × 同种维度的总有效购买数)——目前 = 8 个反物质维度的 effpcs 之和。<br>
		- 调整各层配色：AM 浅绿、C 更浅的绿、I 土黄、IC 更浅的土黄、Rep 天蓝、PU 灰、NG 白。<br>
	<h3>v0.1.20</h3><br>
		- 永久升级 PU1.1（1e67 反物质）：所有维度倍率 ×(1 + 0.2 × 自己的 effpcs)^2。<br>
		- 永久升级 PU1.2（1.79e308 反物质）：所有反物质维度倍率 × log10(历史最高反物质)，倍率显示在按钮上。<br>
		- 新增 player.maxPoints（历史最高反物质）；它和游玩时间永不重置，统计页已标出。<br>
	<h3>v0.1.19</h3><br>
		- 新增测试工具「游戏倍速」：统计页 8 档按钮（1–1000）+ 快捷键 [ 减速 / ] 加速 / 0 复位，走引擎原生 devSpeed。<br>
		- 反物质页在倍速 ≠ 1 时显示「测试倍速 ×N」提示；统计说明页补原理与注意事项。<br>
	<h3>v0.1.18</h3><br>
		- 快捷键 M = 一键买满（引擎原生 hotkeys，输入框内不会触发）。<br>
		- 修正星系卡提示里过期的「反物质保留」文字。<br>
		- HANDOFF 新增「数值 / 公式 / 文本位置索引」，方便手动调平衡与改文案。<br>
<h3>v0.1.17</h3><br>
		- 新增「一键买满」：用引擎 buyMaxBuyable 把 8 个维度和 Tkspd 各买到买不起为止。<br>
		- 反物质页重排：Tkspd 加宽独立一行（右侧一键买满），8 个维度 4×2，DS/DB/星系隔开单独一行。<br>
<h3>v0.1.16</h3><br>
		- 星系也重置反物质（归 0，由保底补回）。<br>
		- DB 与星系的重置保留 DB/星系次数与献祭次数。<br>
<h3>v0.1.15</h3><br>
		- 新机制：星系 G —— 花 A8D，重置所有维度/Tkspd/DS/DB（反物质保留）。<br>
		- Geffect1 = 0.01×G^1.25，Geffect2 = 1.01^G；Tkspd_upg_effect = (1.13 + Geffect1) × Geffect2。<br>
		- Tkspd 效果由 1.13^effpcs 改为 Tkspd_upg_effect^effpcs（G=0 时数值不变）。<br>
<h3>v0.1.14</h3><br>
		- DB 改为花费 A8D（不是反物质），线性项与平方项统一用价格购买数 costpcs。<br>
		- DB 也重置 DSMult（归 1）；反物质归 0。<br>
		- 新增保底：没有 A1D 又买不起 A1D 时，自动把反物质补到 1 个 A1D 的价格。<br>
<h3>v0.1.13</h3><br>
		- 新机制：维度提升 DB —— 重置所有维度/Tkspd/反物质（反物质回 10），DBMult = 2.5^effpcs 乘在所有维度倍率上。<br>
		- DBcost = 1 + 1.2×costpcs + (1 + 0.05×pcs)^2；DB 次数保留、DSMult 保留。<br>
<h3>v0.1.12</h3><br>
		- 维度献祭改为只清 A1D–A7D 的生产累积，购买次数保留（价格不回落，数量降到有效购买数）。<br>
		- 献祭按钮文案简化：只显示本次倍率与当前倍率，条件不满足时不可点。<br>
	<h3>v0.1.11</h3><br>
		- 新机制：维度献祭 DS —— 清 A1D–A7D 数量，获得 DSMult = (log10(A1D数量) ÷ 10)^2，乘在 A8D 倍率上。<br>
		- DS 条件：有 A8D 且本次倍率高于上次；存档 player.a.dsMult（初值 1）/ dsCount。<br>
	<h3>v0.1.10</h3><br>
		- 数量口径定案：A[n]D数量 = effpcs + 上一维度生产出来的数量；数量不再单独存储（生产累积存 prod1–8），买维度只涨购买次数。<br>
	<h3>v0.1.9</h3><br>
		- 维度倍率 ADMult = MultpP^effpcs；产量 = 数量 × ADMult × Tkspd。<br>
		- 计数频率实装：MultpP 1.13 / 价格 1 × 20^costpcs × 2.5^((costpcs÷5)^1.7)，效果 1.13^effpcs。<br>
	<h3>v0.1.8</h3><br>
		- 维度价格实装：A[n]Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs ÷ 5)^1.7)。<br>
		- 每维的 MultpP / Startcost / Basecost / Basescale 与价格函数各自单列（A1D–A8D 共 8 组），不共用参数表。<br>
	<h3>v0.1.7</h3><br>
		- 反物质层实装结构：8 个反物质维度（A1D–A8D）+ 计数频率（Tkspd）。<br>
		- 产量：A1D→反物质，A(n)D→A(n−1)D，8 个维度都 × Tkspd；数量存 amt1…amt8。<br>
		- 价格与 Tkspd 效果数值待定：未给时按钮禁用、显示「待定」。<br>
	<h3>v0.1.3</h3><br>
		- 四类数量定口径：购买次数（pcs）/ 有效购买数（effPcs）/ 价格购买数（pricePcs）/ 数量（amt）。<br>
		- 价格只读 pricePcs、效果只读 effPcs、生产只读 amt。`

let winText = `待 YG 给定。`

// 副作用函数清单：不在引擎 activeFunctions 白名单里的函数必须登记在此，否则会被每 tick 误调
var doNotCallTheseFunctionsEveryTick = []

function getStartPoints() {
	return new Decimal(modInfo.initialStartPoints)
}

function canGenPoints() {
	return true
}

// 主资源产量。由 core.js 提供 ADI_pointGen()；未实现时返回 0（骨架阶段不产出）
function getPointGen() {
	if (typeof ADI_pointGen !== "function") return new Decimal(0)
	return ADI_pointGen()
}

function addedPlayerData() {
	// player 根字段（不属于任何层 → 任何 layerDataReset 都不会清）
	// maxPoints = 历史最高反物质：PU1.2 的效果读它，统计页展示它；只涨不跌
	// ⚠️ 要写成 Decimal，getStartPlayer → fixSave → fixData 才会在读档时把字符串转回 Decimal
	return {
		maxPoints: new Decimal(0),
		// 免费购买里程碑的达成标记：一旦达成一次就锁存（跨本层重置保留），只在更高层重置时清除。
		// adiAmFree：a 层「反物质 > 1.79e308 → AD/Ts 免费」，在 inf 无限重置 / NG 重置时清。
		// adiIdFree：inf 层「IP > 1e1000 → ID 免费」，只在 NG 重置时清。
		// adiTbKeepAM：inf 层里程碑「TB 购买数达到 30 → TB 重置保留反物质」，跨 TB/星系/无限重置保留，只在 NG 重置时清。
		adiAmFree: false,
		adiIdFree: false,
		adiTbKeepAM: false,
	}
}

var displayThings = []

function isEndgame() {
	return false
}

var backgroundStyle = {}

function maxTickLength() {
	return 3600
}

// 旧存档迁移：机制逐批实装后再按需写（每次改存档结构时记得在这里补迁移）
function fixOldSave(oldVersion) {
	// v0.1.33：NG 点从自定义字段 player.ng.ngPoints 迁到 ng 层原生资源 player.ng.points。
	// 新存档的 startData 已有 points；旧存档只有 ngPoints → 搬过去并删旧字段，避免两处并存。
	if (player && player.ng) {
		if (player.ng.points === undefined && player.ng.ngPoints !== undefined) {
			player.ng.points = new Decimal(player.ng.ngPoints)
		}
		delete player.ng.ngPoints
	}
	// 挑战 ID 改为 3+3+3+3+1：旧 51(c12)→43，旧 52(c13)→51
	if (player && player.ch && player.ch.challenges) {
		const c = player.ch.challenges
		if (c[51] !== undefined && c[43] === undefined) { c[43] = c[51]; delete c[51] }
		if (c[52] !== undefined) { if (c[51] === undefined) c[51] = c[52]; delete c[52] }
		if (player.ch.activeChallenge === 51) player.ch.activeChallenge = 43
		else if (player.ch.activeChallenge === 52) player.ch.activeChallenge = 51
	}
}
