/* 截图（Edge + CDP）——用来肉眼确认布局
 *
 * 用法：node tools/shot.mjs [页面] [输出png] [要打开的层id] [子页签名] [截图前执行的 JS]
 *   node tools/shot.mjs index.html shot.png stat
 *   node tools/shot.mjs index.html shot.png stat 说明
 *   node tools/shot.mjs index.html shot.png stat 主页 "ADI_setDevSpeed(100)"
 *   默认：index.html → shot.png → 不切页（停在树上）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.SHOT_PORT || 9360);
const WIDTH = Number(process.env.SHOT_WIDTH || 1440);
const HEIGHT = Number(process.env.SHOT_HEIGHT || 1000);
const BASE = 'file:///' + ROOT.replace(/\\/g, '/') + '/';

const page = process.argv[2] || 'index.html';
const out = resolve(process.argv[3] || 'shot.png');
const tab = process.argv[4] || '';
const subtab = process.argv[5] || '';
const preEval = process.argv[6] || '';
const profile = mkdtempSync(join(tmpdir(), 'adi-shot-'));

const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--hide-scrollbars', '--mute-audio',
  '--window-size=1440,1000',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${PORT}`,
  '--allow-file-access-from-files', 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const pages = await r.json();
      const p = pages.find((t) => t.type === 'page');
      if (p && p.webSocketDebuggerUrl) return p.webSocketDebuggerUrl;
    } catch (e) { /* 等 */ }
    await sleep(250);
  }
  throw new Error('DevTools 端口没起来：' + PORT);
}

const ws = new WebSocket(await getWsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const waiting = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
};
const send = (method, params = {}) => new Promise((res) => {
  const id = ++seq;
  waiting.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: WIDTH <= 480 });
await send('Page.navigate', { url: BASE + page });
await sleep(3000);
if (tab) {
  await send('Runtime.evaluate', { expression: `showTab(${JSON.stringify(tab)})` });
  await sleep(800);
}
if (tab && subtab) {
  await send('Runtime.evaluate', {
    expression: `player.subtabs[${JSON.stringify(tab)}].mainTabs = ${JSON.stringify(subtab)}; updateTemp();`,
  });
  await sleep(800);
}
if (preEval) {
  await send('Runtime.evaluate', { expression: preEval, awaitPromise: true });
  await sleep(800);
}
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log('已截图：' + out + (tab ? '（层 ' + tab + '）' : ''));

try { ws.close(); } catch (e) { /* ignore */ }
proc.kill('SIGKILL');
