// 4 minigame multiplayer. Server memegang jadwal, penilaian, peringkat dan hadiah.
const { CFG } = require('./config');

const GAMES = {
  reaction: { name: 'Quick Reaction', how: 'Wait for the signal, then tap as fast as you can. Tapping early disqualifies you!' },
  memory: { name: 'Memory Madness', how: 'Watch the color sequence, then repeat it in the same order. Most correct wins, ties go to the fastest.' },
  coin: { name: 'Coin Rush', how: 'Coins pop up for a moment. Tap them before they vanish! Golden coins are worth 3. First tap gets the coin.' },
  platform: { name: 'Platform Panic', how: 'Hazards slide down 3 platforms. Tap left or right to hop between lanes and survive the longest.' },
};
const PLATFORM_MS = 20000;
const HIT_ROWS = 3;

function genObstacles(rnd) {
  const out = [];
  let t = 1800;
  for (let i = 0; t < PLATFORM_MS - 300; i++) {
    const lane = Math.floor(rnd() * 3);
    out.push({ t: Math.round(t), lane });
    if (i > 3 && rnd() < 0.35) out.push({ t: Math.round(t), lane: (lane + 1 + Math.floor(rnd() * 2)) % 3 });
    t += Math.max(420, 950 - i * 28);
  }
  return out;
}
function replayPlatform(obs, moves) {
  let lane = 1; let mi = 0;
  for (const o of obs) {
    while (mi < moves.length && moves[mi][0] <= o.t) { lane = moves[mi][1]; mi++; }
    if (lane === o.lane) return o.t;
  }
  return PLATFORM_MS;
}

