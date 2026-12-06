/* side.js —— 侧边栏层（row:"side"，不进 TREE_LAYERS）：Stat / QoL / NG / PU
 * 命名见 docs-ai/GLOSSARY.md；改显示名时层 id 不动（存档字段绑定）。
 * 长文本包 <div class="side-note">（否则 flex 列按 max-content 撑开裁字）。
 * QoL 承载挑战开关、NG 为 type:"static"、PU 为买断式升级。
 */

// 统计 / statistic / Stat
addLayer("stat", {
	name: "统计",
	symbol: "Stat",
	color: "#6f8fbf",
	row: "side",
	position: 1,
	type: "none",
	// type:"none" 的层没有 points/resource，侧边栏节点默认会显示「0 undefined」，必须自带 tooltip
	tooltip: "统计",

	layerShown() { return true },

	// 统计页下方是「测试倍速」按钮组（调试用）：这一组快捷键也挂在这里
	// 引擎按键处理见 js/utils.js 的 document.onkeydown；输入框聚焦时自动屏蔽
	hotkeys: [
		{ key: "[", description: "[：降一档游戏倍速（测试用）", onPress() { ADI_stepDevSpeed(-1) } },
		{ key: "]", description: "]：升一档游戏倍速（测试用）", onPress() { ADI_stepDevSpeed(1) } },
		{ key: "0", description: "0：游戏倍速复位 1×（测试用）", onPress() { ADI_setDevSpeed(1) } },
	],

	// 测试倍速按钮：id 与 ADI_SPEED_PRESETS 一一对应（11 → 档位 0，18 → 档位 7）
	// 当前档位把 canClick 置 false → 引擎按 locked 灰显，一眼看出选中哪一个
	clickables: {
		11: ADI_speedClickable(0),
		12: ADI_speedClickable(1),
		13: ADI_speedClickable(2),
		14: ADI_speedClickable(3),
		15: ADI_speedClickable(4),
		16: ADI_speedClickable(5),
		17: ADI_speedClickable(6),
		18: ADI_speedClickable(7),
	},

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>统计</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"反物质：" + format(player.points) + "<br>" +
						"每秒产量：" + format(getPointGen()) + " / 秒<br>" +
						"历史最高反物质：" + format(ADI_maxPoints()) + "　<i>（永不重置）</i><br>" +
						"游玩时间：" + formatTime(player.timePlayed) + "　<i>（永不重置）</i>" +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					const cur = ADI_devSpeed()
					return '<div class="side-note">' +
						"<b>测试倍速：×" + format(cur) + "</b>" +
						(cur !== 1 ? "（<b>已开启</b>，会写进存档）" : "") + "<br>" +
						"快捷键“[”减速、“]”加速、0复位。<br>" +
						"倍速会同时加速「游玩时间」统计。" +
						"</div>"
				}],
				["row", [["clickable", 11], ["clickable", 12], ["clickable", 13], ["clickable", 14]]],
				["row", [["clickable", 15], ["clickable", 16], ["clickable", 17], ["clickable", 18]]],
				["blank", 10],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADI_ui_text_stat() }],
			],
		},
	},
})

// QoL / Quality of Life / 自动化（层 id 与函数仍为 auto）
// QoL 开关：普通挑战用挑战 id，IC 用独立 id（61 / 62–83），引擎按 3 列排版
const ADI_AUTO_CLICKABLES = {}
for (let n = 1; n <= 19; n++) ADI_AUTO_CLICKABLES[ADI_autoClickId(n)] = ADI_autoClickable(n)
for (let n = 101; n <= 108; n++) ADI_AUTO_CLICKABLES[ADI_autoClickId(n)] = ADI_autoClickable(n)

// Continuum 开关（id 200，不占挑战 id）：按当前反物质反解 A1D–A8D / Tickspeed 的有效购买数
ADI_AUTO_CLICKABLES[200] = {
	title: "Continuum",
	unlocked() { return ADI_ccDone(1) },
	canClick() { return ADI_ccDone(1) },
	display() { return ADI_ccDone(1) ? (ADI_continuumOn() ? "已开启" : "已关闭") : "未解锁" },
	tooltip() {
		return "按当前反物质反解 A1D–A8D / Tickspeed 的有效购买数<br>" +
			"开启时效果取 max(已购, continuum)；价格与购买仍按整数 pcs<br>" +
			"完成 CC1 后解锁；开关永久保留，A0D 不受影响。"
	},
	onClick() { player.adiContinuumOn = !player.adiContinuumOn },
	style() { return { "height": "70px", "font-size": "12px" } },
}

