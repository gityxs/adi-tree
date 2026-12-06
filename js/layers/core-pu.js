/* core-pu.js —— 永久升级 PU0.1 / PU0.2 / PU1.1 / PU1.2
 */

// 永久升级 PU：存档在 player.pu.upgrades（原生 upgrades），NG 与任何重置都不清。
const ADI_PU_UPG_PU11 = 11
const ADI_PU_UPG_PU12 = 12
const ADI_PU_UPG_PU21 = 21          // PU1.1：解锁第 0 反物质维度 A0D
const ADI_PU_UPG_PU22 = 22          // PU1.2：Tickspeed MultpP +0.01×PU数量
const ADI_PU_UPG_PU31 = 31          // PU2.1：星系 effPcs + log10(Rep)/300（花 Replicanti）
const ADI_PU_UPG_PU32 = 32          // PU2.2：按 AM 反推 I1D–I3D / T1D–T3D 额外 effPcs（花 EP）
const ADI_PU11_Price = new Decimal("1e69")
const ADI_PU12_Price = new Decimal("1.79e308")
const ADI_PU21_Price = new Decimal("1e85")   // PU1.1：1e85 IP（花 player.inf.points）
const ADI_PU22_Price = new Decimal("1e320")  // PU1.2：1e320 IP（花 player.inf.points）
const ADI_PU31_Price = new Decimal("1.79e308") // PU2.1：花 Replicanti
const ADI_PU32_Price = new Decimal("1.79e308") // PU2.2：花 EP
const ADI_PU11_Coef = new Decimal(0.25)     // (1 + 0.25 × effpcs)
const ADI_PU11_Exp = new Decimal(2)        // ^2
const ADI_PU11_TotalCoef = new Decimal(0.1)  // 1 + 0.1 × 同种维度的总有效购买数
const ADI_PU12_Exp = new Decimal(0.75)      // (log10(历史最高反物质))^0.75
const ADI_PU22_Coef = new Decimal(0.01)     // PU1.2：每个已购 PU 给 Tickspeed MultpP +0.01

// 显示名与存档 id / 函数名**不是一套**（只改过显示名）：id 11=PU0.1、12=PU0.2、21=PU1.1、22=PU1.2、31=PU2.1、32=PU2.2。
// 函数名保留历史编号（ADI_pu11Mult 对应 id 11 = 显示名 PU0.1），改名会牵连 8 个维度倍率，勿动。
function ADI_puHas(id) {
	if (!player.pu || !Array.isArray(player.pu.upgrades)) return false
	return hasUpgrade("pu", id)
}

// —— 历史最高反物质（player 根字段，永不重置）——
function ADI_maxPoints() {
	if (!player || player.maxPoints === undefined) return new Decimal(0)
	return new Decimal(player.maxPoints)
}

// 每 tick 在 a 层 update() 里调用：只涨不跌
function ADI_trackMaxPoints() {
	if (!player || !player.points) return
	if (player.points.gt(ADI_maxPoints())) player.maxPoints = new Decimal(player.points)
}

// 同种维度的总有效购买数（「有效」= effPcs）
// 目前只有反物质维度这一种 → A1D–A8D 的 effPcs 全部相加；以后有了别的维度族再加分支
function ADI_dimTotalEffPcs() {
	let total = new Decimal(0)
	for (let i = 1; i <= ADI_DIM_COUNT; i++) {
		total = total.add(ADI_effPcs("a", ADI_dimBuyableId(i)))
	}
	return total
}

// 8 个无限维度（ID1–ID8，buyable 21–28）的有效购买数总和（供 PU0.1 全体项用）
function ADI_idTotalEffPcs() {
	let total = new Decimal(0)
	for (let i = 1; i <= 8; i++) {
		total = total.add(ADI_effPcs("inf", 20 + i))
	}
	return total
}

// PU0.1 的第二项：1 + 0.1 × 同种维度的总有效购买数
// （8 个反物质维度共用这一项；没买 PU0.1 时也要能算，供界面显示用）
function ADI_pu11AllFactor() {
	const total = ADI_dimTotalEffPcs()

	// —— 第一步：加减 ——
	const v = new Decimal(1).add(ADI_PU11_TotalCoef.times(total))

	return v
}

