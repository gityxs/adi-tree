/* row2.js —— 树第 2 行：无限 I / 复制品 Rep / 无限挑战 IC
 *
 * 结构：
 *   displayRow 1：position 0 无限 `inf` / 1 复制品 `rep` / 2 无限挑战 `ic`
 *
 * 机制内容尚为零：IP 收益、复制间隔/能力、IC 目标与奖励都待 YG 给定。
 * type:"none" 的层节点必须自带 tooltip（否则显示「0 undefined」）。
 */

// ---------------- 无限 / Infinity / I ----------------
// 重置 AM 层的所有内容（不重置挑战层），换 IP；收益公式 = Nerf1.2 的 IP gain（见 core.js 无限段）
addLayer("inf", {
	name: "无限",
	symbol: "I",
	color: "#c9a34e",   // 土黄
	row: 1,
	displayRow: 1,
	position: 0,
	branches: ["rep"],
	type: "normal",
	tooltip: "无限",
	resource: "IP",
	baseResource: "反物质",

	// 原生 prestige 配置：prestige-button → doReset("inf")
	// → onPrestige（重置范围）→ 引擎 addPoints（IP 入账）。
	getResetGain() { return ADI_infGain() },
	getNextAt() { return ADI_INF_THRESHOLD },
	canReset() { return ADI_canInf() },
	baseAmount() { return (player && player.points) ? new Decimal(player.points) : new Decimal(0) },
	requires: ADI_INF_THRESHOLD,
	exponent: new Decimal(1),     // 兜底：getResetGain 已覆写，引擎 normal 公式用不到
	resetsNothing: true,          // 引擎 rowReset 会误清 ch 层并把反物质写成 10 → 范围交给 onPrestige
	onPrestige() { ADI_onInfPrestige() },
	prestigeButtonText() {
		return "无限重置<br>+" + format(ADI_infGain()) + " IP（当前 " + format(ADI_infPoints()) + "）<br>" +
			(ADI_canInf() ? "条件已满足" : "门槛：反物质 ≥ 1.79e308")
	},

	// 1 NG 点里程碑后才显示
	layerShown() { return ADI_ngMilestone1() },

	// 里程碑：IP 超过门槛后买 ID 不再消耗 IP（数值判定，与 ADI_idFreeBuy 同源；永久不倒退）
	milestones: {
		11: {
			requirementDescription: "IP > 1e1000",
			effectDescription: "购买 ID1–ID8 不再消耗 IP",
			done() { return ADI_idFreeBuy() },
		},
		12: {
			requirementDescription: "TB 购买数达到 30",
			effectDescription: "TB 重置保留反物质数量",
			done() { return ADI_tbKeepAM() },
		},
	},

	startData() {
		// points = IP（无限点数）；NG 会重置整个 inf 层，所以 IP 在 NG 后归 0（层级链 NG > I > AM）
		// power = Infinity Power（ID 链的产物）；idAmt1..8 = 8 个无限维度的生产数量（amt）
		// times = 无限次数（每次无限重置 +1；IU3.3 还会每秒自动加；永不重置，NG 会保留）
		const d = { unlocked: true, points: new Decimal(0), power: new Decimal(0), times: new Decimal(0) }
		for (let i = 1; i <= 8; i++) d["idAmt" + i] = new Decimal(0)
		return d
	},

	// C13B：原生被动 IP = 可获 IP × 0.01% / (lg(1e10+可获IP))^2（引擎按 resetGain × 系数 × diff 入账）
	passiveGeneration() { return ADI_ch13PassiveIPRate() },

	// ID 链式生产：ID8→…→ID1→Infinity Power（每 tick；引擎对 normal 层照样调 update）
	update(diff) {
		ADI_idProduce(diff)
		// IU3.3：每秒自动获得「本次无限可获得无限次数」的 1%（当前无限层稳定 = 0.01/s）
		// 与其他 IU 统一走 ADI_iuOn（内含 C13C 全失效守卫），不直接调 hasUpgrade
		if (ADI_iuOn(ADI_IU33_ID)) {
			player.inf.times = ADI_infTimes().add(ADI_iu33Effect().times(diff))
		}
	},

	// 无限升级 IU1.1–3.3（原生 upgrades，固定 IP 价格，一次性买断）
	upgrades: {
		11: {
			title: "IU1.1 游玩加成",
			description: function () { return "所有反物质维度倍率 × (log10(10 + 4×游玩分钟数))^2<br><i>当前：" + format(ADI_iu11Effect()) + "</i>" },
			cost: ADI_IU11_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		12: {
			title: "IU1.2 无限减速",
			description: function () { return "AD 价格 ÷ (1 + IP)<br><i>当前：" + format(new Decimal(1).div(ADI_iu12Effect())) + "</i>" },
			cost: ADI_IU12_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		13: {
			title: "IU1.3 TB 强化",
			description: function () { return "TB 第一效果系数 +2（4 → 6）<br><i>当前：" + format(ADI_iu13TBExtra()) + "</i>" },
			cost: ADI_IU13_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		21: {
			title: "IU2.1 效果加成",
			description: function () { return "所有反物质维度 effPcs + 2×log10(1 + 无限次数)<br><i>当前：" + format(ADI_iu21Effect()) + "</i>" },
			cost: ADI_IU21_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		22: {
			title: "IU2.2 挑战加成",
			description: function () { return "Tickspeed × 2^(已完成挑战数)<br><i>当前：" + format(ADI_iu22Effect()) + "</i>" },
			cost: ADI_IU22_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		23: {
			title: "IU2.3 IP 加成",
			description: function () { return "所有反物质维度倍率 × IP^0.1 × (log10(100 + IP))^2<br><i>当前：" + format(ADI_iu23Effect()) + "</i>" },
			cost: ADI_IU23_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		31: {
			title: "IU3.1 Ts 有效数量强化",
			description: function () { return "Tickspeed 有效数量 + 8×星系有效数量<br><i>当前：+" + format(ADI_iu31Effect()) + "</i>" },
			cost: ADI_IU31_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		32: {
			title: "IU3.2 有效数量强化",
			description: function () { return "DB / TB / G 的有效数量 + 0.4×(log10(10 + IP))^0.4<br><i>当前：+" + format(ADI_iu32Effect()) + "</i>" },
			cost: ADI_IU32_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
		33: {
			title: "IU3.3 自动无限次数",
			description: function () { return "每秒自动获得本次无限可获得无限次数的 1%<br><i>当前：+" + format(ADI_iu33Effect()) + "/s</i>" },
			cost: ADI_IU33_PRICE,
			currencyInternalName: "points",
			currencyLayer: "inf",
			currencyDisplayName: "IP",
		},
	},

	// 无限升级 IPB1.1–1.3（buyable 11–13）：花 IP，分别改 DBMult 底数 / ADMult 底数 / IP gain
	buyables: {
		11: {
			title: "IPB1.1",
			// 竖向排列、稍大于 ID 卡（150×134），三张合计高度与 ID 四行大致平行
			style: { "width": "180px", "height": "176px", "font-size": "12px" },
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 11)) },
			cost: function () { return ADI_ipb11Cost() },
			canAfford: function () { return ADI_infPoints().gte(ADI_ipb11Cost()) },
			buy: function () { ADI_buyIpb(1) },
			display: function () {
				return "DBBase ×" + format(ADI_DB_MultpP.times(ADI_ipb11Effect())) +
					"\n当前 DBMult ×" + format(ADI_dbMult()) +
					"\n价格 " + format(ADI_ipb11Cost()) + " IP"
			},
		},
		12: {
			title: "IPB1.2",
			style: { "width": "180px", "height": "176px", "font-size": "12px" },
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 12)) },
			cost: function () { return ADI_ipb12Cost() },
			canAfford: function () { return ADI_infPoints().gte(ADI_ipb12Cost()) },
			buy: function () { ADI_buyIpb(2) },
			display: function () {
				return "AD MultpP ×" + format(ADI_ipb12Effect()) +
					"\n价格 " + format(ADI_ipb12Cost()) + " IP"
			},
		},
		13: {
			title: "IPB1.3",
			style: { "width": "180px", "height": "176px", "font-size": "12px" },
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 13)) },
			cost: function () { return ADI_ipb13Cost() },
			canAfford: function () { return ADI_infPoints().gte(ADI_ipb13Cost()) },
			buy: function () { ADI_buyIpb(3) },
			display: function () {
				return "IP gain ×" + format(ADI_ipb13Effect()) +
					"\n价格 " + format(ADI_ipb13Cost()) + " IP"
			},
		},
		// 无限维度 ID1–ID8（buyable 21–28）：花 IP，数值按旧版，写法按新版四类口径
		21: {
			title: "无限维度 1",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 21)) },
			cost: function () { return ADI_ID1cost() },
			canAfford: function () { return ADI_canBuyId(1) },
			buy: function () { ADI_buyId(1) },
			display: function () {
				return "数量 " + format(ADI_idAmt(1)) +
					"\n倍率 ×" + format(ADI_idMult(1)) +
					"\n产量 " + format(ADI_idProd(1)) + "/s" +
					"\n价格 " + format(ADI_ID1cost()) + " IP"
			},
		},
		22: {
			title: "无限维度 2",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 22)) },
			cost: function () { return ADI_ID2cost() },
			canAfford: function () { return ADI_canBuyId(2) },
			buy: function () { ADI_buyId(2) },
			display: function () {
				return "数量 " + format(ADI_idAmt(2)) +
					"\n倍率 ×" + format(ADI_idMult(2)) +
					"\n产量 " + format(ADI_idProd(2)) + "/s" +
					"\n价格 " + format(ADI_ID2cost()) + " IP"
			},
		},
		23: {
			title: "无限维度 3",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 23)) },
			cost: function () { return ADI_ID3cost() },
			canAfford: function () { return ADI_canBuyId(3) },
			buy: function () { ADI_buyId(3) },
			display: function () {
				return "数量 " + format(ADI_idAmt(3)) +
					"\n倍率 ×" + format(ADI_idMult(3)) +
					"\n产量 " + format(ADI_idProd(3)) + "/s" +
					"\n价格 " + format(ADI_ID3cost()) + " IP"
			},
		},
		24: {
			title: "无限维度 4",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 24)) },
			cost: function () { return ADI_ID4cost() },
			canAfford: function () { return ADI_canBuyId(4) },
			buy: function () { ADI_buyId(4) },
			display: function () {
				return "数量 " + format(ADI_idAmt(4)) +
					"\n倍率 ×" + format(ADI_idMult(4)) +
					"\n产量 " + format(ADI_idProd(4)) + "/s" +
					"\n价格 " + format(ADI_ID4cost()) + " IP"
			},
		},
		25: {
			title: "无限维度 5",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 25)) },
			cost: function () { return ADI_ID5cost() },
			canAfford: function () { return ADI_canBuyId(5) },
			buy: function () { ADI_buyId(5) },
			display: function () {
				return "数量 " + format(ADI_idAmt(5)) +
					"\n倍率 ×" + format(ADI_idMult(5)) +
					"\n产量 " + format(ADI_idProd(5)) + "/s" +
					"\n价格 " + format(ADI_ID5cost()) + " IP"
			},
		},
		26: {
			title: "无限维度 6",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 26)) },
			cost: function () { return ADI_ID6cost() },
			canAfford: function () { return ADI_canBuyId(6) },
			buy: function () { ADI_buyId(6) },
			display: function () {
				return "数量 " + format(ADI_idAmt(6)) +
					"\n倍率 ×" + format(ADI_idMult(6)) +
					"\n产量 " + format(ADI_idProd(6)) + "/s" +
					"\n价格 " + format(ADI_ID6cost()) + " IP"
			},
		},
		27: {
			title: "无限维度 7",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 27)) },
			cost: function () { return ADI_ID7cost() },
			canAfford: function () { return ADI_canBuyId(7) },
			buy: function () { ADI_buyId(7) },
			display: function () {
				return "数量 " + format(ADI_idAmt(7)) +
					"\n倍率 ×" + format(ADI_idMult(7)) +
					"\n产量 " + format(ADI_idProd(7)) + "/s" +
					"\n价格 " + format(ADI_ID7cost()) + " IP"
			},
		},
		28: {
			title: "无限维度 8",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("inf", 28)) },
			cost: function () { return ADI_ID8cost() },
			canAfford: function () { return ADI_canBuyId(8) },
			buy: function () { ADI_buyId(8) },
			display: function () {
				return "数量 " + format(ADI_idAmt(8)) +
					"\n倍率 ×" + format(ADI_idMult(8)) +
					"\n产量 " + format(ADI_idProd(8)) + "/s" +
					"\n价格 " + format(ADI_ID8cost()) + " IP"
			},
		},
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					const color = layers.inf.color   // 本层级颜色（#c9a34e 土黄）
					return '<div class="side-note">' +
						"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" + format(ADI_infPoints()) + "</b> 无限点数<br>" +
						"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" + formatWhole(ADI_infTimes()) + "</b> 无限次数<br>" +
						"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" + format(ADI_infPower()) + "</b> 无限力量，使所有维度的倍率 ×" + format(ADI_powerMult()) +
						"</div>"
				}],
				"blank",
				// 原生 prestige 按钮（type:"normal"，doReset("inf")）
				"prestige-button",
				"blank",
				// 左列：IPB1.1–1.3 竖向放大；右列：无限维度 ID1–ID8（4 行 × 2 列），两列大致平行
				["row", [
					["column", [["buyable", 11], ["buyable", 12], ["buyable", 13]]],
					["column", [
						["row", [["buyable", 21], ["buyable", 22]]],
						["row", [["buyable", 23], ["buyable", 24]]],
						["row", [["buyable", 25], ["buyable", 26]]],
						["row", [["buyable", 27], ["buyable", 28]]],
					]],
				]],
				"blank",
				// 9 个无限升级 IU1.1–3.3（原生 upgrades 网格）：放在 IPB / ID 下方
				"upgrades",
				"blank",
				// 里程碑显示顺序：TB 保留反物质(12) 在前、ID 免费(11) 在后；id 与存档字段不变
				["milestones", [12, 11]],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADI_ui_text_inf() }],
			],
		},
	},
})