addLayer("auto", {
	name: "QoL",
	symbol: "QoL",
	color: "#9b6fd6",
	row: "side",
	position: 2,
	type: "none",
	tooltip: "QoL（Quality of Life）",

	layerShown() { return true },

	startData() {
		// owned = 永久解锁状态；enabled = 每个开关的开/关（0 关，其余开）。auto 层不参与 NG 重置
		return { unlocked: true, owned: {}, enabled: {} }
	},

	clickables: ADI_AUTO_CLICKABLES,

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>QoL（Quality of Life）</h2></div>'
				}],
				"blank",
				// 排版（YG 2026-11-29）：行1 Tickspeed + A1D–A4D；行2 A5D–A8D
				["row", [["clickable", 33], ["clickable", 11], ["clickable", 12], ["clickable", 13], ["clickable", 21]]],
				["row", [["clickable", 22], ["clickable", 23], ["clickable", 31], ["clickable", 32]]],
				"blank",
				// 自动献祭 / 自动 DB / 自动 TB / 自动 G 同一行
				["row", [["clickable", 61], ["clickable", 41], ["clickable", 43], ["clickable", 42]]],
				["row", [["clickable", 200]]],
				"blank",
				// 被动 IP + I1D–I8D 两行：行1 被动IP + I1D–I4D；行2 I5D–I8D
				["row", [["clickable", 51], ["clickable", 62], ["clickable", 63], ["clickable", 71], ["clickable", 72]]],
				["row", [["clickable", 73], ["clickable", 81], ["clickable", 82], ["clickable", 83]]],
				["row", [["clickable", 203], ["clickable", 204], ["clickable", 205], ["clickable", 201]]],
			["row", [["clickable", 202]]],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADI_ui_text_auto() }],
			],
		},
	},
})

// 新游戏 / New Game / NG
// 每次 NG 重置 +1 NG 点；除 统计 / PU / NG 以外的所有层全清（公式与范围见 core.js 的 NG 段）
addLayer("ng", {
	name: "新游戏",
	symbol: "NG",
	color: "#ffffff",   // 白
	row: "side",
	position: 3,
	type: "static",   // NG 点 = 本层原生重置资源（player.ng.points）
	tooltip: "新游戏",
	resource: "NG 点",
	baseResource: "已购买的 PU",

	layerShown() { return true },

	startData() {
		// points = NG 点：引擎原生层资源，由 addPoints 入账（game.js:165）；只有 NG 自己会重置它
		// puRequirement / seenPUs = NG 重置门槛的状态（惰性初始化，见 core.js 的 ADI_ngRequiredPUs）
		return { unlocked: true, points: new Decimal(0), puRequirement: 0, seenPUs: 0 }
	},

	// 原生 prestige 配置
	// 收益固定 +1：getResetGain 钩子优先于引擎 static 公式（game.js:14-15），所以收益与 baseAmount 无关
	getResetGain() { return ADI_NG_GAIN },
	getNextAt() { return new Decimal(1) },
	canReset() { return ADI_canNG() },
	baseAmount() { return ADI_canNG() ? new Decimal(1) : new Decimal(0) },
	requires: new Decimal(1),
	// row:"side" 下引擎的 rowReset 不覆盖任何玩法层（game.js:221-224），
	// 所以重置范围放在 onPrestige 里做，并用 resetsNothing 跳过引擎那套无效的收尾（含 points 归位 10）
	exponent: new Decimal(1),     // 兜底：static 公式不会用到（hook 已覆写），避免 NaN
	resetsNothing: true,
	onPrestige() { ADI_doNGReset() },
	prestigeButtonText() {
		return "NG 重置<br>+" + formatWhole(ADI_NG_GAIN) + " NG 点（当前 " + formatWhole(ADI_ngPoints()) + "）<br>" +
			"已购 PU " + formatWhole(ADI_ngPurchasedPUs()) + " / 需求 " + formatWhole(ADI_ngRequiredPUs()) +
			(ADI_canNG() ? " ✓" : "")
	},

	// NG 点是里程碑的解锁条件。里程碑只增不减 → 达成后永久生效
	milestones: {
		11: {
			requirementDescription: "1 NG 点",
			effectDescription: "解锁很多新的内容",
			done() { return ADI_ngMilestone1() },
		},
		21: {
			requirementDescription: "2 NG 点",
			effectDescription: "解锁很多新的内容",
			done() { return ADI_ngMilestone2() },
		},
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					const color = layers.ng.color   // 本层级颜色（白）
					return '<div class="side-note">' +
						"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" + formatWhole(ADI_ngPoints()) + "</b> NG点" +
						"</div>"
				}],
				"blank",
				"prestige-button",
				["display-text", function () {
					return '<div class="side-note">NG重置绝大多数层级，只有侧边栏保留。</div>'
				}],
				"blank",
				// 注意：tabFormat 里"无数据的组件"要写成裸字符串（如 "blank"），
				// 写成 ["milestones"] 会被 column 当成"长度为 1 的数组"→ 什么都不渲染
				"milestones",
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADI_ui_text_ng() }],
			],
		},
	},
})

