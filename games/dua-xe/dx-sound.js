/* ==========================================================================
   dx-sound.js – ÂM THANH XE cho game ĐUA XE 3D (WebAudio, không cần file âm thanh)
   - Tiếng động cơ: cao độ + âm lượng đổi theo tốc độ, có "sang số", khác khi nhả ga
   - Tiếng gió, rung khi chạy lề cỏ, rít bánh khi phanh gấp / cua gắt, xì nitro
   - Va chạm: tiếng "rầm" (khác nhau cho cọc / thùng / rào), cọ lan can
   Dùng AudioContext riêng (không đụng tới Snd của Chạy đua). Tôn trọng nút 🔊/🔇 (Snd.mute) và chế độ tạm dừng.
   Giao diện: DXA.update(S, H, MAXV, on) mỗi khung hình · DXA.crash({p,kind,light}) · DXA.scrape({p}) · DXA.off()
   ========================================================================== */
(function (G) {
  'use strict';
  let C = null, M = null, NB = null, lastUpd = 0, wasNit = false, built = false;
  const N = {}, VOL = .6;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isMuted = () => !!(G.Snd && G.Snd.mute) || document.hidden || document.documentElement.classList.contains('pz-on');

  function ctx() {
    if (C) { if (C.state === 'suspended') { try { C.resume(); } catch (_) {} } return C; }
    const A = G.AudioContext || G.webkitAudioContext; if (!A) return null;
    try { C = new A(); } catch (_) { return null; }
    M = C.createGain(); M.gain.value = 0;
    const cp = C.createDynamicsCompressor(); cp.threshold.value = -18; cp.ratio.value = 3;
    M.connect(cp); cp.connect(C.destination);
    build(); return C;
  }
  function noiseBuf() {
    if (NB) return NB;
    NB = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
    const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return NB;
  }
  function loopNoise() { const s = C.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; s.start(0, Math.random()); return s; }
  /* nhiễu → bộ lọc → bộ khuếch đại (âm lượng 0, điều khiển trong update) */
  function noiseVoice(type, freq, q) {
    const s = loopNoise(), f = C.createBiquadFilter(), g = C.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q || .7; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(M); return { f, g };
  }
  function build() {
    if (built) return; built = true;
    /* động cơ: sóng răng cưa + sóng vuông trầm hơn một quãng tám, qua bộ lọc thông thấp, rung nhẹ */
    N.eg = C.createGain(); N.eg.gain.value = 0;
    N.ef = C.createBiquadFilter(); N.ef.type = 'lowpass'; N.ef.frequency.value = 600; N.ef.Q.value = 2;
    N.o1 = C.createOscillator(); N.o1.type = 'sawtooth'; N.o2 = C.createOscillator(); N.o2.type = 'square';
    const g2 = C.createGain(); g2.gain.value = .5;
    N.o1.connect(N.ef); N.o2.connect(g2); g2.connect(N.ef); N.ef.connect(N.eg); N.eg.connect(M);
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = 27; lg.gain.value = 1.4; lfo.connect(lg); lg.connect(N.o1.frequency);   /* rung nhẹ cao độ → tiếng nổ máy */
    N.o1.start(); N.o2.start(); lfo.start();
    N.wind = noiseVoice('bandpass', 600, .7);     /* gió */
    N.rumble = noiseVoice('lowpass', 260, .7);    /* lề cỏ / sỏi */
    N.nitro = noiseVoice('bandpass', 1600, .9);   /* xì nitro */
    N.squeal = noiseVoice('bandpass', 2300, 9);   /* rít bánh */
  }
  const to = (param, v, tau) => param.setTargetAtTime(v, C.currentTime, tau || .06);

  function silence() {
    if (!C || !N.eg) return;
    for (const g of [N.eg.gain, N.wind.g.gain, N.rumble.g.gain, N.nitro.g.gain, N.squeal.g.gain]) to(g, 0, .08);
  }

  /* gọi mỗi khung hình: S = trạng thái xe của engine, H = phím đang giữ, on = có đang lái không */
  function update(S, H, MAXV, on) {
    lastUpd = performance.now();
    const c = ctx(); if (!c || !N.eg) return;
    const muted = isMuted();
    to(M.gain, muted ? 0 : VOL, .05);
    if (c.state !== 'running') return;
    if (!on || muted) { silence(); wasNit = false; return; }
    const sp = clamp(S.speed / MAXV, 0, 1), driving = S.mode === 'run', thr = driving && !!H.u, nit = S.nitro > 0;
    /* sang số: 5 số, mỗi lần lên số thì vòng tua tụt xuống */
    const gear = Math.min(4, (sp * 5) | 0), fr = sp * 5 - gear, rpm = gear === 0 ? .15 + .85 * fr : .42 + .58 * fr;
    let f = 40 + rpm * 118; if (nit) f *= 1.12;
    to(N.o1.frequency, f, .05); to(N.o2.frequency, f * .5, .05);
    to(N.eg.gain, (.045 + .06 * rpm) * (thr ? 1 : .62) * (driving ? 1 : .6), .06);
    to(N.ef.frequency, 380 + rpm * 1500 + (thr ? 500 : 0) + (nit ? 800 : 0), .08);
    /* gió */
    to(N.wind.g.gain, sp * sp * .09 * (nit ? 1.5 : 1), .1); to(N.wind.f.frequency, 500 + sp * 1100, .1);
    /* lề cỏ */
    const off = driving && Math.abs(S.x) > 1.02 && S.speed > MAXV * .05;
    to(N.rumble.g.gain, off ? clamp(.05 + sp * .2, 0, .22) : 0, .08);
    /* rít bánh: phanh gấp khi đang nhanh, hoặc bẻ lái gắt ở tốc độ cao */
    const brk = S.braking && sp > .45, cur = Math.abs(S.lean) > .7 && sp > .55 && driving;
    to(N.squeal.g.gain, brk ? .035 * sp : cur ? .018 : 0, .05);
    /* nitro: xì liên tục + một tiếng "vút" lúc bắt đầu */
    to(N.nitro.g.gain, nit ? .1 : 0, .05); to(N.nitro.f.frequency, 1200 + sp * 1500, .1);
    if (nit && !wasNit) boost();
    wasNit = nit;
  }

  function oneShot(build_) { const c = ctx(); if (!c || c.state !== 'running' || isMuted()) return; build_(c, c.currentTime); }
  function tone(c, t, type, f0, f1, vol, dur) {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(M); o.start(t); o.stop(t + dur + .02);
  }
  function burst(c, t, type, f0, f1, vol, dur) {
    const s = c.createBufferSource(); s.buffer = noiseBuf(); const f = c.createBiquadFilter(), g = c.createGain();
    f.type = type; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(M); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  function boost() {                    /* "vút" khi nhận nitro */
    oneShot((c, t) => { burst(c, t, 'bandpass', 500, 3500, .3, .55); tone(c, t, 'sawtooth', 180, 620, .09, .5); });
  }
  /* va chạm: nặng/nhẹ theo tốc độ, âm sắc theo loại chướng ngại */
  function crash(e) {
    e = e || {}; const p = clamp(e.p == null ? .6 : e.p, .2, 1.25), light = !!e.light, k = e.kind;
    oneShot((c, t) => {
      const pw = Math.min(1, .5 + p * .6);
      tone(c, t, 'sine', light ? 110 : 170, 38, (light ? .35 : .7) * pw, .3);                    /* tiếng "thịch" trầm */
      burst(c, t, 'lowpass', light ? 2200 : 3200, 260, (light ? .25 : .5) * pw, light ? .25 : .5);  /* tiếng vỡ, lăn lóc */
      if (k === 'barrel') tone(c, t, 'triangle', 95, 60, .35 * pw, .35);                         /* thùng rỗng: "bùm" */
      else if (k === 'barrier') { tone(c, t, 'triangle', 640, 600, .12 * pw, .22); tone(c, t + .01, 'triangle', 430, 400, .12 * pw, .26); }   /* rào sắt: "keng" */
      else tone(c, t, 'square', 900, 500, .06 * pw, .09);                                        /* cọc nhựa: "cạch" */
      if (!light) burst(c, t + .12, 'highpass', 3000, 5000, .1 * pw, .2);                       /* mảnh vỡ rơi lách tách */
    });
  }
  function scrape(e) {                  /* cọ lan can: tiếng kim loại rít */
    const p = clamp(e && e.p != null ? e.p : .5, .1, 1);
    oneShot((c, t) => { burst(c, t, 'bandpass', 2600, 1800, .14 + .12 * p, .24); tone(c, t, 'sawtooth', 210, 170, .04 + .04 * p, .22); });
  }

  /* trình duyệt chỉ cho phát âm thanh sau cử chỉ của người dùng */
  ['pointerdown', 'keydown', 'touchend'].forEach(n => addEventListener(n, () => { ctx(); }, { capture: true, passive: true }));
  /* an toàn: nếu vòng lặp ngừng gọi update (rời trang, tạm dừng…) thì tắt tiếng */
  setInterval(() => { if (performance.now() - lastUpd > 400) silence(); }, 250);

  G.DXA = { update, crash, scrape, unlock: ctx, off: silence };
})(window);
