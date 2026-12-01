/* 浏览器实测（Edge + CDP，Node 18+ 内置 WebSocket，无需 playwright）
 *
 * 用法：在项目根目录 `node tools/verify.mjs`
 *   - 自动从 js/mod.js 读版本号，不需要手改期望值
 *   - 默认检查 index.html 与 index-mobile.html；单文件版不存在就跳过
 *   - 可选环境变量：VERIFY_PORT（默认 9350）、EDGE_PATH（默认本机 Edge）
 *
 * 判定项：readyState=complete、版本号一致、游戏已启动（player/layers 存在）、
 *         层数与本文件预期的「至少 0」一致（骨架阶段允许 0 层）、JS 异常 0。
 * 改动涉及布局时再额外看树位置（本脚本只做冒烟检查）。
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.VERIFY_PORT || 9350);
const BASE = 'file:///' + ROOT.replace(/\\/g, '/') + '/';

const modSrc = readFileSync(join(ROOT, 'js', 'mod.js'), 'utf8');
const EXPECT_VERSION = (modSrc.match(/num:\s*"([\d.]+)"/) || [])[1];
if (!EXPECT_VERSION) throw new Error('读不到 js/mod.js 的 VERSION.num');

const PAGES = ['index.html', 'index-mobile.html'].filter((p) => existsSync(join(ROOT, p)));
const profile = mkdtempSync(join(tmpdir(), 'adi-verify-'));

const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--hide-scrollbars', '--mute-audio',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${PORT}`,
  '--allow-file-access-from-files', 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const tabs = await r.json();
      const page = tabs.find((t) => t.type === 'page');
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch (e) { /* 还没起来 */ }
    await sleep(250);
  }
  throw new Error('DevTools 端口没起来：' + PORT);
}

const ws = new WebSocket(await getWsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const waiting = new Map();
const errors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    errors.push('EXCEPTION: ' + ((d.exception && d.exception.description) || d.text));
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push('CONSOLE.ERROR: ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    errors.push('LOG.ERROR: ' + msg.params.entry.text);
  }
};
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((res) => { waiting.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
}

const expression = `(() => {
  const o = {};
  o.readyState = document.readyState;
  o.version = typeof VERSION !== 'undefined' ? VERSION.num : null;
  o.started = typeof player !== 'undefined' && typeof layers !== 'undefined';
  o.layerCount = typeof layers !== 'undefined' ? Object.keys(layers).length : -1;
  o.modFiles = typeof modInfo !== 'undefined' ? modInfo.modFiles.length : -1;
  o.uiTextFns = typeof layers !== 'undefined'
    ? Object.keys(layers).filter(id => typeof window['ADI_ui_text_' + id] === 'function').length : 0;
  o.bodyHasVersion = document.body ? document.body.innerText.includes('v${EXPECT_VERSION}') : false;
  o.bodyHead = document.body ? document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 120) : '';
  return o;
})()`;

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');

let failures = 0;
for (const page of PAGES) {
  const before = errors.length;
  await send('Page.navigate', { url: BASE + page });
  await sleep(3500);
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  const v = result.result && result.result.result && result.result.result.value;
  const pageErrors = errors.slice(before);

  const checks = {
    complete: !!v && v.readyState === 'complete',
    version: !!v && v.version === EXPECT_VERSION,
    started: !!v && v.started === true,
    versionShown: !!v && v.bodyHasVersion === true,
    noErrors: pageErrors.length === 0,
  };

  console.log('=== ' + page + ' ===');
  console.log(JSON.stringify(v || result.result, null, 2));
  if (pageErrors.length) console.log(pageErrors.join('\n'));
  console.log('checks: ' + JSON.stringify(checks));
  failures += Object.values(checks).filter((x) => !x).length;
}

console.log('=== 总计：JS 异常 ' + errors.length + ' 个 / 未通过项 ' + failures + ' 个 / 期望版本 ' + EXPECT_VERSION + ' ===');
try { ws.close(); } catch (e) { /* ignore */ }
proc.kill('SIGKILL');
process.exit(errors.length || failures ? 1 : 0);
