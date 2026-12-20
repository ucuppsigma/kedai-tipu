// Wanderland - mesin game (server-authoritative). Semua perubahan Coins/Stars/Item lewat fungsi di sini dan tercatat.
const board = require('./board');
const { CFG, PROPS, BIZ_KINDS, CHARS, ITEMS, REGIONS, WORLD_EVENTS } = require('./config');
const tiles = require('./tiles');
const items = require('./items');
const events = require('./events');
const missions = require('./missions');
const scoring = require('./scoring');
const miniInit = require('./minigames');

const DEFAULTS = { maxPlayers: 8, rounds: 20, minigames: true, events: 'normal', timer: 45, public: false };
const PRED = {};
for (const t of board.list) for (const n of t.next) (PRED[n] = PRED[n] || []).push(t.id);
const KIND_TILE = { buyProp: 'property', buyBiz: 'business', shrine: 'star', shortcut: 'shortcut', transport: 'transport', shop: 'rest' };
const ROUTE = { main: 'Safe route', inner: 'Economy route', outer: 'Explorer route' };

module.exports = function init({ io, shuffle, clamp, setTimer, clearTimer, byId, sync, speed }) {
  const E = { speed: speed || 1, byId, sync, setTimer, rnd: Math.random };
  const mini = miniInit(E);
  const active = (r) => r.players.filter((p) => !p.gone);
  E.active = active;
  E.fx = (r, type, data = {}) => io.to(r.code).emit('fx', { type: `wl.${type}`, ...data });
  E.err = (p, msg) => { if (p.socketId) io.to(p.socketId).emit('werr', msg); if (p.w) p.w.errFlag = true; };
  E.regionName = (id) => REGIONS.find((x) => x.id === id).name;
  E.bump = (r) => { r.w.seq++; sync(r); };
  E.log = (r, text) => { r.w.log.push({ n: ++r.w.logN, text, round: r.w.round }); if (r.w.log.length > 60) r.w.log.shift(); };
  const tx = (r, p, amount, reason) => {
    const rec = { n: ++r.w.txN, round: r.w.round, amount, reason, bal: p.w.coins };
    p.w.tx.push(rec);
    if (p.w.tx.length > 80) p.w.tx.shift();
  };
  // Coins: tidak pernah negatif. Pengurangan dibatasi saldo.
  E.coins = (r, p, amt, reason, opt = {}) => {
    amt = Math.round(amt);
    if (amt > 0 && opt.double && p.w.buff.double) { amt *= 2; delete p.w.buff.double; E.log(r, `Double Coins doubled ${p.name}'s reward!`); }
    if (amt < 0) amt = -Math.min(-amt, p.w.coins);
    if (!amt) return 0;
    p.w.coins += amt;
    if (amt > 0 && opt.biz) p.w.c.bizEarn += amt;
    tx(r, p, amt, reason);
    return amt;
  };
  E.pay = (r, from, to, amt, reason) => {
    const paid = Math.min(Math.round(amt), from.w.coins);
    if (paid <= 0) { E.log(r, `${from.name} cannot pay anything (${reason}).`); return 0; }
    from.w.coins -= paid; to.w.coins += paid;
    tx(r, from, -paid, `${reason} → ${to.name}`);
    tx(r, to, paid, `${reason} ← ${from.name}`);
    if (paid < amt) E.log(r, `${from.name} could only pay ${paid} of ${amt} Coins. No elimination: the debt is forgiven.`);
    E.fx(r, 'wpay', { from: from.id, to: to.id, amt: paid });
    E.check(r, to);
    return paid;
  };
  E.stars = (r, p, n, reason) => { p.w.stars += n; tx(r, p, 0, `+${n} Star: ${reason}`); };
  E.checkTokens = (r, p) => { /* token -> star hanya di Star Shrine */ };
  E.check = (r, p) => missions.check(E, r, p);
  E.give = (r, p, key) => {
    if (p.w.items.length >= CFG.MAX_ITEMS) { E.log(r, `${p.name}'s inventory is full. The item is lost.`); return null; }
    key = key || items.roll(E.rnd);
    p.w.items.push(key);
    E.log(r, `${p.name} got a ${ITEMS[key].name} (${ITEMS[key].rarity}).`);
    E.fx(r, 'wgive', { pid: p.id, item: key });
    return key;
  };
  E.shield = (r, p, why) => {
    const i = p.w.items.indexOf('shield');
    if (i < 0) return false;
    p.w.items.splice(i, 1);
    E.log(r, `${p.name}'s Shield blocked ${why}!`);
    E.fx(r, 'wshield', { pid: p.id });
    return true;
  };
  E.propFee = (r, tileId) => {
    const o = r.w.props[tileId]; const def = PROPS[r.w.tileDef[tileId].prop];
    let f = def.fee * (1 + CFG.UPGRADE_FEE[o.l]);
    if (groupOwner(r, def.region) === o.o) f *= 1 + CFG.GROUP_FEE_BONUS;
    return Math.round(f);
  };
  function groupOwner(r, region) {
    const ids = Object.keys(PROPS).filter((k) => PROPS[k].region === region);
    const owners = ids.map((k) => { const t = board.list.find((x) => x.prop === k); return r.w.props[t.id]?.o; });
    return owners.every((o) => o && o === owners[0]) ? owners[0] : null;
  }
  E.groupOwner = groupOwner;
  const bizNet = (r, tid) => {
    const o = r.w.biz[tid]; const d = BIZ_KINDS[r.w.tileDef[tid].biz];
    let inc = d.inc * CFG.BIZ_INC_MULT[o.l];
    if (r.w.world && r.w.world.key === 'golden') inc *= 1.5;
    return Math.max(0, Math.round(inc - d.cost * CFG.BIZ_COST_MULT[o.l]));
  };
  E.bizIncome = (r, p) => Object.keys(r.w.biz).filter((t) => r.w.biz[t].o === p.id).reduce((s, t) => s + bizNet(r, t), 0);

  // ---------- gerak ----------
  const closed = (r, t) => t.closable === 'snow' && r.w.world && r.w.world.key === 'snow';
  const nextOpts = (r, tile) => { const o = tile.next.filter((id) => !closed(r, board.tiles[id])); return o.length ? o : tile.next; };
  E.jump = (r, p, tileId) => {
    p.w.pos = tileId;
    p.w.regions.add(board.tiles[tileId].region);
    E.fx(r, 'wjump', { pid: p.id, to: tileId });
  };
  E.back = (r, p, n) => {
    let id = p.w.pos;
    for (let i = 0; i < n; i++) { const pr = PRED[id]; if (!pr) break; id = pr[0]; }
    E.jump(r, p, id);
  };
  E.forward = (r, p, n) => { if (r.w.turn.pid === p.id && r.w.turn.chain < 3) r.w.turn.extra += n; };
  E.ask = (r, p, pend) => { const T = r.w.turn; T.pending = pend; T.stage = 'decide'; };

  function armTurn(r) {
    const W = r.w; const T = W.turn; const p = byId(r, T.pid);
    const secs = p.gone || !p.connected ? 3 : r.settings.timer;
    const tok = (W.tok = (W.tok || 0) + 1);
    setTimer(r, secs, () => { if (r.w && r.w.tok === tok && r.phase === 'play') auto(r); });
  }
  function auto(r) {
    const W = r.w; const T = W.turn; const p = byId(r, T.pid);
    if (T.stage === 'roll') return doRoll(r, p);
    if (T.stage === 'branch') return doBranch(r, p, T.opts[0].id);
    if (T.stage === 'decide') return doDecide(r, p, 'skip');
    if (T.stage === 'post') return endTurn(r);
  }
  function step(r, p, id) {
    const T = r.w.turn;
    p.w.pos = id;
    T.path.push(id);
    const tile = board.tiles[id];
    p.w.regions.add(tile.region);
    if (id === board.start) {
      p.w.laps++;
      E.log(r, `${p.name} completed a lap: +${CFG.START_BONUS} Coins!`);
      E.coins(r, p, CFG.START_BONUS, 'Lap bonus (Start)', { double: true });
    }
  }
  function advance(r) {
    const W = r.w; const T = W.turn; const p = byId(r, T.pid);
    while (T.left > 0) {
      const opts = nextOpts(r, board.tiles[p.w.pos]);
      if (opts.length > 1) {
        T.opts = opts.map((id) => ({ id, route: ROUTE[board.tiles[id].branch], region: board.tiles[id].region }));
        T.stage = 'branch';
        flushPath(r, p);
        armTurn(r); E.bump(r);
        return;
      }
      T.left--;
      step(r, p, opts[0]);
    }
    flushPath(r, p);
    land(r, p);
  }
  function flushPath(r, p) {
    const T = r.w.turn;
    if (T.path.length) E.fx(r, 'wmove', { pid: p.id, path: T.path });
    T.path = [];
  }
  function doBranch(r, p, id) {
    const T = r.w.turn;
    if (!T.opts.some((o) => o.id === id)) return;
    T.opts = null; T.stage = 'moving';
    T.left--;
    step(r, p, id);
    advance(r);
  }
  function land(r, p) {
    const T = r.w.turn;
    const tile = board.tiles[p.w.pos];
    T.stage = 'tile';
    tiles[tile.type].enter(E, r, p, tile);
    E.check(r, p);
    settle(r);
  }
  // Setelah efek tile: lanjut kalau ada keputusan/minigame/gerak tambahan; kalau tidak, masuk fase 'post'.
  function settle(r) {
    const W = r.w; const T = W.turn; const p = byId(r, T.pid);
    if (T.pending) { armTurn(r); return E.bump(r); }
    if (T.stage === 'mini') return;
    if (T.extra > 0) { T.chain++; T.left = T.extra; T.extra = 0; T.stage = 'moving'; return advance(r); }
    T.stage = 'post';
    armTurn(r); E.bump(r);
  }
  function doRoll(r, p) {
    const W = r.w; const T = W.turn;
    if (T.stage !== 'roll') return;
    let v = p.w.buff.lucky ? 4 + Math.floor(E.rnd() * 3) : 1 + Math.floor(E.rnd() * 6);
    let bonus = 0;
    if (p.w.buff.rocket) bonus = 3;
    delete p.w.buff.lucky; delete p.w.buff.rocket;
    T.roll = v; T.bonus = bonus; T.left = v + bonus; T.stage = 'moving'; T.path = [];
    E.log(r, `${p.name} rolled ${v}${bonus ? ` (+${bonus} Rocket)` : ''}.`);
    E.fx(r, 'wdice', { pid: p.id, v, bonus });
    r.w.stats.rolls++;
    advance(r);
  }
  function doDecide(r, p, choice) {
    const W = r.w; const T = W.turn;
    if (T.stage !== 'decide' || !T.pending) return;
    const pend = T.pending;
    const h = tiles[KIND_TILE[pend.kind]];
    p.w.errFlag = false;
    h.resolve(E, r, p, pend, choice);
    if (p.w.errFlag) { p.w.errFlag = false; return; }
    T.pending = null;
    E.check(r, p);
    T.stage = 'tile';
    settle(r);
  }
  E.startMini = (r, p) => mini.start(r, p);
  E.afterMini = (r) => {
    const W = r.w; if (!W.mini) return;
    W.mini = null;
    const T = W.turn;
    T.stage = 'tile';
    settle(r);
  };

  // ---------- giliran & ronde ----------
  function startTurn(r) {
    const W = r.w;
    const pid = W.order[W.idx];
    W.turn = { pid, stage: 'roll', usedItem: false, left: 0, roll: 0, bonus: 0, extra: 0, chain: 0, path: [], pending: null, opts: null };
    W.trade = null;
    const p = byId(r, pid);
    E.log(r, `Round ${W.round}: ${p.name}'s turn.`);
    armTurn(r);
    E.bump(r);
  }
  function endTurn(r) {
    const W = r.w;
    W.idx++;
    while (W.idx < W.order.length && byId(r, W.order[W.idx]).gone) W.idx++;
    if (W.idx >= W.order.length) return endRound(r);
    startTurn(r);
  }
  function economy(r) {
    for (const p of active(r)) {
      const inc = E.bizIncome(r, p);
      if (inc > 0) { E.coins(r, p, inc, 'Business income (net)', { biz: true }); E.log(r, `${p.name} earned ${inc} net from businesses.`); }
      for (const reg of REGIONS) if (groupOwner(r, reg.id) === p.id) E.coins(r, p, CFG.GROUP_COIN_BONUS, `Region bonus: ${reg.name}`);
    }
    E.fx(r, 'weconomy', {});
  }
  function endRound(r) {
    const W = r.w;
    economy(r);
    for (const p of active(r)) E.check(r, p);
    if (W.round >= W.maxRound) return finish(r);
    W.round++;
    events.tick(E, r);
    if ((W.round - 1) % 5 === 0) { missions.resetDaily(W, active(r)); E.log(r, 'New Daily missions!'); }
    W.idx = 0;
    while (W.idx < W.order.length && byId(r, W.order[W.idx]).gone) W.idx++;
    startTurn(r);
  }
  function finish(r) {
    const W = r.w;
    clearTimer(r); mini.stop(r);
    missions.finalCheck(E, r, active(r));
    W.result = scoring.ranking(W, active(r)).map((row) => ({ ...row, name: byId(r, row.id).name, color: byId(r, row.id).color, char: byId(r, row.id).w.char }));
    W.turn = { pid: null, stage: 'over' };
    r.phase = 'over';
    E.fx(r, 'wend', {});
    E.bump(r);
  }

  // ---------- manajemen aset ----------
  const myTurn = (r, p) => r.w.turn.pid === p.id && ['roll', 'post'].includes(r.w.turn.stage);
  function manage(r, p, d) {
    const W = r.w;
    if (!myTurn(r, p)) return E.err(p, 'You can only manage assets during your own turn.');
    const isP = d.kind === 'prop';
    const store = isP ? W.props : W.biz;
    const o = store[d.id];
    if (!o || o.o !== p.id) return E.err(p, 'You do not own that.');
    const t = W.tileDef[d.id];
    const def = isP ? PROPS[t.prop] : BIZ_KINDS[t.biz];
    if (d.a === 'upgrade') {
      if (o.l >= (isP ? 3 : 2)) return E.err(p, 'Already max level.');
      const cost = isP ? CFG.UPGRADE_COST[o.l] : Math.round(def.inv * CFG.BIZ_UPG_FRAC[o.l + 1]);
      if (p.w.coins < cost) return E.err(p, 'Not enough Coins.');
      E.coins(r, p, -cost, `Upgrade ${t.name}`);
      o.l++;
      E.log(r, `${p.name} upgraded ${t.name} to level ${o.l}.`);
      E.fx(r, 'wbuy', { pid: p.id, tile: d.id });
    } else if (d.a === 'sell') {
      let inv = isP ? def.price : def.inv;
      for (let i = 0; i < o.l; i++) inv += isP ? CFG.UPGRADE_COST[i] : Math.round(def.inv * CFG.BIZ_UPG_FRAC[i + 1]);
      const get = Math.round(inv * CFG.SELL_RATE);
      delete store[d.id];
      E.coins(r, p, get, `Sold ${t.name}`);
      E.log(r, `${p.name} sold ${t.name} to the bank for ${get}.`);
    }
    E.check(r, p);
    E.bump(r);
  }
  const owns = (r, p, id) => (r.w.props[id] && r.w.props[id].o === p.id) || (r.w.biz[id] && r.w.biz[id].o === p.id);
  function proposeTrade(r, p, d) {
    const W = r.w;
    if (!myTurn(r, p)) return E.err(p, 'Trades can only be offered during your turn.');
    if (W.trade) return E.err(p, 'A trade is already pending.');
    const to = byId(r, d.to);
    if (!to || to.id === p.id || to.gone) return E.err(p, 'Pick another player.');
    const give = (d.give || []).filter((x) => owns(r, p, x));
    const take = (d.take || []).filter((x) => owns(r, to, x));
    const coins = Math.round(+d.coins || 0);
    if (!give.length && !take.length && !coins) return E.err(p, 'Empty trade.');
    if (coins > p.w.coins || -coins > to.w.coins) return E.err(p, 'Not enough Coins for that offer.');
    W.trade = { from: p.id, to: to.id, give, take, coins };
    E.log(r, `${p.name} offers a trade to ${to.name}.`);
    const seq = W.seq + 1;
    r.tradeT = setTimeout(() => { if (r.w && r.w.trade && r.w.seq >= seq - 1) { r.w.trade = null; E.log(r, 'The trade offer expired.'); E.bump(r); } }, 30000 / E.speed);
    E.bump(r);
  }
  function answerTrade(r, p, accept) {
    const W = r.w; const tr = W.trade;
    if (!tr || tr.to !== p.id) return;
    clearTimeout(r.tradeT);
    W.trade = null;
    const from = byId(r, tr.from);
    if (!accept) { E.log(r, `${p.name} declined the trade.`); return E.bump(r); }
    if (!tr.give.every((x) => owns(r, from, x)) || !tr.take.every((x) => owns(r, p, x)) || tr.coins > from.w.coins || -tr.coins > p.w.coins) { E.log(r, 'The trade is no longer valid.'); return E.bump(r); }
    for (const id of tr.give) (W.props[id] || W.biz[id]).o = p.id;
    for (const id of tr.take) (W.props[id] || W.biz[id]).o = from.id;
    if (tr.coins > 0) E.pay(r, from, p, tr.coins, 'Trade'); else if (tr.coins < 0) E.pay(r, p, from, -tr.coins, 'Trade');
    E.log(r, `${from.name} and ${p.name} completed a trade.`);
    E.check(r, from); E.check(r, p);
    E.bump(r);
  }

  // ---------- lobi ----------
  function freeChar(r) {
    const used = new Set(r.players.map((q) => q.w && q.w.char));
    return CHARS.find((c) => !used.has(c.id)).id;
  }
  function ensure(r, p) {
    if (!p.w) p.w = { char: freeChar(r), ready: false };
    p.color = CHARS[p.w.char].color;
  }
  function lobbyJoin(r, p) { ensure(r, p); }
  function settings(r, d) {
    const s = r.settings;
    s.maxPlayers = clamp(d.maxPlayers, Math.max(CFG.MIN_PLAYERS, r.players.length), CFG.MAX_PLAYERS, s.maxPlayers);
    if (CFG.ROUNDS.includes(+d.rounds)) s.rounds = +d.rounds;
    if (d.minigames !== undefined) s.minigames = !!d.minigames;
    if (d.events === 'normal' || d.events === 'frequent') s.events = d.events;
    if (CFG.TIMERS.includes(+d.timer)) s.timer = +d.timer;
    if (d.public !== undefined) s.public = !!d.public;
  }
  function lobbyAct(r, p, d) {
    ensure(r, p);
    if (d.a === 'char') {
      const id = d.char | 0;
      if (!CHARS[id] || r.players.some((q) => q.id !== p.id && q.w && q.w.char === id)) return E.err(p, 'That character is taken.');
      p.w.char = id; p.color = CHARS[id].color; p.w.ready = false;
    } else if (d.a === 'ready') p.w.ready = !p.w.ready;
    sync(r);
  }
  function canStart(r) { return r.players.length >= CFG.MIN_PLAYERS && r.players.every((q) => q.id === r.hostId || (q.w && q.w.ready)); }
  function freshW(p) {
    p.w = { char: p.w.char, ready: false, pos: board.start, coins: CFG.START_COINS, stars: 0, tokens: 0, items: [], laps: 0, regions: new Set([board.tiles[board.start].region]), stations: [], buff: {}, tx: [], missionPoints: 0, done: {}, personal: [], errFlag: false, c: { propVisits: 0, itemsUsed: 0, bizEarn: 0, miniWins: 0 } };
  }
  function start(r) {
    if (!canStart(r)) return false;
    clearTimer(r);
    r.phase = 'play';
    for (const p of r.players) freshW(p);
    const tileDef = board.tiles;
    r.w = { seq: 1, logN: 0, txN: 0, log: [], round: 1, maxRound: r.settings.rounds, order: shuffle(r.players.map((p) => p.id)), idx: 0, props: {}, biz: {}, tileDef, world: null, shrineCdUntil: 0, mini: null, trade: null, stats: { rolls: 0 }, result: null, turn: null };
    missions.setup(r.w, r.players, (arr) => shuffle(arr.slice()));
    E.log(r, 'Welcome to Wanderland! The adventure begins.');
    startTurn(r);
    return true;
  }
  function reset(r) {
    clearTimer(r); mini.stop(r); clearTimeout(r.tradeT);
    r.w = null; r.phase = 'lobby';
    for (const p of r.players) { if (p.w) { p.w = { char: p.w.char, ready: false }; } }
  }

  // ---------- tindakan pemain ----------
  function act(r, p, d) {
    if (!d || p.gone) return;
    if (r.phase === 'lobby') return lobbyAct(r, p, d);
    if (r.phase !== 'play') return;
    const W = r.w;
    if (d.a === 'mini') return W.mini && mini.act(r, p, d);
    if (d.a === 'tradeResp') return answerTrade(r, p, !!d.accept);
    if (d.a === 'tradeCancel') { if (W.trade && W.trade.from === p.id) { clearTimeout(r.tradeT); W.trade = null; E.bump(r); } return; }
    if (d.a === 'sync') return sync(r);
    if (process.env.WL_TEST && d.a === 'dbg') { // hanya untuk tes otomatis (env WL_TEST=1)
      if (d.mini && !W.mini && W.turn.pid === p.id) { process.env.WL_MINI = d.mini; W.turn.stage = 'tile'; E.startMini(r, p); }
      return;
    }
    // aksi giliran: harus pemilik giliran dan seq harus terbaru (cegah aksi ganda)
    const T = W.turn;
    if (T.pid !== p.id) return E.err(p, 'It is not your turn.');
    if (d.seq !== W.seq) return;
    if (d.a === 'roll') return doRoll(r, p);
    if (d.a === 'branch') return doBranch(r, p, d.choice);
    if (d.a === 'decide') return doDecide(r, p, d.choice);
    if (d.a === 'item') { const res = items.use(E, r, p, d); if (res.err) return E.err(p, res.err); return E.bump(r); }
    if (d.a === 'upgrade' || d.a === 'sell') return manage(r, p, d);
    if (d.a === 'trade') return proposeTrade(r, p, d);
    if (d.a === 'end') { if (T.stage === 'post') return endTurn(r); return E.err(p, 'Finish your move first.'); }
  }
  function remove(r, p) {
    p.gone = true;
    if (!r.w) return;
    const W = r.w;
    for (const o of Object.values(W.props)) if (o.o === p.id) o.o = null;
    for (const [k, o] of Object.entries(W.props)) if (!o.o) delete W.props[k];
    for (const [k, o] of Object.entries(W.biz)) if (o.o === p.id) delete W.biz[k];
    E.log(r, `${p.name} left the game. Their properties return to the bank.`);
    if (W.trade && (W.trade.from === p.id || W.trade.to === p.id)) W.trade = null;
    if (active(r).length < 2) return finish(r);
    if (r.phase === 'play' && W.turn.pid === p.id) {
      if (W.mini) { W.turn.stage = 'tile'; W.turn.pending = null; return; }
      endTurn(r);
    }
  }
  function view(r, me) {
    const base = {
      game: 'wander', code: r.code, phase: r.phase, you: me.id, hostId: r.hostId, settings: r.settings,
      msLeft: r.deadline ? Math.max(0, r.deadline - Date.now()) : 0,
      players: r.players.map((p) => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, gone: !!p.gone, char: p.w ? p.w.char : null, ready: !!(p.w && p.w.ready) })),
      chars: CHARS,
    };
    const W = r.w;
    if (!W || r.phase === 'lobby') { base.canStart = canStart(r); return base; }
    const mePl = me.w;
    const T = W.turn;
    const pub = r.players.map((p) => ({ id: p.id, pos: p.w.pos, coins: p.w.coins, stars: p.w.stars, tokens: p.w.tokens, items: p.w.items.length, props: Object.values(W.props).filter((o) => o.o === p.id).length, biz: Object.values(W.biz).filter((o) => o.o === p.id).length, laps: p.w.laps, income: E.bizIncome(r, p) }));
    base.w = {
      seq: W.seq, round: W.round, maxRound: W.maxRound, order: W.order, turn: { pid: T.pid, stage: T.stage, roll: T.roll, bonus: T.bonus, left: T.left, opts: T.opts, usedItem: T.usedItem, pending: T.pid === me.id ? T.pending : (T.pending ? { kind: T.pending.kind } : null) },
      pub, props: W.props, biz: W.biz, world: W.world, shrineCd: Math.max(0, W.shrineCdUntil - W.round + 1), log: W.log.slice(-40),
      me: { items: mePl.items, stations: mePl.stations, buff: mePl.buff, tx: mePl.tx.slice(-40).reverse(), tokens: mePl.tokens, missionPoints: mePl.missionPoints },
      missions: missions.view(W, me), trade: W.trade && (W.trade.from === me.id || W.trade.to === me.id) ? W.trade : (W.trade ? { from: W.trade.from, to: W.trade.to, hidden: true } : null),
      mini: W.mini ? mini.view(r, me) : null, result: W.result,
      stats: W.stats,
    };
    return base;
  }
  return { view, start, act, remove, settings, reset, lobbyJoin, DEFAULTS, MIN_PLAYERS: CFG.MIN_PLAYERS, canStart, E };
};
