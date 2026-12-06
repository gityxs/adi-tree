/* row3.js —— 树第 3 行：连续 Ctn `ctn` / 连续挑战 CC `cc`（displayRow 1）
 * 树链 a→ctn→inf；inf/rep/ic 顺移到 displayRow 2。公式见 core-ctn.js / GAME-MECHANICS §3.1。
 * type:"normal"：prestige-button → doReset("ctn") → onPrestige（清 AM）→ addPoints（CP 入账）。
 */

addLayer("ctn", {
	name: "连续",
	symbol: "Ctn",
	color: "#7ac9d9",   // 青蓝
	row: 1,
	displayRow: 1,
	position: 0,
	branches: ["inf", "cc"],  // AM → Ctn → I；Ctn → CC（右侧挑战支线，纯视觉）
	type: "normal",
	tooltip: "连续",
	resource: "CP",
	baseResource: "A8D效果数量",

	// 原生 prestige：getResetGain 覆写为 CP gain；门槛 A8DeffPcs > 1
	getResetGain() { return ADI_ctnGain() },
	getNextAt() { return new Decimal(1) },
	canReset() { return ADI_canCtn() },
	baseAmount() { return ADI_effPcs("a", 24) },
	requires: new Decimal(1),
	exponent: new Decimal(1),
	resetsNothing: true,          // 引擎 rowReset 会误清，范围交给 onPrestige
	onPrestige() { ADI_onCtnPrestige() },
	prestigeButtonText() {
		return "连续重置<br>+" + format(ADI_ctnGain()) + " CP（当前 " + format(ADI_ctnPoints()) + "）<br>" +
			(ADI_canCtn() ? "条件已满足" : "门槛：A8D 效果数量 > 1")
	},

	// YG：Ctn 层达到 NG2 前隐藏（NG1 时 AM 仍直连 I，见 row1.js 的 branches）
	layerShown() { return ADI_ngMilestone2() },

	startData() {
		// points = CP（本层原生资源）；res1..4 = 四个 CD 各自产出的资源量；times = 连续次数（初值 1，参考无限次数）
		const d = { unlocked: true, points: new Decimal(0), times: new Decimal(1) }
		for (let i = 1; i <= ADI_CD_COUNT; i++) d["res" + i] = new Decimal(0)
		return d
	},

	// 四个独立 CD：每 tick 各自产出自己的资源（不链式）
	update(diff) { ADI_cdProduce(diff) },

	// Ctn 保留级别里程碑（YG 2026-12-02）：当前 CP 实时判定，掉回门槛以下则回退
	milestones: {
		11: {
			requirementDescription: "拥有 100 CP",
			effectDescription: "Ctn 保留级别提高到 TB（Ctn / DB / TB 重置不清连续层）",
			done() { return ADI_ctnPoints().gte(ADI_CTN_KEEP_MILESTONE_1) },
		},
		12: {
			requirementDescription: "拥有 1e10 CP",
			effectDescription: "Ctn 保留级别提高到 G（Ctn / DB / TB / G 重置都不清连续层）",
			done() { return ADI_ctnPoints().gte(ADI_CTN_KEEP_MILESTONE_2) },
		},
	},

	buyables: Object.assign({
		11: ADI_cdBuyableDef(1),
		12: ADI_cdBuyableDef(2),
		13: ADI_cdBuyableDef(3),
		14: ADI_cdBuyableDef(4),
	}, ADI_cBuyables()),
	upgrades: ADI_cuUpgrades(),

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					const color = layers.ctn.color
					return "你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" +
						format(ADI_ctnPoints()) + "</b> 连续点数。<br>" +
						"连续次数：<b>" + format(ADI_ctnTimes()) + "</b>"
				}],
				"blank",
				"prestige-button",
				"blank",
				// 组1（消耗 CP）：CBuyable1.1 左侧，右侧横排两个 CU1.1 / CU1.2
				["row", [
					["buyable", ADI_CBUY_ID_BASE],
					["row", [["upgrade", ADI_CU_ID_BASE], ["upgrade", ADI_CU_ID_BASE + 1]]],
				]],
				"blank",
				// 4 个资源的信息行：两行（资源名 / 数量），列宽 150 + gap 20 与下方 4 列对齐
				["display-text", function () {
					let head = '<div style="display:flex;justify-content:center;gap:20px;margin-bottom:6px">'
					let qty = '<div style="display:flex;justify-content:center;gap:20px;margin-bottom:14px">'
					const cell = 'width:150px;text-align:center;'
					for (let i = 1; i <= ADI_CD_COUNT; i++) {
						head += '<div style="' + cell + '"><b>' + ADI_CD_INFO[i - 1].resource + '</b></div>'
						qty += '<div style="' + cell + '">' + format(ADI_cdRes(i)) + '</div>'
					}
					return head + '</div>' + qty + '</div>'
				}],
				// 4 列：每列 = CD 按钮 + 对应 CBuyable（组2-5）+ 下方竖排两个 CU
				["row", [
					["column", [["buyable", 11], ["buyable", ADI_CBUY_ID_BASE + 1], ["upgrade", ADI_CU_ID_BASE + 2], ["upgrade", ADI_CU_ID_BASE + 3]]],
					["column", [["buyable", 12], ["buyable", ADI_CBUY_ID_BASE + 2], ["upgrade", ADI_CU_ID_BASE + 4], ["upgrade", ADI_CU_ID_BASE + 5]]],
					["column", [["buyable", 13], ["buyable", ADI_CBUY_ID_BASE + 3], ["upgrade", ADI_CU_ID_BASE + 6], ["upgrade", ADI_CU_ID_BASE + 7]]],
					["column", [["buyable", 14], ["buyable", ADI_CBUY_ID_BASE + 4], ["upgrade", ADI_CU_ID_BASE + 8], ["upgrade", ADI_CU_ID_BASE + 9]]],
				]],
				"blank",
				"milestones",
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_ctn() }]],
		},
	},
})

