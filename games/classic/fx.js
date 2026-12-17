/* fx.js – âm thanh, nhạc nền và hiệu ứng cho Trắc nghiệm Classic (WebAudio, không cần file âm thanh)
   Fx.boot(vai, âmThanhMặcĐịnh)  vai: 'admin' | 'live' | 'self'  → nhớ riêng lựa chọn bật/tắt âm thanh (nhạc + hiệu ứng) của từng vai
   Fx.whoosh() câu hỏi mới · Fx.good() / Fx.bad() đúng / sai · Fx.win() kết thúc · Fx.click()
   Fx.confetti(n) · Fx.flash('ok'|'no') · Fx.mark(khung, câu, đáp án, bài làm) tô đúng/sai trên đáp án */
const Fx = (() => {
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  let booted = false, C, M, MS, DG, role = 'live', wantMusic = false, sfxOn = true, mTimer = null, nt = 0, step = 0, noiseBuf = null;

  function ctx() {
    if (C) return C;
    try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    M = C.createGain(); M.gain.value = 1;
    const cp = C.createDynamicsCompressor(); cp.threshold.value = -18; cp.ratio.value = 4; M.connect(cp); cp.connect(C.destination);
    MS = C.createGain(); MS.gain.value = 0; MS.connect(M);            /* bus nhạc nền */
    DG = C.createGain(); DG.connect(MS);                              /* giai điệu + vọng nhẹ */
    const dl = C.createDelay(), fb = C.createGain(), dw = C.createGain();
    dl.delayTime.value = .33; fb.gain.value = .3; dw.gain.value = .35; DG.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dw); dw.connect(MS);
    return C;
  }
  const ready = () => sfxOn && ctx() && C.state === 'running';
  const noise = () => {
    if (noiseBuf) return noiseBuf; const n = C.sampleRate * 2, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noiseBuf = b;
  };
  /* nốt gảy: vào nhanh, tắt dần */
  function pluck(f, t, d, type, v, bus, lp) {
    const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    let n = o; if (lp) { const fl = C.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(g); g.connect(bus || MS); o.start(t); o.stop(t + d + .05);
  }
  function pad(f, t, d, v) {
    const o = C.createOscillator(), g = C.createGain(), fl = C.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 900;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .35); g.gain.setValueAtTime(v, t + d - .3); g.gain.linearRampToValueAtTime(.0001, t + d + .1);
    o.connect(fl); fl.connect(g); g.connect(MS); o.start(t); o.stop(t + d + .15);
  }
  function kick(t, v) {
    const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g); g.connect(MS); o.start(t); o.stop(t + .22);
  }
  function hiss(t, d, v, f, type, bus) {
    const s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise(); fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl); fl.connect(g); g.connect(bus || MS); s.start(t, Math.random()); s.stop(t + d + .02);
  }

  /* ---------- Nhạc nền: vui, sáng, nhẹ (marimba + chuông trên nền hợp âm C – Am – F – G), hợp lúc suy nghĩ ---------- */
  const BAR = 2.2, E = BAR / 8, fq = s => 261.63 * 2 ** (s / 12);
  const CH = [[0, 0], [-3, 1], [-7, 0], [-5, 0], [0, 0], [-3, 1], [-7, 0], [-5, 0]];
  const ML = [
    [[0, 16, 2], [2, 14, 1], [3, 12, 1], [4, 9, 3]],
    [[0, 12, 2], [2, 14, 1], [3, 16, 1], [4, 19, 3]],
    [[0, 21, 2], [2, 19, 1], [3, 16, 1], [4, 14, 3]],
    [[0, 14, 2], [2, 16, 1], [3, 14, 1], [4, 7, 2], [6, 9, 2]],
    [[0, 19, 2], [2, 16, 1], [3, 19, 1], [4, 21, 3]],
    [[0, 19, 1], [1, 16, 1], [2, 14, 2], [4, 12, 4]],
    [[0, 16, 2], [2, 14, 1], [3, 12, 1], [4, 14, 2], [6, 16, 2]],
    [[0, 14, 2], [2, 12, 1], [3, 14, 1], [4, 19, 4]]];
  const ARP = [0, 2, 1, 2, 0, 2, 1, 2];
  function playBar(t, n) {
    const k = n % 8, r = CH[k][0], tn = [0, CH[k][1] ? 3 : 4, 7];
    tn.forEach(x => pad(fq(r + x), t, BAR, .018));
    pluck(fq(r - 12), t, E * 3, 'sine', .16); pluck(fq(r - 12 + 7), t + 4 * E, E * 3, 'sine', .12);
    kick(t, .3); kick(t + 4 * E, .22);
    for (let i = 0; i < 8; i++) hiss(t + i * E, .04, i % 2 ? .05 : .022, 7500, 'highpass');
    hiss(t + 2 * E, .09, .06, 2200, 'bandpass'); hiss(t + 6 * E, .09, .06, 2200, 'bandpass');
    for (let i = 0; i < 8; i++) pluck(fq(r + 12 + tn[ARP[i]] + (i % 4 == 3 ? 12 : 0)), t + i * E, E * 1.3, 'triangle', .04, DG, 2600);
    ML[k].forEach(m => { const f = fq(m[1]), d = E * m[2] * 1.1; pluck(f, t + m[0] * E, d + .4, 'sine', .06, DG); pluck(f * 2, t + m[0] * E, d, 'sine', .018, DG); });
  }
  function sched() {
    if (!C) return;
    if (!wantMusic || C.state !== 'running') { nt = Math.max(nt, C.currentTime + .15); return; }
    while (nt < C.currentTime + 1.2) { playBar(nt, step++); nt += BAR; }
  }
  function music(on, save) {
    wantMusic = !!on; if (save) ls('clsSnd_' + role, on ? '1' : '0');
    if (!ctx()) return; MS.gain.cancelScheduledValues(C.currentTime);
    if (wantMusic) { MS.gain.setTargetAtTime(.9, C.currentTime, .4); nt = Math.max(nt, C.currentTime + .15); if (!mTimer) mTimer = setInterval(sched, 300); }
    else MS.gain.setTargetAtTime(0, C.currentTime, .2);
    label();
  }

  /* ---------- Hiệu ứng âm thanh ---------- */
  function tone(f, at, d, type, v, lp) { if (!ready()) return; const t = C.currentTime + at; pluck(f, t, d, type || 'triangle', v == null ? .09 : v, M, lp); }
  const whoosh = () => { if (!ready()) return; const t = C.currentTime, s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain();
    s.buffer = noise(); fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(2800, t + .3);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09, t + .12); g.gain.exponentialRampToValueAtTime(.0001, t + .4); s.connect(fl); fl.connect(g); g.connect(M); s.start(t, Math.random()); s.stop(t + .45);
    tone(523, .22, .18, 'triangle', .05); tone(784, .3, .22, 'triangle', .05); };
  const click = () => tone(880, 0, .07, 'triangle', .06);
  const good = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .35, 'triangle', .1)); tone(1568, .36, .5, 'sine', .06); };
  const bad = () => { tone(311, 0, .22, 'sawtooth', .06, 900); tone(233, .17, .38, 'sawtooth', .06, 700); };
  const win = () => { if (!ready()) return; [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .13, .4, 'triangle', .1));
    const t = C.currentTime + .9; hiss(t, 1.4, .08, 1100, 'bandpass', M); };

  /* ---------- Hiệu ứng hình ---------- */
  function confetti(n = 90) {
    if (reduce) return; const cv = document.createElement('canvas'); cv.className = 'confetti'; cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
    const g = cv.getContext('2d'), col = ['#e5484d', '#3b82f6', '#f59e0b', '#16a34a', '#a855f7', '#ec4899'], P = [];
    for (let i = 0; i < n; i++) { const left = i % 2; P.push({ x: left ? 0 : cv.width, y: cv.height * .55, vx: (left ? 1 : -1) * (4 + Math.random() * 9), vy: -(8 + Math.random() * 12), r: Math.random() * 6, vr: Math.random() * .3 - .15, w: 7 + Math.random() * 7, h: 4 + Math.random() * 6, c: col[i % col.length] }); }
    let f = 0; (function run() { g.clearRect(0, 0, cv.width, cv.height); P.forEach(p => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
      if (++f < 130) requestAnimationFrame(run); else cv.remove(); })();
  }
  function flash(kind) { if (reduce) return; const d = document.createElement('div'); d.className = 'flash ' + kind; document.body.appendChild(d); setTimeout(() => d.remove(), 800); }
  /* tô đáp án trên câu một/nhiều lựa chọn: đúng = xanh, chọn sai = đỏ, còn lại mờ */
  function mark(box, q, key, a) {
    if (!box || !q || (q.type != 'single' && q.type != 'multiple')) return;
    const ok = [].concat(key), mine = a == null ? [] : [].concat(a);
    box.querySelectorAll('.opts label').forEach((l, i) => l.classList.add(ok.includes(i) ? 'ok' : mine.includes(i) ? 'no' : 'dim'));
  }

  /* ---------- Nút điều khiển trên thanh đầu trang ---------- */
  /* Một nút 🔊/🔇 duy nhất: bật/tắt cả nhạc nền lẫn hiệu ứng âm thanh */
  function label() {
    const m = document.getElementById('fxm'); if (!m) return;
    m.textContent = wantMusic ? '🔊' : '🔇'; m.title = m.ariaLabel = 'Âm thanh: ' + (wantMusic ? 'đang bật, bấm để tắt' : 'đang tắt, bấm để bật');
  }
  function mount() {
    const h = document.querySelector('header'); if (!h || h.querySelector('.fx')) return;
    const d = document.createElement('span'); d.className = 'fx';
    d.innerHTML = (document.documentElement.requestFullscreen ? '<button type="button" id="fxf" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>' : '') + '<button type="button" id="fxm"></button>';
    h.appendChild(d);
    d.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      if (b.id == 'fxf') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
      if (b.id == 'fxm') { sfxOn = !wantMusic; music(!wantMusic, true); if (sfxOn) click(); } };
    label();
  }
  function boot(r, soundDefault) {
    role = r; const v = ls('clsSnd_' + r); wantMusic = sfxOn = v == null ? !!soundDefault : v == '1';
    mount(); if (booted) { if (C) music(wantMusic); label(); return; } booted = true;
    const arm = () => { if (!ctx()) return; C.resume().then(() => { if (wantMusic && !mTimer) music(true); }).catch(() => {}); };
    addEventListener('pointerdown', arm, { capture: true }); addEventListener('keydown', arm, { capture: true });
    addEventListener('change', e => { if (e.target.closest && e.target.closest('.opts')) click(); });
    document.addEventListener('visibilitychange', () => { if (!C) return; document.hidden ? C.suspend() : C.resume(); });
    label();
  }
  return { boot, music, whoosh, click, good, bad, win, confetti, flash, mark };
})();
