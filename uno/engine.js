'use strict';
// UNO: mode Classic, Flip, No Mercy, dan Mix. Server memegang semua kartu; klien hanya melihat tangannya sendiri.
// Tumpukan kartu tak terbatas ("reserve"): kartu dibuat acak sesuai peluang tiap jenis kartu saat ada yang mengambil.
const crypto = require('crypto');

const LIGHT = ['R', 'B', 'Y', 'G'];
const DARK = ['T', 'O', 'P', 'K'];
const DRAW = { D1: 1, D2: 2, D4: 4, D5: 5, D6: 6, D10: 10, W2: 2, W4: 4, WR4: 4, W6: 6, W10: 10 };
const drawVal = (v) => DRAW[v] || 0;
const TERMINAL = new Set(['F', 'DA', 'SE']); // hanya boleh jadi kartu terakhir dalam tumpukan

const DEFAULTS = { maxPlayers: 10, mode: 'classic', mix: ['classic', 'flip', 'nomercy'], hand: 7, stack: 1, stackAny: 0, multi: 1, sevenZero: 0, mercy: 1, draw: 'auto', turnTime: 30, unoBtn: 1, unoWin: 4 };
const MODES = ['classic', 'flip', 'nomercy', 'mix'];
const DIGITS = '0123456789'.split('');

