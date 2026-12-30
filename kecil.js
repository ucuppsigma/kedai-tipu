// Si Kecil AwAw - logika game detektif.
// Server memegang semua peran, kartu, dan pilihan rahasia. Klien hanya menerima apa yang boleh ia lihat.
const crypto = require('crypto');
const KD = require('./public/kdata.js');

const DEFAULTS = {
  maxPlayers: 10, pickTime: 60, clueTime: 60, talkTime: 150, huntTime: 40, perRound: 2, similar: 1, insideMan: 1, labTech: 1,
};
const MIN_PLAYERS = 4;
const ROUNDS = 3;
const NCAT = KD.CATS.length;
const NOPT = KD.CATS[0].o.length;

module.exports = function init({ io, shuffle, clamp, setTimer, clearTimer, byId, sync }) {
  const active = (r) => r.players.filter((p) => !p.gone);
  const fx = (r, type, data = {}) => io.to(r.code).emit('fx', { type: 'kc.' + type, ...data });
  const rnd = (n) => crypto.randomInt(n);
  const pickOne = (arr) => arr[rnd(arr.length)];

  function say(r, text, kind = 'sys', p = null) {
    const K = r.kc;
    K.chat.push({ n: ++K.chatN, kind, id: p ? p.id : null, name: p ? p.name : '', color: p ? p.color : '', text });
    if (K.chat.length > 60) K.chat.shift();
  }

  // ---------- peran ----------
  const roleOf = (r, p) => (p && r.kc ? r.kc.roles[p.id] : null);
  const idOf = (r, role) => Object.keys(r.kc.roles).find((id) => r.kc.roles[id] === role) || null;
  const withRole = (r, role) => byId(r, idOf(r, role));
  const guessers = (r) => active(r).filter((p) => r.kc.roles[p.id] !== 'forensic');

  function assignRoles(r) {
    const s = r.settings;
    const n = r.players.length;
    const list = ['forensic', 'murderer', 'accomplice', 'witness'];
    const order = ['investigator', s.labTech ? 'labtech' : 'investigator', 'investigator', s.insideMan ? 'insideman' : 'investigator'];
    for (let i = 4; i < n; i++) list.push(order[i - 4] || 'investigator');
    const ids = shuffle(r.players.map((p) => p.id));
    const roles = {};
    ids.forEach((id, i) => { roles[id] = list[i]; });
    return roles;
  }

  // ---------- kartu ----------
  function dealCards(r, roles) {
    const poolM = new Set(KD.MEANS.map((_, i) => i));
    const poolC = new Set(KD.CLUES.map((_, i) => i));
    const take = (pool, id) => { pool.delete(id); return id; };
    const any = (pool) => pickOne([...pool]);
    const cards = {};
    const draw = (n, pool) => Array.from({ length: n }, () => take(pool, any(pool)));
    const murd = Object.keys(roles).find((id) => roles[id] === 'murderer');
    const acc = Object.keys(roles).find((id) => roles[id] === 'accomplice');
    cards[murd] = { m: draw(4, poolM), c: draw(4, poolC) };
    // kartu Accomplice dibuat mirip milik Murderer supaya Investigator sulit membedakan
    const mirror = (src, pool, fams) => src.map((id) => {
      const fam = fams.find((f) => f.includes(id));
      const cand = r.settings.similar && fam ? fam.filter((x) => pool.has(x)) : [];
      return take(pool, cand.length ? pickOne(cand) : any(pool));
    });
    cards[acc] = { m: mirror(cards[murd].m, poolM, KD.FAM_M), c: mirror(cards[murd].c, poolC, KD.FAM_C) };
    for (const id of Object.keys(roles)) {
      if (roles[id] === 'forensic' || cards[id]) continue;
      cards[id] = { m: draw(4, poolM), c: draw(4, poolC) };
    }
    for (const id of Object.keys(cards)) { shuffle(cards[id].m); shuffle(cards[id].c); }
    return cards;
  }

  // ---------- tampilan per pemain ----------
  const canSeeAllRoles = (r, role) => role === 'forensic' || r.phase === 'over';
  function awake(r, me) {
    const K = r.kc;
    if (r.phase !== 'knight') return true;
    const role = K.roles[me.id];
    if (role === 'forensic') return true;
    return (K.night === 'k' && (role === 'murderer' || role === 'accomplice'))
      || (K.night === 'w' && role === 'witness')
      || (K.night === 'i' && role === 'insideman');
  }

  function view(r, me) {
    const base = {
      game: 'kecil', code: r.code, phase: r.phase, you: me.id, hostId: r.hostId, settings: r.settings,
      msLeft: r.deadline ? Math.max(0, r.deadline - Date.now()) : 0,
      players: r.players.map((p) => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, gone: !!p.gone })),
    };
    const K = r.kc;
    if (!K || r.phase === 'lobby') return base;
    const role = K.roles[me.id];
    const over = r.phase === 'over';
    const hideOthers = r.phase === 'kroles' || r.phase === 'knight';
    const murd = idOf(r, 'murderer');
    const acc = idOf(r, 'accomplice');

    // kartu: semua orang melihat kartu semua orang setelah malam berakhir
    const cards = {};
    for (const [id, c] of Object.entries(K.cards)) {
      if (!hideOthers || id === me.id || role === 'forensic' || (role === 'accomplice' && id === murd && K.night === 'k')) cards[id] = c;
    }

    // peran yang boleh diketahui pemain ini
    const known = {};
    if (canSeeAllRoles(r, role)) Object.assign(known, K.roles);
    else if (r.phase !== 'kroles' && !(r.phase === 'knight' && K.night === 'f')) {
      if (role === 'murderer') known[acc] = 'accomplice';
      if (role === 'accomplice') known[murd] = 'murderer';
    }
    known[me.id] = role;

    const eligible = (role === 'insideman' && r.phase === 'knight' && K.night === 'i')
      ? guessers(r).filter((p) => p.id !== me.id && K.badge[p.id] === 'ready').map((p) => p.id) : [];

    const publicBadge = {};
    for (const p of guessers(r)) publicBadge[p.id] = K.badge[p.id] === 'used' ? 'used' : 'ready';

    base.kc = {
      role, case: K.case, night: r.phase === 'knight' ? K.night : null, awake: awake(r, me),
      round: K.round, rounds: ROUNDS, need: K.need, given: K.given,
      cards, known,
      seen: role === 'witness' && K.seen.length && r.phase !== 'kroles' ? K.seen : null,
      pick: ['forensic', 'murderer', 'accomplice'].includes(role) || over ? K.pick : null,
      clues: K.clues,
      badge: K.badge[me.id] || null, badges: publicBadge,
      tries: K.tries,
      lab: role === 'labtech' || role === 'forensic' || over ? K.lab : null,
      labLeft: role === 'labtech' ? !K.lab : false,
      steal: role === 'insideman' || over ? K.steal : null,
      eligible,
      acks: r.phase === 'kroles' ? [...K.acks] : [],
      ready: [...K.ready],
      hunt: K.hunt ? { by: K.hunt.by, target: over ? K.hunt.target : null } : null,
      chat: K.chat,
      winner: over ? K.winner : null, reason: over ? K.reason : '', how: over ? K.how : null,
    };
    return base;
  }

  // ---------- alur ----------
  function start(r) {
    const roles = assignRoles(r);
    r.kc = {
      roles, cards: dealCards(r, roles), pick: { m: null, c: null, done: false }, night: null,
      round: 0, need: 0, given: 0, clues: [], badge: {}, tries: [], lab: null, steal: null, stealDone: false, seen: [],
      acks: new Set(), ready: new Set(), hunt: null, winner: null, reason: '', how: null, chat: [], chatN: 0,
      case: 1 + rnd(98), lastChat: {},
    };
    for (const p of r.players) {
      p.gone = false;
      if (roles[p.id] !== 'forensic') r.kc.badge[p.id] = 'ready';
    }
    r.log = [];
    r.phase = 'kroles';
    say(r, 'Peran dibagikan. Lihat perananmu dan jangan beri tahu siapa pun.');
    setTimer(r, 30, () => toNight(r, 'f'));
    fx(r, 'roles');
    sync(r);
  }

  function ack(r, me) {
    if (r.phase !== 'kroles') return;
    r.kc.acks.add(me.id);
    if (active(r).every((p) => !p.connected || r.kc.acks.has(p.id))) return toNight(r, 'f');
    sync(r);
  }

  function toNight(r, step) {
    const K = r.kc;
    r.phase = 'knight';
    K.night = step;
    const forensic = withRole(r, 'forensic');
    if (step === 'f') {
      setTimer(r, forensic && forensic.connected ? 20 : 2, () => toNight(r, 'k'));
    } else if (step === 'k') {
      const m = withRole(r, 'murderer');
      setTimer(r, m && m.connected && !m.gone ? r.settings.pickTime : 2, () => finishPick(r));
    } else if (step === 'w') {
      K.seen = shuffle([idOf(r, 'murderer'), idOf(r, 'accomplice')]);
      const w = withRole(r, 'witness');
      setTimer(r, w && w.connected && !w.gone ? 20 : 2, () => toDay(r));
    } else if (step === 'i') {
      const im = withRole(r, 'insideman');
      setTimer(r, im && im.connected && !im.gone ? 30 : 2, () => autoSteal(r));
    }
    fx(r, 'night', { step });
    sync(r);
  }

  function nextStep(r, me) {
    const role = roleOf(r, me);
    if (r.phase !== 'knight') return;
    if (r.kc.night === 'f' && role === 'forensic') return toNight(r, 'k');
    if (r.kc.night === 'w' && role === 'witness') return toDay(r);
  }

  // Murderer memilih 1 Alat (m) dan 1 Barang Bukti (c) dari kartunya sendiri
  function pickCard(r, me, d) {
    const K = r.kc;
    if (r.phase !== 'knight' || K.night !== 'k' || roleOf(r, me) !== 'murderer' || K.pick.done) return;
    const t = d.t === 'c' ? 'c' : d.t === 'm' ? 'm' : null;
    if (!t || !K.cards[me.id][t].includes(d.id)) return;
    K.pick[t] = d.id;
    sync(r);
  }
  function confirmPick(r, me) {
    const K = r.kc;
    if (r.phase !== 'knight' || K.night !== 'k' || roleOf(r, me) !== 'murderer' || K.pick.done) return;
    if (K.pick.m == null || K.pick.c == null) return;
    finishPick(r);
  }
  function finishPick(r) {
    const K = r.kc;
    if (r.phase !== 'knight' || K.night !== 'k') return;
    const mine = K.cards[idOf(r, 'murderer')];
    if (K.pick.m == null) K.pick.m = pickOne(mine.m);
    if (K.pick.c == null) K.pick.c = pickOne(mine.c);
    K.pick.done = true;
    toNight(r, 'w');
  }

  function toDay(r) {
    if (r.phase !== 'knight') return;
    const K = r.kc;
    K.night = null;
    r.phase = 'kday';
    say(r, 'Semua pemain membuka mata. Kasus dimulai!');
    setTimer(r, 6, () => toClue(r, 1));
    fx(r, 'dawn');
    sync(r);
  }

  function toClue(r, n) {
    const K = r.kc;
    K.round = n;
    K.given = 0;
    const left = NCAT - K.clues.length;
    K.need = Math.min(r.settings.perRound, left);
    K.ready = new Set();
    if (K.need <= 0) return toTalk(r);
    r.phase = 'kclue';
    const f = withRole(r, 'forensic');
    setTimer(r, f && f.connected && !f.gone ? r.settings.clueTime : 3, () => toTalk(r));
    say(r, `Ronde ${n}: Forensic Scientist menaruh petunjuk di papan.`);
    fx(r, 'round', { n });
    sync(r);
  }

  function giveClue(r, me, d) {
    const K = r.kc;
    if (r.phase !== 'kclue' || roleOf(r, me) !== 'forensic') return;
    const cat = d.cat | 0; const idx = d.idx | 0;
    if (cat < 0 || cat >= NCAT || idx < 0 || idx >= NOPT) return;
    if (K.clues.some((c) => c.cat === cat)) return;
    if (K.given >= K.need) return;
    K.clues.push({ cat, idx, round: K.round });
    K.given++;
    say(r, `Petunjuk baru di papan: ${KD.CATS[cat].n}.`);
    fx(r, 'clue', { cat, idx });
    if (K.given >= K.need) return toTalk(r);
    sync(r);
  }
  function doneClue(r, me) {
    if (r.phase !== 'kclue' || roleOf(r, me) !== 'forensic' || r.kc.given < 1) return;
    toTalk(r);
  }

  function toTalk(r) {
    const K = r.kc;
    r.phase = 'ktalk';
    K.ready = new Set();
    const t = r.settings.talkTime * (K.round >= ROUNDS ? 1.4 : 1);
    setTimer(r, t, () => endTalk(r));
    say(r, K.round >= ROUNDS ? 'Diskusi terakhir. Gunakan Police Badge-mu sebelum waktu habis!' : `Ronde ${K.round}: waktunya berdiskusi.`);
    fx(r, 'talk', { n: K.round });
    sync(r);
  }

  function ready(r, me) {
    const K = r.kc;
    if (r.phase !== 'ktalk' || roleOf(r, me) === 'forensic') return;
    K.ready.has(me.id) ? K.ready.delete(me.id) : K.ready.add(me.id);
    if (guessers(r).every((p) => !p.connected || K.ready.has(p.id))) return endTalk(r);
    sync(r);
  }

  function endTalk(r) {
    const K = r.kc;
    if (r.phase !== 'ktalk') return;
    if (K.round >= ROUNDS) return end(r, 'evil', 'Waktu penyelidikan habis dan kasus tidak terpecahkan. Murderer lolos.', 'time');
    const im = withRole(r, 'insideman');
    if (K.round === 1 && im && !im.gone && !K.stealDone) return toNight(r, 'i');
    toClue(r, K.round + 1);
  }

  // ---------- Inside Man ----------
  function steal(r, me, d) {
    const K = r.kc;
    if (r.phase !== 'knight' || K.night !== 'i' || roleOf(r, me) !== 'insideman' || K.stealDone) return;
    const t = byId(r, d.target);
    if (!t || t.gone || t.id === me.id || roleOf(r, t) === 'forensic' || K.badge[t.id] !== 'ready') return;
    doSteal(r, t);
  }
  function autoSteal(r) {
    const K = r.kc;
    if (r.phase !== 'knight' || K.night !== 'i') return;
    const im = withRole(r, 'insideman');
    const cand = guessers(r).filter((p) => p.id !== (im && im.id) && K.badge[p.id] === 'ready');
    if (!cand.length) { K.stealDone = true; return toClue(r, 2); }
    doSteal(r, pickOne(cand));
  }
  function doSteal(r, t) {
    const K = r.kc;
    K.badge[t.id] = 'stolen';
    K.steal = { from: t.id };
    K.stealDone = true;
    if (!anyBadge(r)) return end(r, 'evil', 'Semua Police Badge sudah habis atau dicuri. Tak ada lagi yang bisa menuduh.', 'badges');
    toClue(r, 2);
  }

  // ---------- tuduhan ----------
  const anyBadge = (r) => active(r).some((p) => r.kc.roles[p.id] !== 'forensic' && r.kc.badge[p.id] === 'ready');

  function accuse(r, me, d) {
    const K = r.kc;
    if (r.phase !== 'ktalk' || roleOf(r, me) === 'forensic' || K.badge[me.id] !== 'ready') return;
    const t = byId(r, d.target);
    if (!t || t.gone || t.id === me.id || roleOf(r, t) === 'forensic') return;
    const cards = K.cards[t.id];
    if (!cards || !cards.m.includes(d.m) || !cards.c.includes(d.c)) return;
    const ok = roleOf(r, t) === 'murderer' && d.m === K.pick.m && d.c === K.pick.c;
    K.badge[me.id] = 'used';
    K.tries.push({ by: me.id, target: t.id, m: d.m, c: d.c, ok });
    say(r, `${me.name} menuduh ${t.name} memakai ${KD.MEANS[d.m]} dan ${KD.CLUES[d.c]}.`, 'bad');
    fx(r, 'accuse', { by: me.id, target: t.id, m: d.m, c: d.c, ok });
    if (ok) {
      say(r, 'Tuduhan tepat! Pelaku, alat, dan barang buktinya terungkap.', 'good');
      return toHunt(r);
    }
    say(r, 'Tuduhan salah. Police Badge terpakai.');
    if (!anyBadge(r)) return end(r, 'evil', 'Semua Police Badge sudah dipakai dan kasus belum terpecahkan.', 'badges');
    sync(r);
  }

  function toHunt(r) {
    const K = r.kc;
    r.phase = 'khunt';
    K.hunt = { by: idOf(r, 'murderer'), target: null };
    const m = withRole(r, 'murderer');
    setTimer(r, m && m.connected && !m.gone ? r.settings.huntTime : 2, () => endHunt(r));
    fx(r, 'caught');
    sync(r);
  }
  function hunt(r, me, d) {
    const K = r.kc;
    if (r.phase !== 'khunt' || roleOf(r, me) !== 'murderer' || K.hunt.target) return;
    const t = byId(r, d.target);
    if (!t || t.gone || t.id === me.id || roleOf(r, t) === 'forensic') return;
    resolveHunt(r, t);
  }
  function endHunt(r) {
    if (r.phase !== 'khunt' || r.kc.hunt.target) return;
    end(r, 'good', 'Murderer tidak sempat menebak Witness. Kubu baik menang.', 'nohunt');
  }
  function resolveHunt(r, t) {
    const K = r.kc;
    K.hunt.target = t.id;
    const w = withRole(r, 'witness');
    if (w && t.id === w.id) return end(r, 'evil', `Murderer menebak ${t.name} dan tepat: dialah Witness. Kasus terpecahkan, tetapi saksi berhasil dibungkam.`, 'witness');
    end(r, 'good', `Murderer menebak ${t.name}, tetapi ia bukan Witness. Saksi selamat dan keadilan ditegakkan.`, 'safe');
  }

  // ---------- Lab Technician ----------
  function lab(r, me, d) {
    const K = r.kc;
    if (r.phase !== 'ktalk' || roleOf(r, me) !== 'labtech' || K.lab) return;
    const t = byId(r, d.target);
    if (!t || t.gone || t.id === me.id || roleOf(r, t) === 'forensic') return;
    const k = d.t === 'c' ? 'c' : d.t === 'm' ? 'm' : null;
    if (!k || !K.cards[t.id][k].includes(d.id)) return;
    const hit = roleOf(r, t) === 'murderer' && K.pick[k] === d.id;
    K.lab = { target: t.id, t: k, id: d.id, hit };
    sync(r);
  }

  // ---------- akhir ----------
  function end(r, winner, reason, how) {
    if (r.phase === 'over') return;
    clearTimer(r);
    const K = r.kc;
    K.winner = winner;
    K.reason = reason;
    K.how = how;
    r.phase = 'over';
    say(r, reason, winner === 'good' ? 'good' : 'bad');
    fx(r, 'over', { winner });
    sync(r);
  }

  function chat(r, me, d) {
    const K = r.kc;
    if (!['kday', 'kclue', 'ktalk', 'khunt', 'over'].includes(r.phase)) return;
    if (roleOf(r, me) === 'forensic' && r.phase !== 'over') return;
    const text = String(d.text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!text) return;
    const now = Date.now();
    if (K.lastChat[me.id] && now - K.lastChat[me.id] < 600) return;
    K.lastChat[me.id] = now;
    say(r, text, 'msg', me);
    sync(r);
  }

  function remove(r, p) {
    const K = r.kc;
    p.gone = true;
    p.connected = false;
    p.socketId = null;
    if (r.hostId === p.id) r.hostId = r.players.find((q) => !q.gone)?.id;
    if (!K || r.phase === 'over') return;
    const role = K.roles[p.id];
    say(r, `${p.name} meninggalkan kasus.`);
    if (K.badge[p.id] === 'ready' || K.badge[p.id] === 'stolen') K.badge[p.id] = 'used';
    const act = active(r);
    if (act.length < 3) return end(r, 'evil', 'Pemain terlalu sedikit untuk melanjutkan penyelidikan.', 'quit');
    if (role === 'forensic') return end(r, null, 'Forensic Scientist meninggalkan game. Kasus dibatalkan.', 'quit');
    if (role === 'murderer') {
      if (r.phase === 'knight' && K.night === 'k') return finishPick(r);
      if (r.phase !== 'khunt') return end(r, 'good', 'Murderer kabur dari TKP. Kubu baik menang.', 'quit');
      return endHunt(r);
    }
    if (role === 'accomplice' && r.phase === 'knight' && K.night === 'k') { /* murderer tetap memilih */ }
    if (role === 'witness' && r.phase === 'knight' && K.night === 'w') return toDay(r);
    if (role === 'insideman' && r.phase === 'knight' && K.night === 'i') return autoSteal(r);
    if (!anyBadge(r) && ['kclue', 'ktalk'].includes(r.phase)) return end(r, 'evil', 'Tak ada lagi Police Badge yang bisa dipakai.', 'badges');
    if (r.phase === 'ktalk' && guessers(r).every((q) => !q.connected || K.ready.has(q.id))) return endTalk(r);
    if (r.phase === 'kroles' && act.every((q) => !q.connected || K.acks.has(q.id))) return toNight(r, 'f');
    sync(r);
  }

  function settings(r, d) {
    const s = r.settings;
    s.maxPlayers = clamp(d.maxPlayers, Math.max(MIN_PLAYERS, r.players.length), 10, s.maxPlayers);
    s.pickTime = clamp(d.pickTime, 20, 180, s.pickTime);
    s.clueTime = clamp(d.clueTime, 20, 180, s.clueTime);
    s.talkTime = clamp(d.talkTime, 30, 600, s.talkTime);
    s.huntTime = clamp(d.huntTime, 15, 120, s.huntTime);
    s.perRound = clamp(d.perRound, 1, 3, s.perRound);
    for (const k of ['similar', 'insideMan', 'labTech']) if (d[k] !== undefined) s[k] = +d[k] ? 1 : 0;
  }

  function act(r, me, d) {
    if (!d) return;
    if (d.a === 'chat') return r.kc && chat(r, me, d);
    if (!r.kc) return;
    switch (d.a) {
      case 'ack': return ack(r, me);
      case 'next': return nextStep(r, me);
      case 'kpick': return pickCard(r, me, d);
      case 'kconfirm': return confirmPick(r, me);
      case 'clue': return giveClue(r, me, d);
      case 'doneclue': return doneClue(r, me);
      case 'ready': return ready(r, me);
      case 'accuse': return accuse(r, me, d);
      case 'lab': return lab(r, me, d);
      case 'steal': return steal(r, me, d);
      case 'hunt': return hunt(r, me, d);
      default:
    }
  }

  function reset(r) {
    clearTimer(r);
    r.kc = null;
    r.phase = 'lobby';
    for (const p of r.players) p.gone = false;
  }

  const canStart = (r) => active(r).length >= MIN_PLAYERS;
  return { view, start, act, remove, settings, reset, canStart, DEFAULTS, MIN_PLAYERS };
};
