/* core-auto.js —— QoL（Quality of Life，原自动化；挑战解锁，NG 不重置）
 * 层 id / 函数名 / 存档字段仍为 auto，只改显示名；级别 99（core-ng.js 的 ADI_RESET_LEVELS）。
 */

// QoL 开关：解锁状态存 player.auto.owned、开关存 enabled（auto 层不参与 NG 重置）。
const ADI_AUTO_INFO = {
	1:  { name: "自动购买 A1D",  desc: "每轮买满 A1D" },
	2:  { name: "自动购买 A2D",  desc: "每轮买满 A2D" },
	3:  { name: "自动购买 A3D",  desc: "每轮买满 A3D" },
	4:  { name: "自动购买 A4D",  desc: "每轮买满 A4D" },
	5:  { name: "自动购买 A5D",  desc: "每轮买满 A5D" },
	6:  { name: "自动购买 A6D",  desc: "每轮买满 A6D" },
	7:  { name: "自动购买 A7D",  desc: "每轮买满 A7D" },
	8:  { name: "自动购买 A8D",  desc: "每轮买满 A8D" },
	9:  { name: "自动购买 Tickspeed", desc: "每轮买满 Tickspeed" },
	10: { name: "自动维度提升",   desc: "可买时自动执行 DB" },
	11: { name: "自动星系",       desc: "可买时自动执行 G" },
	12: { name: "自动时间膨胀",   desc: "可买时自动执行 TB（优先于 G）" },
	13: { name: "被动 IP 生成",   desc: "每秒自动获得 IP（自动化，跨 NG 保留）" },
	14: { name: "自动维度献祭",   desc: "可献祭时自动执行 DS（IC2 奖励）" },
	15: { name: "自动 IPB",      desc: "可买时自动购买 IPB1.1–1.4（CC5 奖励）" },
	16: { name: "自动复制升级",   desc: "可买时自动购买复制品两个升级（CC5 奖励）" },
	17: { name: "DB 不重置",     desc: "DB 不再重置任何东西（CC2 奖励）" },
	18: { name: "TB 不重置",     desc: "TB 不再重置任何东西（CC3 奖励）" },
	19: { name: "G 不重置",      desc: "G 不再重置任何东西（CC4 奖励）" },
	101: { name: "自动 I1D", desc: "花 IP 买满 I1D" },
	102: { name: "自动 I2D", desc: "花 IP 买满 I2D" },
	103: { name: "自动 I3D", desc: "花 IP 买满 I3D" },
	104: { name: "自动 I4D", desc: "花 IP 买满 I4D" },
	105: { name: "自动 I5D", desc: "花 IP 买满 I5D" },
	106: { name: "自动 I6D", desc: "花 IP 买满 I6D" },
	107: { name: "自动 I7D", desc: "花 IP 买满 I7D" },
	108: { name: "自动 I8D", desc: "花 IP 买满 I8D" },
}
const ADI_AUTO_IDS = { 9: "ts", 10: "db", 11: "g", 12: "tb", 13: "ip", 14: "ds", 15: "ipb", 16: "repu", 17: "dbNoReset", 18: "tbNoReset", 19: "gNoReset" }
const ADI_AUTO_CLICK_IDS = [0, 62, 63, 71, 72, 73, 81, 82, 83]   // 101–108 的 clickable id

// 挑战序号 → 自动化 key
function ADI_autoId(n) {
	if (n >= 1 && n <= 8) return "a" + n
	if (n >= 101 && n <= 108) return "i" + (n - 100)
	return ADI_AUTO_IDS[n] || ""
}

// 解锁来源：1–13 = 普通挑战；14 = IC2（自动 DS）；101–108 = IC1–IC8
// 自动 ID 序号与挑战序号相同（IC7→自动 I7D，IC8→自动 I8D）
function ADI_autoDone(n) {
	if (n === 14) return ADI_icDone(2)
	if (n === 15 || n === 16) return ADI_ccDone(5)
	if (n === 17) return ADI_ccDone(2)
	if (n === 18) return ADI_ccDone(3)
	if (n === 19) return ADI_ccDone(4)
	if (n >= 101 && n <= 108) return ADI_icDone(n - 100)
	return ADI_chDone(n)
}

// 自动化开关在 auto 层的 clickable id
function ADI_autoClickId(n) {
	if (n === 14) return 61
	if (n === 15) return 201
	if (n === 16) return 202
	if (n === 17) return 203
	if (n === 18) return 204
	if (n === 19) return 205
	if (n >= 101 && n <= 108) return ADI_AUTO_CLICK_IDS[n - 100]
	return ADI_chId(n)
}

// 完成挑战时调用：永久登记解锁（NG 清 ch 层也不会掉）
function ADI_unlockAuto(n) {
	const id = ADI_autoId(n)
	if (!id || !player.auto) return
	if (!player.auto.owned) player.auto.owned = {}
	if (!player.auto.enabled) player.auto.enabled = {}
	if (!player.auto.owned[id]) {
		player.auto.owned[id] = 1
		if (player.auto.enabled[id] === undefined) player.auto.enabled[id] = 1   // 默认开
	}
}

// 已解锁判定（纯读）：标记没写时按「挑战已完成」判定；补登记由 ADI_checkAutoUnlocks() 每 tick 做。
// 以前这里会直接调 ADI_unlockAuto 写 player.auto —— 而按钮 unlocked() 会在渲染期调这个函数。
function ADI_autoOwned(n) {
	const id = ADI_autoId(n)
	if (!id || !player.auto) return false
	if (player.auto.owned && player.auto.owned[id]) return true
	return ADI_autoDone(n)
}

