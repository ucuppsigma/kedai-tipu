'use strict';
// UNO: mode Classic, Flip, No Mercy, dan Mix. Server memegang semua kartu; klien hanya melihat tangannya sendiri.
// Tumpukan kartu tak terbatas ("reserve"): kartu dibuat acak sesuai peluang tiap jenis kartu saat ada yang mengambil.
const crypto = require('crypto');

const LIGHT = ['R', 'B', 'Y', 'G'];
const DARK = ['T', 'O', 'P', 'K'];
const DRAW = { D1: 1, D2: 2, D4: 4, D5: 5, D6: 6, D8: 8, D10: 10, W2: 2, W4: 4, WR4: 4, W6: 6, W10: 10, W20: 20, W50: 50 };
const drawVal = (v) => DRAW[v] || 0;
const TERMINAL = new Set(['F', 'DA', 'SE']); // hanya boleh jadi kartu terakhir dalam tumpukan

const DEFAULTS = { maxPlayers: 10, mode: 'classic', mix: ['classic', 'flip', 'nomercy'], hand: 7, stack: 1, stackAny: 0, multi: 1, sevenZero: 0, mercy: 1, draw: 'auto', turnTime: 30, unoBtn: 1, unoWin: 4, lastChance: 1 };
const MODES = ['classic', 'flip', 'nomercy', 'mix', 'illegal'];
// mode Ilegal: dasarnya No Mercy + kartu-kartu ekstra
const KEEPCOL = new Set(['IM', 'BM', 'CH', 'AL', 'BW']); // kartu khusus yang tidak mengubah warna meja
const SINGLE = new Set(['RO', 'WC', 'IM', 'BM', 'CH', 'AL', 'ES', 'RB', 'GX', 'BN', 'BW']);
// BAN CARD: angka/simbol yang boleh dilarang (BN = Color Ban), BW = Wild Color Ban melarang satu warna
const BANVALS = [...'0123456789'.split(''), 'S', 'R', 'D2', 'D4', 'D8', 'DA', 'SE', 'SR']; // kartu Wild tidak bisa dilarang // harus dimainkan sendirian
const PEND_OK = new Set(['ES', 'RB', 'GX', 'IM']); // boleh dimainkan saat ada denda berjalan
const WHEEL = [[2, 5], [4, 5], [6, 4], [8, 3], [10, 3], [20, 2], [50, 1]]; // isi roda +All: [jumlah, bobot]
const DIGITS = '0123456789'.split('');

// tabel peluang: [nilai, bobot] per warna, dan kartu wild [nilai, bobot]
const T = {
  classic: { col: [['0', 1], ...DIGITS.slice(1).map((d) => [d, 2]), ['S', 2], ['R', 2], ['D2', 2]], wild: [['W', 4], ['W4', 4]], pal: LIGHT },
  flipL: { col: [['0', 1], ...DIGITS.slice(1).map((d) => [d, 2]), ['S', 2], ['R', 2], ['D2', 2], ['D1', 2], ['F', 2]], wild: [['W', 4], ['W4', 3], ['W2', 3]], pal: LIGHT },
  flipD: { col: [['0', 1], ...DIGITS.slice(1).map((d) => [d, 2]), ['S', 2], ['SE', 2], ['R', 2], ['D5', 2]], wild: [['W', 4], ['WC', 4]], pal: DARK },
  nm: { col: [...DIGITS.map((d) => [d, 2]), ['S', 2], ['R', 2], ['D2', 2], ['D4', 2], ['DA', 2], ['SE', 2]], wild: [['WR4', 4], ['W6', 4], ['W10', 2], ['RO', 4]], pal: LIGHT },
};
T.il = { col: [...T.nm.col, ['D8', 1], ['SR', 3], ['BN', 0.5]], wild: [...T.nm.wild, ['ES', 4], ['RB', 3], ['GX', 3], ['IM', 3], ['BM', 3], ['CH', 3], ['AL', 3], ['W20', 2], ['W50', 1], ['BW', 0.5]], pal: LIGHT };
for (const t of Object.values(T)) {
  t.pool = [];
  for (const c of t.pal) for (const [v, w] of t.col) t.pool.push({ c, v, w });
  for (const [v, w] of t.wild) t.pool.push({ c: 'W', v, w });
  t.total = t.pool.reduce((a, f) => a + f.w, 0);
}
function sample(t, filter) {
  const pool = filter ? t.pool.filter(filter) : t.pool;
  const total = filter ? pool.reduce((a, f) => a + f.w, 0) : t.total;
  let x = (crypto.randomInt(1e9) / 1e9) * total;
  for (const f of pool) { x -= f.w; if (x < 0) return { c: f.c, v: f.v }; }
  return { c: pool[0].c, v: pool[0].v };
}