// PU0.1：所有维度的倍率 × (1 + 0.25 × 自己的有效购买数)^2 × (1 + 0.1 × 同种维度的总有效购买数)
function ADI_pu11Mult(i) {
	if (!ADI_puHas(ADI_PU_UPG_PU11)) return new Decimal(1)

	const dimEffPcs = ADI_effPcs("a", ADI_dimBuyableId(i))

	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const selfBase = new Decimal(1).add(ADI_PU11_Coef.times(dimEffPcs))

	// —— 第二步：乘除 ——
	v = v.times(selfBase.pow(ADI_PU11_Exp))
	v = v.times(ADI_pu11AllFactor())

	return v
}

// PU0.1 对无限维度：与反物质维度同款两项 —— (1+0.25×该ID effpcs)^2 × (1+0.1×8个ID effpcs总和)
// 需买 PU0.1；系数沿用 ADI_PU11_* 常量，8 个 ID 共用同一个全体项。
function ADI_pu11IdMult(i) {
	if (!ADI_puHas(ADI_PU_UPG_PU11)) return new Decimal(1)
	if (i < 1 || i > 8) return new Decimal(1)

	const idEffPcs = ADI_effPcs("inf", 20 + i)
	const selfBase = new Decimal(1).add(ADI_PU11_Coef.times(idEffPcs))
	const allBase = new Decimal(1).add(ADI_PU11_TotalCoef.times(ADI_idTotalEffPcs()))

	return selfBase.pow(ADI_PU11_Exp).times(allBase)
}

// PU0.2 的「效果值」= (log10(历史最高反物质))^0.75（不管买没买，按钮上显示的就是这个数）
function ADI_pu12Effect() {
	const best = ADI_maxPoints()
	if (best.lte(0)) return new Decimal(0)

	// —— 第一步：加减 ——
	let v = new Decimal(1)

	// —— 第二步：乘除（(log10(历史最高反物质))^0.75 —— 有底数（log10 的结果）、指数 0.75 → 归乘除）——
	v = v.times(best.log10().pow(ADI_PU12_Exp))

	return v
}

// PU0.2：所有反物质维度的倍率 × (log10(历史最高反物质))^0.75（没买则 ×1）
function ADI_pu12Mult() {
	if (!ADI_puHas(ADI_PU_UPG_PU12)) return new Decimal(1)
	return ADI_pu12Effect()
}

// PU1.2：Tickspeed MultpP 加值 = 0.01 × 已购 PU 数量（没买则 0）
function ADI_pu22Effect() {
	if (!ADI_puHas(ADI_PU_UPG_PU22)) return new Decimal(0)
	return ADI_PU22_Coef.times(ADI_ngPurchasedPUs())
}

// PU2.1：星系有效购买数加值 = log10(当前 Replicanti 数量)/300
function ADI_pu31GalaxyPcsAdd() {
	if (!ADI_puHas(ADI_PU_UPG_PU31)) return new Decimal(0)
	return ADI_repAmt().log10().div(300)
}

// PU2.2：按当前 AM 反推额外效果 pcs（取消 costPcs 加倍，因子为 1）
// ID1–ID3：原价格 ^20；TD1–TD3：原价格 ^5000；两者都只取 2%
const ADI_PU32_ID_COST_POW = new Decimal(20)
const ADI_PU32_ID_PCS_FACTOR = new Decimal(1)
const ADI_PU32_TD_COST_POW = new Decimal(5000)
const ADI_PU32_TD_PCS_FACTOR = new Decimal(1)
const ADI_PU32_RATE = new Decimal(0.02)

function ADI_pu32IdExtraPcs(i) {
	if (!ADI_puHas(ADI_PU_UPG_PU32) || i < 1 || i > 3) return new Decimal(0)
	const am = new Decimal(player.points || 0)
	return ADI_curveCached("pu32:id" + i, am,
		(q) => ADI_idRawCostAt(i, q).pow(ADI_PU32_ID_COST_POW), ADI_PU32_ID_PCS_FACTOR).times(ADI_PU32_RATE)
}

function ADI_pu32TdExtraPcs(i) {
	if (!ADI_puHas(ADI_PU_UPG_PU32) || i < 1 || i > 3) return new Decimal(0)
	const am = new Decimal(player.points || 0)
	return ADI_curveCached("pu32:td" + i, am,
		(q) => ADI_tdRawCostAt(i, q).pow(ADI_PU32_TD_COST_POW), ADI_PU32_TD_PCS_FACTOR).times(ADI_PU32_RATE)
}
