/* ==========================================================================
   dx-common.js – phần dùng chung của game ĐUA XE 3D (trang học sinh + trang admin)
   Dùng lại race.js của game Chạy đua (Firebase REST, avatar, âm thanh, đếm ngược) – chỉ khác vùng dữ liệu "dx/".
   Cấu trúc dữ liệu (dx/):
     sessions/<code>  cấu hình + trạng thái (status waiting|running|ended, startedAt, seed, laps, raceSec, finalSec, fq, teams…)
     quiz/<code>      bộ câu hỏi (chuỗi JSON, cùng định dạng game Chạy đua)
     roster/<code>/<id>   {name, av, team, joined}  – tĩnh, ghi 1 lần khi vào phòng
     live/<code>/<id>     chuỗi nén "dist,x,speed,điểm,vòng,mốcVề đích,cờ" – ghi ~1 lần/giây
     players/<code>/<id>  thống kê: sc (điểm đua), fs (điểm thử thách cuối), ok, bad, wq, qn, fin, fq, fqn
     logs/<code>/<id>     nhật ký trả lời [{i,o,r,f}] để lập danh sách câu hỏi sai nhiều
   ========================================================================== */
const DXG = p => 'dx/' + p;
const DX = {
  TEAMS: [
    { n: 'Đội Đỏ', c: '#ef4444', e: '🟥' }, { n: 'Đội Xanh', c: '#2563eb', e: '🟦' }, { n: 'Đội Vàng', c: '#eab308', e: '🟨' },
    { n: 'Đội Lục', c: '#16a34a', e: '🟩' }, { n: 'Đội Tím', c: '#9333ea', e: '🟪' }, { n: 'Đội Cam', c: '#f97316', e: '🟧' }
  ],
  CARCOL: ['#2563eb', '#ef4444', '#16a34a', '#eab308', '#9333ea', '#f97316', '#0891b2', '#db2777', '#475569', '#84cc16'],
  /* ---- luật tính điểm (hiển thị trong HUONG-DAN.md) ---- */
  PT_OK: 100,            /* trả lời đúng ngay lần đầu */
  PT_STREAK: 20,         /* thưởng chuỗi: +20 mỗi câu liên tiếp, tối đa 5 câu (+100) */
  BOX_MUL: 1.5,          /* hộp ❓ nhân 1.5 */
  PT_LAP: 100,           /* mỗi vòng hoàn thành */
  PT_FINAL: 150,         /* mỗi câu đúng ở thử thách cuối */
  FIN_BONUS: [300, 200, 150, 100],   /* thưởng về đích hạng 1,2,3,4; còn lại FIN_REST */
  FIN_REST: 50,
  CD: 5000,              /* khớp CD_LEAD của race.js: giây GO = startedAt + 5s */
  teamOf(p) { return p && p.team != null && p.team !== '' ? +p.team : -1; },
  carColor(p, nTeams, idx) {
    const t = DX.teamOf(p);
    if (nTeams > 0 && t >= 0) return DX.TEAMS[t % DX.TEAMS.length].c;
    return DX.CARCOL[(idx | 0) % DX.CARCOL.length];
  },
  hash(s) { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); },
  /* chuỗi trạng thái xe: dist,x*100,speed,điểm,vòng,mốc về đích (ms theo giờ máy chủ, 0=chưa),cờ(1=đang dừng/hỏi,2=thử thách cuối) */
  pack(o) { return [o.s | 0, Math.round(o.x * 100), o.v | 0, o.sc | 0, o.lap | 0, o.fin | 0, o.fl | 0].join(','); },
  unpack(str) {
    const a = String(str || '').split(',').map(Number);
    if (a.length < 7 || a.some(isNaN)) return null;
    return { s: a[0], x: a[1] / 100, v: a[2], sc: a[3], lap: a[4], fin: a[5], fl: a[6] };
  },
  /* thưởng về đích theo thứ tự về đích (mốc fin tăng dần) */
  finBonus(P) {
    const ids = Object.keys(P).filter(k => P[k] && P[k].fin > 0).sort((a, b) => P[a].fin - P[b].fin), m = {};
    ids.forEach((id, i) => { m[id] = i < DX.FIN_BONUS.length ? DX.FIN_BONUS[i] : DX.FIN_REST; });
    return m;
  },
  /* tổng điểm cá nhân = điểm đua + thưởng về đích + điểm thử thách cuối */
  totals(P) {
    const fb_ = DX.finBonus(P), T = {};
    Object.keys(P).forEach(id => { const p = P[id]; if (p && p.name) T[id] = (p.sc | 0) + (fb_[id] | 0) + (p.fs | 0); });
    return T;
  },
  /* xếp hạng cá nhân: tổng điểm, rồi mốc về đích, rồi tên */
  rank(P) {
    const T = DX.totals(P);
    return Object.keys(T).map(id => Object.assign({ id, total: T[id] }, P[id])).sort((a, b) =>
      b.total - a.total || ((a.fin > 0 ? a.fin : 9e15) - (b.fin > 0 ? b.fin : 9e15)) || String(a.name).localeCompare(String(b.name)));
  },
  /* điểm đội = điểm trung bình các thành viên (công bằng khi các đội lệch sĩ số) */
  teams(P, nTeams) {
    const T = DX.totals(P), r = Array.from({ length: nTeams }, (_, i) => ({ t: i, n: 0, sum: 0, fin: 0, ok: 0, tot: 0 }));
    Object.keys(T).forEach(id => {
      const t = DX.teamOf(P[id]); if (t < 0 || !r[t]) return; const x = r[t];
      x.n++; x.sum += T[id]; if (P[id].fin > 0) x.fin++; x.ok += P[id].ok | 0; x.tot += (P[id].ok | 0) + (P[id].wq | 0);
    });
    r.forEach(x => { x.avg = x.n ? Math.round(x.sum / x.n) : 0; x.acc = x.tot ? Math.round(x.ok * 100 / x.tot) : 0; });
    return r.filter(x => x.n).sort((a, b) => b.avg - a.avg || b.sum - a.sum);
  },
  /* tổng điểm LIVE của từng xe (cùng công thức với totals): điểm đua + thưởng về đích + thử thách cuối */
  liveTotals(LV) {
    const fb_ = DX.finBonus(LV), T = {};
    Object.keys(LV).forEach(id => { const v = LV[id]; if (v) T[id] = (v.sc | 0) + (fb_[id] | 0) + (v.fs | 0); });
    return T;
  },
  /* xếp hạng khi đang đua — CÙNG QUY TẮC với bảng kết quả (rank): tổng điểm, rồi mốc về đích, rồi tên;
     (nếu chưa có tên thì xét quãng đường) → bảng trực tiếp, hạng trên màn hình học sinh và bảng kết quả luôn đồng nhất */
  liveRank(LV) {
    const T = DX.liveTotals(LV);
    return Object.keys(T).sort((a, b) => {
      const A = LV[a], B = LV[b];
      return T[b] - T[a] || ((A.fin > 0 ? A.fin : 9e15) - (B.fin > 0 ? B.fin : 9e15)) || ((B.s | 0) - (A.s | 0)) ||
        String(A.name || a).localeCompare(String(B.name || b));
    });
  },
  mmss(sec) { sec = Math.max(0, Math.ceil(sec)); return String(sec / 60 | 0).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); },
  /* mốc thời gian của phiên (ms, giờ máy chủ) */
  times(S) {
    const go = (+S.startedAt || 0) + DX.CD, race = (+S.raceSec || 420) * 1000, fin = (+S.finalSec || 120) * 1000;
    return { go, raceEnd: go + race, finalEnd: go + race + fin };
  }
};
