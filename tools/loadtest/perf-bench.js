/* Đo hiệu năng Tank War phía học sinh: 1 trình duyệt thật + N người chơi giả (Firebase giả, không đụng Firebase thật).
 *   node tools/loadtest/perf-bench.js <thư-mục-gốc-dự-án> [N=40] [giây=20]
 * Biến môi trường: CPU=6 (giả lập máy chậm gấp 6 lần) · LAT=60 (trễ mạng 1 chiều, ms) · MAPK=forest|city|desert|snow|mix · NOFIRE=1 (bot không bắn)
 *   PROF=1 (in hàm tốn CPU nhất) · SHOT=file.png (chụp màn hình cuối) · TOGGLE=1 (thử tắt nhạc/HUD để xem phần nào tốn)
 * In ra: FPS, thời gian khung hình p50/p95/p99, số yêu cầu và băng thông (KB/s, MB/giờ/máy) theo từng đường dẫn Firebase. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2]), N = +(process.argv[3] || 40), DUR = +(process.argv[4] || 20), LAT = +(process.env.LAT || 60);
const CODE = 'BENCH', DBHOST = 'minigame-70bef-default-rtdb.asia-southeast1.firebasedatabase.app', MAPK = process.env.MAPK || 'forest';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let DB = { tank: { quiz: {}, sessions: {}, players: {}, events: {} } }, pushN = 0;
const segs = p => p.split('/').filter(Boolean);
const get = p => { let n = DB; for (const s of segs(p)) { if (n == null || typeof n !== 'object') return null; n = n[s]; } return n === undefined ? null : n; };
const set = (p, v) => { const s = segs(p); let n = DB; for (let i = 0; i < s.length - 1; i++) { if (n[s[i]] == null || typeof n[s[i]] !== 'object') n[s[i]] = {}; n = n[s[i]]; } if (v === null) delete n[s[s.length - 1]]; else n[s[s.length - 1]] = v; };
const sv = v => { if (v && typeof v === 'object') { if (v['.sv'] === 'timestamp') return Date.now(); for (const k in v) v[k] = sv(v[k]); } return v; };
const NET = { n: {}, down: {}, up: {} };
async function wire(ctx) {
  await ctx.route('**/*', async route => {
    const req = route.request(), u = new URL(req.url());
    if (u.hostname === 'localhost') return route.continue();
    const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'etag' };
    if (u.hostname === 'identitytoolkit.googleapis.com') return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ idToken: 'tok-me', refreshToken: 'r', localId: 'me' }) });
    if (u.hostname === 'securetoken.googleapis.com') return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ id_token: 'tok-me', refresh_token: 'r', user_id: 'me' }) });
    if (u.hostname !== DBHOST) return route.abort();
    const m = req.method(); if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...CORS, 'access-control-max-age': '3600' } });
    await sleep(LAT);
    const p = u.pathname.replace(/\.json$/, '').replace(/^\//, ''), q = u.searchParams, silent = q.get('print') === 'silent', raw = req.postData() || '';
    let out = null; let b = raw ? JSON.parse(raw) : null;
    if (m === 'GET') { let v = get(p); if (q.get('orderBy') === '"$key"' && v && typeof v === 'object') { const sa = q.get('startAt'); let ks = Object.keys(v).sort().filter(k => !sa || k >= JSON.parse(sa)); if (q.get('limitToLast')) ks = ks.slice(-(+q.get('limitToLast'))); v = Object.fromEntries(ks.map(k => [k, v[k]])); } out = v; }
    else if (m === 'PUT') { b = sv(b); set(p, b); out = b; } else if (m === 'PATCH') { b = sv(b); for (const k in b) set(p + '/' + k, b[k]); out = b; }
    else if (m === 'POST') { b = sv(b); const id = '-N' + String(++pushN).padStart(9, '0'); set(p + '/' + id, b); out = { name: id }; }
    const body = (silent && m !== 'GET') ? '' : JSON.stringify(out), k = m + ' ' + segs(p).slice(0, 2).join('/');
    NET.n[k] = (NET.n[k] || 0) + 1; NET.down[k] = (NET.down[k] || 0) + Buffer.byteLength(body) + 300; NET.up[k] = (NET.up[k] || 0) + Buffer.byteLength(raw) + 300;
    await sleep(LAT);
    return route.fulfill({ status: silent && m !== 'GET' ? 204 : 200, headers: { ...CORS, 'content-type': 'application/json' }, body: silent && m !== 'GET' ? '' : body });
  });
}
(async () => {
  await new Promise(r => srv.listen(0, r)); const PORT = srv.address().port;
  const quiz = JSON.stringify(Array.from({ length: 6 }, (_, i) => ({ type: 'single', question: 'Câu ' + (i + 1), options: ['SAI 1', 'ĐÚNG', 'SAI 2', 'SAI 3'], answer: 1 })));
  set('tank/quiz/' + CODE, quiz);
  set('tank/sessions/' + CODE, { code: CODE, title: 'Bench', mode: 'multi', status: 'waiting', dur: 10, bots: 4, teams: 0, seed: 12345, nq: 6, admin: 'adm', created: Date.now(), game: 'tank-war', map: MAPK });
  const AV = ['dog', 'cat', 'mouse', 'hamster', 'rabbit', 'fox', 'bear', 'panda'];
  /* N người chơi giả: chạy vòng quanh, ghi vị trí 3,3 lần/giây, bắn mỗi ~0,7 s */
  const bots = Array.from({ length: N }, (_, i) => ({ id: 'bot' + i, x: 300 + Math.random() * 2000, y: 250 + Math.random() * 1200, a: Math.random() * 6, vx: 0, vy: 0, k: 0, d: 0, g: 0, t0: Math.random() }));
  bots.forEach((b, i) => set('tank/players/' + CODE + '/' + b.id, { name: 'HS' + (i + 1), av: AV[i % 8], team: -1, g: 0, gt: 0, k: 0, d: 0, ar: 0, gu: 0, al: 1, x: Math.round(b.x), y: Math.round(b.y), a: 0, b: 0, vx: 0, vy: 0, t: Date.now(), joined: Date.now() }));
  const sim = setInterval(() => { bots.forEach((b, i) => { b.a += (Math.random() - .5) * .6; b.vx = Math.cos(b.a) * 150; b.vy = Math.sin(b.a) * 150; b.x = Math.max(100, Math.min(2500, b.x + b.vx * .3)); b.y = Math.max(100, Math.min(1600, b.y + b.vy * .3));
    set('tank/players/' + CODE + '/' + b.id, { ...get('tank/players/' + CODE + '/' + b.id), x: Math.round(b.x), y: Math.round(b.y), a: +b.a.toFixed(2), b: +b.a.toFixed(2), vx: Math.round(b.vx), vy: Math.round(b.vy), t: Date.now() });
    if (!process.env.NOFIRE && Math.random() < .3) { const id = '-N' + String(++pushN).padStart(9, '0'); set('tank/events/' + CODE + '/' + id, { t: 'f', f: b.id, id: b.id + pushN, x: Math.round(b.x), y: Math.round(b.y), a: +(Math.random() * 6.28).toFixed(3), L: 0, tm: -1, tf: Date.now(), ts: Date.now() }); } }); }, 300);
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] }), ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await wire(ctx);
  await ctx.addInitScript(() => { window.__f = []; window.__errs = []; let l = performance.now(); const fr = t => { window.__f.push(t - l); l = t; requestAnimationFrame(fr); }; addEventListener('DOMContentLoaded', () => requestAnimationFrame(fr)); });
  const pg = await ctx.newPage(); if (+process.env.CPU > 1) { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU }); } pg.on('pageerror', e => console.log('pageerror', e.message));
  await pg.goto(`http://localhost:${PORT}/games/tank-war/index.html?code=${CODE}`); await pg.waitForSelector('#jN', { timeout: 30000 }); await pg.fill('#jN', 'Toi'); await pg.click('#jB');
  await sleep(500); set('tank/sessions/' + CODE + '/status', 'running'); set('tank/sessions/' + CODE + '/startedAt', Date.now() - 5000);
  await pg.waitForFunction(() => getComputedStyle(document.querySelector('#cv')).display === 'block', null, { timeout: 40000 }); await sleep(2000);
  await pg.evaluate(() => { window.__f = []; window.__P = { u: 0, d: 0, n: 0 }; }); Object.keys(NET.n).forEach(k => { NET.n[k] = 0; NET.down[k] = 0; NET.up[k] = 0; });
  let cdp2; if (process.env.PROF) { cdp2 = await ctx.newCDPSession(pg); await cdp2.send('Profiler.enable'); await cdp2.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp2.send('Profiler.start'); }
  await pg.mouse.move(900, 300); await pg.keyboard.down('d'); await pg.keyboard.down('s'); await pg.mouse.down(); /* lái + bắn liên tục */
  if (process.env.TOGGLE) {
    const fpsNow = async (label) => { await pg.evaluate(() => { window.__f = []; }); await sleep(5000); const f = await pg.evaluate(() => window.__f.slice()); const a = f.reduce((x, y) => x + y, 0) / f.length; console.log('   ' + label.padEnd(34) + (1000 / a).toFixed(1) + ' fps'); };
    await fpsNow('nguyên trạng');
    await pg.evaluate(() => { try { Snd.music = () => {}; Snd.mute = true; } catch (e) {} }); await pg.evaluate(() => { if (window.Snd && Snd.music) Snd.music(false); }); await fpsNow('tắt nhạc');
    await pg.addStyleTag({ content: '.hud,#shop,.tools{display:none!important}' }); await fpsNow('+ ẩn HUD');
    await pg.addStyleTag({ content: 'body{background:#222!important}*{animation:none!important;transition:none!important;text-shadow:none!important;filter:none!important;backdrop-filter:none!important}' }); await fpsNow('+ tắt nền/animation/text-shadow');
    await pg.evaluate(() => { document.getElementById('cv').style.cssText += ';cursor:default'; }); await fpsNow('+ cursor mặc định');
  }
  await sleep(DUR * 1000);
  if (cdp2) { const { profile } = await cdp2.send('Profiler.stop'); const self = {}, byId = {}; profile.nodes.forEach(n => byId[n.id] = n); const dt = profile.timeDeltas; profile.samples.forEach((id, i) => { const n = byId[id], k = n.callFrame.functionName + ':' + n.callFrame.lineNumber + ':' + n.callFrame.columnNumber; self[k] = (self[k] || 0) + (dt[i] || 0); }); const tot = Object.values(self).reduce((a, b) => a + b, 0); console.log('  --- PROFILE self time (% of sampled) ---'); Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log('   ' + (100 * v / tot).toFixed(1).padStart(5) + '%  ' + k)); }
  const P = await pg.evaluate(() => ({ ...window.__P, rs: window.__RS })); console.log(`  JS/khung: update ${(P.u / P.n).toFixed(2)}ms · draw ${(P.d / P.n).toFixed(2)}ms · RS=${P.rs}`);
  const f = await pg.evaluate(() => window.__f.slice()), s = f.slice().sort((a, b) => a - b), avg = f.reduce((a, b) => a + b, 0) / f.length;
  const pct = p => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1);
  console.log(`N=${N} LAT=${LAT} CPU=${process.env.CPU||1}x map=${MAPK} root=${path.basename(ROOT)}`);
  console.log(`  FPS TB ${(1000 / avg).toFixed(1)} | khung hình p50 ${pct(.5)}ms p95 ${pct(.95)}ms p99 ${pct(.99)}ms max ${s[s.length - 1].toFixed(0)}ms`);
  let D = 0, U = 0, R = 0; Object.keys(NET.n).sort().forEach(k => { D += NET.down[k]; U += NET.up[k]; R += NET.n[k]; console.log(`  ${k.padEnd(22)} ${(NET.n[k] / DUR).toFixed(1).padStart(5)} req/s  ↓${(NET.down[k] / DUR / 1024).toFixed(1).padStart(6)} KB/s  ↑${(NET.up[k] / DUR / 1024).toFixed(1).padStart(5)} KB/s`); });
  console.log(`  TỔNG ${(R / DUR).toFixed(1)} req/s · ↓${(D / DUR / 1024).toFixed(1)} KB/s (= ${(D / DUR * 3600 / 1048576).toFixed(0)} MB/giờ/máy) · ↑${(U / DUR / 1024).toFixed(1)} KB/s`);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  clearInterval(sim); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
