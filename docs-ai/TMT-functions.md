# TMT 2.7 引擎函数总览（按内嵌源码整理）

> **按需读小节，别整份塞上下文**。改机制前先查这里，有原生函数别手写（YG 长期规则）。版本 `js/game.js` 顶部 `TMT_VERSION`=2.7（Δ）；覆盖 `js/game.js`、`js/utils.js`、`js/utils/*`、`js/components.js`、`js/technical/*`；不含 break_eternity/vue、Demo、mod 层（见 `GAME-MECHANICS.md`）。
> 记号：`D` = 返回 Decimal（用 `.add/.mul/.gte`，不能当普通数字）；`this` = `run()` 绑定对象（层定义或子项）；**★** = 易踩坑/反直觉。下表函数名已列全，§2–§9 只补**关键行为/坑**，重复解释不再写。

**速查**：重置链 `getResetGain`/`getNextAt`/`canReset`/`doReset`；清层 `layerDataReset`；挑战 `startChallenge`/`completeChallenge`/`inChallenge`；资源 `addPoints`/`passiveGeneration`；购买 `buyUpgrade`/`buyBuyable`/`clickClickable`；判定 `canAffordUpgrade`/`canBuyBuyable`/`canAffordPurchase`；读写 `getBuyableAmount`/`setBuyableAmount`/`getClickableState`/`getGridData`；读效果 `upgradeEffect`/`buyableEffect`/`challengeEffect`；`run`；格式化 `format`/`formatWhole`/`formatTime`；存档 `save`/`load`/`fixSave`/`fixOldSave`；注册 `addLayer`/`addNode`；提醒 `shouldNotify`/`prestigeNotify`/`notifyLayer`；提示/粒子/切页 `doPopup`/`makeParticles`/`showTab`。完整函数名见 §2–§8；源码分布 game.js / utils.js / utils/easyAccess.js / utils/save.js / layerSupport.js / NumberFormating.js / particleSystem.js / technical/*。

## 1. 主循环与重置链（`js/game.js`）—— 核心，完整保留

`getResetGain`/`getNextAt`/`canReset` 由 `updateTemp()` 每 tick 算进 `tmp[layer]`；`doReset` 由重置按钮/自动重置/挑战进出触发。

**数值计算（签名/行为）**：
- `getResetGain(layer,useType=null)` → D（层上自定义且未传 useType 优先；`none`→0、`gainExp=0`→0）
- `getNextAt(layer,canMax=false,useType=null)` → D（层上函数优先，`roundUpCost` 上取整）
- `softcap(value,cap,power=0.5)` → D（`value^power×cap^(1-power)`，normal 重置内部也用）
- `shouldNotify(layer)` → bool（节点发光：买得起没买的升级/挑战可完成/tmp 标记/子页签提醒，写 `tmp[layer].notify`）
- `canReset(layer)` → bool（层上优先；normal 比 `baseAmount≥requires`、static 比 `≥nextAt`、其它 false）
- `prestigeNotify(layer)` → bool（utils.js，normal 要求收益 ≥ 现有 1/10）

`getResetGain` 三分支：**static** = `base÷requires÷gainMult`(max1) → `log(base)` → `×gainExp` → `^(1/exponent)` → `×directMult` → floor → 减已有 points 再 +1 → max(1)（买得到第几个）；**normal** = `(base÷requires)^exponent×gainMult` → `^gainExp` → softcap → `×directMult` → floor；**custom** = 直接调层上 `getResetGain()`。

**重置与清理**：`doReset(layer,force=false)` 结算→跑重置链→清 resetTime（★ `type:"none"` 直接 return，层上 `doReset` 不调）；`rowReset(row,layer)` 重置 `ROW_LAYERS[row]`（有钩子调钩子并清 activeChallenge，否则行号更低就 `layerDataReset`）；`layerDataReset(layer,keep=[])` 清层数据，恒定保留 `unlocked`/`forceTooltip`/`noRespecConfirm`/`prevTab`；`resetRow(row)` 调试整行重置（带 confirm、缺行会炸，别在正式流程用）；`addPoints(layer,gain)` 加资源更新 best/total、下限夹 0；`generatePoints(layer,diff)`=`addPoints(resetGain×diff)`（★ passiveGeneration 走它，只加 `points`）；`hardReset(resetOptions)` 清档重载。

`doReset` 顺序：① `type:"none"` 返回；② 非 force 时 `canReset===false` 或 `baseAmount<requires` 返回（static 还要求 `≥nextAt`，gain 取 `canBuyMax ? resetGain : 1`）；③ `updateMilestones` → `onPrestige(gain)`（**收益入账前**）；④ `addPoints` → 里程碑/成就 → 首次置 `unlocked=true`；⑤ `resetsNothing` → **在此 return**（只拿收益）；⑥ `baseAmount=0` → 强制退出行号 ≥ 本层的挑战 → 重置 `player.points`；⑦ `rowReset` 本行往下 + `OTHER_LAYERS` → `resetTime=0` → `updateTemp()` ×2。

**挑战/主循环**：`startChallenge(layer,x)` 进入/退出（已在该挑战且可退出则 `completeChallenge` 后清空，否则先 `doReset(layer,true)` 再置 `activeChallenge` 跑 `onEnter`）；`canCompleteChallenge(layer,x)` 层上 `canComplete` 优先否则比货币与 `goal`；★ `completeChallenge(layer,x)` 的 `x` 被 `activeChallenge` 覆盖，**只结算当前挑战**（完成数 +1 封顶 `completionLimit` → `onComplete` → 清 → `onExit`）；`autobuyUpgrades(layer)` 由 `autoUpgrade` 每 tick 触发。`gameLoop(diff)`：终局判定 → 修正 diff（NaN/负→0、终局未 keepGoing→0、maxTickLength 截断）→ `addTime` → 主资源产量 → 逐行 `resetTime+=diff`、`passiveGeneration`、`update(diff)` → 倒序 `autoPrestige`/`automate()`/`autoUpgrade` → 全层里程碑/成就。定时器 `setInterval(...,50)` = **20 tick/秒**，diff 含离线补偿与 `player.devSpeed`；500ms 一次 `needCanvasUpdate=true`。

## 2. 购买与交互（`js/utils.js`）

| 函数 | 签名 | 关键行为/坑 |
|---|---|---|
| `canAffordUpgrade` | `(layer,id)` → bool | 层 `deactivated` false；升级 `canAfford` 可覆盖；无 `cost` 视为买得起 |
| `canAffordPurchase` | `(layer,thing,cost)` → bool | 货币来源：`thing.currencyLocation` → `currencyLayer` → 顶层 `player[name]`；都没配用本层 points |
| `canBuyBuyable` | `(layer,id)` → bool | ★ 读 **`tmp`** 的 `unlocked`/`canAfford`，不是 `layers`；sim sandbox 没 tmp 会炸 |
| `buyUpgrade`/`buyUpg` | `(layer,id)` → void | 别名；校验→扣费（或 `pay` 钩子）→记入 `upgrades`→`onPurchase`；已买过直接返回 |
| `buyBuyable` | `(layer,id)` → void | 转发层 `buy()`，**不代扣费**；买完 `updateBuyableTemp` |
| `buyMaxBuyable` | `(layer,id)` → void | ★ **只转发层 `buyMax()`**，引擎无买满数学；没写就什么都不做 |
| `clickClickable`/`clickGrid` | `(layer,id)` → void | 转发 `onClick` / 先查 `getUnlocked`/`getCanClick` 再跑 `onClick` |
| `respecBuyables` | `(layer)` → void | 洗点，需层 `buyables.respec`；`noRespecConfirm` 跳确认 |
| `inChallenge` | `(layer,id)` → bool | 是否**正在**挑战中，支持 `countsAs` |

## 3. 导航/提示/存档/格式化/显示/画布（`js/utils.js` 等）

- **导航**：`showTab(name,prev)` 切层页签（未解锁拒绝、切走清粒子）；`showNavTab(name,prev)` 切左导航（记 `prevTab`）；`goBack(layer)` 返回上一页。`layerunlocked(layer)` 层是否解锁（`type:"none"` 只看 `player[layer].unlocked`）；`nodeShown(layer)`=`layerShown()`；`notifyLayer(name)` 写 `player.notify[name]=1`；`keepGoing()` 终局后继续。
- **提示**：`prestigeNotify(layer)` 红字（层上优先，normal 要求收益 ≥ 现有 1/10）；`subtabShouldNotify`/`subtabResetNotify(layer,family,id)` 子页签发光/红字（`embedLayer` 透传）；`doPopup(type,text,title,timer,color)` 弹提示（achievement/challenge/默认）、`adjustPopupTime(diff)` 每 tick 清理；`focused(x)` 标记输入框聚焦（屏蔽热键）；`updateMilestones`/`updateAchievements(layer)` 每 tick 全层检查发放；`addTime(diff,layer)` 累加时长自愈非数字。
- `★ run(func,target,args=null)`：把「值或函数」统一当值取，函数 `bind(target)` 后调用，**只传一个参数**（字段可写常量也可写函数的基础）；网格 `gridRun(layer,func,data,id)` 的 `this` 绑 `grid`，网格 `getStyle`/`getTitle` 必须走它。`layOver(obj1,obj2)` 递归覆盖（Decimal 新建实例）；`toNumber` Decimal→number、`toValue(value,oldValue)` 按旧值类型解析输入串、`isFunction`/`isPlainObject`（后者判 `constructor===Object`）。
- **存档**（`js/utils/save.js`）：`getModID()` 存档 key（`modInfo.id` 优先，改 id=换存档）；`save(force)` 编码写存储（先 `NaNcheck`，NaN 且非 force 不存）；`load()` 读档→修档→版本迁移→初始化层/tmp→挂 Vue（启动唯一入口）；`getStartPlayer()`/`startPlayerBase()` 新存档对象/全局；`getStartLayerData(layer)` 单层初始数据；`getStartBuyables`/`getStartClickables`/`getStartChallenges`/`getStartGrid(layer)` 初值 0/`""`/0/`grid.getStartData()`；`fixSave()` 补字段、Decimal 化、校子页签，底层 `fixData(defaultData,newData)` 递归补旧档；`fixNaNs`/`NaNcheck(data)` 递归找 NaN 弹窗停表、每 tick 跑；`exportSave()` 导出码到剪贴板；`importSave(imported,forced)` 导入重载（异 mod 二次确认）；`loadOptions()` 补默认；`setupModInfo()` 挂 `changelog`/`winText`；`versionCheck()` 触发 `fixOldSave`；`saveInterval` 每 5 秒自动存（需 `options.autosave`，终局未 keepGoing 跳过）。
- **格式化/主题**：`format(decimal,precision=2,small)` 按量级选样式（遇 NaN 置 `player.hasNaN`）、`formatWhole` 整数向、`formatTime(s)` 秒→`1y 2d 3h 4m 5s`；其余见 `NumberFormating.js`。`getStartOptions`/`toggleOpt`/`updateStyle`/`changeTreeQuality`/`toggleAuto`/`adjustMSDisp`/`milestoneShown`/`formatOption`/`changeTheme`/`getThemeName`/`switchTheme` 见 `options.js`/`themes.js`。★ `switchTheme` 硬编码 `themes[1]`，主题 >2 要改。
- **显示**（`technical/displays.js`）：`prestigeButtonText(layer)` 按钮文字（层上优先，normal 显示「Next at …」）；`constructNodeStyle(layer)`；`challengeStyle(layer,id)`→`"canComplete"/"done"/"locked"`；`challengeButtonText(layer,id)`；`achievementStyle(layer,id)` 未获得 `visibility:hidden` 保占位；`updateWidth()` 窗口尺寸/`tmp.other`；`updateOomps(diff)` 每秒数量级（>1e100 才显示）；`constructBarStyle(layer,id)`（方向 `UP/DOWN/LEFT/RIGHT`，`instant` 关过渡）；`constructTabFormat(layer,id,family)`（函数时绑 `{layer,id,family}`）；`updateTabFormats()` 刷当前页；`updateTabFormat(layer)` 刷某层（★ 没 `tabFormat` 直接返回，对象型依赖 `player.subtabs[layer].mainTabs`）。
- **画布/粒子**（一般不用手改）：树连线在 `technical/canvas.js`（端点用 `getBoundingClientRect()`，元素须已渲染）；粒子在 `technical/particleSystem.js`（`sin/cos/tan/asin/acos/atan` 是**角度制**）。

## 4. 层注册与 `tmp` 系统（关键）—— 完整保留

`layers` = 你写的定义；`tmp`（别名 `temp`）= 函数求值后的快照，每 tick 刷新。**读实时数值读 `tmp`，别在 display 里重算。**

`addLayer(layerName,layerData,tabLayers=null)`/`addNode(layerName,layerData)` 注册层/非层节点（`isLayer=false`，幽灵节点 `layerShown:"ghost"`）；`updateLayers()` 建 `LAYERS`/`ROW_LAYERS`/`TREE_LAYERS`/`OTHER_LAYERS` 并排序（load 里调，新增层后要重开页面）；`setupLayer(layer)` 补默认字段、注入子项 `id`/`layer`/`canBuy`、归入行列；`setRowCol(upgrades)` 由 id 推行列（`行*10+列`），写了 `rows`/`cols` 直接返回；`updateHotkeys()` 汇总热键；`someLayerUnlocked(row)`/`layerShown(layer)` 查解锁层/节点显示（读 `tmp[layer].layerShown`）。

`setupTemp()` 建 tmp 骨架（`tmp.other`），`setupTempData(layerData,tmpData,funcsData)` 递归复制（常规函数占位 1、函数存 `funcs`，`activeFunctions` 白名单不求值）；`updateTemp()` 每 tick 刷 resetGain/nextAt/canReset/notify/prestigeNotify/pointGen，`updateTempData(...)` 把 funcs 结果写回（`tabFormat`/`content` 跳过）；`updateChallengeTemp`/`updateBuyableTemp`/`updateClickableTemp(layer)` 只刷某层某类子项，购买/挑战进出后调；★ `setupBuyables(layer)` 包装 `cost(x)`/`effect(x)`：**不传参自动填当前等级**（原函数存 `actualCostFunction`/`actualEffectFunction`）；`checkDecimalNaN(x)` 判 Decimal NaN。

`setupLayer` 默认（别手填）：层 `type:"none"`、`base:2`（≤1 或未定义）、`softcap/softcapPower=e1e7/0.5`、`gainMult/gainExp/directMult=1`、`displayRow=row`、`name=layer`、`symbol=首字母大写`、`layerShown=true`、`glowColor="#ff0000"`；子项 `unlocked=true`、挑战 `completionLimit=1`、购买项 `purchaseLimit=Infinity` 且 `canBuy=canBuyBuyable`。

> ★ **副作用函数必须登记**：`activeFunctions` 白名单 + `js/mod.js` 的 `doNotCallTheseFunctionsEveryTick`，否则每 tick 求值。`tabFormat`/`content` 也在白名单，靠 `updateTabFormats()` 按需刷新。想拿「函数本身」读 `layers[...]` 不是 `tmp[...]`。

## 5. 快捷访问（`js/utils/easyAccess.js`）

`hasUpgrade`/`hasMilestone`/`hasAchievement`(layer,id) → bool（层 deactivated 一律 false；id 按数字/字符串匹配）；`hasChallenge` = **完成次数 > 0**（非进行中）；`maxedChallenge`（达 `completionLimit`）；`challengeCompletions`（次数）；`canEnterChallenge`/`canExitChallenge`（读挑战 `canEnter`/`canExit`，默认 true）；`inChallenge`（utils.js，支持 `countsAs`）；`getBuyableAmount`/`setBuyableAmount`/`addBuyables`、`getClickableState`/`setClickableState`、`getGridData`/`setGridData`（写操作直接改 player，不受 tmp 缓存影响）；`upgradeEffect`/`challengeEffect`/`buyableEffect`/`clickableEffect`/`achievementEffect`/`gridEffect`（读 tmp 已算好的值，grid 走 `gridRun('getEffect')`）。

## 6. Vue 组件

唯一函数 `loadVue()`（注册组件 + 挂 `#app`）。`tabFormat` 写法：`"组件名"`/`["组件名",data]`/`["组件名",data,styleObj]`。

常用：`display-text`/`raw-html`（HTML 串）·`row`/`column`（组件数组）·`blank`（px 或 `[宽,高]`）·`display-image`（URL）·`layer-proxy`（`[层,tabFormat]`）·`infobox`（id）·`h-line`/`v-line`·`upgrades`/`upgrade`、`milestones`/`milestone`、`challenges`/`challenge`、`achievements`/`achievement`、`buyables`/`buyable`、`clickables`/`clickable`（全部或 id；buyable 自带长按连点与 `sellOne/sellAll`，clickable 支持 `onHold`）·`respec-button`/`master-button`·`grid`/`gridable`·`microtabs`（族名）·`bar`（id）·`prestige-button`（`none` 不显示）·`main-display`/`resource-display`·`toggle`（`[层,字段]`）·`text-input`/`slider`/`drop-down`·`sell-one`/`sell-all`·`tree`/`upgrade-tree`/`buyable-tree`/`clickable-tree`/`thing-tree`（结构数组）。系统组件 `tree-node`/`tab-buttons`/`layer-tab`/`overlay-head`/`info-tab`/`options-tab`/`tooltip`/`node-mark`/`particle`/`bg` 引擎自动用。

## 7. 引擎反向调用的钩子

**`js/mod.js` 全局**：`getPointGen()` → D（每 tick 主资源产量）、`canGenPoints()` → bool、`getStartPoints()` → D、`addedPlayerData()` → obj（新建存档追加字段）、`isEndgame()` → bool、`maxTickLength()` → number（限制 diff 防离线爆表）、`fixOldSave(oldVersion)`、`doNotCallTheseFunctionsEveryTick`（数组）、`displayThings`、`backgroundStyle`/`modInfo`/`VERSION`/`changelog`/`winText`/`layoutInfo`。

**层定义对象**：`startData`/`doReset`/`onPrestige(gain)`/`resetsNothing`/`canReset`/`getResetGain`/`getNextAt`/`update(diff)`/`automate()`/`passiveGeneration`/`autoPrestige`/`autoUpgrade`/`layerShown`/`prestigeButtonText`/`prestigeNotify`/`shouldNotify`/`hotkeys`/`branches`/`row`/`displayRow`/`position`/`tabFormat`/`style`/`midsection`。

**子项**：`cost(x)`/`effect(x)`/`canAfford`/`buy(x)`/`buyMax`/`pay`/`display`/`title`/`tooltip`/`style`/`unlocked`/`purchaseLimit`/`onPurchase`/`onComplete`/`onEnter`/`onExit`/`rewardEffect`/`rewardDisplay`/`goal`/`canComplete`/`countsAs`/`canEnter`/`canExit`/`done`/`toggles`/`marked`；网格另有 `getUnlocked`/`getCanClick`/`getStyle`/`getTitle`/`getDisplay`/`getTooltip`/`getEffect`/`onClick`/`onHold`。

## 8. 启动与每 tick 时序

启动：`loader.js` 按 `modFiles` 插 `<script>`（core → core-* → ui-text → side → row1-4 → tree）→ `load()` → `getStartPlayer()` 兜底 → `fixSave()` → `versionCheck()/fixOldSave()` → `changeTheme()/changeTreeQuality()/updateLayers()/setupModInfo()` → `setupTemp()` → `updateTemp()`×2 → `updateTabFormats()` → `loadVue()` 挂 `#app`。

每 50ms：diff（离线补偿/devSpeed）→ `resizeCanvas()`（需重绘时）→ **`updateTemp()`（所有层函数在此成 tmp 快照）** → `updateOomps()/updateWidth()/updateTabFormats()` → `gameLoop(diff)`（产量 → `update`/`passiveGeneration` → `autoPrestige`/`automate`/`autoUpgrade` → 里程碑/成就）→ `fixNaNs()` → `adjustPopupTime()/updateParticles()`。

## 9. 已知坑（与 AGENTS.md §5 互补）

1. `type:"none"` 的 `doReset` 早退（`game.js:176`）——挑战进出手写并挂 `onEnter/onExit`。
2. `buyMaxBuyable` 只转发，买满数学写在层 `buyMax()`。
3. `passiveGeneration` 只加层 `points`，自定义资源（如 `player.inf.times`）自己加。
4. 副作用函数登记 `doNotCallTheseFunctionsEveryTick`，否则被 tmp 每 tick 调用；tmp 里函数已换成值，拿函数本身走 `layers[...]`。
5. `run(func,target,args)` 只传一个参数；`completeChallenge(layer,x)` 的 `x` 被 `activeChallenge` 覆盖，只能结算当前挑战。
6. `layerDataReset` 恒定保留 `unlocked`/`forceTooltip`/`noRespecConfirm`/`prevTab`；`switchTheme` 硬编码 `themes[1]`，主题 >2 失灵。
7. `window.onbeforeunload` 判断 `player.autosave`（实际字段在 options），关页面不补存，靠 5 秒自动存档兜底。
8. `Decimal` 不能与数字混算（`1+x` ≠ `x.add(1)`；比较用 `.gte/.lt/.eq`）。
9. 网格/挑战/升级 id 决定位置：`id=行*10+列`（网格 `行*100+列`）；`setRowCol` 只在没写 `rows`/`cols` 时推断。
10. `effect(x)` 的 x 默认当前购买次数，指定等级显式传参。
11. 单个主页可显示 10×10 以上升级：原生 `upgrades` 按 `id=row*10+col`（col 从 1 起），**没写 `rows`/`cols` 时最多 9 列且尾数 0 的 id 不渲染**；显式 `rows:10,cols:10` 可铺满 10×10（100 项）。36 项 6×6 用 id 11..16/21..26/…/61..66 自动推断。100 项约 500–1000 DOM 节点，桌面可用；低端机用 `microtabs` 或主 `tabFormat` 分页。

---

*维护：本表只记**引擎自带**函数；mod 机制函数 Ctrl+F `js/layers/core*.js`，规则见 `GAME-MECHANICS.md`。换 TMT 版本需重新核对。*