module.exports = function init(E) {
  const ms = (s) => (s * 1000) / E.speed;
  const later = (r, s, fn) => { const t = setTimeout(fn, ms(s)); (r.mt = r.mt || []).push(t); return t; };
  const clearAll = (r) => { (r.mt || []).forEach(clearTimeout); r.mt = []; clearInterval(r.mi); };
  const players = (r) => E.active(r);

  function start(r, trigger) {
    const W = r.w;
    const type = process.env.WL_TEST && process.env.WL_MINI ? process.env.WL_MINI : Object.keys(GAMES)[Math.floor(E.rnd() * 4)];
    clearAll(r);
    W.mini = { type, phase: 'intro', by: trigger.id, subs: {}, results: null, t0: 0, introAt: Date.now() };
    W.turn.stage = 'mini';
    E.log(r, `MINI-GAME for everyone: ${GAMES[type].name}!`);
    E.fx(r, 'wmini', { type });
    E.setTimer(r, 7, () => begin(r));
    E.bump(r);
  }
  function begin(r) {
    const W = r.w; const M = W.mini; if (!M || M.phase !== 'intro') return;
    M.t0 = Date.now();
    if (M.type === 'memory') {
      M.seq = Array.from({ length: 6 }, () => Math.floor(E.rnd() * 4));
      M.phase = 'show';
      E.setTimer(r, 6 * 0.8 + 2, () => { M.phase = 'play'; M.t0 = Date.now(); delete M.seq0; E.setTimer(r, 16, () => finish(r)); E.sync(r); });
      M.seq0 = M.seq;
    } else if (M.type === 'reaction') {
      M.phase = 'play';
      const delay = 2 + E.rnd() * 3;
      later(r, delay, () => { M.signal = Date.now(); E.fx(r, 'wsignal', {}); E.sync(r); });
      E.setTimer(r, delay + 3.5, () => finish(r));
    } else if (M.type === 'coin') {
      M.phase = 'play'; M.coins = {}; M.n = 0;
      const spawn = () => {
        const gold = E.rnd() < 0.15;
        const c = { id: ++M.n, x: 0.06 + E.rnd() * 0.88, y: 0.1 + E.rnd() * 0.8, v: gold ? 3 : 1, life: gold ? 1100 : 1500, t: Date.now(), by: null };
        M.coins[c.id] = c;
        E.fx(r, 'wcoin', { id: c.id, x: c.x, y: c.y, v: c.v, life: c.life });
      };
      r.mi = setInterval(spawn, ms(0.55));
      E.setTimer(r, 20, () => finish(r));
    } else {
      M.phase = 'play'; M.obs = genObstacles(E.rnd);
      E.setTimer(r, PLATFORM_MS / 1000 + 4, () => finish(r));
    }
    E.bump(r);
  }
  function submitDone(r) {
    const M = r.w.mini;
    if (players(r).filter((p) => p.connected).every((p) => M.subs[p.id])) later(r, 0.6, () => finish(r));
  }
  function act(r, p, d) {
    const W = r.w; const M = W.mini;
    if (!M || p.gone || M.subs[p.id] && M.type !== 'coin') return;
    const now = Date.now();
    if (M.type === 'reaction' && M.phase === 'play' && d.kind === 'tap') {
      if (!M.signal) M.subs[p.id] = { score: -2, tie: now, label: 'Too early!' };
      else { const t = Math.max(1, now - M.signal); M.subs[p.id] = { score: 100000 - t, tie: now, label: `${t} ms` }; }
      E.sync(r); submitDone(r);
    } else if (M.type === 'memory' && M.phase === 'play' && d.kind === 'seq' && Array.isArray(d.seq)) {
      const seq = d.seq.slice(0, 6).map((x) => x | 0);
      let ok = 0;
      while (ok < seq.length && seq[ok] === M.seq[ok]) ok++;
      const t = now - M.t0;
      M.subs[p.id] = { score: ok * 100000 - Math.min(99999, t), tie: now, label: `${ok}/6 · ${(t / 1000).toFixed(1)}s` };
      E.sync(r); submitDone(r);
    } else if (M.type === 'coin' && M.phase === 'play' && d.kind === 'claim') {
      const c = M.coins[d.id | 0];
      if (!c || c.by || now > c.t + c.life + 450) return;
      c.by = p.id;
      const s = M.subs[p.id] || { score: 0, tie: now, label: '', n: 0 };
      s.score += c.v; s.tie = now; s.label = `${s.score} coins`;
      M.subs[p.id] = s;
      E.fx(r, 'wcoinx', { id: c.id, pid: p.id });
      E.sync(r);
    } else if (M.type === 'platform' && M.phase === 'play' && d.kind === 'moves' && Array.isArray(d.moves)) {
      const mv = []; let last = -1e9;
      for (const m of d.moves.slice(0, 160)) {
        const t = m[0] | 0; const l = m[1] | 0;
        if (t < 0 || t > PLATFORM_MS + 1500 || l < 0 || l > 2 || t - last < 60) continue;
        mv.push([t, l]); last = t;
      }
      const surv = replayPlatform(M.obs, mv);
      const elapsed = now - M.t0;
      if (surv < PLATFORM_MS && elapsed < surv - 1200) return; // klaim bertahan lebih lama dari waktu nyata: tolak
      M.subs[p.id] = { score: surv, tie: now, label: `${(surv / 1000).toFixed(1)}s` };
      E.sync(r); submitDone(r);
    }
  }
  function finish(r) {
    const W = r.w; const M = W.mini; if (!M || M.phase === 'done' || M.phase === 'intro') return;
    clearAll(r);
    M.phase = 'done';
    const rows = players(r).map((p) => ({ p, s: M.subs[p.id] || { score: -1, tie: 9e15, label: 'No result' } }));
    rows.sort((a, b) => b.s.score - a.s.score || a.s.tie - b.s.tie);
    M.results = rows.map((x, i) => {
      const base = CFG.MINI_REWARDS[Math.min(i, CFG.MINI_REWARDS.length - 1)];
      return { id: x.p.id, rank: i + 1, label: x.s.label, reward: base };
    });
    M.results.forEach((x) => {
      const p = E.byId(r, x.id);
      const before = p.w.coins;
      E.coins(r, p, x.reward, `Mini-game rank ${x.rank}`, { double: true });
      x.reward = p.w.coins - before;
    });
    const w = E.byId(r, M.results[0].id);
    w.w.c.miniWins++;
    E.log(r, `${GAMES[M.type].name} winner: ${w.name}!`);
    E.check(r, w);
    E.setTimer(r, 8, () => E.afterMini(r));
    E.bump(r);
  }
  function view(r, me) {
    const M = r.w.mini; if (!M) return null;
    const v = { type: M.type, name: GAMES[M.type].name, how: GAMES[M.type].how, phase: M.phase, elapsed: M.t0 ? Date.now() - M.t0 : 0, done: !!M.subs[me.id], count: Object.keys(M.subs).length, total: players(r).length, signal: !!M.signal };
    if (M.phase === 'show') v.seq = M.seq;
    if (M.type === 'platform' && M.phase !== 'intro') v.obs = M.obs;
    if (M.type === 'coin' && M.phase !== 'intro') { v.scores = {}; for (const [k, s] of Object.entries(M.subs)) v.scores[k] = s.score; }
    if (M.results) v.results = M.results;
    return v;
  }
  function stop(r) { clearAll(r); }
  return { start, act, view, stop, GAMES };
};
module.exports.PLATFORM_MS = PLATFORM_MS;