// ---------------- 复制品 / Replicanti / Rep ----------------
addLayer("rep", {
	name: "复制品",
	symbol: "Rep",
	color: "#87ceeb",   // 天蓝（YG 指定）
	row: 1,
	displayRow: 1,
	position: 1,
	branches: ["ic"],
	type: "none",
	tooltip: "复制品",
	// "Rep" 三个字母在 100px 圆里贴着边，略缩字号（纯排版）
	nodeStyle: { "font-size": "30px" },

	// 1 NG 点里程碑后才显示
	layerShown() { return ADI_ngMilestone1() },

	startData() {
		// points = 复制品数量（初值 1，照旧版）；timer = 秒累加器
		return { unlocked: true, points: new Decimal(1), timer: 0 }
	},

	// 两条升级花 IP：11 = 复制间隔（间隔 ×0.95^pcs，越买越快），12 = 复制能力（能力 = 1 + pcs%）
	buyables: {
		11: {
			title: "复制间隔升级",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("rep", ADI_REP_INTERVAL_ID)) },
			cost: function () { return ADI_repCost(ADI_REP_INTERVAL_ID) },
			canAfford: function () { return ADI_infPoints().gte(ADI_repCost(ADI_REP_INTERVAL_ID)) },
			buy: function () { ADI_buyRep(ADI_REP_INTERVAL_ID) },
			display: function () {
				return "已购 " + formatWhole(ADI_pcs("rep", ADI_REP_INTERVAL_ID)) + " 次<br>" +
					"间隔 ×" + format(new Decimal(0.95).pow(ADI_pcs("rep", ADI_REP_INTERVAL_ID))) + "<br>" +
					"当前间隔 " + format(ADI_repInterval()) + " 秒<br>" +
					"价格 " + format(ADI_repCost(ADI_REP_INTERVAL_ID)) + " IP"
			},
		},
		12: {
			title: "复制能力升级",
			tooltip: function () { return "有效购买数：" + format(ADI_effPcs("rep", ADI_REP_POWER_ID)) },
			cost: function () { return ADI_repCost(ADI_REP_POWER_ID) },
			canAfford: function () { return ADI_infPoints().gte(ADI_repCost(ADI_REP_POWER_ID)) },
			buy: function () { ADI_buyRep(ADI_REP_POWER_ID) },
			display: function () {
				return "已购 " + formatWhole(ADI_pcs("rep", ADI_REP_POWER_ID)) + " 次<br>" +
					"复制能力 ×" + format(ADI_repPower()) + "<br>" +
					"价格 " + format(ADI_repCost(ADI_REP_POWER_ID)) + " IP"
			},
		},
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					const color = layers.rep.color   // 本层级颜色（#87ceeb 天蓝）
					return '<div class="side-note">' +
						"你当前拥有 <b style=\"color:" + color + ";font-size:1.6em\">" + format(ADI_repAmt()) + "</b> 复制品，" +
						"使ID倍率 <b style=\"color:" + color + ";font-size:1.6em\">×" + format(ADI_repMult()) + "</b><br>" +
						"复制品每 " + format(ADI_repInterval()) + " 秒 ×" + format(ADI_repPower()) + "<br>" +
						"无限时重置复制品数量" +
						"</div>"
				}],
				"blank",
				["row", [["buyable", 11], ["buyable", 12]]],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADI_ui_text_rep() }],
			],
		},
	},
})

// ---------------- 无限挑战 / Infinity Challenge / IC ----------------
addLayer("ic", {
	name: "无限挑战",
	symbol: "IC",
	color: "#e2c57f",   // 比 I 更浅的土黄（YG 指定）
	row: 1,
	displayRow: 1,
	position: 2,
	type: "none",
	tooltip: "无限挑战",

	// 1 NG 点里程碑后才显示
	layerShown() { return ADI_ngMilestone1() },

	startData() {
		return { unlocked: true }
	},

	challenges: {
		11: ADI_icChallenge(1, "1e308"),
		12: ADI_icChallenge(2, "1e1232"),
		13: ADI_icChallenge(3, "1e2772"),
		21: ADI_icChallenge(4, "1e4928"),
		22: ADI_icChallenge(5, "1e7700"),
		23: ADI_icChallenge(6, "1e11088"),
		31: ADI_icChallenge(7, "1e15092"),
		32: ADI_icChallenge(8, "1e19712"),
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>无限挑战</h2></div>'
				}],
				"blank",
				"challenges",
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADI_ui_text_ic() }],
			],
		},
	},
})