// 每 tick 一次：把「挑战已完成但还没登记」的开关补进 player.auto.owned（旧存档 / 首次达成）
function ADI_checkAutoUnlocks() {
	if (!player.auto) return
	for (const key in ADI_AUTO_INFO) {
		const n = Number(key)
		const id = ADI_autoId(n)
		if (!id) continue
		if (player.auto.owned && player.auto.owned[id]) continue
		if (ADI_autoDone(n)) ADI_unlockAuto(n)
	}
}

function ADI_autoActive(n) {
	if (!ADI_autoOwned(n)) return false
	return player.auto.enabled[ADI_autoId(n)] !== 0
}

function ADI_toggleAuto(n) {
	if (!ADI_autoOwned(n)) return
	const id = ADI_autoId(n)
	player.auto.enabled[id] = player.auto.enabled[id] === 0 ? 1 : 0
}

// 自动化开关：id 用对应挑战 id，让引擎按 3 列排版（11–13 / 21–23 / 31–33 / 41–43 / 51）
function ADI_autoClickable(n) {
	const info = ADI_AUTO_INFO[n]
	const src = n === 14 ? "IC2" : (n >= 17 && n <= 19 ? "CC" + (n - 15) : (n === 15 || n === 16 ? "CC5" : (n >= 101 ? "IC" + (n - 100) : "c" + n)))
	return {
		title: info.name,
		unlocked() { return ADI_autoOwned(n) },
		canClick() { return ADI_autoOwned(n) },
		display() { return ADI_autoActive(n) ? "已开启" : "已关闭" },
		tooltip() {
			return info.desc + "<br>来源：完成 " + src +
				"<br>解锁永久保留（NG 不清）；挑战倍率奖励 NG 后失效。"
		},
		onClick() { ADI_toggleAuto(n) },
		style() { return { "height": "70px", "font-size": "12px" } },
	}
}

const ADI_AUTO_INTERVAL = 0.05       // 重置类 / DS / ID 自动化的检查间隔（秒）
const ADI_AUTO_RESET_LIMIT = 1000    // 单轮 DB/TB/G 每种最多购买次数（防死循环）

function ADI_autoTick(diff) {
	if (!player.a) return
	// IC2C：只能自动献祭，间隔 = 0.2 × max(1, DS次数) 秒（其它自动化全部停摆）
	if (ADI_ic(2)) {
		player.a.ic2Timer = (player.a.ic2Timer || 0) + diff
		const interval = new Decimal(0.2).times(new Decimal(1).max(player.a.dsCount || 0)).toNumber()
		if (player.a.ic2Timer >= interval) {
			player.a.ic2Timer = 0
			ADI_doSacrifice()
		}
		return
	}

	// 维度 / Tkspd 买满：每帧执行，本 tick 末尾统一刷一次 tmp（各维传 refresh=false）
	let autoBought = false
	for (let i = 1; i <= 8; i++) {
		if (ADI_autoActive(i) && ADI_buyMaxDim(i, false)) autoBought = true
	}
	if (ADI_autoActive(9) && ADI_buyMaxTs(false)) autoBought = true
	if (autoBought) updateBuyableTemp("a")

	player.a.autoTimer = (player.a.autoTimer || 0) + diff
	if (player.a.autoTimer < ADI_AUTO_INTERVAL) return
	player.a.autoTimer -= ADI_AUTO_INTERVAL

	// DB / TB / G：按 G > TB > DB 优先级，各自买到买不起为止。
	// 购买会重置维度（G 还清 DB/TB，TB 清 DB），所以高优先级买成就轮不到低优先级。
	const resetAuto = [
		[11, ADI_canBuyG, ADI_buyG],
		[12, ADI_canBuyTB, ADI_buyTB],
		[10, ADI_canBuyDB, ADI_buyDB],
	]
	for (const [id, can, buy] of resetAuto) {
		if (!ADI_autoActive(id)) continue
		let guard = 0
		while (guard++ < ADI_AUTO_RESET_LIMIT && can()) buy()
	}

	// IC2B：自动 DS（可献祭时执行一次）
	if (ADI_autoActive(14) && ADI_canSacrifice()) ADI_doSacrifice()

	// IC1B–IC8B / CC5B：自动买满 ID1–ID8 与 IPB1.1–1.4。
	// 单次购买函数不刷 tmp，本 tick 结束时 inf 层只刷一次（以前是每买一次刷整层，最坏 12,000 次/帧）。
	let infBought = false
	for (let i = 1; i <= 8; i++) {
		if (ADI_autoActive(100 + i) && ADI_buyMaxId(i, false)) infBought = true
	}
	if (ADI_autoActive(15)) {
		for (let n = 1; n <= 4; n++) {
			if (ADI_buyMaxIpb(n, false)) infBought = true
		}
	}
	if (infBought) updateBuyableTemp("inf")

	// CC5B：自动买满复制品两个升级（同样单次不刷，末尾刷一次 rep 层）
	if (ADI_autoActive(16)) {
		let repBought = false
		for (const id of [ADI_REP_INTERVAL_ID, ADI_REP_POWER_ID]) {
			if (ADI_buyMaxRep(id, false)) repBought = true
		}
		if (repBought) updateBuyableTemp("rep")
	}
}