// 永久升级 / Permanent Upgrade / PU
// 花反物质的一次性升级，买完永久生效（存档在 player.pu.upgrades，任何重置都不清）
// 编号 = 行×10+列：11 = PU0.1、12 = PU0.2、21/22 = PU1.1/1.2、31/32 = PU2.1/2.2；公式在 core-*.js
addLayer("pu", {
	name: "永久升级",
	symbol: "PU",
	color: "#9a9a9a",   // 灰（YG 指定）
	row: "side",
	position: 4,
	type: "none",
	tooltip: "永久升级",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	upgrades: {
		// PU0.1：所有维度倍率 × (1 + 0.25 × 自己的有效购买数)^2，1e69 反物质（AD 与 ID 两组各自生效）
		11: {
			title: "PU0.1 维度自强",
			description: "所有维度的倍率 ×(1 + 0.25 × 自己的有效购买数)<sup>2</sup>" +
				"<br>×(1 + 0.1 × 同种维度的总有效购买数)",
			cost: ADI_PU11_Price,
			currencyInternalName: "points",   // 花 player.points（反物质）
			currencyDisplayName: "反物质",
		},
		// PU0.2：所有反物质维度倍率 × (log10(历史最高反物质))^0.75，1.79e308 反物质
		12: {
			title: "PU0.2 历史之力",
			description: function () {
				return "所有反物质维度的倍率 × (log10(历史最高反物质))<sup>0.75</sup>" +
					"<br><b>倍率 ×" + format(ADI_pu12Effect()) + "</b>" +
					(ADI_puHas(ADI_PU_UPG_PU12) ? "（生效中）" : "")
			},
			cost: ADI_PU12_Price,
			currencyInternalName: "points",
			currencyDisplayName: "反物质",
		},
		// PU1.1：1 NG 点里程碑后显示；花 1e85 IP 解锁第 0 反物质维度 A0D。
		// 与其它 PU 不同，它花 IP（player.inf.points）→ 用 currencyLayer:"inf"；
		// cost 有限 → 会参与 NG 门槛，但 1e85 IP 可买，不会卡住 NG。
		21: {
			title: "PU1.1 第零维度",
			description: function () {
				return "解锁第 0 反物质维度 A0D<br>" +
					"A0D 数量 = 自身数量^0.5 × 全体倍率^0.5 自产（不吃 Tickspeed）<br>" +
					"Tickspeed 倍率 × A0D 数量；初始数量 1<br>" +
					(ADI_a0Unlocked() ? "<b>当前 A0D 数量：" + format(ADI_a0Amt()) + "</b>" : "")
			},
			cost: ADI_PU21_Price,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
			unlocked: function () { return ADI_ngMilestone1() },
		},
		// PU1.2：1e320 IP；Tickspeed MultpP +0.01×已购 PU 数量。花费走 player.inf.points。
		// 字段结构与其余三个 PU 统一（title + description），不单独用 fullDisplay。
		22: {
			title: "PU1.2",
			description: function () {
				return "Tickspeed MultpP +0.01×PU数量<br>" +
					"当前：+" + format(ADI_pu22Effect()) + "<br>价格 1e320 IP"
			},
			cost: ADI_PU22_Price,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
			unlocked: function () { return ADI_ngMilestone1() },
		},
		// PU2.1：1.79e308 Replicanti；星系有效数量 + log10(Rep)/300
		31: {
			title: "PU2.1 复制星系",
			description: function () {
				return "星系有效数量 + log10(Replicanti)/300<br>" +
					"当前：+" + format(ADI_pu31GalaxyPcsAdd())
			},
			cost: ADI_PU31_Price,
			currencyInternalName: "points",
			currencyLayer: "rep",
			currencyDisplayName: "Replicanti",
			unlocked: function () { return ADI_ngMilestone2() },
		},
		// PU2.2：1.79e308 EP；按 AM 反推 ID1–ID3 / TD1–TD3 的额外 effPcs
		32: {
			title: "PU2.2 反物质映射",
			description: function () {
				return "按当前 AM 额外获得 I1D–I3D / T1D–T3D 效果 pcs<br>" +
					"ID：原价格 ^20；TD：原价格 ^5000；额外 effPcs ×2%<br>" +
					"当前 I1D +" + format(ADI_pu32IdExtraPcs(1)) + "　T1D +" + format(ADI_pu32TdExtraPcs(1))
			},
			cost: ADI_PU32_Price,
			currencyInternalName: "points",
			currencyLayer: "e",
			currencyDisplayName: "EP",
			unlocked: function () { return ADI_ngMilestone2() },
		},
	},

	tabFormat: {
		"主页": {
			content: [
				["row", [["upgrade", 11], ["upgrade", 12]]],
				["row", [["upgrade", 21], ["upgrade", 22]]],
				["row", [["upgrade", 31], ["upgrade", 32]]],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADI_ui_text_pu() }],
			],
		},
	},
})
