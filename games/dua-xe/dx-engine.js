/* ==========================================================================
   dx-engine.js – động cơ ĐUA XE 3D (đường đua "giả 3D" nhìn từ phía sau xe)
   Không phụ thuộc Firebase / DOM của game: chỉ cần 1 thẻ <canvas>.
   - Đường đua tạo từ SEED (mọi máy cùng seed → cùng một đường, cùng chướng ngại)
   - Học sinh tự điều khiển hướng + ga/phanh; va chạm chướng ngại / hộp ❓ → gọi onHit để game ra câu hỏi
   - Xe của các bạn khác vẽ theo dữ liệu nhận về (không va chạm giữa xe với xe → không cần đồng bộ vật lý)
   ========================================================================== */
(function (G) {
  'use strict';
  const SEG = 200, ROAD = 2000, RUMBLE = 3, LANES = 3, CAMH = 1000, DRAW = 200, FOV = 100;
  const CAMD = 1 / Math.tan(FOV / 2 * Math.PI / 180);
  const PZ = CAMH * CAMD;                         /* khoảng cách từ camera tới xe */
  const MAXV = SEG * 40;                          /* 40 đoạn/giây ≈ "200 km/h" */
  const ACC = MAXV / 4.2, BRK = -MAXV * 1.1, DEC = -MAXV / 5.5, OFFDEC = -MAXV / 1.8, OFFLIM = MAXV / 4, CENT = 0.32;
  const CARHALF = 0.2;                            /* nửa bề rộng xe (tính theo nửa bề rộng đường) */
  const LANEX = [-0.667, 0, 0.667];

  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeIn = (a, b, p) => a + (b - a) * p * p, easeOut = (a, b, p) => a + (b - a) * (1 - (1 - p) * (1 - p));
  const easeInOut = (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + .5);
  function rng(seed) { let a = (seed | 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------------------------------------------------------------- Đường đua */
  const PALS = {
    plain: [
      { road: '#8a95a1', grass: '#79c459', rumble: '#a9e4ee', lane: '#f4f4f4' },
      { road: '#838e9a', grass: '#70bc50', rumble: '#fafafa' },
    ],
    hill: [
      { road: '#7b828c', grass: '#648f3b', rumble: '#f2c078', lane: '#f4f4f4' },
      { road: '#747b85', grass: '#5a8434', rumble: '#fafafa' },
    ]
  };
  const START = { road: '#fff', grass: '#79c459', rumble: '#fafafa' };

  /* Các kiểu đường đua cố định. turns: các khúc cua (độ, cộng lại 360°); ratio: độ dài tương đối các đoạn thẳng (đoạn đầu là đoạn có vạch xuất phát);
     chic: số khúc uốn chữ S chèn vào MỖI đoạn thẳng; total: tổng số đoạn đường (≈ độ dài một vòng). Kiểu 'random' = đường ngẫu nhiên như cũ. */
  const LAYOUTS = {
    oval: { turns: [180, 180], ratio: [1, 1], total: 1450 },
    rect: { turns: [90, 90, 90, 90], ratio: [1.8, 1, 1.8, 1], total: 1520 },
    tri: { turns: [120, 120, 120], ratio: [1, 1, 1], total: 1480 },
    chic: { turns: [180, 180], ratio: [1, 1], total: 1850, chic: 2 },
  };
  const LAYOUT_NAMES = { random: 'Ngẫu nhiên', oval: 'Bầu dục', rect: 'Hình chữ nhật', tri: 'Hình tam giác', chic: 'Bầu dục có khúc uốn chữ S' };

  function buildTrack(seed, laps, terrain, layout) {
    const isHill = terrain === 'hill', R = rng(seed), segs = [];
    let lastY = 0;
    const addSeg = (curve, y) => {
      const n = segs.length;
      segs.push({ i: n, y1: lastY, y2: y, curve, spr: [], objs: [], col: Math.floor(n / RUMBLE) % 2 });
      lastY = y;
    };
    const road = (enter, hold, leave, curve, dy) => {
      const y0 = lastY, y1 = y0 + dy * SEG, tot = enter + hold + leave;
      for (let n = 0; n < enter; n++) addSeg(easeIn(0, curve, n / enter), easeInOut(y0, y1, (n) / tot));
      for (let n = 0; n < hold; n++) addSeg(curve, easeInOut(y0, y1, (enter + n) / tot));
      for (let n = 0; n < leave; n++) addSeg(easeInOut(curve, 0, n / leave), easeInOut(y0, y1, (enter + hold + n) / tot));
    };
    const straight = n => road(n, n, n, 0, 0);
    const curve = (n, c, dy) => road(n, n * 1.2 | 0, n, c, dy || 0);
    const hill = (n, dy) => road(n, n, n, 0, dy);
    straight(18);                                   /* vạch xuất phát nằm trên đoạn thẳng, phẳng */
    const hl = isHill ? { hi: 12000, lo: -3000, fix: 60 } : { hi: 3000, lo: -2500, fix: 40 };   /* giới hạn độ cao: đồi núi cao hơn nhiều */
    const pats = isHill ? [                           /* ĐỒI NÚI: dốc cao, cua gấp, vừa cua vừa lên/xuống dốc */
      () => curve(26, 4.2 * (R() < .5 ? -1 : 1), 16),
      () => { const s = R() < .5 ? -1 : 1; curve(22, 3.6 * s, -24); curve(22, -4.2 * s, 14); },
      () => hill(30, 34 + R() * 16),
      () => { hill(26, 40); hill(26, -40); },
      () => curve(34, 5.8 * (R() < .5 ? -1 : 1), 14),
      () => { const s = R() < .5 ? -1 : 1; curve(16, 4.6 * s, 10); curve(16, -4.6 * s, -10); curve(16, 4.6 * s, 10); },
      () => hill(24, -36),
      () => { straight(14); },
    ] : [                                           /* ĐỒNG BẰNG: đường rộng, thoải, gần như bằng phẳng */
      () => curve(30, 2.2 * (R() < .5 ? -1 : 1), 0),
      () => { const s = R() < .5 ? -1 : 1; curve(26, 1.8 * s, 3); curve(26, -2.0 * s, -3); },
      () => hill(34, 6 + R() * 6),
      () => { hill(30, 9); hill(30, -9); },
      () => curve(38, 3.0 * (R() < .5 ? -1 : 1), 2),
      () => { straight(30); },
      () => { straight(24); },
      () => { const s = R() < .5 ? -1 : 1; curve(22, 2.4 * s, 0); curve(22, -2.4 * s, 0); },
    ];
    let guard = 0;
    const LAY = LAYOUTS[layout];
    if (LAY) {
      /* ---- KIỂU ĐƯỜNG ĐUA CỐ ĐỊNH (bầu dục / chữ nhật / tam giác / có khúc uốn): các khúc cua cộng lại đúng 360° nên bản đồ khép kín đẹp ---- */
      const TW = 0.0035;
      const head1 = n => { let h = 0; const hold = n * 1.2 | 0; for (let k = 0; k < n; k++) h += easeIn(0, 1, k / n) + easeInOut(1, 0, k / n); return (h + hold) * TW; };
      const cMax = isHill ? 4.4 : 3.6;
      const turnSegs = n => n + (n * 1.2 | 0) + n;
      const turn = deg => { const rad = deg * Math.PI / 180; let n = 20; while (rad / head1(n) > cMax) n++; curve(n, rad / head1(n), 0); return turnSegs(n); };
      const nTurnSegs = deg => { const rad = deg * Math.PI / 180; let n = 20; while (rad / head1(n) > cMax) n++; return turnSegs(n); };
      const CH = 14, CHSEG = 2 * turnSegs(CH);                       /* một khúc uốn chữ S = 88 đoạn */
      const chicane = () => { curve(CH, 2.6, 0); curve(CH, -2.6, 0); };
      const fill = u => {                                          /* u × 3 đoạn đường thẳng (có thể kèm dốc nhẹ) */
        if (u <= 0) return;
        if (u >= 12 && (isHill || R() < .5)) { const a = u >> 1, d = isHill ? 30 + R() * 14 : 5 + R() * 5; hill(a, d); hill(u - a, -d); } else straight(u);
      };
      const sect = (u, kc) => { const parts = kc + 1, base = Math.floor(u / parts), rm = u - base * parts; for (let q = 0; q < parts; q++) { fill(base + (q < rm ? 1 : 0)); if (q < kc) chicane(); } };
      const turns = LAY.turns, k = turns.length, tSum = turns.reduce((a, d) => a + nTurnSegs(d), 0), kc = LAY.chic || 0;
      const rem = LAY.total - tSum, wsum = LAY.ratio.reduce((a, b) => a + b, 0);
      const FIXED = 48 + hl.fix;                                   /* đoạn thẳng cố định quanh vạch xuất phát (đầu 54 + cuối 90 + đoạn nối độ cao 3×fix) tính theo đơn vị 3 đoạn: 88 (đồng bằng) / 108 (đồi núi) */
      const uOf = w => Math.max(w === LAY.ratio[0] ? FIXED + 4 : 12, Math.round((rem * w / wsum - kc * CHSEG) / 3));   /* đoạn thẳng có vạch xuất phát (và đoạn đối diện, cùng độ dài) không được ngắn hơn phần cố định */
      const U = LAY.ratio.map(uOf), wrapFree = U[0] - FIXED, kF = kc >> 1, kB = kc - kF, mf = wrapFree >> 1, mb = wrapFree - mf;
      sect(mf, kF);
      for (let i = 0; i < k; i++) { turn(turns[i]); if (i < k - 1) sect(U[i + 1], kc); }
      sect(mb, kB);
    } else
    while (segs.length < 1380 && guard++ < 200) { pats[R() * pats.length | 0](); if (lastY > hl.hi || lastY < hl.lo) road(hl.fix, hl.fix, hl.fix, 0, -lastY / SEG); }
    road(hl.fix, hl.fix, hl.fix, 0, -lastY / SEG);   /* đưa độ cao về 0 để nối vòng */
    straight(30);
    const N = segs.length;
    segs[N - 1].y2 = 0;
    for (let i = 0; i < N; i++) segs[i].y2 = i < N - 1 ? segs[i + 1].y1 : 0;
    /* vạch xuất phát/về đích */
    for (let i = 0; i < 3; i++) segs[i].col = 2;

    /* ---- chướng ngại + hộp câu hỏi (lặp lại mỗi vòng) ---- */
    const objs = []; let id = 0;
    const KINDS = ['cone', 'barrel', 'barrier'];
    const rows = Math.max(5, Math.floor((N - 220) / 235));
    for (let k = 0; k < rows; k++) {
      const base = 130 + Math.round(k * (N - 260) / rows) + (R() * 24 | 0);
      const open = R() * 3 | 0, kind = KINDS[R() * 3 | 0];
      for (let l = 0; l < 3; l++) {
        if (l === open) continue;
        const o = { id: id++, t: kind, x: LANEX[l] + (R() - .5) * .08, w: kind === 'barrier' ? 520 : kind === 'barrel' ? 260 : 220, k: 'ob', seg: base };
        segs[base % N].objs.push(o); objs.push(o);
      }
      const bs = (base + 105 + (R() * 26 | 0)) % N, bl = R() * 3 | 0;
      const b = { id: id++, t: 'box', x: LANEX[bl], w: 300, k: 'box', seg: bs };
      segs[bs].objs.push(b); objs.push(b);
    }
    /* ---- cảnh vật ---- */
    for (let i = 8; i < N; i += 5 + (R() * 7 | 0)) {
      const side = R() < .5 ? -1 : 1;
      if (isHill) continue;                            /* đồi núi: dùng cây thông và đá (xem bên dưới) */
      segs[i].spr.push({ t: 'tree', x: side * (1.35 + R() * 1.9), w: 520 + R() * 380, v: R() });
      if (R() < .55) segs[i].spr.push({ t: 'tree', x: -side * (1.4 + R() * 2.2), w: 480 + R() * 420, v: R() });
    }
    const ADS = ['GO TEAM!', 'EDUGAME', 'PLAY & LEARN', 'ÔN TẬP VUI', 'CHAMPIONS', 'EDU RACING CUP', 'HỌC MÀ CHƠI'];
    for (let i = 40, a = 0; i < N - 30; i += 60 + (R() * 30 | 0), a++) {
      const side = a % 2 ? 1 : -1;
      segs[i].spr.push({ t: 'ad', x: side * 1.32, w: 1250, txt: ADS[a % ADS.length], v: a, side });
    }
    for (const at of [12, N - 90, Math.floor(N * .5)]) segs[at].spr.push({ t: 'stand', x: -2.0, w: 2600, v: at }, { t: 'stand', x: 2.0, w: 2600, v: at + 3 });
    segs[9].spr.push({ t: 'arch', x: 0, w: ROAD * 2.5 });
    /* ---- phối cảnh 3D: nhà cửa, cao ốc, cột đèn, cầu vượt (rng riêng để không đổi vị trí chướng ngại) ---- */
    if (isHill) {
      /* ---- ĐỒI NÚI: rừng thông dày hai bên, đá tảng, vài căn nhà gỗ ---- */
      const D = rng((seed | 0) * 5 + 77), stands = [12, N - 90, Math.floor(N * .5)];
      const near = (i, arr, r) => arr.some(a => Math.abs(i - a) < r);
      for (let i = 6; i < N - 4; i += 2 + (D() * 3 | 0)) {
        if (near(i, stands, 8) || Math.abs(i - 9) < 4) continue;
        const side = D() < .5 ? -1 : 1;
        segs[i].spr.push({ t: 'pine', x: side * (1.3 + D() * 2.4), w: 420 + D() * 420, v: D() });
        if (D() < .6) segs[i].spr.push({ t: 'pine', x: -side * (1.35 + D() * 2.8), w: 380 + D() * 460, v: D() });
        if (D() < .14) segs[i].spr.push({ t: 'rock', x: side * (1.3 + D() * .9), w: 380 + D() * 520, v: D() });
      }
      for (let i = 40; i < N - 30; i += 46 + (D() * 30 | 0)) {
        if (near(i, stands, 14) || Math.abs(i - 9) < 10) continue;
        segs[i].spr.push({ t: 'house', x: (D() < .5 ? -1 : 1) * (2.6 + D() * 1.0), w: 1000 + D() * 400, hh: 560 + D() * 200, v: D() * 9 | 0 });
      }
    } else {
      const D = rng((seed | 0) * 7 + 913), stands = [12, N - 90, Math.floor(N * .5)], bridges = [Math.floor(N * .2), Math.floor(N * .64), Math.floor(N * .83)];
      const near = (i, arr, r) => arr.some(a => Math.abs(i - a) < r);
      for (const at of bridges) segs[at].spr.push({ t: 'bridge', x: 0, w: ROAD * 2.6, v: at });
      for (let i = 14; i < N - 10; i += 7 + (D() * 8 | 0)) {
        if (near(i, stands, 14) || near(i, bridges, 5) || Math.abs(i - 9) < 10) continue;
        const side = D() < .5 ? -1 : 1, blk = D() < .38;
        if (blk) segs[i].spr.push({ t: 'block', x: side * (3.6 + D() * 1.3), w: 1500 + D() * 1000, hh: 2600 + D() * 2600, v: D() * 9 | 0 });
        else segs[i].spr.push({ t: 'house', x: side * (2.5 + D() * 1.2), w: 1050 + D() * 650, hh: 620 + D() * 360, v: D() * 9 | 0 });
        if (D() < .5) segs[Math.min(N - 1, i + 2 + (D() * 3 | 0))].spr.push({ t: D() < .5 ? 'house' : 'block', x: -side * (2.6 + D() * 2.2), w: 1100 + D() * 900, hh: 800 + D() * 2400, v: D() * 9 | 0 });
      }
      for (let i = 6, a = 0; i < N - 4; i += 9, a++) { if (near(i, bridges, 4) || near(i, stands, 6) || Math.abs(i - 9) < 4) continue; segs[i].spr.push({ t: 'lamp', x: (a % 2 ? 1 : -1) * 1.27, w: 260, side: a % 2 ? 1 : -1 }); }
    }

    /* ---- bản đồ nhỏ: tích phân độ cong thành đường đi 2D, rồi ép khép kín ---- */
    const pts = []; let hd = 0, mx = 0, my = 0;
    for (let i = 0; i < N; i++) { hd += segs[i].curve * 0.0035; mx += Math.cos(hd); my += Math.sin(hd); pts.push([mx, my]); }
    const ex = pts[N - 1][0], ey = pts[N - 1][1];
    for (let i = 0; i < N; i++) { pts[i][0] -= ex * i / (N - 1); pts[i][1] -= ey * i / (N - 1); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    const sc = 1 / Math.max(x1 - x0, y1 - y0, 1), ox = (1 - (x1 - x0) * sc) / 2, oy = (1 - (y1 - y0) * sc) / 2;   /* căn giữa hình đường đua trong ô vuông */
    const map = pts.filter((_, i) => i % 6 === 0).map(p => [(p[0] - x0) * sc + ox, (p[1] - y0) * sc + oy]);
    const mapAt = i => { const p = pts[clamp(Math.floor(i), 0, N - 1)]; return [(p[0] - x0) * sc + ox, (p[1] - y0) * sc + oy]; };
    return { segs, N, len: N * SEG, laps: laps || 3, objs, map, mapAt, seed, terrain: isHill ? 'hill' : 'plain' };
  }

  /* ---------------------------------------------------------------- Vẽ xe nhìn từ phía sau */
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, t = k < 0 ? 0 : 255, a = Math.abs(k);
    const f = v => Math.round((t - v) * a + v);
    return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  /* (cx, by) = giữa đáy xe; w = bề rộng thân xe (px). lean: -1..1 (nghiêng khi bẻ lái) */
  /* nhãn trên xe: icon nhân vật + tên */
  function carTag(c, cx, by, cw, name, img, tcol, big) {  /* big = xe của mình (camera sát hơn) */
    if (!name) return;
    const fs = Math.max(10, Math.min(big ? 24 : 15, cw * .17 | 0)), ih = fs + 8, ty = by - cw * .62 * (big ? 1.02 : 1.2) - 8;
    c.font = '700 ' + fs + 'px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const hasI = img && img.complete && img.naturalWidth > 0, tw = c.measureText(name).width, pw = tw + 12 + (hasI ? ih + 2 : 0), ph = ih + 4, x0 = cx - pw / 2, y0 = ty - ph + 4;
    c.fillStyle = 'rgba(10,18,40,.78)'; rr(c, x0, y0, pw, ph, ph / 2); c.fill();
    let tx = x0 + 8;
    if (hasI) { try { c.drawImage(img, x0 + 2, y0 + 2, ih, ih); } catch (_) {} tx = x0 + ih + 6; }
    c.fillStyle = tcol || '#fff'; c.fillText(name, tx, y0 + ph / 2 + fs * .35);
  }
  function drawCar(c, cx, by, w, o) {
    const col = o.color || '#2563eb', dk = shade(col, -.35), lt = shade(col, .35), lean = o.lean || 0, h = w * .62;
    c.save(); c.translate(cx, by); c.rotate(lean * .035);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 0, w * .62, w * .1, 0, 0, 7); c.fill();
    /* lốp */
    c.fillStyle = '#15151c'; rr(c, -w * .56, -h * .52, w * .17, h * .5, w * .035); c.fill(); rr(c, w * .39, -h * .52, w * .17, h * .5, w * .035); c.fill();
    c.fillStyle = '#2b2b36'; rr(c, -w * .54, -h * .50, w * .06, h * .46, w * .02); c.fill(); rr(c, w * .48, -h * .50, w * .06, h * .46, w * .02); c.fill();
    /* thân dưới */
    const g = c.createLinearGradient(0, -h * .75, 0, -h * .1); g.addColorStop(0, lt); g.addColorStop(1, col);
    c.fillStyle = g; c.beginPath(); c.moveTo(-w * .5, -h * .12); c.lineTo(-w * .52, -h * .52); c.quadraticCurveTo(-w * .5, -h * .66, -w * .38, -h * .7); c.lineTo(w * .38, -h * .7); c.quadraticCurveTo(w * .5, -h * .66, w * .52, -h * .52); c.lineTo(w * .5, -h * .12); c.closePath(); c.fill();
    c.strokeStyle = dk; c.lineWidth = Math.max(1, w * .012); c.stroke();
    /* khoang lái + kính sau */
    c.fillStyle = dk; c.beginPath(); c.moveTo(-w * .36, -h * .7); c.lineTo(-w * .27, -h * .98); c.lineTo(w * .27, -h * .98); c.lineTo(w * .36, -h * .7); c.closePath(); c.fill();
    c.fillStyle = '#9fd4ff'; c.beginPath(); c.moveTo(-w * .31, -h * .72); c.lineTo(-w * .235, -h * .93); c.lineTo(w * .235, -h * .93); c.lineTo(w * .31, -h * .72); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-w * .2, -h * .93); c.lineTo(-w * .08, -h * .93); c.lineTo(-w * .17, -h * .72); c.lineTo(-w * .29, -h * .72); c.fill();
    /* sọc đua + số */
    c.fillStyle = o.stripe || '#fff'; c.fillRect(-w * .06, -h * .7, w * .12, h * .35);
    if (o.num != null && w > 30) { c.fillStyle = '#fff'; rr(c, -w * .15, -h * .56, w * .3, h * .2, w * .03); c.fill(); c.fillStyle = '#111'; c.font = '800 ' + Math.max(8, w * .16 | 0) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(o.num), 0, -h * .46); }
    /* cánh gió */
    c.fillStyle = '#1b1b24'; rr(c, -w * .56, -h * 1.08, w * 1.12, h * .1, w * .02); c.fill();
    c.fillStyle = col; c.fillRect(-w * .56, -h * 1.0, w * 1.12, h * .035);
    c.fillStyle = '#1b1b24'; c.fillRect(-w * .46, -h * .98, w * .05, h * .3); c.fillRect(w * .41, -h * .98, w * .05, h * .3);
    /* đèn hậu + ống xả + cản sau */
    const br = o.brake ? 1 : 0; c.shadowColor = '#ff2a2a'; c.shadowBlur = br ? w * .2 : w * .06;
    c.fillStyle = br ? '#ff3030' : '#d92525'; rr(c, -w * .46, -h * .56, w * .24, h * .1, w * .03); c.fill(); rr(c, w * .22, -h * .56, w * .24, h * .1, w * .03); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#16161d'; rr(c, -w * .46, -h * .2, w * .92, h * .2, w * .04); c.fill();
    c.fillStyle = '#5b5f6b'; c.beginPath(); c.arc(-w * .18, -h * .1, w * .055, 0, 7); c.arc(w * .18, -h * .1, w * .055, 0, 7); c.fill();
    c.fillStyle = '#0c0c10'; c.beginPath(); c.arc(-w * .18, -h * .1, w * .035, 0, 7); c.arc(w * .18, -h * .1, w * .035, 0, 7); c.fill();
    if (o.flame) {
      const f = o.flame; c.fillStyle = 'rgba(255,170,40,.95)';
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * w * .18 - w * .045, -h * .08); c.lineTo(sx * w * .18, h * (.25 + .25 * f)); c.lineTo(sx * w * .18 + w * .045, -h * .08); c.fill(); }
      c.fillStyle = 'rgba(80,200,255,.9)';
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * w * .18 - w * .025, -h * .08); c.lineTo(sx * w * .18, h * (.12 + .12 * f)); c.lineTo(sx * w * .18 + w * .025, -h * .08); c.fill(); }
    }
    c.restore();
  }

  /* ---------------------------------------------------------------- Cảnh vật */
  /* ---- phối cảnh: điểm ở mặt trước (toạ độ màn hình) lùi vào sâu f lần → co về điểm biến mất (cx, hor) ---- */
  const PJ = (cx, hor, x, y, f) => [cx + (x - cx) * f, hor + (y - hor) * f];
  function quad(c, a, b, d, e2, col) { c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e2[0], e2[1]); c.closePath(); c.fill(); }
  function tri(c, a, b, d, col) { c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath(); c.fill(); }
  const WALLS = ['#f4c95d', '#f08a4b', '#e76f6f', '#6ec6ea', '#b88ae0', '#7fd69b', '#f3ecdc', '#ffb4a2', '#9ad0f5'];
  const ROOFS = ['#c0392b', '#7a4a3a', '#35608c', '#8e3b6e', '#2f7d5b', '#b5651d'];
  function drawBuilding(c, s, x, y, scale, W, hor) {
    const k = scale * W / 2, w = s.w * k, hp = s.hh * k, cx = W / 2, z = CAMD / scale, D = s.w * .85, f = z / (z + D), v = (s.v | 0) % 9;
    const x0 = x - w / 2, x1 = x + w / 2, yb = y, yt = y - hp, wall = WALLS[v], house = s.t === 'house';
    const inner = x < cx ? 1 : -1;                                   /* mặt bên hướng ra đường */
    const xi = inner > 0 ? x1 : x0, bi = PJ(cx, hor, xi, yb, f), ti = PJ(cx, hor, xi, yt, f);
    if (x0 > cx || x1 < cx) quad(c, [xi, yb], [xi, yt], ti, bi, shade(wall, -.28));
    if (house) {
      const rh = hp * .55, ap = PJ(cx, hor, x, yt - rh, 1 / (1 + D * .5 / z)), rc = ROOFS[v % 6];
      if (x0 > cx || x1 < cx) tri(c, [xi, yt], ti, ap, shade(rc, -.32));
    } else if (yt > hor) {                                           /* thấy mái bằng khi mái thấp hơn tầm mắt */
      quad(c, [x0, yt], [x1, yt], PJ(cx, hor, x1, yt, f), PJ(cx, hor, x0, yt, f), shade(wall, .25));
    }
    c.fillStyle = wall; c.fillRect(x0, yt, w, hp);
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x0, yt, w, hp * .06);
    if (house) { const rh = hp * .55, ap = PJ(cx, hor, x, yt - rh, 1 / (1 + D * .5 / z)); tri(c, [x0 - w * .05, yt], [x1 + w * .05, yt], ap, ROOFS[v % 6]); }
    if (w > 36) {
      const cols = Math.max(2, Math.round(w / (house ? 150 * k : 190 * k))), rows = house ? 1 : Math.max(2, Math.round(s.hh / 520)), mw = w / cols, mh = hp / (house ? 1.6 : rows);
      c.fillStyle = '#a9dcf7';
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        if (house && r === 0 && q === (cols >> 1)) continue;
        const wx = x0 + q * mw + mw * .2, wy = yt + r * (hp / rows) + (house ? hp * .18 : (hp / rows) * .2), ww = mw * .6, wh = house ? hp * .3 : (hp / rows) * .55;
        c.fillStyle = '#a9dcf7'; c.fillRect(wx, wy, ww, wh); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(wx, wy, ww * .45, wh * .5);
      }
      if (house) { c.fillStyle = shade(wall, -.45); c.fillRect(x0 + (cols >> 1) * mw + mw * .25, yb - hp * .5, mw * .5, hp * .5); }
    }
  }
  function drawBridge(c, s, x, y, scale, W, hor) {
    const k = scale * W / 2, w = s.w * k, cx = W / 2, z = CAMD / scale, D = 1300, f = z / (z + D);
    const x0 = x - w / 2, x1 = x + w / 2, clear = 1950 * k, th = 330 * k, yB = y - clear, yT = yB - th, pw = w * .085;
    const dk = '#8b96a1', dk2 = '#5f6a75';
    for (const sd of [-1, 1]) {                                      /* hai trụ cầu + mặt bên trong */
      const px0 = sd < 0 ? x0 : x1 - pw, px1 = sd < 0 ? x0 + pw : x1, xin = sd < 0 ? px1 : px0;
      quad(c, [xin, y], [xin, yB], PJ(cx, hor, xin, yB, f), PJ(cx, hor, xin, y, f), dk2);
      c.fillStyle = '#aab4bd'; c.fillRect(px0, yB, px1 - px0, y - yB);
      c.fillStyle = '#e8c547'; c.fillRect(px0, y - 130 * k, px1 - px0, 130 * k);
    }
    quad(c, [x0, yB], [x1, yB], PJ(cx, hor, x1, yB, f), PJ(cx, hor, x0, yB, f), dk2);           /* mặt dưới sàn cầu */
    c.fillStyle = dk; c.fillRect(x0, yT, w, th);
    c.fillStyle = '#c8d0d7'; c.fillRect(x0, yT, w, th * .22);
    c.fillStyle = '#3d4852'; c.fillRect(x0, yB - th * .12, w, th * .12);
    if (w > 220) { c.fillStyle = '#fff'; c.font = '800 ' + Math.max(8, th * .42 | 0) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EDU RACING', x, yT + th * .6); }
    const rh = 170 * k; c.fillStyle = '#d7dde2'; c.fillRect(x0, yT - rh, w, rh * .18); c.fillStyle = '#9aa6b0'; c.fillRect(x0, yT - rh * .82, w, rh * .1);
    const n = Math.max(6, w / (110 * k) | 0); c.fillStyle = '#b3bdc6'; for (let i = 0; i <= n; i++) c.fillRect(x0 + (w - 6 * k) * i / n, yT - rh, 6 * k, rh);
  }
  function drawLamp(c, s, x, y, scale, W) {
    const k = scale * W / 2, ph = 1500 * k, sd = s.side || 1, lw = Math.max(1.2, 46 * k), ax = x - sd * 1050 * k, ay = y - ph - 70 * k;
    c.strokeStyle = '#4b5563'; c.lineWidth = lw; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - ph); c.quadraticCurveTo(x, y - ph - 90 * k, x - sd * 220 * k, y - ph - 80 * k); c.lineTo(ax, ay); c.stroke();
    c.fillStyle = '#f7e27a'; rr(c, ax - 150 * k, ay, 300 * k, 70 * k, 30 * k); c.fill();
    c.fillStyle = 'rgba(255,244,170,.25)'; c.beginPath(); c.arc(ax, ay + 40 * k, 190 * k, 0, 7); c.fill();
  }
  function drawSprite(c, s, x, y, scale, W, clipY, lap, hor) {
    /* x,y = giữa đáy; px = thế giới × scale × W/2 */
    const k = scale * W / 2, w = s.w * k;
    if (w < 2.5) return;
    const t = s.t;
    if ((t === 'arch' || t === 'stand' || t === 'ad') && w > W * 1.7) return;
    c.save();
    if (clipY != null && y > clipY) { c.beginPath(); c.rect(0, 0, W * 3, clipY); c.clip(); }
    if (t === 'house' || t === 'block') { if (w < W * 2.2) drawBuilding(c, s, x, y, scale, W, hor == null ? W * .25 : hor); }
    else if (t === 'bridge') drawBridge(c, s, x, y, scale, W, hor == null ? W * .25 : hor);
    else if (t === 'lamp') drawLamp(c, s, x, y, scale, W);
    else if (t === 'tree') {
      /* cây low-poly: thân nâu + tán nhiều mặt phẳng xanh sáng/tối */
      const th = w * 1.9, tw = w * .14, v = s.v || 0, gr = v > .5 ? '#6cc24a' : '#7ed957';
      c.fillStyle = '#8a5a2b'; c.fillRect(x - tw / 2, y - th * .38, tw, th * .38);
      c.fillStyle = '#6d4520'; c.fillRect(x, y - th * .38, tw / 2, th * .38);
      const cy = y - th * .66, R0 = w * .42, n = 7;
      for (let i = 0; i < n; i++) {
        const a1 = i / n * Math.PI * 2 - .3, a2 = (i + 1) / n * Math.PI * 2 - .3, jit = 1 + ((i * 37 + (v * 10 | 0)) % 5) * .05;
        c.fillStyle = shade(gr, (i % 3 - 1) * .16 - (Math.sin(a1 + .6) < 0 ? 0 : .12));
        c.beginPath(); c.moveTo(x, cy); c.lineTo(x + Math.cos(a1) * R0 * jit, cy + Math.sin(a1) * R0 * 1.05 * jit); c.lineTo(x + Math.cos(a2) * R0 * jit, cy + Math.sin(a2) * R0 * 1.05 * jit); c.closePath(); c.fill();
      }
    } else if (t === 'pine') {
      /* cây thông: thân + 3 tầng tán tam giác, nửa phải tối hơn để có khối */
      const th = w * 2.7, v = s.v || 0, gr = v > .5 ? '#2f6b3a' : '#3a7d44';
      c.fillStyle = '#6d4520'; c.fillRect(x - w * .05, y - th * .16, w * .1, th * .16);
      for (let i = 0; i < 3; i++) {
        const by = y - th * (.1 + i * .24), tw = w * (.5 - i * .1), tp = by - th * .36;
        c.fillStyle = shade(gr, i * .08 - .08); c.beginPath(); c.moveTo(x - tw, by); c.lineTo(x, tp); c.lineTo(x + tw, by); c.closePath(); c.fill();
        c.fillStyle = shade(gr, -.32); c.beginPath(); c.moveTo(x, tp); c.lineTo(x + tw, by); c.lineTo(x, by); c.closePath(); c.fill();
        if (i === 2 && v > .8) { c.fillStyle = '#f1f5f9'; c.beginPath(); c.moveTo(x - tw * .32, tp + (by - tp) * .3); c.lineTo(x, tp); c.lineTo(x + tw * .32, tp + (by - tp) * .3); c.closePath(); c.fill(); }
      }
    } else if (t === 'rock') {
      /* đá tảng nhiều mặt */
      const hh = w * .62, P = [[-.5, 0], [-.44, -.46], [-.2, -.92], [.1, -1], [.38, -.6], [.5, 0]], X = q => x + q[0] * w, Y = q => y + q[1] * hh;
      c.fillStyle = '#8b909a'; c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q), Y(q))); c.closePath(); c.fill();
      c.fillStyle = '#b4b9c2'; c.beginPath(); c.moveTo(X(P[0]), Y(P[0])); c.lineTo(X(P[1]), Y(P[1])); c.lineTo(X(P[2]), Y(P[2])); c.lineTo(x, y - hh * .35); c.closePath(); c.fill();
      c.fillStyle = '#5d626c'; c.beginPath(); c.moveTo(X(P[3]), Y(P[3])); c.lineTo(X(P[4]), Y(P[4])); c.lineTo(X(P[5]), Y(P[5])); c.lineTo(x, y); c.lineTo(x, y - hh * .35); c.closePath(); c.fill();
    } else if (t === 'ad') {
      const ph = w * .3, pw = w, poleH = w * .22, cols = [['#1d4ed8', '#fff'], ['#e8590c', '#fff'], ['#16a34a', '#fff'], ['#c2255c', '#fff'], ['#fcc419', '#1b1b24'], ['#7048e8', '#fff']];
      const cc = cols[(s.v | 0) % cols.length];
      c.fillStyle = '#3b3b46'; c.fillRect(x - pw * .4, y - poleH, w * .04, poleH); c.fillRect(x + pw * .36, y - poleH, w * .04, poleH);
      c.fillStyle = cc[0]; rr(c, x - pw / 2, y - poleH - ph, pw, ph, w * .02); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, w * .012); c.stroke();
      if (w > 34) { c.fillStyle = cc[1]; c.font = '800 ' + Math.max(7, ph * .5 | 0) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.txt, x, y - poleH - ph / 2); }
    } else if (t === 'stand') {
      const hh = w * .26;
      c.fillStyle = '#d9480f'; c.fillRect(x - w / 2, y - hh, w, hh);
      c.fillStyle = '#f08c00'; c.fillRect(x - w / 2, y - hh, w, hh * .12);
      if (w > 60) {
        const n = Math.max(6, w / 9 | 0);
        for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
          const hue = (i * 47 + r * 90 + (s.v | 0) * 13) % 360;
          c.fillStyle = 'hsl(' + hue + ',70%,60%)'; c.beginPath(); c.arc(x - w / 2 + (i + .5) * w / n, y - hh * (.28 + r * .26), Math.max(1.5, w / n * .34), 0, 7); c.fill();
        }
      }
    } else if (t === 'arch') {
      const ah = w * .22;
      c.fillStyle = '#e03131'; c.fillRect(x - w / 2, y - ah * 1.25, w * .035, ah * 1.25); c.fillRect(x + w / 2 - w * .035, y - ah * 1.25, w * .035, ah * 1.25);
      c.fillStyle = '#fff'; c.fillRect(x - w / 2, y - ah * 1.25, w, ah * .32);
      const n = 20; c.fillStyle = '#111'; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) c.fillRect(x - w / 2 + i * w / n, y - ah * 1.25 + j * ah * .16, w / n, ah * .16);
      if (w > 120) { c.fillStyle = '#e03131'; c.font = '800 ' + Math.max(8, ah * .2 | 0) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('START / FINISH', x, y - ah * 1.25 + ah * .55); }
    }
    c.restore();
  }
  function drawObj(c, o, x, y, scale, W, t) {
    const k = scale * W / 2, w = o.w * k;
    if (w < 2) return;
    c.save();
    if (o.t === 'cone') {
      c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(x - w * .5, y); c.lineTo(x - w * .13, y - w * 1.1); c.lineTo(x + w * .13, y - w * 1.1); c.lineTo(x + w * .5, y); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - w * .33, y - w * .45); c.lineTo(x - w * .22, y - w * .78); c.lineTo(x + w * .22, y - w * .78); c.lineTo(x + w * .33, y - w * .45); c.fill();
      c.fillStyle = '#d9480f'; c.fillRect(x - w * .6, y - w * .08, w * 1.2, w * .08);
    } else if (o.t === 'barrel') {
      c.fillStyle = '#1c7ed6'; rr(c, x - w * .45, y - w * 1.15, w * .9, w * 1.15, w * .12); c.fill();
      c.fillStyle = '#e7f5ff'; c.fillRect(x - w * .45, y - w * .8, w * .9, w * .1); c.fillRect(x - w * .45, y - w * .38, w * .9, w * .1);
      c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x, y - w * .6, w * .12, 0, 7); c.fill();
    } else if (o.t === 'barrier') {
      const bh = w * .32;
      c.fillStyle = '#e03131'; rr(c, x - w / 2, y - bh * 1.6, w, bh, w * .03); c.fill();
      c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) if (i % 2 === 0) c.fillRect(x - w / 2 + i * w / 6, y - bh * 1.6, w / 6, bh);
      c.fillStyle = '#495057'; c.fillRect(x - w * .42, y - bh * .6, w * .06, bh * .6); c.fillRect(x + w * .36, y - bh * .6, w * .06, bh * .6);
    } else if (o.t === 'box') {
      const bob = Math.sin(t * 3 + o.id) * w * .12, s = w * .62, yy = y - w * .55 - bob;
      c.shadowColor = '#ffe066'; c.shadowBlur = w * .5;
      const g = c.createLinearGradient(x - s / 2, yy - s, x + s / 2, yy); g.addColorStop(0, '#fff3bf'); g.addColorStop(1, '#fab005');
      c.fillStyle = g; rr(c, x - s / 2, yy - s, s, s, s * .16); c.fill(); c.shadowBlur = 0;
      c.strokeStyle = '#e67700'; c.lineWidth = Math.max(1, s * .06); c.stroke();
      c.fillStyle = '#c92a2a'; c.font = '900 ' + Math.max(8, s * .75 | 0) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, yy - s * .48);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y, w * .38, w * .08, 0, 0, 7); c.fill();
    }
    c.restore();
  }

  /* ---------------------------------------------------------------- Động cơ */
  function create(canvas, opt) {
    opt = opt || {};
    const c = canvas.getContext('2d');
    const T = buildTrack(opt.seed || 12345, opt.laps || 3, opt.terrain, opt.layout);
    const segs = T.segs, N = T.N, LEN = T.len;
    const COLORS = PALS[T.terrain], GRAV = T.terrain === 'hill' ? .25 : .06, RAIL = 1.08;   /* GRAV: lên dốc chậm, xuống dốc nhanh; RAIL: vị trí lan can */
    const S = {
      pos: 0, dist: 0, x: 0, speed: 0, lap: 0, done: false, mode: 'run',   /* run | hit | freeze | finished */
      nitro: 0, hold: 0, t: 0, skid: 0, bump: 0, fx: [], lean: 0, braking: false, flame: 0,
      shake: 0, flash: 0, fc: [255, 60, 50], wob: 0, cool: 0, rail: 0, railT: 0
    };
    const taken = {};
    const H = { l: 0, r: 0, u: 0, d: 0 };
    let sky = null, W = 0, Hh = 0, skyOff = 0, hillOff = 0, cloudOff = 0;
    const cbs = {};
    const emit = (n, a) => cbs[n] && cbs[n](a);

    const segAt = z => segs[((Math.floor(z / SEG) % N) + N) % N];
    function layoutSky() {
      W = canvas.width; Hh = canvas.height;
      sky = document.createElement('canvas'); sky.width = Math.max(2, W * 2); sky.height = Math.round(Hh * .6);
      const s = sky.getContext('2d'), w = sky.width, h = sky.height, R = rng(opt.seed || 7), hz = h;
      const g = s.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#2aa0ea'); g.addColorStop(.6, '#6fc8f5'); g.addColorStop(1, '#cdeefc'); s.fillStyle = g; s.fillRect(0, 0, w, h);
      s.fillStyle = 'rgba(255,255,255,.95)'; s.beginPath(); s.arc(w * .72, h * .28, h * .06, 0, 7); s.fill();
      /* núi xa */
      const mtn = (base, amp, col, snow, seed) => {
        const r = rng(seed); s.fillStyle = col; s.beginPath(); s.moveTo(0, hz);
        let x = 0; const pk = [];
        while (x < w) { const pw = h * (.18 + r() * .28), ph = amp * (.45 + r() * .55); pk.push([x + pw / 2, hz - base - ph, pw]); s.lineTo(x + pw / 2, hz - base - ph); x += pw; s.lineTo(x, hz - base - amp * .1 * r()); }
        s.lineTo(w, hz); s.closePath(); s.fill();
        if (snow) { s.fillStyle = '#fff'; pk.forEach(p => { if (p[1] < hz - base - amp * .75) { s.beginPath(); s.moveTo(p[0], p[1]); s.lineTo(p[0] - p[2] * .13, p[1] + amp * .2); s.lineTo(p[0] - p[2] * .03, p[1] + amp * .15); s.lineTo(p[0] + p[2] * .05, p[1] + amp * .22); s.lineTo(p[0] + p[2] * .14, p[1] + amp * .2); s.closePath(); s.fill(); } }); }
      };
      const HILL = opt.terrain === 'hill';
      if (HILL) { mtn(h * .05, h * .78, '#93a9d4', true, 21); mtn(h * .02, h * .56, '#6f8fc4', true, 11); mtn(h * .0, h * .36, '#56789f', false, 12); }
      else { mtn(h * .02, h * .2, '#9ab5e0', false, 11); mtn(h * .0, h * .11, '#86a7d6', false, 12); }
      /* thành phố (chỉ ở đồng bằng) */
      if (!HILL) { s.fillStyle = '#8fb0d9'; for (let x = 0; x < w; x += h * .045) { const bh = h * (.07 + R() * .16); s.fillRect(x, hz - bh - h * .03, h * .035, bh); } }
      s.fillStyle = HILL ? '#3f7a4a' : '#4fa86a'; s.beginPath(); s.moveTo(0, hz); for (let x = 0; x <= w; x += 20) s.lineTo(x, hz - h * (.05 + .035 * Math.sin(x / (h * .5) + 1) + .02 * Math.sin(x / (h * .17)))); s.lineTo(w, hz); s.fill();
      s.fillStyle = HILL ? '#2b6b3c' : '#2f9e44'; s.beginPath(); s.moveTo(0, hz); for (let x = 0; x <= w; x += 16) s.lineTo(x, hz - h * (.015 + .02 * Math.sin(x / (h * .23) + 3))); s.lineTo(w, hz); s.fill();
      S._clouds = Array.from({ length: 9 }, () => ({ x: R() * w, y: h * (.05 + R() * .35), s: h * (.05 + R() * .07) }));
    }
    layoutSky();

    function poly(x1, y1, x2, y2, x3, y3, x4, y4, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4); c.closePath(); c.fill(); }

    function resetObjs() { for (const k in taken) delete taken[k]; }

    /* ------------- hiệu ứng va chạm (toạ độ hạt: x theo bề rộng màn hình, y theo chiều cao, vận tốc theo giây) ------------- */
    const rnd = (a, b) => a + Math.random() * (b - a);
    function fxAdd(p) { p.max = p.life; if (S.fx.length < 160) S.fx.push(p); }
    function sparks(x, y, n, dir, spread) {
      for (let i = 0; i < n; i++) fxAdd({ k: 'spark', x: x + rnd(-.01, .01), y: y + rnd(-.02, .01), vx: dir * rnd(.05, .5) + rnd(-spread, spread), vy: -rnd(.15, .8), g: 1.7, life: rnd(.25, .55), col: Math.random() < .5 ? '#ffd43b' : '#ffa94d' });
    }
    /* đụng chướng ngại: rung màn hình, loé đỏ, mảnh vỡ, tia lửa, khói, chướng ngại bị hất tung */
    function crash(o, light) {
      const pw = clamp(S.speed / MAXV, .2, 1.25), off = clamp(o.x - S.x, -.6, .6), sd = off >= 0 ? 1 : -1, cx = .5 + off * .16;
      S.shake = Math.max(S.shake, light ? .3 : .7 + .3 * pw); S.wob = 1;
      if (!light) { S.flash = .5; S.fc = [255, 60, 50]; }
      const cols = o.t === 'cone' ? ['#ff7a1a', '#fff', '#d9480f'] : o.t === 'barrel' ? ['#1c7ed6', '#e7f5ff', '#ffd43b'] : ['#e03131', '#fff', '#495057'];
      const nd = light ? 5 : 12 + (pw * 8 | 0);
      for (let i = 0; i < nd; i++) fxAdd({ k: 'deb', x: cx + rnd(-.05, .05), y: rnd(.8, .88), vx: rnd(-.5, .5) + sd * .12, vy: -rnd(.4, 1.2), g: 2.3, rot: rnd(0, 6), vr: rnd(-16, 16), sz: rnd(.012, .03), col: cols[i % 3], life: rnd(.8, 1.4) });
      sparks(cx, .88, light ? 6 : 16, sd, .3);
      for (let i = 0; i < (light ? 3 : 6); i++) fxAdd({ k: 'smoke', x: cx + rnd(-.04, .04), y: .88, vx: rnd(-.08, .08), vy: -rnd(.08, .22), g: 0, sz: .03, grow: .09, life: rnd(.7, 1.2) });
      if (!light) fxAdd({ k: 'obj', t: o.t, id: o.id, w: o.w, x: cx, y: .88, vx: sd * rnd(.1, .35), vy: -rnd(.85, 1.4), g: 2.4, rot: 0, vr: sd * rnd(4, 10), life: 1.3 });
      emit('crash', { p: pw, kind: o.t, light: !!light });
    }
    /* chạm hộp ❓: vòng sáng + sao vàng */
    function boxFx(o) {
      const cx = .5 + clamp(o.x - S.x, -.6, .6) * .16;
      S.flash = .32; S.fc = [255, 224, 102];
      fxAdd({ k: 'ring', x: cx, y: .8, vx: 0, vy: 0, g: 0, life: .55 });
      for (let i = 0; i < 18; i++) { const a = rnd(0, 6.283), v = rnd(.25, .8); fxAdd({ k: 'star', x: cx, y: .8, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v - .1, g: .7, rot: rnd(0, 6), vr: rnd(-8, 8), sz: rnd(.014, .03), life: rnd(.5, .9) }); }
    }


    /* ------------- cập nhật vật lý ------------- */
    function step(dt) {
      dt = Math.min(dt, .05);
      S.t += dt;
      const seg = segAt(S.pos + PZ), sp = S.speed / MAXV;
      const maxV = MAXV * (S.nitro > 0 ? 1.32 : 1);
      if (S.nitro > 0) S.nitro = Math.max(0, S.nitro - dt);
      if (S.mode === 'run') {
        S.railHold = Math.max(0, (S.railHold || 0) - dt); S.railG = Math.max(0, (S.railG || 0) - dt);   /* railHold: nhớ vừa chạm lan can (chống chập chờn chạm/không chạm); railG: thời gian ân hạn sau khi được tự gỡ ra */
        const dx = dt * 2.1 * Math.min(1, .25 + sp);
        if (H.l) S.x -= dx; else if (H.r) S.x += dx;
        S.lean += ((H.r - H.l) - S.lean) * Math.min(1, dt * 8);
        /* lực ly tâm bị chặn trần (≤ 60% lực bẻ lái) và tắt khi đang bẻ lái ra khỏi lan can → luôn thoát được khi bị kẹt */
        const awayRail = S.rail && ((S.x < 0 && H.r) || (S.x > 0 && H.l));
        if (!awayRail && S.railG <= 0) S.x -= dx * clamp(sp * seg.curve * CENT, -.6, .6);
        if (H.u) S.speed += ACC * (S.nitro > 0 ? 2.4 : 1) * dt; else if (H.d) S.speed += BRK * dt; else S.speed += DEC * dt;
        S.speed -= clamp((seg.y2 - seg.y1) / SEG, -.6, .6) * MAXV * GRAV * dt;   /* lên dốc chậm lại, xuống dốc nhanh hơn */
        S.braking = !!H.d && S.speed > 100;
        if ((S.x < -1.02 || S.x > 1.02) && S.speed > OFFLIM) S.speed += OFFDEC * dt;
        /* va lan can: bị giữ lại trên đường, mất tốc độ, bắn tia lửa */
        if (Math.abs(S.x) > RAIL) {
          const sd = S.x < 0 ? -1 : 1, sp1 = S.speed / MAXV, fresh = !(S.railHold > 0);   /* fresh = vừa đập vào lan can (không tính khi chỉ chập chờn sát lan can) */
          S.x = sd * RAIL;
          if (S.railG <= 0) S.speed *= Math.max(0, 1 - .8 * dt - (fresh ? .12 * sp1 : 0));   /* ma sát khi cọ lan can nhẹ hơn trước (0,8/s thay vì 1,5/s) */
          if (fresh && sp1 > .25) { S.shake = Math.max(S.shake, .25 + .35 * sp1); S.wob = Math.max(S.wob, .5); }
          if (H.u && S.speed < MAXV * .22) S.speed = Math.min(MAXV * .22, S.speed + ACC * 2 * dt);   /* đang ga thì không bị ma sát kéo xe về 0 */
          S.rail = 1; S.railHold = .3; S.railT -= dt;
          S.railS = (S.railS || 0) + dt;
          if (S.railS > .6) { S.x = sd * (RAIL - .3); S.railS = 0; S.rail = 0; S.railHold = 0; S.railG = .7; }   /* chống kẹt: cọ lan can quá 0,6 giây thì tự nhích ra, 0,7 giây tới không bị lực ly tâm/ma sát đẩy lại */
          if (sp1 > .1) { if (Math.random() < dt * 40) sparks(.5 + sd * .15, .9, 1 + (sp1 * 2 | 0), -sd, .1); if (S.railT <= 0) { S.railT = .22; emit('scrape', { p: sp1 }); } }
        } else if (S.railHold <= 0) { S.rail = 0; S.railS = 0; }
        S.x = clamp(S.x, -2.2, 2.2);
        S.speed = clamp(S.speed, 0, maxV);
      } else if (S.mode === 'hit' || S.mode === 'freeze') {
        S.speed = Math.max(0, S.speed + BRK * 1.4 * dt); S.lean *= .9; S.braking = true;
        if (S.mode === 'freeze') { S.hold -= dt; if (S.hold <= 0) { S.mode = 'run'; S.hold = 0; emit('resume'); } }
      } else if (S.mode === 'finished') {
        S.speed = Math.max(0, S.speed + DEC * 2 * dt); S.lean *= .9; S.braking = false;
      }
      S.x = clamp(S.x, -2.2, 2.2);
      const old = S.pos, adv = S.speed * dt;
      S.pos += adv; S.dist += adv;
      while (S.pos >= LEN) { S.pos -= LEN; }
      const lapNow = Math.floor(S.dist / LEN);
      if (lapNow > S.lap) { S.lap = lapNow; if (S.lap >= T.laps && !S.done) { S.done = true; S.mode = 'finished'; emit('finish'); } else emit('lap', S.lap); resetObjsForLap(); }
      /* va chạm chướng ngại / hộp */
      if (S.mode === 'run' && !opt.practice) {
        const from = Math.floor((old + PZ) / SEG), to = Math.floor((old + adv + PZ) / SEG);
        for (let i = from; i <= to; i++) {
          const sg = segs[((i % N) + N) % N];
          for (const o of sg.objs) {
            if (taken[o.id] === S.lap) continue;
            if (Math.abs(S.x - o.x) < CARHALF + o.w / ROAD / 2 * 1.05) {
              taken[o.id] = S.lap;
              if (o.k === 'ob') { S.mode = 'hit'; S.bump = 1; crash(o, false); } else boxFx(o);
              emit(o.k === 'ob' ? 'obstacle' : 'box', o);
              if (S.mode === 'hit') break;
            }
          }
          if (S.mode === 'hit') break;
        }
      }
      if (S.mode === 'run' && opt.practice) {              /* khu luyện lái: chạm chướng ngại chỉ bị chậm lại */
        const sg2 = segAt(S.pos + PZ);
        for (const o of sg2.objs) if (o.k === 'ob' && S.cool <= 0 && Math.abs(S.x - o.x) < CARHALF + o.w / ROAD / 2 && S.speed > MAXV * .3) { S.speed *= .35; S.bump = 1; S.cool = .5; crash(o, true); }
      }
      S.bump = Math.max(0, S.bump - dt * 1.5);
      S.shake = Math.max(0, S.shake - dt * 2.2); S.flash = Math.max(0, S.flash - dt * 1.8); S.wob = Math.max(0, S.wob - dt * 1.6); S.cool -= dt;
      for (let i = S.fx.length - 1; i >= 0; i--) {
        const q = S.fx[i]; q.life -= dt; if (q.life <= 0) { S.fx.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; if (q.vr) q.rot += q.vr * dt;
      }
      S.flame = S.nitro > 0 ? 1 : Math.max(0, S.flame - dt * 4);
      skyOff += seg.curve * sp * dt * 70; hillOff += seg.curve * sp * dt * 130; cloudOff += dt * 6;
    }
    function resetObjsForLap() { /* objects re-appear automatically because taken[id] stores the lap */ }

    /* ------------- vẽ ------------- */
    function render(others, tNow) {
      if (canvas.width !== W || canvas.height !== Hh) layoutSky();
      const w = W, h = Hh, hor = h * .5;
      const shaking = S.shake > .01;                          /* rung màn hình khi va chạm (phóng to nhẹ để không lộ mép) */
      if (shaking) { c.save(); const k = 1 + S.shake * .035; c.translate(w / 2 + (Math.random() - .5) * S.shake * w * .035, h / 2 + (Math.random() - .5) * S.shake * h * .035); c.scale(k, k); c.translate(-w / 2, -h / 2); }
      const pos = S.pos, base = segAt(pos), bi = base.i, bp = (pos % SEG) / SEG;
      const ps = segAt(pos + PZ), pp = ((pos + PZ) % SEG) / SEG, py = lerp(ps.y1, ps.y2, pp);
      /* trời */
      const sw = sky.width, sx = ((skyOff % sw) + sw) % sw;
      c.drawImage(sky, 0, 0, sw, sky.height, -sx, 0, sw, hor + 2); c.drawImage(sky, 0, 0, sw, sky.height, sw - sx, 0, sw, hor + 2);
      c.fillStyle = 'rgba(255,255,255,.9)';
      for (const cl of S._clouds) { const cx = (((cl.x + cloudOff * 8 - skyOff * .5) % sw) + sw) % sw, yy = cl.y * (h * .5 / sky.height); for (const o of [0, -sw]) { const X = cx + o; if (X < -cl.s * 4 || X > w + cl.s * 4) continue; c.beginPath(); c.ellipse(X, yy, cl.s * 1.6, cl.s * .55, 0, 0, 7); c.ellipse(X + cl.s, yy - cl.s * .25, cl.s * 1.1, cl.s * .55, 0, 0, 7); c.ellipse(X - cl.s, yy - cl.s * .1, cl.s * 1.0, cl.s * .45, 0, 0, 7); c.fill(); } }
      c.fillStyle = COLORS[0].grass; c.fillRect(0, hor, w, h - hor);

      /* đường */
      let x = 0, dx = -(base.curve * bp), maxy = h, camY = py + CAMH;
      const P = new Array(DRAW);
      for (let n = 0; n < DRAW; n++) {
        const sg = segs[(bi + n) % N], zA = (bi + n) * SEG - pos;      /* camera đặt tại pos, xe ở pos + PZ */
        const cx1 = x - S.x * ROAD, cx2 = x + dx - S.x * ROAD;   /* x dương = bên phải màn hình, khớp với vật lý (phím → đi sang phải) */
        const d1 = zA, d2 = zA + SEG;
        const s1 = CAMD / Math.max(.01, d1), s2 = CAMD / Math.max(.01, d2);
        const y1 = sg.y1 - camY, y2 = sg.y2 - camY;
        const X1 = Math.round(w / 2 + s1 * cx1 * w / 2) , Y1 = Math.round(h / 2 - s1 * y1 * h / 2), W1 = Math.round(s1 * ROAD * w / 2);
        const X2 = Math.round(w / 2 + s2 * cx2 * w / 2), Y2 = Math.round(h / 2 - s2 * y2 * h / 2), W2 = Math.round(s2 * ROAD * w / 2);
        x += dx; dx += sg.curve;
        const rec = { sg, n, X1, Y1, W1, X2, Y2, W2, s1, clip: maxy, vis: false };
        P[n] = rec;
        if (d1 <= CAMD || Y2 >= Y1 || Y2 >= maxy) continue;
        rec.vis = true;
        const col = sg.col === 2 ? START : COLORS[sg.col];
        const r1 = W1 / Math.max(6, 2 * LANES), r2 = W2 / Math.max(6, 2 * LANES);
        c.fillStyle = sg.col === 1 ? COLORS[1].grass : COLORS[0].grass; c.fillRect(0, Y2, w, Y1 - Y2);
        poly(X1 - W1 - r1, Y1, X1 - W1, Y1, X2 - W2, Y2, X2 - W2 - r2, Y2, sg.col === 2 ? '#222' : (sg.col === 0 ? COLORS[0].rumble : '#fafafa'));
        poly(X1 + W1 + r1, Y1, X1 + W1, Y1, X2 + W2, Y2, X2 + W2 + r2, Y2, sg.col === 2 ? '#222' : (sg.col === 0 ? COLORS[0].rumble : '#fafafa'));
        if (sg.col === 2) {
          const k = (sg.i % 2) ? 0 : 1; const nn = 10;
          for (let q = 0; q < nn; q++) { const a1 = X1 - W1 + 2 * W1 * q / nn, b1 = X1 - W1 + 2 * W1 * (q + 1) / nn, a2 = X2 - W2 + 2 * W2 * q / nn, b2 = X2 - W2 + 2 * W2 * (q + 1) / nn; poly(a1, Y1, b1, Y1, b2, Y2, a2, Y2, ((q + k) % 2) ? '#111' : '#fff'); }
        } else {
          poly(X1 - W1, Y1, X1 + W1, Y1, X2 + W2, Y2, X2 - W2, Y2, col.road);
          if (sg.col === 0) {
            const l1 = W1 / Math.max(32, 8 * LANES), l2 = W2 / Math.max(32, 8 * LANES), lw1 = W1 * 2 / LANES, lw2 = W2 * 2 / LANES;
            let lx1 = X1 - W1 + lw1, lx2 = X2 - W2 + lw2;
            for (let l = 1; l < LANES; l++, lx1 += lw1, lx2 += lw2) poly(lx1 - l1 / 2, Y1, lx1 + l1 / 2, Y1, lx2 + l2 / 2, Y2, lx2 - l2 / 2, Y2, COLORS[0].lane);
          }
        }
        maxy = Y1;
      }

      /* xe của bạn khác → gắn vào đoạn đường */
      const buckets = {};
      if (others) for (const o of others) {
        let d = (((o.s - S.dist) % LEN) + LEN) % LEN;
        if (d > LEN / 2) d -= LEN;                           /* xe ở phía sau xe mình */
        const rel = d - PZ;                                  /* so với camera */
        if (rel < SEG * .6 || rel >= (DRAW - 2) * SEG) continue;
        const idx = Math.floor((pos + d + PZ) / SEG) - Math.floor(pos / SEG);
        if (idx < 0 || idx >= DRAW) continue;
        const pc = (((pos + d + PZ) % SEG) + SEG) % SEG / SEG;
        (buckets[idx] = buckets[idx] || []).push({ o, pc });
      }
      /* sprite + vật thể + xe, từ xa về gần */
      for (let n = DRAW - 1; n >= 0; n--) {
        const rec = P[n]; if (!rec) continue;
        const sg = rec.sg, looped = (bi + n) >= N, lapOfSeg = S.lap + (looped ? 1 : 0);
        const clip = rec.clip;
        if (!(rec.s1 > 0) || (bi + n) * SEG - pos <= CAMD) continue;
        const wk = rec.W1 / ROAD;                            /* px mỗi 1 đơn vị x */
        /* lan can hai bên đường (mặt tôn sóng + trụ), vẽ từ xa về gần */
        {
          const d2 = (bi + n + 1) * SEG - pos, s2 = CAMD / Math.max(.01, d2), vp1 = rec.s1 * h / 2, vp2 = s2 * h / 2, r1 = rec.W1 / 6 * 1.2, r2 = rec.W2 / 6 * 1.2;
          if (rec.Y1 > rec.Y2 - 2 && vp1 > .05) {
            c.save(); if (rec.Y1 > clip) { c.beginPath(); c.rect(0, 0, w, clip); c.clip(); }
            const lt = sg.i % 2 ? '#e6edf2' : '#d0dae2';
            for (const sd of [-1, 1]) {
              const xa = rec.X1 + sd * (rec.W1 + r1), xb = rec.X2 + sd * (rec.W2 + r2), g1 = rec.Y1, g2 = rec.Y2;
              quad(c, [xa, g1 - 70 * vp1], [xa, g1 - 150 * vp1], [xb, g2 - 150 * vp2], [xb, g2 - 70 * vp2], lt);
              quad(c, [xa, g1 - 150 * vp1], [xa, g1 - 170 * vp1], [xb, g2 - 170 * vp2], [xb, g2 - 150 * vp2], '#9fb0bd');
              quad(c, [xa, g1 - 70 * vp1], [xa, g1 - 85 * vp1], [xb, g2 - 85 * vp2], [xb, g2 - 70 * vp2], '#8393a0');
              if (sg.i % 2 === 0) { const pw2 = Math.max(1, 14 * vp1); c.fillStyle = '#6c7a86'; c.fillRect(xa - pw2 / 2, g1 - 150 * vp1, pw2, 150 * vp1); }
            }
            c.restore();
          }
        }
        for (const sp of sg.spr) drawSprite(c, sp, rec.X1 + sp.x * rec.W1, rec.Y1, rec.s1, w, clip, lapOfSeg, hor);
        for (const ob of sg.objs) { if (taken[ob.id] === lapOfSeg && !opt.practice) continue; if (opt.practice && ob.k === 'box') continue; c.save(); if (rec.Y1 > clip) { c.beginPath(); c.rect(0, 0, w, clip); c.clip(); } drawObj(c, ob, rec.X1 + ob.x * rec.W1, rec.Y1, rec.s1, w, tNow || S.t); c.restore(); }
        const bk = buckets[n];
        if (bk) for (const b of bk) {
          const o = b.o, ccx = lerp(rec.X1, rec.X2, b.pc) + o.x * lerp(rec.W1, rec.W2, b.pc), cby = lerp(rec.Y1, rec.Y2, b.pc), cs = lerp(rec.s1, CAMD / Math.max(.01, ((bi + n + 1) * SEG - pos)), b.pc);
          const cw = cs * ROAD * CARHALF * 2 * w / 2 * .75;
          if (cw < 5) continue;
          c.save(); if (cby > clip) { c.beginPath(); c.rect(0, 0, w, clip); c.clip(); }
          drawCar(c, ccx, cby, cw, { color: o.color, num: o.num, brake: o.brake });
          if (o.name && cw > 18) carTag(c, ccx, cby, cw, o.name, o.img, o.tcol, false);
          c.restore();
        }
      }
      /* sương mù ở chân trời */
      const hz = c.createLinearGradient(0, hor - 2, 0, hor + h * .05); hz.addColorStop(0, 'rgba(216,243,255,.55)'); hz.addColorStop(1, 'rgba(216,243,255,0)');
      c.fillStyle = hz; c.fillRect(0, hor - 2, w, h * .05);
      /* xe của mình */
      /* khói */
      if (S.mode === 'hit' || S.mode === 'freeze' || S.x < -1.02 || S.x > 1.02 || (S.lean && Math.abs(S.lean) > .6 && S.speed > MAXV * .5)) {
        const cw = w * .30, k = (S.t * 5) % 1;
        for (let i = 0; i < 6; i++) { const q = (k + i / 6) % 1; c.fillStyle = 'rgba(235,235,235,' + (.38 * (1 - q)) + ')'; c.beginPath(); c.arc(w / 2 + (i - 2.5) * cw * .16 + Math.sin(i * 3.1) * cw * .1, h * .93 - q * h * .08, cw * (.06 + q * .1), 0, 7); c.fill(); }
      }
      const cw = w * .30, bounce = (S.speed > 50 ? (Math.random() - .5) * 2 * (S.speed / MAXV) * h * .0035 : 0) + (S.x < -1 || S.x > 1 ? (Math.random() - .5) * h * .006 : 0) - S.bump * h * .02;
      if (S.mode !== 'freeze' || ((tNow * 10) | 0) % 2) {
        if (opt.hide !== true) {
          drawCar(c, w / 2, h * .955 + bounce, cw, { color: opt.color || '#2563eb', num: opt.num, lean: S.lean + (S.wob > 0 ? Math.sin(S.t * 38) * S.wob * 5 : 0), brake: S.braking || S.mode === 'hit', flame: S.flame });
          if (opt.name) carTag(c, w / 2, h * .955 + bounce, cw, opt.name, opt.img, '#fde047', true);
        }
      }
      /* vệt tốc độ khi nitro */
      if (S.nitro > 0) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r1 = Math.min(w, h) * (.38 + Math.random() * .15), r2 = r1 + h * (.08 + Math.random() * .1); c.moveTo(w / 2 + Math.cos(a) * r1 * 1.4, h * .45 + Math.sin(a) * r1 * .8); c.lineTo(w / 2 + Math.cos(a) * r2 * 1.4, h * .45 + Math.sin(a) * r2 * .8); } c.stroke(); }
      if (shaking) c.restore();
    }

    /* vẽ hạt hiệu ứng + loé màu viền màn hình (không rung theo camera) */
    function drawFx(w, h) {
      for (const q of S.fx) {
        const a = clamp(q.life / q.max, 0, 1), X = q.x * w, Y = q.y * h;
        c.save();
        if (q.k === 'spark') {
          c.globalAlpha = a; c.strokeStyle = q.col; c.lineWidth = Math.max(1.5, h * .005); c.lineCap = 'round';
          c.beginPath(); c.moveTo(X, Y); c.lineTo(X - q.vx * .05 * w, Y - q.vy * .05 * h); c.stroke();
        } else if (q.k === 'deb') {
          c.globalAlpha = Math.min(1, a * 1.6); c.translate(X, Y); c.rotate(q.rot); c.fillStyle = q.col; const z = q.sz * h; c.fillRect(-z / 2, -z / 2, z, z * .7);
        } else if (q.k === 'smoke') {
          c.globalAlpha = .38 * a; c.fillStyle = '#d9dde2'; c.beginPath(); c.arc(X, Y, (q.sz + q.grow * (1 - a)) * h, 0, 7); c.fill();
        } else if (q.k === 'star') {
          c.globalAlpha = Math.min(1, a * 1.5); c.translate(X, Y); c.rotate(q.rot); c.fillStyle = '#ffe066'; const z = q.sz * h;
          c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? z * .4 : z; c.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } c.closePath(); c.fill();
        } else if (q.k === 'ring') {
          c.globalAlpha = a; c.strokeStyle = '#ffe066'; c.lineWidth = Math.max(2, h * .012 * a); c.beginPath(); c.arc(X, Y, (1 - a) * h * .32 + h * .02, 0, 7); c.stroke();
        } else if (q.k === 'obj') {                           /* chướng ngại bị hất tung, xoay tròn */
          c.globalAlpha = Math.min(1, a * 2); c.translate(X, Y); c.rotate(q.rot);
          const pxw = w * .15; drawObj(c, { t: q.t, id: q.id, w: q.w }, 0, pxw * .55, pxw * 2 / (q.w * w), w, S.t);
        }
        c.restore();
      }
      if (S.flash > .01) {
        const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75), f = S.fc;
        g.addColorStop(0, 'rgba(' + f[0] + ',' + f[1] + ',' + f[2] + ',0)'); g.addColorStop(1, 'rgba(' + f[0] + ',' + f[1] + ',' + f[2] + ',' + Math.min(.7, S.flash * 1.2) + ')');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      }
    }
    function renderAll(others, tNow) { render(others, tNow); drawFx(W, Hh); }

    return {
      S, T, H, step, render: renderAll, resize: layoutSky,
      on(n, f) { cbs[n] = f; },
      input(k, v) { H[k] = v ? 1 : 0; },
      freeze(sec) { S.mode = 'freeze'; S.hold = sec; },
      resume(o) { o = o || {}; if (S.mode === 'finished') return; S.mode = o.hold > 0 ? 'freeze' : 'run'; S.hold = o.hold || 0; if (o.boost) { S.nitro = Math.max(S.nitro, o.boost); S.speed = Math.max(S.speed, MAXV * .45); } if (!o.hold) S.speed = Math.max(S.speed, MAXV * .15); S.x = clamp(S.x, -.95, .95); },
      /* tông đuôi xe phía trước: dừng xe, rung màn hình, loé đỏ, tia lửa + mảnh vỡ (giống đụng chướng ngại nhưng không có vật bị hất tung) */
      carHit(o) { if (S.mode !== 'run') return false; S.mode = 'hit'; S.bump = 1; crash({ x: o.x, t: 'car', id: 0, w: 0 }, true); S.shake = Math.max(S.shake, .85); S.flash = .5; S.fc = [255, 60, 50]; sparks(.5 + clamp(o.x - S.x, -.6, .6) * .16, .86, 14, 1, .35); return true; },
      reset() { S.pos = 0; S.dist = 0; S.x = 0; S.speed = 0; S.lap = 0; S.done = false; S.mode = 'run'; S.nitro = 0; S.hold = 0; S.lean = 0; resetObjs(); },
      progress() { return S.dist / (LEN * T.laps); },
      kmh() { return Math.round(S.speed / MAXV * 200); },
      MAXV, LEN, PZ
    };
  }

  G.DXE = { create, buildTrack, LAYOUT_NAMES, drawCar, shade, rng, MAXV, SEG, LEN_PER: null };
})(window);
