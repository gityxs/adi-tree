/* 策略流程模拟：按 YG 给定策略跑，输出关键里程碑时间。
 * 复用 test/sim.js 的 sandbox 搭建方式（vm 加载层文件 + shim），但用独立的策略循环。
 * 用法：node tools/sim_strategy.mjs [最大秒数，默认 86400]
 *
 * 策略（YG 2026-11-30）：
 *  - 每帧执行买满（玩家游玩时可长按快捷键触发；本模拟每 tick=0.2s 执行一次买满）
 *  - 献祭：每隔 5s 看一眼，仅在当前 DSMult = 1（未献祭）时才献祭
 *  - 优先购买 G > TB > DB
 *  - 能购买升级时立刻购买
 *  - 无限策略：可以无限后，1min 内没买到新的 G/TB/DB 再无限
 *  - e300 反物质后：只打开自动 G；1min 买不了就打开自动 TB；1min 都不能买了打开自动 DB
 *  - PU 能购买时立刻购买（买够 PU 就 NG；NG1 后 inf / TB / IC 才解锁）
 *  - NG0 时忽略 TB（未解锁）；无限 / IC 只在 NG≥1 后进行
 *  - 无限后能买 IU / IPB / RepU 立刻买（IPB / RepU 买满到买不起）
 *  - 每购买 1 个 IU 或升级 3 次 IPB 后，启动一轮：所有未完成普通挑战依次尝试，
 *    每个 1min 未通过就换下一个；一轮结束后继续无限，直到下次买到 IU 或 3 次 IPB
 *  - 每无限 5 次尝试下一个 IC；IC 放弃条件 = DB/TB/G 都 1min 没购买（触发购买就重置计时）
 *  - 不等复制品
 *  - 【测试专用】DB/TB 购买不重置任何东西（sandbox 覆盖 ADI_doDBReset/ADI_doTBReset 为空）；
 *    自动化只开不关。这两条仅加速模拟，不改游戏源码。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const decMod = await import(pathToFileURL(path.join(ROOT, "js", "technical", "break_eternity.js")).href);
const Decimal = decMod.default || decMod;
const LAYER_FILES = ["core.js", "ui-text.js", "side.js", "row1.js", "row2.js", "row3.js"];

const layers = {};
let playerRef = null;
const sandbox = {
  Decimal, console, Math, Number, Object, Array, JSON, String, Boolean, Date,
  addLayer(id, def) { layers[id] = def; }, layers, tmp: {}, player: null,
  getStartPoints() { return new Decimal(10); },
  getBuyableAmount(layer, id) {
    const l = playerRef[layer];
    return l && l.buyables ? l.buyables[id] : undefined;
  },
  setBuyableAmount(layer, id, amt) {
    const l = playerRef[layer];
    if (l && l.buyables) l.buyables[id] = amt;
  },
  addBuyables(layer, id, amt) {
    const l = playerRef[layer];
    if (l && l.buyables) l.buyables[id] = l.buyables[id].add(amt);
  },
  updateBuyableTemp() {},
  buyMaxBuyable(layer, id) {
    const b = layers[layer] && layers[layer].buyables && layers[layer].buyables[id];
    if (b && typeof b.buyMax === "function") b.buyMax();
  },
  hasUpgrade(layer, id) {
    const l = playerRef[layer];
    return !!l && Array.isArray(l.upgrades) &&
      (l.upgrades.includes(Number(id)) || l.upgrades.includes(String(id)));
  },
  hasChallenge(layer, id) {
    const l = playerRef[layer];
    return !!(l && l.challenges && (l.challenges[Number(id)] || 0) > 0);
  },
  inChallenge(layer, id) {
    const l = playerRef[layer];
    return !!(l && l.activeChallenge === Number(id));
  },
  hasMilestone(layer, id) {
    const l = playerRef[layer];
    if (!l || !l.milestones) return false;
    return l.milestones.includes(Number(id)) || l.milestones.includes(String(id));
  },
  format(x) { return String(x); }, formatWhole(x) { return String(x); },
  Vue: { set(obj, key, val) { obj[key] = val; } },
  layerDataReset(layer, keep = []) {
    const p = playerRef[layer]; const def = layers[layer];
    if (!p) return;
    const saved = { unlocked: p.unlocked };
    for (const k of keep) if (p[k] !== undefined) saved[k] = p[k];
    for (const key of ["buyables", "clickables", "challenges", "grid"]) {
      if (p[key] !== undefined) p[key] = {};
    }
    const st = (typeof def.startData === "function") ? (def.startData() || {}) : {};
    for (const k in st) p[k] = st[k] instanceof Decimal ? new Decimal(st[k]) : st[k];
    if (def.buyables) {
      p.buyables = p.buyables || {};
      for (const b in def.buyables) if (p.buyables[b] === undefined) p.buyables[b] = new Decimal(0);
    }
    if (def.clickables) {
      p.clickables = p.clickables || {};
      for (const c in def.clickables) if (p.clickables[c] === undefined) p.clickables[c] = 0;
    }
    if (def.challenges) {
      p.challenges = p.challenges || {};
      for (const c in def.challenges) if (p.challenges[c] === undefined) p.challenges[c] = 0;
    }
    p.upgrades = []; p.milestones = []; p.achievements = [];
    for (const k in saved) p[k] = saved[k];
  },
  addPoints(layer, gain) {
    const l = playerRef[layer]; if (!l) return;
    l.points = l.points.add(gain).max(0);
    if (l.best) l.best = l.best.max(l.points);
    if (l.total) l.total = l.total.add(gain);
  },
  // 引擎 game.js:175 的 doReset：onPrestige（重置范围）+ addPoints（IP 入账）
  doReset(layer, force = false) {
    const def = layers[layer];
    if (!def || (def.type || "none") === "none") return;
    if (!force) {
      if (def.canReset && !def.canReset.call(def)) return;
      const baseAmount = def.baseAmount ? def.baseAmount.call(def) : new Decimal(0);
      const requires = def.requires !== undefined ? new Decimal(def.requires) : new Decimal(0);
      if (baseAmount.lt(requires)) return;
      const gain = def.getResetGain ? def.getResetGain.call(def) : new Decimal(1);
      const nextAt = def.getNextAt ? def.getNextAt.call(def, false) : new Decimal(1);
      if (baseAmount.lt(nextAt)) return;
      if (def.onPrestige) def.onPrestige.call(def, gain);
      sandbox.addPoints(layer, gain);
    }
    if (def.resetsNothing) return;
  },
};

vm.createContext(sandbox);
for (const f of LAYER_FILES) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "layers", f), "utf8"), sandbox, { filename: f });
}

// 【测试专用】YG 要求：DB / TB 购买时不重置任何东西（避免自动 DB/TB 反复清维度耗掉大量模拟时间）。
// 只覆盖「重置动作」，购买函数的扣款 / 次数 +1 照常执行；游戏源码不变。
vm.runInContext(`
function ADI_doDBReset() {}
function ADI_doTBReset() {}
`, sandbox);

function newPlayer() {
  const p = { points: new Decimal(10), timePlayed: 0, maxPoints: new Decimal(0),
    adiAmFree: false, adiIdFree: false, adiTbKeepAM: false };
  playerRef = p; sandbox.player = p;
  for (const id in layers) {
    const def = layers[id];
    if (typeof def.startData !== "function") continue;
    const d = def.startData() || {};
    if (def.buyables) { d.buyables = d.buyables || {}; for (const b in def.buyables) if (d.buyables[b] === undefined) d.buyables[b] = new Decimal(0); }
    if (def.clickables) { d.clickables = d.clickables || {}; for (const c in def.clickables) if (d.clickables[c] === undefined) d.clickables[c] = 0; }
    if (def.upgrades) d.upgrades = d.upgrades || [];
    if (def.challenges) { d.challenges = d.challenges || {}; for (const c in def.challenges) if (d.challenges[c] === undefined) d.challenges[c] = 0; if (d.activeChallenge === undefined) d.activeChallenge = null; }
    if (def.milestones) d.milestones = d.milestones || [];
    p[id] = d;
  }
  return p;
}
const p = newPlayer();
const gameLayers = Object.keys(layers).filter(id => !id.startsWith("tree"));

// ---------- 工具 ----------
const S = sandbox;
const DT = 0.2;
const MAX_T = Number(process.argv[2] || 86400);
const log10 = x => {
  const d = (x && typeof x.lte === "function") ? x : new Decimal(x || 0);
  return d.lte(0) ? 0 : d.log10().toNumber();
};
const ev = [];
function mark(name, t, detail) {
  ev.push({ t, name, detail });
  console.log("[" + fmtT(t) + "] " + name + (detail ? "  " + detail : ""));
}
function fmtT(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = Math.floor(sec % 60);
  return (h ? h + "h" : "") + (m || h ? m + "m" : "") + s + "s";
}

// 挑战定义（type=normal / ic）
// const 在 vm context 里不会挂到 sandbox 对象上，这里按 core.js 的元数据硬编码
const CH_IDS = [11, 12, 13, 21, 22, 23, 31, 32, 33, 41, 42, 43, 51];
const IC_IDS = [11, 12, 13, 21, 22, 23, 31, 32];
// 统一挑战状态：进入 / 完成 / 放弃都走这里，避免普通挑战与 IC 的 chAttempt 互相污染
let attempt = null;   // { layer, id, n, goal, endT }
const CH_GOAL = new Decimal("1.79e308");   // ADI_CH_GOAL 是 vm const，取不到，这里硬编码同源值
function resetPcsSnapshot() {
  return [S.ADI_pcs("a", 33), S.ADI_pcs("a", 34), S.ADI_pcs("a", 32)]; // G / TB / DB
}
function chEnter2(layer, id, n) {
  const goal = layer === "ic" ? S.ADI_icGoal(n) : CH_GOAL;
  p[layer].activeChallenge = id;
  p[layer].challenges[id] = p[layer].challenges[id] || 0;
  S.ADI_fullReset();
  // IC 放弃条件：DB/TB/G 都 1min 没购买 → 用三个购买数快照 + 最近购买时刻
  attempt = { layer, id, n, goal, endT: t + 60,
    lastBuyT: t, buySnap: resetPcsSnapshot() };
}
function chResolve(passed) {
  if (!attempt) return;
  const { layer, id, n } = attempt;
  if (passed) {
    p[layer].challenges[id] = (p[layer].challenges[id] || 0) + 1;
    if (layer === "ic") S.ADI_unlockAuto(100 + n);
    else S.ADI_unlockAuto(S.ADI_chNum(id));
  }
  p[layer].activeChallenge = null;
  attempt = null;
  S.ADI_fullReset();
}

// 购买升级：遍历所有层 upgrades，花对应货币
function buyUpgrades() {
  let bought = false;
  let boughtIU = false;   // 只算 inf 层 IU（PU / IPB 不该触发挑战轮）
  for (const lid of gameLayers) {
    const def = layers[lid];
    if (!def.upgrades) continue;
    for (const id in def.upgrades) {
      const u = def.upgrades[id];
      if (typeof u.unlocked === "function" && !u.unlocked.call(def)) continue;
      if (S.hasUpgrade(lid, id)) continue;
      const cost = typeof u.cost === "function" ? u.cost.call(def) : u.cost;
      if (!cost || !cost.lt || !cost.lt(Infinity)) continue;
      const cur = u.currencyLayer ? p[u.currencyLayer][u.currencyInternalName || "points"] : p[u.currencyInternalName || "points"];
      if (!cur || cur.lt(cost)) continue;
      const target = u.currencyLayer ? p[u.currencyLayer] : p;
      target[u.currencyInternalName || "points"] = cur.sub(cost);
      p[lid].upgrades.push(Number(id));
      bought = true;
      if (lid === "inf") { boughtIU = true; mark("购买 IU" + id, t, "IP=" + fmtNum(p.inf.points)); }
      if (lid === "pu") mark("购买 PU" + id, t, "AM=" + fmtNum(p.points));
    }
  }
  return { bought, boughtIU };
}
function fmtNum(x) {
  const l = log10(x);
  return l >= 6 ? "1e" + l.toFixed(1) : x.toNumber().toFixed(2);
}

// IPB / RepU：无限后能买就立刻买（买满到买不起，返回本 tick 买了几个）
// 策略里「升级 3 次 IPB」按这三个买满循环自然累计。
function buyIpb() {
  let cnt = 0;
  for (const n of [1, 2, 3]) {
    let guard = 0;
    while (S.ADI_buyIpb(n) && guard++ < 100) cnt++;
  }
  return cnt;
}
function buyRepU() {
  if (!S.ADI_ngMilestone1()) return 0;   // rep 层 NG1 才显示
  let cnt = 0;
  for (const id of [11, 12]) {   // ADI_REP_INTERVAL_ID / POWER_ID
    let guard = 0;
    while (S.ADI_buyRep(id) && guard++ < 100) cnt++;
  }
  return cnt;
}
// IP 足够买 ID 时立刻买（8 个 ID 都买满到买不起）
function buyIds() {
  if (!S.ADI_ngMilestone1()) return 0;   // inf 层 NG1 才显示
  let cnt = 0;
  for (let i = 1; i <= 8; i++) {
    let guard = 0;
    while (S.ADI_buyId(i) && guard++ < 100) cnt++;
  }
  return cnt;
}

// ---------- 状态 ----------
let t = 0;
let lastSacrifice = -99;
let lastG = -99, lastTb = -99, lastDb = -99;
let lastReset = -99;          // 最近一次重置（无限/挑战）后的起点
let infCount = 0;
let icRound = null;           // IC 遍历轮：{ queue:[未完成IC的n...], idx }；依次试，失败下轮重试
let icDone = 0, icFail = 0;   // IC 通过 / 放弃次数
let ipbBuys = 0;              // 本轮累计 IPB 升级次数（满 3 触发新一轮挑战）
let chRound = null;           // 普通挑战轮：{ queue:[未完成挑战id...], idx }；依次试，每个 1min
let lastChTrigger = -99;      // 上次触发新一轮的时刻
let autoStage = 0;            // 0=未开自动, 1=G, 2=G+TB, 3=G+TB+DB
let autoStageStart = -99;
let lastAutoProgress = -99;   // 最近一次自动 G/TB/DB 买成功
let lastInfProgress = -99;    // 最近一次手动买到新 G/TB/DB
let e300Marked = false;
const milestones = {};

function progressBought() {
  // 检查 G/TB/DB 次数是否增加（用上一 tick 的快照对比）
  const now = [S.ADI_pcs("a", 33), S.ADI_pcs("a", 34), S.ADI_pcs("a", 32)];
  const changed = now.some((v, i) => !v.eq(prevReset[i]));
  if (changed) { lastInfProgress = t; lastAutoProgress = t; prevReset = now.map(v => new Decimal(v)); }
  return changed;
}
let prevReset = [S.ADI_pcs("a", 33), S.ADI_pcs("a", 34), S.ADI_pcs("a", 32)];

function setAuto(id, on) {
  if (!S.ADI_autoOwned(id)) return false;
  const active = S.ADI_autoActive(id);
  if (active !== on) S.ADI_toggleAuto(id);
  return true;
}

// 主循环
while (t < MAX_T) {
  // 每 tick 产资源
  const gen = typeof S.ADI_pointGen === "function" ? S.ADI_pointGen() : new Decimal(0);
  p.points = p.points.add(gen.times(DT));
  p.maxPoints = p.maxPoints.max(p.points);
  p.timePlayed += DT;

  // C13B：完成 C13 解锁自动 13（被动 IP）后立刻打开（纯收益、无副作用）。
  if (S.ADI_autoOwned(13) && !S.ADI_autoActive(13)) setAuto(13, true);

  // 引擎 gameLoop 的 passiveGeneration：C13B 自动开关开启后每 tick 入账被动 IP。
  // 引擎：generatePoints(layer, diff×系数) → addPoints(layer, tmp.resetGain × diff×系数)
  // 这里 resetGain = ADI_infGain()（一次无限可获得 IP），系数 = ADI_ch13PassiveIPRate()。
  const passiveRate = typeof S.ADI_ch13PassiveIPRate === "function" ? S.ADI_ch13PassiveIPRate() : new Decimal(0);
  if (passiveRate.gt(0)) {
    p.inf.points = p.inf.points.add(S.ADI_infGain().times(passiveRate).times(DT));
  }

  // 挑战进行中：只跑产量 + 买满，不重置/不无限/不尝试新挑战
  const inCh = p.ch.activeChallenge !== null || p.ic.activeChallenge !== null;

  // 每 0.2s 按一次最大
  S.ADI_buyMaxAll();

  // 献祭：每隔 5s 看一眼，仅在当前 DSMult = 1（未献祭过）时才按
  if (!inCh && t - lastSacrifice >= 5 && S.ADI_dsMult().eq(1) && S.ADI_canSacrifice()) {
    S.ADI_doSacrifice(); lastSacrifice = t;
  }

  // 优先购买 G > TB > DB（挑战中也买，只要买得起）
  let gOTB = 0;
  while (S.ADI_canBuyG() && gOTB++ < 20) S.ADI_buyG();
  let tbOTB = 0;
  while (S.ADI_canBuyTB() && tbOTB++ < 20) S.ADI_buyTB();
  let dbOTB = 0;
  while (S.ADI_canBuyDB() && dbOTB++ < 20) S.ADI_buyDB();
  progressBought();

  // 能购买升级时立刻购买（含 PU：买够 PU 后才能 NG）
  const { boughtIU } = buyUpgrades();
  const boughtIpb = buyIpb();
  buyRepU();   // 能买就立刻买，不触发挑战轮
  buyIds();    // IP 够买 ID 就立刻买
  if (boughtIpb) { ipbBuys += boughtIpb; }

  // NG 策略：买够 PU 就立刻 NG（UG 给「PU 能购买时立刻购买」）。
  // NG 是 static + resetsNothing，走引擎 doReset("ng") → onPrestige(ADI_doNGReset) + addPoints(+1 NG点)。
  // NG 后 inf/rep/ic 才显示、TB 解锁、Nerf 生效；NG0 时这些层都不该参与。
  if (S.ADI_canNG()) {
    const ngBefore = S.ADI_ngPoints().toNumber();
    S.doReset("ng");   // 内部调 onPrestige → ADI_doNGReset，再 addPoints(+1 NG点)
    mark("NG 重置 #" + (ngBefore + 1), t, "NG点=" + S.ADI_ngPoints().toString());
    lastReset = t; lastInfProgress = t;
    prevReset = [S.ADI_pcs("a", 33), S.ADI_pcs("a", 34), S.ADI_pcs("a", 32)];
    // NG 清层后本 tick 不再做无限 / 挑战尝试
    continue;
  }

  // 以下高层机制（自动策略 / 无限 / TB / IC）都要 NG≥1 才生效
  const ngReady = S.ADI_ngMilestone1();

  // e300 后自动策略
  if (!e300Marked && log10(p.points) >= 300) {
    e300Marked = true; mark("首次达到 1e300 反物质", t, "");
    autoStage = 1; autoStageStart = t; lastAutoProgress = t;
    setAuto(11, true);
  }
  if (e300Marked && autoStage < 3 && ngReady) {
    if (t - lastAutoProgress >= 60) {
      // NG0 时 TB 未解锁（需 1 NG 点），忽略 TB：1→开 DB（跳过 TB）
      if (autoStage === 1) {
        if (S.ADI_autoOwned(12)) { setAuto(12, true); autoStage = 2; mark("自动G 1min无进展 → 开自动TB", t, ""); }
        else { setAuto(10, true); autoStage = 3; mark("自动G 1min无进展（TB未解锁）→ 开自动DB", t, ""); }
      }
      else if (autoStage === 2) { setAuto(10, true); autoStage = 3; mark("自动G+TB 1min无进展 → 开自动DB", t, ""); }
      lastAutoProgress = t;
    }
  }

  // 每购买一个 IU 或升级 3 次 IPB 后，启动一轮普通挑战：把所有未完成的依次尝试。
  // 「一轮结束后继续无限直到购买了新的 IU 或 3 次 IPB」→ 轮结束后清 ipbBuys，不再触发，等下次买入。
  if ((boughtIU || ipbBuys >= 3) && !inCh && !attempt && !chRound && !icRound) {
    ipbBuys = 0;
    const queue = CH_IDS.filter(id => !(p.ch.challenges[id] > 0));
    if (queue.length) {
      chRound = { queue, idx: 0 };
      const n = S.ADI_chNum(queue[0]);
      chEnter2("ch", queue[0], n);
      mark("挑战轮开始（" + queue.length + " 个未完成）→ C" + n, t, "");
    }
  }

  // IC 放弃计时：DB/TB/G 任一购买数增加 → 刷新「最近购买时刻」；都 1min 没买才放弃
  if (attempt && attempt.layer === "ic") {
    const now = resetPcsSnapshot();
    const anyBought = now.some((v, i) => !v.eq(attempt.buySnap[i]));
    if (anyBought) { attempt.lastBuyT = t; attempt.buySnap = now; }
  }

  // 挑战进行中：目标达成即完成；未达标则普通挑战 1min 换下一个、IC 按 DB/TB/G 停滞 1min 放弃
  if (attempt && p.points.gte(attempt.goal)) {
    const isIC = attempt.layer === "ic";
    const n = attempt.n;
    chResolve(true);
    if (isIC) { icRound.idx++; icDone++; mark("通过 IC" + n, t, ""); }
    else {
      mark("通过 C" + n, t, "");
      if (chRound) { chRound.idx++; }   // 轮内下一个
    }
  } else if (attempt && (attempt.layer === "ic" ? t - attempt.lastBuyT >= 60 : t >= attempt.endT)) {
    const isIC = attempt.layer === "ic";
    const n = attempt.n;
    chResolve(false);
    if (isIC) { icRound.idx++; icFail++; mark("放弃 IC" + n, t, "DB/TB/G 都 1min 未购买"); }
    else {
      mark("放弃 C" + n, t, "1min 未达标");
      if (chRound) { chRound.idx++; }
    }
  }

  // 普通挑战轮：当前已结算，推进到下一个未完成；队列走完则轮结束，回到无限循环
  if (chRound && !attempt && p.ch.activeChallenge === null) {
    const id = chRound.queue[chRound.idx];
    if (id === undefined) {
      mark("挑战轮结束 → 继续无限（等新 IU 或 3 次 IPB）", t, "");
      chRound = null;
      ipbBuys = 0;
    } else if (!(p.ch.challenges[id] > 0)) {
      const n = S.ADI_chNum(id);
      chEnter2("ch", id, n);
      mark("轮内下一个 → C" + n, t, "");
    } else {
      chRound.idx++;   // 已被别处完成，跳过
    }
  }

  // IC 遍历轮：当前已结算，推进到下一个未完成 IC；队列走完则轮结束，回到无限循环
  if (icRound && !attempt && p.ic.activeChallenge === null) {
    const n = icRound.queue[icRound.idx];
    if (n === undefined) {
      mark("IC 遍历轮结束 → 继续无限（等下个 5 次无限）", t, "");
      icRound = null;
    } else if (!(p.ic.challenges[IC_IDS[n - 1]] > 0)) {
      chEnter2("ic", IC_IDS[n - 1], n);
      mark("IC 轮内下一个 → IC" + n, t, "");
    } else {
      icRound.idx++;   // 已被别处完成，跳过
    }
  }

  // 无限策略：可以无限后，1min 内没买到新 G/TB/DB 再无限
  // inCh 要在挑战 resolve 之后重算（上面刚退出挑战时本 tick 就可以继续推进）
  const inChNow = p.ch.activeChallenge !== null || p.ic.activeChallenge !== null;
  if (ngReady && !inChNow && !chRound && !icRound && S.ADI_canInf() && !attempt) {
    if (t - lastReset === 0) lastInfProgress = t;
    if (t - lastInfProgress >= 60) {
      S.ADI_doInfReset();
      infCount++;
      mark("无限重置 #" + infCount, t, "IP=" + fmtNum(p.inf.points));
      lastReset = t; lastInfProgress = t;
      prevReset = [S.ADI_pcs("a", 33), S.ADI_pcs("a", 34), S.ADI_pcs("a", 32)];
      // 每 5 次无限启动一轮 IC 遍历：当前所有未完成 IC 依次尝试（失败不永久跳过，下轮重试）
      if (infCount % 5 === 0) {
        const queue = [];
        for (let n = 1; n <= IC_IDS.length; n++) {
          if (!(p.ic.challenges[IC_IDS[n - 1]] > 0)) queue.push(n);
        }
        if (queue.length) {
          icRound = { queue, idx: 0 };
          mark("IC 遍历轮开始（" + queue.length + " 个未完成）→ IC" + queue[0], t, "");
        } else {
          mark("IC 遍历轮：全部 IC 已完成，跳过", t, "");
        }
      }
    }
  }

  // 层 update（含 A0D 自产、ID 产物、复制品等；不等复制品=不主动买 Rep）
  // inf 层 update 必须跑：ADI_idProduce 是 ID 链式生产 + Infinity Power 的唯一来源，
  // 跳过会让 Power 恒 0、ADMult 少 Power^2.5 倍率，IP 卡在 1e33（真实引擎每 tick 都会调）。
  for (const lid of gameLayers) {
    const def = layers[lid];
    if (typeof def.update === "function") def.update(DT);
  }

  // NaN 检查
  if (p.points.isNaN && p.points.isNaN()) { mark("NaN 出现", t, "中止"); break; }

  // 里程碑日志
  for (const [name, cond] of [
    ["首次 DB", () => S.ADI_pcs("a", 32).gte(1)],
    ["首次 TB", () => S.ADI_pcs("a", 34).gte(1)],
    ["首次 G",  () => S.ADI_pcs("a", 33).gte(1)],
    ["首次 IU", () => p.inf.upgrades.length > 0],
    ["首次 IPB", () => S.ADI_pcs("inf", 11).add(S.ADI_pcs("inf", 12)).add(S.ADI_pcs("inf", 13)).gte(1)],
    ["1e308 AM", () => log10(p.points) >= 308],
  ]) {
    if (!milestones[name] && cond()) { milestones[name] = t; mark(name, t, ""); }
  }

  t += DT;
  if (Math.floor(t / 600) > Math.floor((t - DT) / 600)) {
    console.log("  ...t=" + fmtT(t) + " AM≈1e" + log10(p.points.max(1)).toFixed(1) +
      " IP=" + fmtNum(p.inf.points) + " DB=" + S.ADI_pcs("a", 32) + " TB=" + S.ADI_pcs("a", 34) +
      " G=" + S.ADI_pcs("a", 33) + " 无限=" + infCount);
  }
}

console.log("\n===== 流程时长汇总 =====");
for (const [name, tt] of Object.entries(milestones)) console.log(name + ": " + fmtT(tt));
console.log("总模拟时长: " + fmtT(t) + "；无限次数: " + infCount + "；IC 通过: " + icDone + "；IC 放弃: " + icFail);
console.log("---- 诊断：IPB / ID / Power / 挑战 ----");
console.log("IPB1.1 pcs=" + S.ADI_pcs("inf", 11) + " IPB1.2 pcs=" + S.ADI_pcs("inf", 12) + " IPB1.3 pcs=" + S.ADI_pcs("inf", 13));
console.log("IPB1.3 effect log10=" + log10(S.ADI_ipb13Effect()).toFixed(2) + "（乘在 IP gain 上）");
console.log("IP gain 当前=" + S.ADI_infIPGain().toString());
console.log("ID pcs=" + [1,2,3,4,5,6,7,8].map(i => S.ADI_pcs("inf", 20+i).toString()).join("/"));
console.log("ID amt=" + [1,2,3,4,5,6,7,8].map(i => S.ADI_idAmt(i).toString()).join("/"));
console.log("Infinity Power=" + S.ADI_infPower().toString());
console.log("普通挑战完成数=" + S.ADI_normalDone() + "；各 C=" + CH_IDS.map(id => (p.ch.challenges[id]||0)).join("/"));
console.log("IC 各=" + IC_IDS.map(id => (p.ic.challenges[id]||0)).join("/"));