module.exports = function init({ io, clamp, setTimer, clearTimer, byId, sync }) {
  const fx = (r, type, data = {}) => io.to(r.code).emit('fx', { type: `un.${type}`, ...data });
  const err = (p, m) => p && p.socketId && io.to(p.socketId).emit('uerr', m);
  const say = (r, t) => { r.u.log.push(t); if (r.u.log.length > 10) r.u.log.shift(); };

  // ---------- pengaturan turunan ----------
  function cfg(r) {
    const s = r.settings;
    const sets = new Set(s.mode === 'mix' ? s.mix : [s.mode]);
    const flip = sets.has('flip');
    const classic = sets.has('classic') && !flip; // classic sudah termasuk di sisi terang Flip
    const il = s.mode === 'illegal';
    const nm = sets.has('nomercy') || il;
    const pureNm = s.mode === 'nomercy' || il;
    return {
      flip, classic, nm, pureNm, il,
      stack: pureNm ? true : !!s.stack,
      stackAny: pureNm ? true : !!s.stackAny, // No Mercy / Ilegal: semua kartu + bisa ditumpuk bebas
      multi: !!s.multi,
      sevenZero: !!s.sevenZero,
      lc: il && !!s.lastChance,
      mercy: nm && !!s.mercy && !(il && s.lastChance), // Last Chance menggantikan Mercy Rule

      unoBtn: !!s.unoBtn,
      drawUntil: s.draw === 'until' || (s.draw === 'auto' && nm),
    };
  }
  const pal = (U) => (U.side === 'l' ? LIGHT : DARK);

  // ---------- kartu ----------
  function digitCard(r) { // kartu angka berwarna untuk meja (terbatas agar tidak macet bila semua warna kena BAN)
    let top = makeCardRaw(r);
    for (let i = 0; i < 300 && !(DIGITS.includes(top.l.v) && top.l.c !== 'W'); i++) top = makeCardRaw(r);
    return top;
  }
  function makeCard(r) {
    let c = makeCardRaw(r);
    for (let i = 0; i < 80 && banAny(r, c.l); i++) c = makeCardRaw(r);
    return c;
  }
  function makeCardRaw(r) {
    const U = r.u; const c = cfg(r);
    const kinds = [];
    if (c.il) { const f = sample(T.il); return { id: U.nid++, l: f, d: { ...f }, nm: true }; }
    if (c.flip) kinds.push('flip'); else if (c.classic) kinds.push('classic');
    if (c.nm) kinds.push('nm');
    const k = kinds[crypto.randomInt(kinds.length)];
    const id = U.nid++;
    if (k === 'classic') { const f = sample(T.classic); return { id, l: f, d: { ...f } }; }
    if (k === 'nm') { const f = sample(T.nm); return { id, l: f, d: { ...f }, nm: true }; }
    const l = sample(T.flipL);
    const d = l.v === 'F' ? { c: DARK[crypto.randomInt(4)], v: 'F' } : sample(T.flipD, (f) => f.v !== 'F');
    return { id, l, d };
  }
  const swapRule = (r, card) => !!(card.nm || cfg(r).sevenZero);

  // ---------- aturan kartu ----------
  const topFace = (U) => U.top[U.side];
  function firstOK(r, f) {
    const U = r.u; const c = cfg(r);
    if (c.il && f.v === 'IM') return true;
    if (U.pending > 0 && c.stack) return (c.il && PEND_OK.has(f.v)) || (drawVal(f.v) > 0 && (c.stackAny || drawVal(f.v) >= U.plast));
    if (f.c === 'W') return true;
    return f.c === U.color || f.v === topFace(U).v;
  }
  // BAN: kartu dilarang untuk semua pemain (kecuali yang kebal lewat Imun saat kartu BAN keluar, dan pemain Last Chance)
  function banHit(r, pid, f) {
    const U = r.u; if (!U.bans || !U.bans.length || lcOn(r, pid)) return false;
    return U.bans.some((b) => !b.ex.includes(pid) && (b.kind === 'val' ? f.c !== 'W' && f.c === b.cc && f.v === b.v : f.c === b.c));
  }
  // kartu yang dilarang oleh BAN mana pun (dipakai agar kartu terlarang tidak muncul lagi dari deck/Bomb)
  const banAny = (r, f) => !!(r.u.bans && r.u.bans.some((b) => (b.kind === 'val' ? f.c !== 'W' && f.c === b.cc && f.v === b.v : f.c === b.c)));
  // warna yang boleh dipilih pemain (warna yang kena BAN disembunyikan)
  const colorsFor = (r, pid) => { const all = pal(r.u); const ok = all.filter((c) => !banHit(r, pid, { c, v: '' })); return ok.length ? ok : all; };
  const rndColor = (r, pid) => { const o = colorsFor(r, pid); return o[crypto.randomInt(o.length)]; };
  const banBlocked = (r, pid, f, handLen) => handLen > 1 && banHit(r, pid, f); // kartu terakhir di tangan dikecualikan
  const canPlay = (r, pid, f) => firstOK(r, f) && !banBlocked(r, pid, f, r.u.hands[pid].length);
  function chainOK(r, prev, f) {
    const U = r.u;
    if (TERMINAL.has(prev.v)) return false;
    const bothDraw = cfg(r).stack && drawVal(prev.v) > 0 && drawVal(f.v) > 0; // semua jenis + (termasuk Wild +) boleh dikombinasikan
    if (prev.c === 'W' && !bothDraw) return false;
    if (U.pending > 0 && cfg(r).stack) return drawVal(f.v) > 0 && (cfg(r).stackAny || drawVal(f.v) >= drawVal(prev.v));
    if (bothDraw) return cfg(r).stackAny || drawVal(f.v) >= drawVal(prev.v);
    return f.v === prev.v;
  }

  // ---------- pemain & giliran ----------
  const inGame = (r, p) => !!p && !p.gone && !r.u.elim[p.id] && !(r.u.finishing && r.u.finishing.pid === p.id);
  const alive = (r) => r.players.filter((p) => inGame(r, p));
  const idxOf = (r, id) => r.players.findIndex((p) => p.id === id);
  function step(r, idx, n) {
    const L = r.players.length; let i = idx;
    for (let k = 0; k < n; k++) { let g = 0; do { i = (i + r.u.dir + L) % L; g++; } while (!inGame(r, r.players[i]) && g <= L); }
    return i;
  }

  function awaitView(U) {
    const a = U.await; if (!a) return null;
    return { type: a.type, pid: a.pid, stage: a.stage || null, by: a.by || null, target: a.target || null, opts: a.stage === 'guess' ? a.opts : null, kind: a.kind || null, n: a.n || null, cc: a.cc || null, vals: a.type === 'ban' && a.kind === 'val' ? BANVALS.filter((v) => !(U.bans || []).some((b) => b.kind === 'val' && b.v === v && b.cc === a.cc)) : null, cols: a.type === 'ban' && a.kind === 'col' ? LIGHT.filter((c) => !(U.bans || []).some((b) => b.kind === 'col' && b.c === c)) : null };
  }
  function view(r, me) {
    const base = {
      game: 'uno', code: r.code, phase: r.phase, you: me.id, hostId: r.hostId, settings: r.settings, wins: r.uwins || {},
      msLeft: r.deadline ? Math.max(0, r.deadline - Date.now()) : 0,
      players: r.players.map((p) => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, gone: !!p.gone, n: r.u ? (r.u.hands[p.id] || []).length : 0, elim: !!(r.u && r.u.elim[p.id] && !(r.u.place && r.u.place[p.id])), place: (r.u && r.u.place && r.u.place[p.id]) || 0 })),
    };
    const U = r.u;
    if (!U || r.phase === 'lobby') return base;
    const c = cfg(r); const mine = U.hands[me.id] || [];
    const myTurn = r.phase === 'play' && U.turnId === me.id && !U.await;
    base.u = {
      side: U.side, dir: U.dir, turnId: U.turnId, color: U.color, top: topFace(U), topNm: !!U.top.nm,
      pile: U.pile.slice(-6).map((x) => ({ id: x.id, f: x[U.side], nm: !!x.nm })),
      pending: U.pending > 0 && c.stack ? { n: U.pending, last: U.plast } : null,
      await: awaitView(U), shield: c.il ? Object.keys(U.shield || {}) : [], lc: Object.entries(U.lc || {}).map(([id, e]) => ({ pid: id, left: e.left, done: e.done, need: e.need, caps: U.lcTurn && U.lcTurn.pid === id ? U.lcTurn.caps : null })), drawnId: U.turnId === me.id ? U.drawnId : null,
      okCols: c.il && U.bans && U.bans.length ? colorsFor(r, me.id) : null,
      bans: c.il ? (U.bans || []).map((b) => ({ k: b.kind, v: b.v || null, c: b.c || null, cc: b.cc || 'R', by: b.by, ex: b.ex })) : [],
      hand: mine.map((x) => ({ id: x.id, f: x[U.side], nm: !!x.nm, bn: c.il && banHit(r, me.id, x[U.side]), ok: myTurn && (!U.drawnId || U.drawnId === x.id) && firstOK(r, x[U.side]) && !banBlocked(r, me.id, x[U.side], mine.length) && !(c.il && x[U.side].v === 'IM' && U.pending > 0 && c.stack && mine.length === 1), sw: x[U.side].v === '7' && swapRule(r, x) })),
      uno: U.uno && !U.uno.safe && U.hands[U.uno.pid] && U.hands[U.uno.pid].length === 1 ? { pid: U.uno.pid, ms: Math.max(0, U.uno.until - Date.now()), total: U.uno.total } : null,
      fin: U.finishing ? { pid: U.finishing.pid, ms: Math.max(0, U.finishing.until - Date.now()), total: U.finishing.total } : null,
      log: U.log.slice(-6), winnerId: U.winnerId, rank: r.phase === 'over' ? U.rank : null,
      cfg: { il: c.il, lc: c.lc, flip: c.flip, nm: c.nm, stack: c.stack, stackAny: c.stackAny, multi: c.multi, sevenZero: c.sevenZero, mercy: c.mercy, drawUntil: c.drawUntil },
      spec: r.phase === 'play' && (U.place && U.place[me.id] || U.elim[me.id]) ? Object.fromEntries(r.players.filter((p) => p.id !== me.id && !p.gone && !(U.elim[p.id])).map((p) => [p.id, (U.hands[p.id] || []).map((x) => ({ id: x.id, f: x[U.side], nm: !!x.nm }))])) : null,
      reveal: r.phase === 'over' ? Object.fromEntries(Object.entries(U.hands).map(([id, h]) => [id, h.map((x) => ({ f: x[U.side], nm: !!x.nm }))])) : null,
    };
    return base;
  }

  function settings(r, d) {
    const s = r.settings;
    if (MODES.includes(d.mode)) s.mode = d.mode;
    if (Array.isArray(d.mix)) { const m = ['classic', 'flip', 'nomercy'].filter((x) => d.mix.includes(x)); if (m.length) s.mix = m; }
    s.maxPlayers = clamp(d.maxPlayers, Math.max(2, r.players.length), 10, s.maxPlayers);
    s.hand = clamp(d.hand, 3, 12, s.hand);
    for (const k of ['stack', 'stackAny', 'multi', 'sevenZero', 'mercy', 'unoBtn', 'lastChance']) if (d[k] !== undefined) s[k] = d[k] === true || d[k] === 1 || d[k] === '1' ? 1 : 0;
    if (['auto', 'one', 'until'].includes(d.draw)) s.draw = d.draw;
    s.turnTime = [15, 20, 30, 45, 60].includes(+d.turnTime) ? +d.turnTime : s.turnTime;
    s.unoWin = [3, 4, 6].includes(+d.unoWin) ? +d.unoWin : s.unoWin;
  }

  const canStart = (r) => r.players.filter((p) => !p.gone).length >= 2;
  function start(r) {
    if (!canStart(r)) return false;
    r.u = { bans: [], side: 'l', dir: 1, shield: {}, psrc: null, hands: {}, elim: {}, pile: [], pending: 0, plast: 0, log: [], nid: 1, await: null, drawnId: null, winnerId: null, turnIdx: 0, turnId: null, top: null, color: null };
    const U = r.u;
    for (const p of r.players) U.hands[p.id] = [];
    // kartu pembuka: angka berwarna di sisi terang
    const top = digitCard(r);
    U.top = top; U.color = top.l.c; U.pile.push(top);
    for (const p of r.players) for (let i = 0; i < r.settings.hand; i++) U.hands[p.id].push(makeCard(r));
    U.turnIdx = crypto.randomInt(r.players.length);
    r.phase = 'play';
    say(r, 'Game dimulai! Semoga kartumu bagus.');
    fx(r, 'deal');
    startTurn(r);
    return true;
  }

  function startTurn(r) {
    const U = r.u;
    while (!inGame(r, r.players[U.turnIdx])) U.turnIdx = step(r, U.turnIdx, 1);
    const p = r.players[U.turnIdx];
    U.turnId = p.id; U.drawnId = null; U.lcTurn = U.lc && U.lc[p.id] ? { pid: p.id, caps: rollCaps() } : null;
    setTimer(r, p.gone ? 1 : r.settings.turnTime, () => auto(r));
    sync(r);
  }
  function advance(r, idx) {
    if (lcTick(r) && r.phase !== 'play') return sync(r);
    r.u.turnIdx = idx; startTurn(r);
  }

  function auto(r) {
    const U = r.u; if (!U || r.phase !== 'play') return;
    if (U.finishing) return finishExpire(r);
    const p = byId(r, U.turnId); if (!p) return;
    if (U.await && U.await.type === 'chal') return chalAuto(r);
    if (U.await && U.await.type === 'ban') return banAuto(r);
    if (U.await) return resolveColor(r, byId(r, U.await.pid), rndColor(r, U.await.pid));
    if (U.pending > 0 && cfg(r).stack) return take(r, p);
    if (U.drawnId) return pass(r, p);
    drawAct(r, p, true);
    if (r.phase === 'play' && U.drawnId && U.turnId === p.id) pass(r, p);
  }

  // ---------- mengambil kartu ----------
  function giveOne(r, pid) { const c = makeCard(r); r.u.hands[pid].push(c); return c; }
  function give(r, pid, n) {
    for (let i = 0; i < n; i++) giveOne(r, pid);
    fx(r, 'draw', { pid, n });
    return checkMercy(r, pid);
  }
  function eliminate(r, pid, msg) {
    const U = r.u; U.elim[pid] = true; U.hands[pid] = []; if (U.lc) delete U.lc[pid];
    say(r, msg); fx(r, 'out', { pid });
    if (alive(r).length <= 1) endGame(r);
    return true;
  }
  // Mercy Rule biasa (25 kartu). Mode Ilegal dengan Last Chance: tidak ada Mercy; di 100 kartu pemain
  // masuk LAST CHANCE (sekali per game): buang minimal 80 kartu dalam 5 giliran sendiri atau tersingkir.
  const LC_NEED = 80, LC_TURNS = 5, LC_AT = 100; const { lcOrder } = require('../public/lcsolve.js');
  const UCNAME = { R: 'Merah', B: 'Biru', Y: 'Kuning', G: 'Hijau' };
  const lcOn = (r, pid) => !!(r.u.lc && r.u.lc[pid]);
  // batas kartu per warna untuk satu giliran Last Chance (diacak tiap giliran, sengaja pelit)
  const CAPW = [[0, 15], [1, 20], [2, 21], [3, 14], [4, 9], [5, 6], [6, 4], [8, 3], [10, 3], [12, 2], [15, 2], [20, 1]];
  const rollCap = () => { let x = crypto.randomInt(100); for (const [v, w] of CAPW) { x -= w; if (x < 0) return v; } return 1; };
  const rollCaps = () => ({ R: rollCap(), B: rollCap(), Y: rollCap(), G: rollCap(), W: rollCap() });
  function checkMercy(r, pid) {
    const U = r.u; const c = cfg(r); const p = byId(r, pid);
    if (U.elim[pid]) return false;
    if (c.lc) {
      if (U.hands[pid].length < LC_AT || lcOn(r, pid)) return false;
      if (U.lcUsed && U.lcUsed[pid]) return eliminate(r, pid, `${p.name} kembali menumpuk 100 kartu dan TERSINGKIR!`);
      U.lcUsed = U.lcUsed || {}; U.lcUsed[pid] = true; U.lc = U.lc || {};
      U.lc[pid] = { left: LC_TURNS, armed: U.turnId !== pid, done: 0, need: LC_NEED };
      if (U.turnId === pid) U.lcTurn = { pid, caps: rollCaps() };
      fx(r, 'lastchance', { pid, need: LC_NEED, left: LC_TURNS });
      say(r, `${p.name} mencapai 100 kartu! LAST CHANCE: buang minimal ${LC_NEED} kartu dalam ${LC_TURNS} giliran atau kalah.`);
      return false;
    }
    if (!c.mercy || U.hands[pid].length < 25) return false;
    return eliminate(r, pid, `${p.name} memegang 25 kartu atau lebih dan TERSINGKIR (Mercy Rule)!`);
  }
  function lcTick(r) {
    const U = r.u; const pid = U.turnId; const e = U.lc && U.lc[pid]; if (!e) return false;
    if (!e.armed) { e.armed = true; return false; }
    e.left--; fx(r, 'lcturn', { pid, left: e.left });
    if (e.left <= 0 && !U.elim[pid]) return eliminate(r, pid, `${byId(r, pid).name} gagal membuang ${e.need} kartu dalam ${LC_TURNS} giliran dan KALAH!`);
    return false;
  }
  function lcWin(r, pid) { // target tercapai: langsung memenangkan permainan
    const U = r.u; const p = byId(r, pid); delete U.lc[pid];
    U.order = [pid, ...(U.order || []).filter((x) => x !== pid)]; U.place = U.place || {};
    U.elim[pid] = true; U.hands[pid] = []; clearUno(r); U.finishing = null; U.pending = 0; U.await = null;
    fx(r, 'lcwin', { pid }); say(r, `${p.name} berhasil LAST CHANCE! Membuang ${LC_NEED} kartu dan LANGSUNG MENANG!`);
    endGame(r);
  }
  function lcAdd(r, pid, n) { // true = menang
    const e = r.u.lc && r.u.lc[pid]; if (!e || !n) return false;
    e.done += n;
    if (e.done >= e.need) { lcWin(r, pid); return true; }
    return false;
  }
  function dump(r, p, d) { // satu rangkaian buangan: tiap kartu cocok dengan sebelumnya (warna sama = bebas, beda warna = angka sama), ada batas per warna
    const U = r.u; const e = U.lc && U.lc[p.id];
    if (!e || r.phase !== 'play' || U.turnId !== p.id || U.await || U.finishing) return err(p, 'Tidak bisa membuang sekarang.');
    if (U.pending > 0 && cfg(r).stack) return err(p, 'Ada denda berjalan: tumpuk atau ambil dulu.');
    if (U.drawnId) return err(p, 'Kamu sudah mengambil kartu. Mainkan atau lewati.');
    const t = U.lcTurn && U.lcTurn.pid === p.id ? U.lcTurn : (U.lcTurn = { pid: p.id, caps: rollCaps() });
    const ids = Array.isArray(d.ids) ? [...new Set(d.ids)] : [];
    const cards = ids.map((id) => U.hands[p.id].find((x) => x.id === id));
    if (!cards.length || cards.some((x) => !x)) return err(p, 'Kartu tidak valid.');
    const cnt = { R: 0, B: 0, Y: 0, G: 0, W: 0 };
    for (const x of cards) { if (!(x.l.c in cnt)) return err(p, 'Kartu tidak bisa dibuang.'); cnt[x.l.c]++; }
    for (const c of ['R', 'B', 'Y', 'G', 'W']) if (cnt[c] > (t.caps[c] || 0)) return err(p, `Batas giliran ini: ${c === 'W' ? 'Wild' : UCNAME[c]} maksimal ${t.caps[c] || 0} kartu.`);
    const ord = lcOrder(cards.map((x) => ({ f: x.l, x })), (it) => firstOK(r, it.f));
    if (!ord) return err(p, 'Rangkaian tidak sah: kartu pertama harus cocok dengan meja, dan pindah warna butuh angka yang sama (di dalam satu warna bebas).');
    cards.splice(0, cards.length, ...ord.map((it) => it.x)); const faces = cards.map((x) => x.l);
    U.hands[p.id] = U.hands[p.id].filter((x) => !ids.includes(x.id));
    for (const x of cards) U.pile.push(x);
    U.top = cards[cards.length - 1]; { const lc = [...faces].reverse().find((f) => f.c !== 'W'); if (lc) U.color = lc.c; } if (U.pile.length > 12) U.pile.splice(0, U.pile.length - 12);
    fx(r, 'dump', { pid: p.id, n: cards.length, cards: cards.slice(-6).map((x) => ({ f: x.l, nm: true })), cnt, done: e.done + cards.length, need: e.need });
    say(r, `${p.name} membuang ${cards.length} kartu. (${Math.min(e.done + cards.length, e.need)}/${e.need})`);
    if (lcAdd(r, p.id, cards.length)) return;
    if (!U.hands[p.id].length) return lcWin(r, p.id);
    advance(r, step(r, idxOf(r, p.id), 1));
  }
  function drawUntilColor(r, pid, color) {
    const U = r.u; let n = 0;
    while (n < 60) { const c = giveOne(r, pid); n++; if (c[U.side].c === color) break; }
    fx(r, 'draw', { pid, n });
    return checkMercy(r, pid);
  }

  function take(r, p) { // ambil seluruh denda tumpukan
    const U = r.u; const n = U.pending; U.pending = 0; U.plast = 0; U.psrc = null;
    say(r, `${p.name} mengambil ${n} kartu dan kehilangan giliran.`);
    fx(r, 'pen', { pid: p.id, n });
    give(r, p.id, n);
    if (r.phase !== 'play') return sync(r);
    advance(r, step(r, idxOf(r, p.id), 1));
  }
  function drawAct(r, p, silent) {
    const U = r.u; const c = cfg(r);
    if (U.drawnId) return err(p, 'Kamu sudah mengambil kartu. Mainkan atau lewati.');
    if (U.pending > 0 && c.stack) return take(r, p);
    let card; let n = 0;
    do { card = giveOne(r, p.id); n++; } while (c.drawUntil && !canPlay(r, p.id, card[U.side]) && n < 40);
    fx(r, 'draw', { pid: p.id, n });
    if (checkMercy(r, p.id)) { if (r.phase === 'play') advance(r, step(r, idxOf(r, p.id), 1)); return; }
    if (canPlay(r, p.id, card[U.side])) {
      U.drawnId = card.id;
      say(r, `${p.name} mengambil ${n} kartu${n > 1 ? ' sampai dapat yang cocok' : ''}.`);
      if (!silent) { const left = Math.max(8, (r.deadline - Date.now()) / 1000 * (Number(process.env.SPEED) || 1)); setTimer(r, left, () => auto(r)); }
      sync(r);
    } else {
      say(r, `${p.name} mengambil kartu, tidak ada yang cocok.`);
      advance(r, step(r, idxOf(r, p.id), 1));
    }
  }
  function pass(r, p) {
    const U = r.u;
    if (!U.drawnId) return err(p, 'Ambil kartu dulu sebelum melewati.');
    say(r, `${p.name} melewati giliran.`);
    advance(r, step(r, idxOf(r, p.id), 1));
  }


  // ---------- mode Ilegal: kartu-kartu spesial ----------
  function shieldHit(r, pid, kind) { // perisai Imun menahan satu hukuman
    const U = r.u; if (!U.shield || !U.shield[pid]) return false;
    delete U.shield[pid]; const q = byId(r, pid);
    fx(r, 'imun', { pid, kind }); say(r, `${q.name} KEBAL! Hukuman dibatalkan, perisainya habis.`);
    return true;
  }
  const stepBack = (r, idx) => { const U = r.u; const d = U.dir; U.dir = -d; const i = step(r, idx, 1); U.dir = d; return i; };
  const pickWheel = () => { const tot = WHEEL.reduce((a, [, w]) => a + w, 0); let x = crypto.randomInt(tot); for (const [v, w] of WHEEL) { x -= w; if (x < 0) return v; } return 2; };
  function wheel(r, p) {
    const U = r.u;
    const res = alive(r).filter((q) => q.id !== p.id).map((q) => ({ pid: q.id, v: pickWheel(), blocked: !!(U.shield && U.shield[q.id]) }));
    fx(r, 'wheel', { by: p.id, res, vals: WHEEL.map((w) => w[0]) });
    say(r, `+ALL! ${res.map((x) => `${byId(r, x.pid).name} +${x.v}`).join(', ')}.`);
    for (const x of res) {
      if (r.phase !== 'play') break;
      if (x.blocked) shieldHit(r, x.pid, 'draw');
      else if (!U.elim[x.pid]) { fx(r, 'pen', { pid: x.pid, n: x.v }); give(r, x.pid, x.v); }
    }
  }
  function bomb(r, p) {
    const U = r.u; const ps = alive(r); const pool = [];
    for (const q of ps) { // kartu terlarang (BAN) tidak ikut diacak
      const keep = [];
      for (const card of U.hands[q.id]) { if (banAny(r, card.l) || crypto.randomInt(100) < 42) keep.push(card); else pool.push({ card, from: q.id }); }
      U.hands[q.id] = keep;
    }
    for (let i = pool.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    let moved = 0;
    for (const x of pool) { const to = ps[crypto.randomInt(ps.length)]; U.hands[to.id].push(x.card); if (to.id !== x.from) moved++; }
    for (const q of ps) if (!U.hands[q.id].length) giveOne(r, q.id); // tidak ada yang tiba-tiba kosong
    let changed = false;
    if (crypto.randomInt(100) < 55) {
      const top = digitCard(r);
      U.pile[U.pile.length - 1] = top; U.top = top; U.color = top.l.c; changed = true;
    }
    clearUno(r); U.drawnId = null;
    fx(r, 'bomb', { pid: p.id, n: pool.length, moved, changed, color: U.color });
    say(r, `BOOM! ${pool.length} kartu beterbangan, ${moved} pindah tangan${changed ? ', kartu di meja ikut berubah!' : '.'}`);
    for (const q of ps) { if (r.phase !== 'play') break; checkMercy(r, q.id); }
  }
  const discardN = (h) => (h >= 6 ? 5 : ({ 5: 3, 4: 2, 3: 1, 2: 1, 1: 1 })[h] || 0);
  function decoys(truth) {
    const out = []; let g = 0;
    while (out.length < 2 && g++ < 200) {
      const f = sample(T.il);
      if ((f.c === truth.c && f.v === truth.v) || out.some((o) => o.c === f.c && o.v === f.v)) continue;
      out.push({ c: f.c, v: f.v });
    }
    return out;
  }
  function chalPick(r, p, id) {
    const U = r.u; const a = U.await;
    if (!a || a.type !== 'chal' || a.stage !== 'pick' || a.pid !== p.id) return;
    const card = U.hands[p.id].find((x) => x.id === id);
    if (!card) return err(p, 'Pilih salah satu kartu di tanganmu.');
    const tgt = byId(r, a.target);
    if (!tgt || !inGame(r, tgt)) { U.await = null; return advance(r, step(r, idxOf(r, p.id), 1)); }
    const truth = { c: card[U.side].c, v: card[U.side].v };
    const opts = [truth, ...decoys(truth)];
    for (let i = opts.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const ans = opts.findIndex((o) => o.c === truth.c && o.v === truth.v);
    U.await = { type: 'chal', stage: 'guess', pid: tgt.id, by: p.id, target: tgt.id, opts, ans };
    fx(r, 'chalpick', { by: p.id, target: tgt.id });
    say(r, `${p.name} menyiapkan 1 kartu. ${tgt.name} harus menebak yang mana!`);
    setTimer(r, r.settings.turnTime, () => auto(r));
    sync(r);
  }
  function chalGuess(r, p, i) {
    const U = r.u; const a = U.await;
    if (!a || a.type !== 'chal' || a.stage !== 'guess' || a.pid !== p.id) return;
    if (!(i >= 0 && i < a.opts.length)) return err(p, 'Pilihan tidak valid.');
    const ok = i === a.ans; const by = byId(r, a.by); const tgt = p;
    if (ok) { // tebakan benar: penebak memilih kartu dari tangannya untuk DIHIBAHKAN ke penantang
      const n = discardN(U.hands[tgt.id].length);
      U.await = { type: 'chal', stage: 'give', pid: tgt.id, by: by.id, target: tgt.id, opts: a.opts, ans: a.ans, n };
      fx(r, 'chalres', { by: by.id, target: tgt.id, ok: true, ben: tgt.id, n, give: true, opts: a.opts, pick: i, ans: a.ans });
      say(r, `${tgt.name} menebak BENAR! Pilih ${n} kartu untuk dihibahkan ke ${by.name}.`);
      setTimer(r, r.settings.turnTime, () => auto(r)); return sync(r);
    }
    const ben = by; const h = U.hands[ben.id];
    const n = discardN(h.length);
    for (let k = 0; k < n; k++) h.splice(crypto.randomInt(h.length), 1);
    U.await = null; clearUno(r);
    fx(r, 'chalres', { by: by.id, target: tgt.id, ok, ben: ben.id, n, opts: a.opts, pick: i, ans: a.ans });
    say(r, `${tgt.name} menebak SALAH! ${ben.name} membuang ${n} kartu.`);
    if (n && lcOn(r, ben.id) && lcAdd(r, ben.id, n)) return;
    if (!h.length) { markWin(r, ben.id); if (alive(r).length <= 1) return endGame(r); }
    advance(r, step(r, idxOf(r, a.by), 1));
  }
  function chalGive(r, p, ids) {
    const U = r.u; const a = U.await;
    if (!a || a.type !== 'chal' || a.stage !== 'give' || a.pid !== p.id) return;
    const h = U.hands[p.id]; const set = [...new Set(Array.isArray(ids) ? ids : [])];
    if (set.length !== a.n || set.some((id) => !h.find((x) => x.id === id))) return err(p, `Pilih tepat ${a.n} kartu.`);
    const by = byId(r, a.by);
    const moved = h.filter((x) => set.includes(x.id)); U.hands[p.id] = h.filter((x) => !set.includes(x.id));
    for (const x of moved) U.hands[by.id].push(x);
    U.await = null; clearUno(r);
    fx(r, 'chalgive', { from: p.id, to: by.id, n: a.n });
    say(r, `${p.name} menghibahkan ${a.n} kartu ke ${by.name}.`);
    if (lcOn(r, p.id) && lcAdd(r, p.id, a.n)) return;
    if (!U.hands[p.id].length) { markWin(r, p.id); if (alive(r).length <= 1) return endGame(r); }
    if (checkMercy(r, by.id) && r.phase !== 'play') return;
    if (r.phase === 'play') advance(r, step(r, idxOf(r, a.by), 1));
  }
  function chalAuto(r) {
    const U = r.u; const a = U.await; if (!a) return;
    if (a.stage === 'pick') { const h = U.hands[a.pid]; if (!h.length) { U.await = null; return advance(r, step(r, idxOf(r, a.pid), 1)); } return chalPick(r, byId(r, a.pid), h[crypto.randomInt(h.length)].id); }
    if (a.stage === 'give') { const h = U.hands[a.pid].map((x) => x.id); for (let k = h.length - 1; k > 0; k--) { const j = crypto.randomInt(k + 1); [h[k], h[j]] = [h[j], h[k]]; } return chalGive(r, byId(r, a.pid), h.slice(0, a.n)); }
    chalGuess(r, byId(r, a.pid), crypto.randomInt(a.opts.length));
  }
  // dipanggil setelah kartu keluar. true = alur giliran sudah ditangani di sini
  function illegalCard(r, p, last, ctx) {
    const U = r.u; const cur = idxOf(r, p.id);
    switch (last.v) {
      case 'IM': {
        if (ctx.pendNow) { // taruh saat ada denda: denda tetap kena, perisai baru aktif setelahnya
          const n = U.pending; U.pending = 0; U.plast = 0; U.psrc = null;
          say(r, `${p.name} memasang Imun terlambat, tetap mengambil ${n} kartu.`);
          fx(r, 'pen', { pid: p.id, n }); give(r, p.id, n);
        }
        U.shield[p.id] = true; fx(r, 'shield', { pid: p.id }); say(r, `${p.name} memakai IMUN! Satu hukuman berikutnya akan ditolak.`);
        if (r.phase !== 'play') { sync(r); return true; }
        advance(r, step(r, cur, 1)); return true;
      }
      case 'ES': {
        if (!ctx.pendNow) return false;
        const nx = step(r, cur, 1); const vp = r.players[nx];
        fx(r, 'escape', { pid: p.id, to: vp.id, n: U.pending }); say(r, `${p.name} KABUR! Denda ${U.pending} dilempar ke ${vp.name}.`);
        if (shieldHit(r, vp.id, 'draw')) { U.pending = 0; U.plast = 0; U.psrc = null; } else U.psrc = p.id;
        advance(r, nx); return true;
      }
      case 'RB': {
        if (!ctx.pendNow) return false;
        let si = U.psrc ? idxOf(r, U.psrc) : -1;
        if (si < 0 || si === cur || !inGame(r, r.players[si])) si = stepBack(r, cur);
        const sp = r.players[si];
        fx(r, 'bounce', { from: p.id, to: sp.id, n: U.pending }); say(r, `${p.name} memantulkan denda ${U.pending} kembali ke ${sp.name}!`);
        if (shieldHit(r, sp.id, 'draw')) { U.pending = 0; U.plast = 0; U.psrc = null; } else U.psrc = p.id;
        advance(r, si); return true;
      }
      case 'GX': {
        if (!ctx.pendNow) return false;
        fx(r, 'cancel', { pid: p.id, n: U.pending }); say(r, `${p.name} membatalkan denda ${U.pending}!`);
        U.pending = 0; U.plast = 0; U.psrc = null; return false;
      }
      case 'BN': case 'BW': {
        if (!U.hands[p.id].length) return false; // kartu terakhir: langsung menang, tanpa efek
        const kind = last.v === 'BN' ? 'val' : 'col';
        const free = kind === 'val' ? BANVALS.some((v) => !U.bans.some((b) => b.kind === 'val' && b.v === v && b.cc === last.c)) : LIGHT.some((c) => !U.bans.some((b) => b.kind === 'col' && b.c === c));
        if (!free) return false;
        U.await = { type: 'ban', kind, pid: p.id, cc: last.c === 'W' ? null : last.c };
        fx(r, 'banpick', { pid: p.id, kind }); say(r, `${p.name} mengeluarkan BAN CARD! Memilih ${kind === 'val' ? 'angka/simbol' : 'warna'} yang dilarang…`);
        setTimer(r, r.settings.turnTime, () => auto(r)); sync(r); return true;
      }
      case 'BM': bomb(r, p); if (r.phase !== 'play') { sync(r); return true; } return false;
      case 'AL': fx(r, 'alcard', { pid: p.id }); wheel(r, p); if (r.phase !== 'play') { sync(r); return true; } return false;
      case 'CH': {
        if (!ctx.target) return false;
        U.await = { type: 'chal', stage: 'pick', pid: p.id, by: p.id, target: ctx.target.id };
        fx(r, 'chal', { by: p.id, target: ctx.target.id }); say(r, `${p.name} menantang ${ctx.target.name}!`);
        setTimer(r, r.settings.turnTime, () => auto(r)); sync(r); return true;
      }
    }
    return false;
  }

  const BANNAME = { S: 'Lewati', R: 'Balik', D2: '+2', D4: '+4', D8: '+8', DA: 'Buang Semua', SE: 'Lewati Semua', SR: 'Skip-Balik', WR4: 'Wild Balik +4', W6: '+6', W10: '+10', W20: '+20', W50: '+50', RO: 'Roulette', AL: '+All', BM: 'Bomb', CH: 'Challenge', ES: 'Escape', RB: 'Reverse Galaksi', GX: 'Batal+', IM: 'Imun' };
  function banResolve(r, p, pick) {
    const U = r.u; const a = U.await;
    if (!a || a.type !== 'ban' || a.pid !== p.id) return err(p, 'Tidak ada BAN yang perlu dipilih.');
    if (a.kind === 'val') {
      if (!BANVALS.includes(pick)) return err(p, 'Pilihan tidak valid.');
      if (U.bans.some((b) => b.kind === 'val' && b.v === pick && b.cc === a.cc)) return err(p, 'Itu sudah dilarang.');
    } else {
      if (!LIGHT.includes(pick)) return err(p, 'Pilih satu warna.');
      if (U.bans.some((b) => b.kind === 'col' && b.c === pick)) return err(p, 'Warna itu sudah dilarang.');
    }
    U.await = null;
    const ex = [];
    for (const q of alive(r)) if (U.shield && U.shield[q.id] && !lcOn(r, q.id)) { delete U.shield[q.id]; ex.push(q.id); }
    const b = a.kind === 'val' ? { kind: 'val', v: pick, by: p.id, ex, cc: a.cc || 'R' } : { kind: 'col', c: pick, by: p.id, ex, cc: pick };
    U.bans.push(b);
    const nm = a.kind === 'val' ? (BANNAME[pick] || pick) : UCNAME[pick];
    fx(r, 'ban', { kind: b.kind, v: b.v || null, c: b.c || null, cc: b.cc, by: p.id, ex, total: U.bans.length });
    say(r, `BAN! ${a.kind === 'val' ? 'Kartu ' + nm : 'Semua kartu ' + nm} dilarang sampai game selesai.`);
    for (const id of ex) { const q = byId(r, id); if (q) say(r, `${q.name} KEBAL dari BAN ini (perisai habis).`); }
    if (r.phase !== 'play') return sync(r);
    advance(r, step(r, idxOf(r, p.id), 1));
  }
  function banAuto(r) {
    const U = r.u; const a = U.await; const p = byId(r, a.pid);
    const opts = a.kind === 'val' ? BANVALS.filter((v) => !U.bans.some((b) => b.kind === 'val' && b.v === v && b.cc === a.cc)) : LIGHT.filter((c) => !U.bans.some((b) => b.kind === 'col' && b.c === c));
    banResolve(r, p, opts[crypto.randomInt(opts.length)]);
  }
  // BAN BREAK: seluruh kartu di tangan kena BAN -> boleh membuang satu kartu per giliran (tanpa efek)
  function banBreak(r, p, d) {
    const U = r.u; const hand = U.hands[p.id];
    if (r.phase !== 'play' || U.turnId !== p.id || U.await || U.finishing) return err(p, 'Belum waktunya.');
    if (U.pending > 0 && cfg(r).stack) return err(p, 'Ada denda berjalan: tumpuk atau ambil dulu.');
    if (U.drawnId) return err(p, 'Kamu sudah mengambil kartu. Mainkan atau lewati.');
    if (hand.length < 2 || !hand.every((x) => banHit(r, p.id, x[U.side]))) return err(p, 'BAN BREAK hanya bila semua kartumu kena BAN (kartu terakhir mainkan biasa).');
    const card = hand.find((x) => x.id === d.id) || hand[0];
    U.hands[p.id] = hand.filter((x) => x.id !== card.id); U.pile.splice(U.pile.length - 1, 0, card);
    fx(r, 'banbreak', { pid: p.id, card: { f: card[U.side], nm: !!card.nm }, left: U.hands[p.id].length });
    say(r, `${p.name} BAN BREAK: membuang 1 kartu yang kena BAN.`);
    if (U.uno && U.uno.pid === p.id) clearUno(r);
    if (U.hands[p.id].length === 1 && cfg(r).unoBtn) openUno(r, p.id);
    advance(r, step(r, idxOf(r, p.id), 1));
  }

  // ---------- memainkan kartu ----------
  function play(r, p, d) {
    playInner(r, p, d);
    const U = r.u;
    if (U.finishing && r.phase === 'play') { setTimer(r, r.settings.unoWin, () => finishExpire(r)); sync(r); }
  }
  function playInner(r, p, d) {
    const U = r.u; const c = cfg(r);
    if (r.phase !== 'play' || U.turnId !== p.id) return err(p, 'Bukan giliranmu.');
    if (U.await) return err(p, 'Menunggu pilihan warna.');
    const ids = Array.isArray(d.ids) ? [...new Set(d.ids)] : [];
    const hand = U.hands[p.id];
    const cards = ids.map((id) => hand.find((x) => x.id === id));
    if (!cards.length || cards.some((x) => !x)) return err(p, 'Kartu tidak valid.');
    if (!c.multi && cards.length > 1) return err(p, 'Menumpuk kartu dimatikan di room ini.');
    if (U.drawnId && cards[0].id !== U.drawnId) return err(p, 'Setelah mengambil, hanya kartu baru itu yang boleh dimainkan (atau lewati).');
    const faces = cards.map((x) => x[U.side]);
    if (!firstOK(r, faces[0])) return err(p, U.pending > 0 && c.stack ? (c.stackAny ? 'Tumpuk dengan kartu draw (+) apa saja, atau ambil kartu.' : 'Tumpuk dengan kartu draw yang nilainya sama atau lebih besar, atau ambil kartu.') : 'Kartu itu tidak cocok dengan kartu teratas.');
    for (const f of faces) if (banBlocked(r, p.id, f, hand.length)) return err(p, 'Kartu itu kena BAN! Tidak ada yang boleh memainkannya.');
    for (let k = 1; k < faces.length; k++) if (!chainOK(r, faces[k - 1], faces[k])) return err(p, 'Kartu yang ditumpuk harus berangka (bernilai) sama. Wild, Flip, Buang Semua, dan Lewati Semua hanya boleh di paling atas.');
    if (cards.length > 1 && faces.some((f) => SINGLE.has(f.v))) return err(p, 'Kartu itu harus dimainkan sendirian.');
    const last = faces[faces.length - 1]; const lastCard = cards[cards.length - 1];
    const pendNow = U.pending > 0 && c.stack;
    if (c.il && last.v === 'IM' && pendNow && hand.length === 1) return err(p, 'Kartu Imun tidak bisa jadi kartu terakhir saat masih ada denda.');
    let color = null;
    if (last.c === 'W' && last.v !== 'RO' && !KEEPCOL.has(last.v)) {
      if (!pal(U).includes(d.color)) return err(p, 'Pilih warna dulu.');
      if (!colorsFor(r, p.id).includes(d.color)) return err(p, 'Warna itu kena BAN, pilih warna lain.');
      color = d.color;
    }
    let target = null;
    const swapOn = cards.some((c) => swapRule(r, c)); // tumpukan campur kartu biasa & No Mercy: efek tetap aktif
    if (last.v === '7' && swapOn && hand.length > cards.length && !lcOn(r, p.id) && alive(r).some((q) => q.id !== p.id && !lcOn(r, q.id))) {
      target = byId(r, d.target);
      if (!target || target.id === p.id || !inGame(r, target)) return err(p, 'Pilih pemain untuk bertukar kartu.');
      if (lcOn(r, target.id)) return err(p, `${target.name} sedang LAST CHANCE, tidak bisa ditukar.`);
    }
    if (c.il && last.v === 'CH' && hand.length > cards.length) {
      target = byId(r, d.target);
      if (!target || target.id === p.id || !inGame(r, target)) return err(p, 'Pilih pemain yang mau ditantang.');
    }

    // --- kartu keluar dari tangan ---
    U.hands[p.id] = hand.filter((x) => !ids.includes(x.id));
    for (const x of cards) U.pile.push(x);
    U.top = lastCard; U.drawnId = null;
    if (U.pile.length > 12) U.pile.splice(0, U.pile.length - 12);
    fx(r, 'play', { pid: p.id, cards: faces.map((f, i) => ({ f, nm: !!cards[i].nm })), n: cards.length });
    say(r, `${p.name} memainkan ${cards.length} kartu.`);

    // buang semua: kartu sewarna ikut dibuang
    if (last.v === 'DA' && !lcOn(r, p.id)) { // Last Chance: Buang Semua tidak berfungsi
      const same = U.hands[p.id].filter((x) => x[U.side].c === last.c);
      if (same.length) { U.hands[p.id] = U.hands[p.id].filter((x) => x[U.side].c !== last.c); for (const x of same) U.pile.splice(U.pile.length - 1, 0, x); fx(r, 'discall', { pid: p.id, n: same.length }); say(r, `Buang Semua! ${same.length} kartu ikut dibuang.`); }
    }
    if (lcOn(r, p.id) && lcAdd(r, p.id, hand.length - U.hands[p.id].length)) return;
    if (U.hands[p.id].length === 0) {
      if (!c.unoBtn) { U.color = last.c === 'W' ? color : last.c; markWin(r, p.id); if (alive(r).length <= 1) return endGame(r); } else {
      U.finishing = { pid: p.id, until: Date.now() + winMs(r), total: winMs(r) }; clearUno(r);
      fx(r, 'fin', { pid: p.id }); say(r, `${p.name} kehabisan kartu! Tekan UNO GAME, atau DORR!`); }
    } else if (U.hands[p.id].length === 1 && c.unoBtn) {
      openUno(r, p.id);
    } else if (U.uno && U.uno.pid === p.id) clearUno(r);

    // --- efek tiap kartu ---
    const aliveN = alive(r).length;
    let skips = 0; let revs = 0; let drawSum = 0; let plast = 0; let skipAll = false; let flip = false; let roul = false; let wc = false;
    for (const f of faces) {
      if (f.v === 'S') skips++;
      else if (f.v === 'R') { revs++; if (aliveN === 2) skips++; } // 2 pemain: Reverse = Skip
      else if (f.v === 'SR') { revs++; skips++; } // Skip + Reverse: arah berbalik, pemain berikutnya (arah baru) dilewati
      else if (f.v === 'RB' && !pendNow) { revs++; if (aliveN === 2) skips++; } // Wild Reverse biasa kalau tidak ada denda
      else if (f.v === 'SE') skipAll = true;
      else if (f.v === 'F') flip = true;
      else if (f.v === 'RO') roul = true;
      else if (f.v === 'WC') wc = true;
      else if (drawVal(f.v)) { drawSum += drawVal(f.v); plast = drawVal(f.v); if (f.v === 'WR4') revs++; }
    }
    const immuneNow = new Set();
    if (revs % 2 === 1) {
      const nxt = r.players[step(r, idxOf(r, p.id), 1)];
      if (c.il && nxt && nxt.id !== p.id && shieldHit(r, nxt.id, 'rev')) immuneNow.add(nxt.id);
      else { U.dir *= -1; fx(r, 'rev', { dir: U.dir, pid: nxt && nxt.id }); say(r, 'Arah permainan berbalik!'); }
    }
    U.color = KEEPCOL.has(last.v) ? U.color : last.c === 'W' ? color : last.c; // roulette: warna ditentukan korban
    if (color) { fx(r, 'color', { c: color }); say(r, `Warna dipilih: ${color}.`); }

    if (c.il) {
      const sp = illegalCard(r, p, last, { pendNow, target, hand: U.hands[p.id] });
      if (sp) return;
    }

    // 7 tukar tangan, 0 oper tangan (hanya kartu terakhir)
    if (last.v === '7' && target) {
      const a = U.hands[p.id]; U.hands[p.id] = U.hands[target.id]; U.hands[target.id] = a;
      fx(r, 'swap', { a: p.id, b: target.id }); say(r, `${p.name} bertukar tangan dengan ${target.name}!`);
    } else if (last.v === '0' && swapOn && !U.finishing && U.hands[p.id].length > 0 && !lcOn(r, p.id) && alive(r).filter((q) => !lcOn(r, q.id)).length > 1) {
      const ring = alive(r).filter((q) => !lcOn(r, q.id)); const order = U.dir === 1 ? ring : ring.slice().reverse();
      const old = order.map((q) => U.hands[q.id]);
      order.forEach((q, i) => { U.hands[order[(i + 1) % order.length].id] = old[i]; });
      fx(r, 'pass0'); say(r, 'Angka 0! Semua tangan dioper ke pemain berikutnya.');
    }
    if (flip) {
      U.side = U.side === 'l' ? 'd' : 'l'; U.color = lastCard[U.side].c;
      fx(r, 'flip', { side: U.side }); say(r, U.side === 'd' ? 'FLIP! Sekarang sisi gelap.' : 'FLIP! Kembali ke sisi terang.');
    }

    // --- tentukan siapa yang giliran berikutnya ---
    const cur = idxOf(r, p.id);
    if (skipAll) {
      fx(r, 'skip', { all: true, by: p.id });
      say(r, 'Semua pemain lain dilewati! Giliranmu lagi.');
      if (drawSum && c.il && shieldHit(r, r.players[step(r, cur, 1)].id, 'draw')) drawSum = 0;
      if (drawSum) { const v = step(r, cur, 1); say(r, `${r.players[v].name} langsung mengambil ${drawSum} kartu.`); fx(r, 'pen', { pid: r.players[v].id, n: drawSum }); give(r, r.players[v].id, drawSum); }
      if (r.phase !== 'play') return sync(r);
      return advance(r, cur);
    }
    let i = cur;
    for (let k = 0; k < skips; k++) {
      const nx = step(r, i, 1);
      if (c.il && (immuneNow.has(r.players[nx].id) || shieldHit(r, r.players[nx].id, 'skip'))) break; // kebal: giliran jatuh ke dia
      i = nx; fx(r, 'skip', { pid: r.players[i].id }); say(r, `${r.players[i].name} dilewati.`);
    }
    const victim = step(r, i, 1);
    const vp = r.players[victim];
    if ((roul || wc) && c.il && shieldHit(r, vp.id, 'draw')) {
      if (roul) U.color = rndColor(r, vp.id);
      return advance(r, victim);
    }
    if (roul) {
      U.await = { type: 'roulette', pid: vp.id }; U.turnIdx = victim; U.turnId = vp.id; U.color = null;
      say(r, `Roulette Warna! ${vp.name} memilih warna lalu mengambil kartu sampai dapat warna itu.`);
      setTimer(r, r.settings.turnTime, () => auto(r));
      return sync(r);
    }
    if (wc) {
      say(r, `${vp.name} harus mengambil kartu sampai dapat warna pilihan.`);
      fx(r, 'pen', { pid: vp.id, n: 0 });
      drawUntilColor(r, vp.id, color);
      if (r.phase !== 'play') return sync(r);
      return advance(r, step(r, victim, 1));
    }
    if (drawSum > 0 && c.il && shieldHit(r, vp.id, 'draw')) { // kebal: seluruh denda hangus, dia main normal
      U.pending = 0; U.plast = 0; U.psrc = null;
      return advance(r, victim);
    }
    if (drawSum > 0) {
      if (c.stack) {
        U.pending += drawSum; U.plast = plast; U.psrc = p.id;
        say(r, `Denda sekarang ${U.pending}! ${vp.name} bisa menumpuk atau mengambil.`);
        fx(r, 'stack', { n: U.pending });
        return advance(r, victim);
      }
      say(r, `${vp.name} mengambil ${drawSum} kartu dan kehilangan giliran.`);
      fx(r, 'pen', { pid: vp.id, n: drawSum });
      give(r, vp.id, drawSum);
      if (r.phase !== 'play') return sync(r);
      return advance(r, step(r, victim, 1));
    }
    return advance(r, victim);
  }

  function resolveColor(r, p, color) {
    const U = r.u;
    if (!U.await || !p || U.await.pid !== p.id) return;
    if (!pal(U).includes(color)) return err(p, 'Warna tidak valid.');
    if (!colorsFor(r, p.id).includes(color)) return err(p, 'Warna itu kena BAN, pilih warna lain.');
    U.await = null; U.color = color;
    fx(r, 'color', { c: color });
    drawUntilColor(r, p.id, color);
    say(r, `${p.name} memilih warna dan mengambil kartu sampai ketemu.`);
    if (r.phase !== 'play') return sync(r);
    advance(r, step(r, idxOf(r, p.id), 1));
  }

  // ---------- tombol UNO dan DORR ----------
  const winMs = (r) => (r.settings.unoWin * 1000) / (Number(process.env.SPEED) || 1);
  function clearUno(r) { const U = r.u; if (U.uno) clearTimeout(U.uno.t); U.uno = null; }
  function openUno(r, pid) {
    const U = r.u; clearUno(r);
    U.uno = { pid, safe: false, until: Date.now() + winMs(r), total: winMs(r) };
    U.uno.t = setTimeout(() => { if (r.u === U && U.uno && U.uno.pid === pid) { U.uno = null; sync(r); } }, winMs(r));
    fx(r, 'uno', { pid }); say(r, `${byId(r, pid).name} sisa 1 kartu! Tekan UNO, atau DORR!`);
  }
  function resumeTimer(r) { const U = r.u; const p = byId(r, U.turnId); setTimer(r, p && p.gone ? 1 : r.settings.turnTime, () => auto(r)); }
  function finishExpire(r) {
    const U = r.u; if (!U || !U.finishing || r.phase !== 'play') return;
    finishWin(r, U.finishing.pid);
  }
  function pressUno(r, p) {
    const U = r.u;
    if (U.finishing && U.finishing.pid === p.id) { fx(r, 'unogame', { pid: p.id }); return finishWin(r, p.id); }
    if (U.uno && U.uno.pid === p.id && !U.uno.safe && U.hands[p.id].length === 1) { U.uno.safe = true; fx(r, 'unosafe', { pid: p.id }); say(r, `${p.name} berseru UNO!`); return sync(r); }
    err(p, 'Belum perlu menekan UNO.');
  }
  function pressDorr(r, p) {
    const U = r.u;
    if (!inGame(r, p)) return;
    if (U.finishing && U.finishing.pid !== p.id) {
      const t = byId(r, U.finishing.pid); U.finishing = null;
      fx(r, 'dorr', { by: p.id, pid: t.id, n: 2, game: true }); say(r, `DORR! ${p.name} menembak ${t.name} sebelum UNO GAME. Kena +2 kartu!`);
      give(r, t.id, 2);
      if (r.phase !== 'play') return sync(r);
      resumeTimer(r); return sync(r);
    }
    if (U.uno && !U.uno.safe && U.uno.pid !== p.id && U.hands[U.uno.pid].length === 1) {
      const t = byId(r, U.uno.pid); clearUno(r);
      fx(r, 'dorr', { by: p.id, pid: t.id, n: 1 }); say(r, `DORR! ${p.name} menembak ${t.name} yang lupa UNO. Kena +1 kartu!`);
      give(r, t.id, 1);
      return sync(r);
    }
    err(p, 'Tidak ada yang bisa di-DORR (sudah UNO atau terlambat).');
  }

  function markWin(r, pid) {
    const U = r.u; clearUno(r); U.finishing = null;
    U.order = U.order || []; U.place = U.place || {};
    if (U.lc) delete U.lc[pid];
    U.order.push(pid); U.place[pid] = U.order.length; U.elim[pid] = true; U.hands[pid] = [];
    say(r, `${byId(r, pid).name} habis kartu: JUARA ${U.order.length}!`);
    fx(r, 'place', { pid, place: U.order.length });
  }
  function finishWin(r, pid) {
    const U = r.u; markWin(r, pid);
    if (alive(r).length <= 1) return endGame(r);
    if (U.turnId === pid) return advance(r, step(r, idxOf(r, pid), 1));
    resumeTimer(r); sync(r);
  }
  function endGame(r) {
    const U = r.u; clearUno(r); U.finishing = null; U.pending = 0; U.await = null;
    const order = U.order || []; const place = U.place || (U.place = {});
    const rest = alive(r).map((p) => p.id);
    const outs = Object.keys(U.elim).filter((id) => !place[id]).reverse();
    U.rank = [...order, ...rest, ...outs];
    U.rank.forEach((id, i) => { place[id] = i + 1; });
    U.winnerId = U.rank[0] || null;
    if (U.winnerId) { r.uwins = r.uwins || {}; r.uwins[U.winnerId] = (r.uwins[U.winnerId] || 0) + 1; say(r, `Permainan selesai! ${byId(r, U.winnerId).name} juara 1.`); }
    r.phase = 'over'; clearTimer(r);
    fx(r, 'win', { pid: U.winnerId });
    sync(r);
  }
  const winGame = endGame;

  function act(r, p, d) {
    if (!d || p.gone || !r.u) return;
    if (process.env.WL_TEST && d.a === 'dbg') { // hanya untuk tes: mengisi tangan
      if (d.hand) r.u.hands[p.id] = d.hand.map((f) => ({ id: r.u.nid++, l: f.l, d: f.d || f.l, nm: !!f.nm }));
      return sync(r);
    }
    if (d.a === 'uno') return pressUno(r, p);
    if (d.a === 'dorr') return pressDorr(r, p);
    if (r.u.finishing && ['play', 'draw', 'pass', 'color'].includes(d.a)) return err(p, 'Tunggu: ada yang sedang UNO GAME!');
    if (d.a === 'dump') return dump(r, p, d);
    if (d.a === 'play') return play(r, p, d);
    if (d.a === 'draw') { if (r.phase === 'play' && r.u.turnId === p.id && !r.u.await) drawAct(r, p); else err(p, 'Bukan giliranmu.'); return; }
    if (d.a === 'pass') { if (r.phase === 'play' && r.u.turnId === p.id) pass(r, p); return; }
    if (d.a === 'color') return resolveColor(r, p, d.color);
    if (d.a === 'ban') return banResolve(r, p, d.pick);
    if (d.a === 'banbreak') return banBreak(r, p, d);
    if (d.a === 'chalpick') return chalPick(r, p, d.id);
    if (d.a === 'chalgive') return chalGive(r, p, d.ids);
    if (d.a === 'chalguess') return chalGuess(r, p, +d.i);
  }
  function remove(r, p) {
    p.gone = true;
    const U = r.u; if (!U) return;
    if (U.hands[p.id]) U.hands[p.id] = [];
    if (U.lc) delete U.lc[p.id];
    if (U.finishing && U.finishing.pid === p.id) { U.finishing = null; resumeTimer(r); }
    if (r.phase !== 'play') return;
    const left = alive(r);
    if (left.length <= 1) return endGame(r);
    if (U.await && U.await.type === 'chal' && (U.await.pid === p.id || U.await.by === p.id || U.await.target === p.id)) { U.await = null; return advance(r, step(r, idxOf(r, U.turnId === p.id ? p.id : U.turnId), 1)); }
    if (U.await && U.await.pid === p.id) { U.await = null; U.color = U.color || U.top[U.side].c; U.pending = 0; return advance(r, step(r, idxOf(r, p.id), 1)); }
    if (U.turnId === p.id) { U.pending = 0; U.plast = 0; advance(r, step(r, idxOf(r, p.id), 1)); } else sync(r);
  }
  function reset(r) { clearTimer(r); if (r.u) clearUno(r); r.u = null; r.phase = 'lobby'; }

  return { view, start, act, remove, settings, reset, canStart, DEFAULTS, MIN_PLAYERS: 2, _cfg: cfg };
};