// tabel peluang: [nilai, bobot] per warna, dan kartu wild [nilai, bobot]
const T = {
  classic: { col: [['0', 1], ...DIGITS.slice(1).map((d) => [d, 2]), ['S', 2], ['R', 2], ['D2', 2]], wild: [['W', 4], ['W4', 4]], pal: LIGHT },
  flipL: { col: [['0', 1], ...DIGITS.slice(1).map((d) => [d, 2]), ['S', 2], ['R', 2], ['D2', 2], ['D1', 2], ['F', 2]], wild: [['W', 4], ['W4', 3], ['W2', 3]], pal: LIGHT },
  flipD: { col: [['0', 1], ...DIGITS.slice(1).map((d) => [d, 2]), ['S', 2], ['SE', 2], ['R', 2], ['D5', 2]], wild: [['W', 4], ['WC', 4]], pal: DARK },
  nm: { col: [...DIGITS.map((d) => [d, 2]), ['S', 2], ['R', 2], ['D2', 2], ['D4', 2], ['DA', 2], ['SE', 2]], wild: [['WR4', 4], ['W6', 4], ['W10', 2], ['RO', 4]], pal: LIGHT },
};
for (const t of Object.values(T)) {
  t.pool = [];
  for (const c of t.pal) for (const [v, w] of t.col) t.pool.push({ c, v, w });
  for (const [v, w] of t.wild) t.pool.push({ c: 'W', v, w });
  t.total = t.pool.reduce((a, f) => a + f.w, 0);
}
function sample(t, filter) {
  const pool = filter ? t.pool.filter(filter) : t.pool;
  const total = filter ? pool.reduce((a, f) => a + f.w, 0) : t.total;
  let x = crypto.randomInt(total);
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
    const nm = sets.has('nomercy');
    const pureNm = s.mode === 'nomercy';
    return {
      flip, classic, nm, pureNm,
      stack: pureNm ? true : !!s.stack,
      stackAny: !!s.stackAny,
      multi: !!s.multi,
      sevenZero: !!s.sevenZero,
      mercy: nm && !!s.mercy,
      unoBtn: !!s.unoBtn,
      drawUntil: s.draw === 'until' || (s.draw === 'auto' && nm),
    };
  }
  const pal = (U) => (U.side === 'l' ? LIGHT : DARK);

  // ---------- kartu ----------
  function makeCard(r) {
    const U = r.u; const c = cfg(r);
    const kinds = [];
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
    if (U.pending > 0 && c.stack) return drawVal(f.v) > 0 && (c.stackAny || drawVal(f.v) >= U.plast);
    if (f.c === 'W') return true;
    return f.c === U.color || f.v === topFace(U).v;
  }
  function chainOK(r, prev, f) {
    const U = r.u;
    if (prev.c === 'W' || TERMINAL.has(prev.v)) return false;
    if (U.pending > 0 && cfg(r).stack) return drawVal(f.v) > 0 && (cfg(r).stackAny || drawVal(f.v) >= drawVal(prev.v));
    if (cfg(r).stack && drawVal(prev.v) > 0 && drawVal(f.v) > 0) return cfg(r).stackAny || drawVal(f.v) >= drawVal(prev.v);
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
      await: U.await, drawnId: U.turnId === me.id ? U.drawnId : null,
      hand: mine.map((x) => ({ id: x.id, f: x[U.side], nm: !!x.nm, ok: myTurn && (!U.drawnId || U.drawnId === x.id) && firstOK(r, x[U.side]), sw: x[U.side].v === '7' && swapRule(r, x) })),
      uno: U.uno && !U.uno.safe && U.hands[U.uno.pid] && U.hands[U.uno.pid].length === 1 ? { pid: U.uno.pid, ms: Math.max(0, U.uno.until - Date.now()), total: U.uno.total } : null,
      fin: U.finishing ? { pid: U.finishing.pid, ms: Math.max(0, U.finishing.until - Date.now()), total: U.finishing.total } : null,
      log: U.log.slice(-6), winnerId: U.winnerId, rank: r.phase === 'over' ? U.rank : null,
      cfg: { flip: c.flip, nm: c.nm, stack: c.stack, stackAny: c.stackAny, multi: c.multi, sevenZero: c.sevenZero, mercy: c.mercy, drawUntil: c.drawUntil },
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
    for (const k of ['stack', 'stackAny', 'multi', 'sevenZero', 'mercy', 'unoBtn']) if (d[k] !== undefined) s[k] = d[k] === true || d[k] === 1 || d[k] === '1' ? 1 : 0;
    if (['auto', 'one', 'until'].includes(d.draw)) s.draw = d.draw;
    s.turnTime = [15, 20, 30, 45, 60].includes(+d.turnTime) ? +d.turnTime : s.turnTime;
    s.unoWin = [3, 4, 6].includes(+d.unoWin) ? +d.unoWin : s.unoWin;
  }

  const canStart = (r) => r.players.filter((p) => !p.gone).length >= 2;
  function start(r) {
    if (!canStart(r)) return false;
    r.u = { side: 'l', dir: 1, hands: {}, elim: {}, pile: [], pending: 0, plast: 0, log: [], nid: 1, await: null, drawnId: null, winnerId: null, turnIdx: 0, turnId: null, top: null, color: null };
    const U = r.u;
    for (const p of r.players) U.hands[p.id] = [];
    // kartu pembuka: angka berwarna di sisi terang
    let top; do { top = makeCard(r); } while (!(DIGITS.includes(top.l.v) && top.l.c !== 'W'));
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
    U.turnId = p.id; U.drawnId = null;
    setTimer(r, p.gone ? 1 : r.settings.turnTime, () => auto(r));
    sync(r);
  }
  function advance(r, idx) { r.u.turnIdx = idx; startTurn(r); }

  function auto(r) {
    const U = r.u; if (!U || r.phase !== 'play') return;
    if (U.finishing) return finishExpire(r);
    const p = byId(r, U.turnId); if (!p) return;
    if (U.await) return resolveColor(r, byId(r, U.await.pid), pal(U)[crypto.randomInt(4)]);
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
  function checkMercy(r, pid) {
    const U = r.u;
    if (!cfg(r).mercy || U.hands[pid].length < 25 || U.elim[pid]) return false;
    U.elim[pid] = true; U.hands[pid] = [];
    const p = byId(r, pid);
    say(r, `${p.name} memegang 25 kartu atau lebih dan TERSINGKIR (Mercy Rule)!`);
    fx(r, 'out', { pid });
    const left = alive(r);
    if (left.length <= 1) endGame(r);
    return true;
  }
  function drawUntilColor(r, pid, color) {
    const U = r.u; let n = 0;
    while (n < 60) { const c = giveOne(r, pid); n++; if (c[U.side].c === color) break; }
    fx(r, 'draw', { pid, n });
    return checkMercy(r, pid);
  }

  function take(r, p) { // ambil seluruh denda tumpukan
    const U = r.u; const n = U.pending; U.pending = 0; U.plast = 0;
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
    do { card = giveOne(r, p.id); n++; } while (c.drawUntil && !firstOK(r, card[U.side]) && n < 40);
    fx(r, 'draw', { pid: p.id, n });
    if (checkMercy(r, p.id)) { if (r.phase === 'play') advance(r, step(r, idxOf(r, p.id), 1)); return; }
    if (firstOK(r, card[U.side])) {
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
    for (let k = 1; k < faces.length; k++) if (!chainOK(r, faces[k - 1], faces[k])) return err(p, 'Kartu yang ditumpuk harus berangka (bernilai) sama. Wild, Flip, Buang Semua, dan Lewati Semua hanya boleh di paling atas.');
    if (cards.length > 1 && faces.some((f) => f.v === 'RO' || f.v === 'WC')) return err(p, 'Kartu itu harus dimainkan sendirian.');
    const last = faces[faces.length - 1]; const lastCard = cards[cards.length - 1];
    let color = null;
    if (last.c === 'W' && last.v !== 'RO') {
      if (!pal(U).includes(d.color)) return err(p, 'Pilih warna dulu.');
      color = d.color;
    }
    let target = null;
    if (last.v === '7' && swapRule(r, lastCard) && hand.length > cards.length) {
      target = byId(r, d.target);
      if (!target || target.id === p.id || !inGame(r, target)) return err(p, 'Pilih pemain untuk bertukar kartu.');
    }

    // --- kartu keluar dari tangan ---
    U.hands[p.id] = hand.filter((x) => !ids.includes(x.id));
    for (const x of cards) U.pile.push(x);
    U.top = lastCard; U.drawnId = null;
    if (U.pile.length > 12) U.pile.splice(0, U.pile.length - 12);
    fx(r, 'play', { pid: p.id, cards: faces.map((f, i) => ({ f, nm: !!cards[i].nm })), n: cards.length });
    say(r, `${p.name} memainkan ${cards.length} kartu.`);

    // buang semua: kartu sewarna ikut dibuang
    if (last.v === 'DA') {
      const same = U.hands[p.id].filter((x) => x[U.side].c === last.c);
      if (same.length) { U.hands[p.id] = U.hands[p.id].filter((x) => x[U.side].c !== last.c); for (const x of same) U.pile.splice(U.pile.length - 1, 0, x); fx(r, 'discall', { pid: p.id, n: same.length }); say(r, `Buang Semua! ${same.length} kartu ikut dibuang.`); }
    }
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
      else if (f.v === 'SE') skipAll = true;
      else if (f.v === 'F') flip = true;
      else if (f.v === 'RO') roul = true;
      else if (f.v === 'WC') wc = true;
      else if (drawVal(f.v)) { drawSum += drawVal(f.v); plast = drawVal(f.v); if (f.v === 'WR4') revs++; }
    }
    if (revs % 2 === 1) { const nxt = r.players[step(r, idxOf(r, p.id), 1)]; U.dir *= -1; fx(r, 'rev', { dir: U.dir, pid: nxt && nxt.id }); say(r, 'Arah permainan berbalik!'); }
    U.color = last.c === 'W' ? color : last.c; // roulette: warna ditentukan korban
    if (color) { fx(r, 'color', { c: color }); say(r, `Warna dipilih: ${color}.`); }

    // 7 tukar tangan, 0 oper tangan (hanya kartu terakhir)
    if (last.v === '7' && target) {
      const a = U.hands[p.id]; U.hands[p.id] = U.hands[target.id]; U.hands[target.id] = a;
      fx(r, 'swap', { a: p.id, b: target.id }); say(r, `${p.name} bertukar tangan dengan ${target.name}!`);
    } else if (last.v === '0' && swapRule(r, lastCard) && !U.finishing && U.hands[p.id].length > 0) {
      const ring = alive(r); const order = U.dir === 1 ? ring : ring.slice().reverse();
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
      if (drawSum) { const v = step(r, cur, 1); say(r, `${r.players[v].name} langsung mengambil ${drawSum} kartu.`); fx(r, 'pen', { pid: r.players[v].id, n: drawSum }); give(r, r.players[v].id, drawSum); }
      if (r.phase !== 'play') return sync(r);
      return advance(r, cur);
    }
    let i = cur;
    for (let k = 0; k < skips; k++) { i = step(r, i, 1); fx(r, 'skip', { pid: r.players[i].id }); say(r, `${r.players[i].name} dilewati.`); }
    const victim = step(r, i, 1);
    const vp = r.players[victim];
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
    if (drawSum > 0) {
      if (c.stack) {
        U.pending += drawSum; U.plast = plast;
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
    if (d.a === 'play') return play(r, p, d);
    if (d.a === 'draw') { if (r.phase === 'play' && r.u.turnId === p.id && !r.u.await) drawAct(r, p); else err(p, 'Bukan giliranmu.'); return; }
    if (d.a === 'pass') { if (r.phase === 'play' && r.u.turnId === p.id) pass(r, p); return; }
    if (d.a === 'color') return resolveColor(r, p, d.color);
  }
  function remove(r, p) {
    p.gone = true;
    const U = r.u; if (!U) return;
    if (U.hands[p.id]) U.hands[p.id] = [];
    if (U.finishing && U.finishing.pid === p.id) { U.finishing = null; resumeTimer(r); }
    if (r.phase !== 'play') return;
    const left = alive(r);
    if (left.length <= 1) return endGame(r);
    if (U.await && U.await.pid === p.id) { U.await = null; U.color = U.color || U.top[U.side].c; U.pending = 0; return advance(r, step(r, idxOf(r, p.id), 1)); }
    if (U.turnId === p.id) { U.pending = 0; U.plast = 0; advance(r, step(r, idxOf(r, p.id), 1)); } else sync(r);
  }
  function reset(r) { clearTimer(r); if (r.u) clearUno(r); r.u = null; r.phase = 'lobby'; }

  return { view, start, act, remove, settings, reset, canStart, DEFAULTS, MIN_PLAYERS: 2, _cfg: cfg };
};