// 连续挑战 / Continuous Challenge / CC
// Ctn 右侧的 CC 层：5 个挑战，目标均为 A8D 数量；进出走 G(5) 级重置，保留级别 = I(6)。
// type:"none" 的树节点也自带 tooltip（否则引擎显示「0 undefined」）；与 Ctn 同为 NG2 显示。
addLayer("cc", {
	name: "连续挑战",
	symbol: "CC",
	color: "#5fb7c7",   // 比 Ctn 略深的青蓝
	row: 1,
	displayRow: 1,
	position: 1,
	type: "none",
	tooltip: "连续挑战",

	layerShown() { return ADI_ngMilestone2() },

	startData() { return { unlocked: true } },

	challenges: {
		11: ADI_ccChallenge(1),
		12: ADI_ccChallenge(2),
		13: ADI_ccChallenge(3),
		21: ADI_ccChallenge(4),
		22: ADI_ccChallenge(5),
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note">连续挑战（CC）<br>保留级别 = 无限层级(6)；进出重置级别 = 星系(5)。</div>'
				}],
				"challenges",
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_cc() }]],
		},
	},
})

// 四个 CD 的 buyable 定义（共用工厂，id 与常量索引 i=1..4 对应）
function ADI_cdBuyableDef(i) {
	return {
		title: ADI_CD_INFO[i - 1].name,
		tooltip: function () {
			return "花连续点购买；产出 " + ADI_CD_INFO[i - 1].resource +
				"<br>有效购买数：" + format(ADI_effPcs("ctn", ADI_cdBuyableId(i)))
		},
		cost: function () { return ADI_cdCost(i) },
		canAfford: function () { return ADI_canBuyCd(i) },
		buy: function () { ADI_buyCd(i) },
		buyMax: function () { ADI_buyMaxCd(i) },
		// 横向间隔排列 + 字号调大（CSS 见 css/mod.css）；资源名/数量已移到按钮上方两行，按钮内不再重复
		style: { width: "150px", fontSize: "12px", margin: "0 10px" },
		display: function () {
			return "等级 " + formatWhole(ADI_pcs("ctn", ADI_cdBuyableId(i))) +
				"\n当前：×" + format(ADI_cdMult(i)) +
				"\n产量 " + format(ADI_cdAmt(i).times(ADI_cdMult(i))) + "/s " + ADI_CD_INFO[i - 1].resource +
				"\n价格 " + format(ADI_cdCost(i)) + " CP"
		},
	}
}
