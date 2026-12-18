// Sabotase Kapal Selam - logika game.
// Server yang memegang peran dan kartu aksi, jadi pemain lain tidak bisa mengintipnya.
const crypto = require('crypto');

// 5 sistem inti. crew = jumlah kru misi, need = jumlah kartu sabotase agar misi gagal
// (aturan "butuh 2" hanya berlaku kalau masih ada 2 penyabot di kapal).
const SYSTEMS = [
  { id: 'oxygen', name: 'Oksigen', crew: 2, need: 1 },
  { id: 'sonar', name: 'Sonar', crew: 2, need: 1 },
  { id: 'rudder', name: 'Kemudi', crew: 3, need: 1 },
  { id: 'reactor', name: 'Reaktor', crew: 3, need: 2 },
  { id: 'hull', name: 'Lambung', crew: 3, need: 2 },
];
const DEFAULTS = {
  maxPlayers: 10, saboteurs: 0, power: 100, cost: 10, failCost: 10, pickTime: 60, actTime: 45, talkTime: 75, specials: 1, finalTime: 45,
};
const MIN_PLAYERS = 4;

module.exports = function init({ io, shuffle, clamp, setTimer, clearTimer, byId, nextAfter, sync }) {
  const active = (r) => r.players.filter((p) => !p.gone);
  const live = (r) => r.players.filter((p) => !p.gone && p.connected);
  const sysOf = (id) => SYSTEMS.find((x) => x.id === id);
  const sabAlive = (r) => active(r).filter((p) => p.role === 'saboteur').length;
  const needFor = (r, sys) => (sabAlive(r) >= 2 ? sys.need : 1);
  const fx = (r, type, data = {}) => io.to(r.code).emit('fx', { type, ...data });

  function say(r, text, kind = 'sys', p = null) {
    const S = r.sub;
    S.chat.push({ n: ++S.chatN, kind, id: p ? p.id : null, name: p ? p.name : '', color: p ? p.color : '', text });
    if (S.chat.length > 60) S.chat.shift();
  }

  // ---------- tampilan per pemain ----------
  function view(r, me) {
    const base = {
      game: 'sub',
      code: r.code,
      phase: r.phase,
      you: me.id,
      hostId: r.hostId,
      settings: r.settings,
      msLeft: r.deadline ? Math.max(0, r.deadline - Date.now()) : 0,
      players: r.players.map((p) => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, gone: !!p.gone })),
    };
    const S = r.sub;
    if (!S || r.phase === 'lobby') return base;
    const counts = {};
    for (const t of Object.values(S.suspects)) counts[t] = (counts[t] || 0) + 1;
    const revealed = r.phase === 'over';
    base.sub = {
      mission: S.mission,
      power: S.power,
      systems: SYSTEMS.map((x) => ({ id: x.id, name: x.name, crew: x.crew, need: needFor(r, x), fixed: !!S.fixed[x.id] })),
      sabotCount: r.players.filter((p) => p.role === 'saboteur').length,
      captainId: S.captainId,
      pickSys: S.pickSys,
      pickTeam: S.pickTeam,
      sys: S.sys,
      team: S.team,
      played: S.team.filter((id) => S.plays[id]),
      myCard: S.plays[me.id] || null,
      rev: ['sreveal'].includes(r.phase) ? S.rev : null,
      last: S.history[S.history.length - 1] || null,
      history: S.history,
      ready: [...S.ready],
      suspects: S.suspects,
      suspectCount: counts,
      chat: S.chat,
      role: r.phase === 'sintro' ? null : me.role,
      mates: me.role === 'saboteur' && r.phase !== 'sintro' ? r.players.filter((p) => p.role === 'saboteur' && p.id !== me.id).map((p) => p.id) : [],
      special: r.phase === 'sintro' ? null : me.special || null,
      dalangId: me.role === 'saboteur' && r.phase !== 'sintro' ? S.dalangId : null,
      hint: me.special === 'teknisi' && r.phase !== 'sintro' ? S.hint : [],
      specials: !!r.settings.specials,
      how: S.how,
      final: S.final ? {
        type: S.final.type, pickerId: S.final.type === 'crew' || S.final.done || me.id === S.final.pickerId ? S.final.pickerId : null, started: S.final.started, done: S.final.done,
        sel: me.id === S.final.pickerId || S.final.done ? S.final.sel : null, correct: S.final.correct,
      } : null,
      specialsOf: revealed ? Object.fromEntries(r.players.map((p) => [p.id, p.special || null])) : null,
      winner: S.winner,
      reason: S.reason,
      roles: revealed ? Object.fromEntries(r.players.map((p) => [p.id, p.role])) : null,
    };
    return base;
  }

  // ---------- alur ----------
  function start(r) {
    const s = r.settings;
    const n = r.players.length;
    const ids = shuffle(r.players.map((p) => p.id));
    const want = Math.min(s.saboteurs || (n >= 7 ? 2 : 1), n >= 5 ? 2 : 1);
    for (const p of r.players) {
      p.role = ids.slice(0, want).includes(p.id) ? 'saboteur' : 'crew';
      p.gone = false;
      p.special = null;
    }
    // peran khusus: Kepala Teknisi (kubu baik) dan Dalang (kubu jahat)
    let hint = [];
    if (s.specials) {
      const sabs = r.players.filter((p) => p.role === 'saboteur');
      const crews = r.players.filter((p) => p.role === 'crew');
      const dalang = sabs[crypto.randomInt(sabs.length)];
      const tek = crews[crypto.randomInt(crews.length)];
      dalang.special = 'dalang';
      tek.special = 'teknisi';
      const others = shuffle(crews.filter((p) => p !== tek));
      // sinyal sandi: salah satu dari dua nama ini adalah penyabot
      hint = shuffle([sabs[crypto.randomInt(sabs.length)].id, others[0].id]);
    }
    r.sub = {
      mission: 0, power: s.power, fixed: {}, captainId: null, pickSys: null, pickTeam: [], sys: null, team: [], plays: {},
      hint, final: null, how: null, dalangId: r.players.find((p) => p.special === 'dalang')?.id || null, teknisiId: r.players.find((p) => p.special === 'teknisi')?.id || null,
      rev: null, history: [], chat: [], chatN: 0, ready: new Set(), suspects: {}, skips: new Set(), winner: null, reason: '',
    };
    r.log = [];
    r.phase = 'sintro';
    setTimer(r, 60, () => toRoles(r));
    sync(r);
  }

  function toRoles(r) {
    if (r.phase !== 'sintro') return;
    r.sub.skips = new Set();
    r.phase = 'srole';
    setTimer(r, 25, () => toPick(r, true));
    sync(r);
  }

  // ---------- ronde penentu ----------
  // 'crew': daya habis -> Kepala Teknisi memakai Kunci Cadangan untuk menunjuk Dalang.
  // 'evil': semua sistem pulih -> Dalang mencoba memutus Kunci Master milik Kepala Teknisi.
  function finalPicker(r, type) {
    const S = r.sub;
    if (type === 'crew') {
      const t = byId(r, S.teknisiId);
      return t && !t.gone ? t : null;
    }
    const d = byId(r, S.dalangId);
    return d && !d.gone ? d : active(r).find((p) => p.role === 'saboteur') || null;
  }
  function toFinal(r, type) {
    const S = r.sub;
    const pk = finalPicker(r, type);
    if (!pk) {
      return type === 'crew'
        ? end(r, 'saboteur', 'Daya habis dan Kepala Teknisi sudah tidak ada di kapal. Tak ada yang memegang Kunci Cadangan.', 'power')
        : end(r, 'crew', 'Semua sistem pulih dan tak ada penyabot tersisa untuk menggagalkan kapal naik.', 'repair');
    }
    S.final = { type, pickerId: pk.id, sel: null, started: false, done: false, correct: null };
    S.skips = new Set();
    r.phase = 'sfin';
    say(r, type === 'crew'
      ? 'Daya habis! Mode Darurat menyala. Kepala Teknisi memegang Kunci Cadangan dan punya satu kesempatan mengunci Dalang.'
      : 'Semua sistem pulih! Tapi sang Dalang menyelinap ke lemari kabel: satu kesempatan memutus Kunci Master milik Kepala Teknisi.', 'bad');
    setTimer(r, 60, () => startFinal(r));
    sync(r);
  }
  function startFinal(r) {
    const S = r.sub;
    if (r.phase !== 'sfin' || S.final.started) return;
    S.final.started = true;
    const pk = byId(r, S.final.pickerId);
    setTimer(r, pk.connected ? r.settings.finalTime : 3, () => resolveFinal(r));
    sync(r);
  }
  function finalSelect(r, me, d) {
    const F = r.sub.final;
    if (r.phase !== 'sfin' || !F || !F.started || F.done || F.pickerId !== me.id) return;
    const t = byId(r, d?.target);
    if (!t || t.gone || t.id === me.id) return;
    F.sel = t.id;
    sync(r);
  }
  function finalConfirm(r, me) {
    const F = r.sub.final;
    if (r.phase !== 'sfin' || !F || !F.started || F.done || F.pickerId !== me.id || !F.sel) return;
    resolveFinal(r);
  }
  function resolveFinal(r) {
    const S = r.sub;
    const F = S.final;
    if (r.phase !== 'sfin' || F.done) return;
    F.done = true;
    const t = F.sel ? byId(r, F.sel) : null;
    if (F.type === 'crew') {
      F.correct = !!t && t.id === S.dalangId;
      if (F.correct) return end(r, 'crew', `Daya habis, tetapi Kepala Teknisi memakai Kunci Cadangan dan mengunci ${t.name}, sang Dalang. Program sabotase berhenti dan daya cadangan menyala.`, 'key');
      return end(r, 'saboteur', t
        ? `Daya habis dan Kunci Cadangan mengunci ${t.name}, yang bukan Dalang. Program sabotase terus berjalan.`
        : 'Daya habis dan Kepala Teknisi tidak sempat memakai Kunci Cadangan.', 'power');
    }
    F.correct = !!t && t.id === S.teknisiId;
    if (F.correct) return end(r, 'saboteur', `Semua sistem pulih, tetapi sang Dalang memutus Kunci Master milik ${t.name}, Kepala Teknisi. Kapal tak bisa naik.`, 'cut');
    return end(r, 'crew', t
      ? `Sang Dalang memutus kabel milik ${t.name}, tapi ia bukan Kepala Teknisi. Kunci Master selamat dan kapal naik ke permukaan.`
      : 'Sang Dalang tidak sempat bertindak. Kapal naik ke permukaan.', 'repair');
  }

  function skip(r, me) {
    const S = r.sub;
    if (!S) return;
    if (r.phase === 'sfin' && !S.final.started) {
      S.skips.add(me.id);
      if (live(r).every((p) => S.skips.has(p.id))) { clearTimer(r); startFinal(r); }
      return;
    }
    if (r.phase !== 'sintro' && r.phase !== 'srole') return;
    S.skips.add(me.id);
    if (live(r).every((p) => S.skips.has(p.id))) {
      if (r.phase === 'sintro') toRoles(r);
      else toPick(r, true);
    }
  }

  function toPick(r, first = false) {
    const S = r.sub;
    if (first) {
      const list = active(r);
      S.captainId = list[crypto.randomInt(list.length)].id;
    } else S.captainId = nextAfter(r, S.captainId, (p) => !p.gone).id;
    const cap = byId(r, S.captainId);
    S.mission++;
    S.pickSys = null;
    S.pickTeam = [];
    S.sys = null;
    S.team = [];
    S.plays = {};
    S.rev = null;
    S.ready = new Set();
    S.suspects = {};
    r.phase = 'spick';
    say(r, `Misi ${S.mission}: ${cap.name} menjadi kapten.`);
    setTimer(r, cap.connected ? r.settings.pickTime : 3, () => autoPick(r));
    sync(r);
  }

  function pick(r, me, d) {
    const S = r.sub;
    if (r.phase !== 'spick' || S.captainId !== me.id) return;
    if (d.sys !== undefined) {
      const x = sysOf(d.sys);
      if (x && !S.fixed[x.id]) {
        S.pickSys = x.id;
        S.pickTeam = S.pickTeam.slice(0, x.crew);
      }
    }
    if (d.toggle) {
      const p = byId(r, d.toggle);
      if (!p || p.gone) return;
      const i = S.pickTeam.indexOf(p.id);
      if (i >= 0) S.pickTeam.splice(i, 1);
      else if (S.pickTeam.length < (S.pickSys ? sysOf(S.pickSys).crew : 3)) S.pickTeam.push(p.id);
    }
    sync(r);
  }

  function send(r, me) {
    const S = r.sub;
    if (r.phase !== 'spick' || S.captainId !== me.id || !S.pickSys) return;
    S.pickTeam = S.pickTeam.filter((id) => !byId(r, id)?.gone);
    if (S.pickTeam.length !== sysOf(S.pickSys).crew) return;
    launch(r);
  }

  function autoPick(r) {
    if (r.phase !== 'spick') return;
    const S = r.sub;
    if (!S.pickSys) {
      const open = SYSTEMS.filter((x) => !S.fixed[x.id]);
      S.pickSys = open[crypto.randomInt(open.length)].id;
    }
    const crew = sysOf(S.pickSys).crew;
    S.pickTeam = S.pickTeam.filter((id) => !byId(r, id)?.gone).slice(0, crew);
    const pool = shuffle(active(r).map((p) => p.id).filter((id) => !S.pickTeam.includes(id)));
    while (S.pickTeam.length < crew && pool.length) S.pickTeam.push(pool.pop());
    launch(r);
  }

  function launch(r) {
    const S = r.sub;
    const sys = sysOf(S.pickSys);
    S.sys = sys.id;
    S.team = [...S.pickTeam];
    S.plays = {};
    for (const id of S.team) if (byId(r, id).gone) S.plays[id] = 'ok';
    const cap = byId(r, S.captainId);
    r.phase = 'saction';
    say(r, `${cap.name} mengirim ${S.team.map((id) => byId(r, id).name).join(', ')} untuk memperbaiki ${sys.name}.`);
    const waiting = S.team.some((id) => !S.plays[id] && byId(r, id).connected);
    setTimer(r, waiting ? r.settings.actTime : 3, () => autoPlay(r));
    sync(r);
  }

  function play(r, me, d) {
    const S = r.sub;
    if (r.phase !== 'saction' || !S.team.includes(me.id) || S.plays[me.id]) return;
    const card = d?.card === 'sab' ? 'sab' : 'ok';
    if (card === 'sab' && me.role !== 'saboteur') return;
    S.plays[me.id] = card;
    if (S.team.every((id) => S.plays[id])) reveal(r);
    else sync(r);
  }

  function autoPlay(r) {
    if (r.phase !== 'saction') return;
    const S = r.sub;
    for (const id of S.team) if (!S.plays[id]) S.plays[id] = 'ok';
    reveal(r);
  }

  function reveal(r) {
    const S = r.sub;
    const s = r.settings;
    const sys = sysOf(S.sys);
    const cards = shuffle(S.team.map((id) => S.plays[id]));
    const sab = cards.filter((c) => c === 'sab').length;
    const need = needFor(r, sys);
    const ok = sab < need;
    const before = S.power;
    S.power = Math.max(0, S.power - s.cost - (ok ? 0 : s.failCost));
    if (ok) S.fixed[sys.id] = true;
    S.rev = { cards, sys: sys.id, ok, sab, need, before, after: S.power };
    S.history.push({
      n: S.mission, captain: byId(r, S.captainId).name, team: S.team.map((id) => byId(r, id).name), sys: sys.id, ok, sab, need,
    });
    r.phase = 'sreveal';
    clearTimer(r);
    setTimer(r, 2 + cards.length * 1.3 + 3.5, () => afterReveal(r));
    sync(r);
  }

  function afterReveal(r) {
    if (r.phase !== 'sreveal') return;
    const S = r.sub;
    const R = S.rev;
    const sys = sysOf(R.sys);
    say(r, R.ok
      ? `${sys.name} berhasil diperbaiki (${R.sab} kartu sabotase${R.sab ? `, kurang dari ${R.need} yang dibutuhkan` : ''}).`
      : `Misi ${sys.name} GAGAL: ${R.sab} kartu sabotase terselip di tumpukan!`, R.ok ? 'sys' : 'bad');
    const spec = r.settings.specials;
    if (SYSTEMS.every((x) => S.fixed[x.id])) {
      if (spec) return toFinal(r, 'evil');
      return end(r, 'crew', 'Kelima sistem inti berhasil diperbaiki sebelum daya habis.', 'repair');
    }
    if (S.power <= 0) {
      if (spec) return toFinal(r, 'crew');
      return end(r, 'saboteur', 'Daya kapal habis sebelum semua sistem pulih.', 'power');
    }
    toTalk(r);
  }

  function toTalk(r) {
    const S = r.sub;
    r.phase = 'sdiscuss';
    S.ready = new Set();
    S.suspects = {};
    say(r, 'Diskusi di lobi utama dimulai. Siapa yang mencurigakan? Beri alibi, atau tuduh seseorang.');
    setTimer(r, r.settings.talkTime, () => toPick(r, false));
    sync(r);
  }

  function chat(r, me, d) {
    if (!['spick', 'saction', 'sreveal', 'sdiscuss', 'sfin'].includes(r.phase)) return;
    const text = String(d?.text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    const now = Date.now();
    if (!text || now - (me.lastChat || 0) < 500) return;
    me.lastChat = now;
    say(r, text, d.kind === 'alibi' ? 'alibi' : 'say', me);
    sync(r);
  }

  function suspect(r, me, d) {
    const S = r.sub;
    if (r.phase !== 'sdiscuss') return;
    const t = byId(r, d?.target);
    if (!t || t.gone || t.id === me.id) return;
    if (S.suspects[me.id] === t.id) delete S.suspects[me.id];
    else {
      S.suspects[me.id] = t.id;
      say(r, `${me.name} menuduh ${t.name} sebagai penyabot!`, 'accuse', me);
      fx(r, 'subpoint', { from: me.id, to: t.id });
    }
    sync(r);
  }

  function ready(r, me) {
    const S = r.sub;
    if (r.phase !== 'sdiscuss') return;
    S.ready.add(me.id);
    if (live(r).every((p) => S.ready.has(p.id))) {
      clearTimer(r);
      toPick(r, false);
    } else sync(r);
  }

  function end(r, winner, reason, how) {
    clearTimer(r);
    const S = r.sub;
    S.winner = winner;
    S.reason = reason;
    S.how = how || (winner === 'crew' ? 'repair' : 'power');
    r.phase = 'over';
    say(r, winner === 'crew' ? 'Awak kapal selamat!' : 'Para penyabot menang.');
    fx(r, 'subend', { winner });
    sync(r);
  }

  function remove(r, p) {
    const S = r.sub;
    p.gone = true;
    p.connected = false;
    p.socketId = null;
    say(r, `${p.name} meninggalkan kapal.`);
    if (r.hostId === p.id) r.hostId = r.players.find((q) => !q.gone)?.id;
    const act = active(r);
    if (!act.length) return;
    if (!sabAlive(r)) return end(r, 'crew', 'Semua penyabot meninggalkan kapal.');
    if (act.length < 3) return end(r, 'saboteur', 'Awak kapal terlalu sedikit untuk melanjutkan misi.');
    if (r.phase === 'sfin' && !S.final.done && S.final.pickerId === p.id) {
      const nx = finalPicker(r, S.final.type);
      if (nx) { S.final.pickerId = nx.id; S.final.sel = null; } else return resolveFinal(r);
    }
    if (r.phase === 'spick' && S.captainId === p.id) return autoPick(r);
    if (r.phase === 'saction' && S.team.includes(p.id)) {
      S.plays[p.id] = S.plays[p.id] || 'ok';
      if (S.team.every((id) => S.plays[id])) return reveal(r);
    }
    sync(r);
  }

  function settings(r, d) {
    const s = r.settings;
    s.maxPlayers = clamp(d.maxPlayers, Math.max(MIN_PLAYERS, r.players.length), 10, s.maxPlayers);
    s.saboteurs = clamp(d.saboteurs, 0, 2, s.saboteurs);
    s.power = clamp(d.power, 40, 300, s.power);
    s.cost = clamp(d.cost, 1, 50, s.cost);
    s.failCost = clamp(d.failCost, 0, 50, s.failCost);
    s.pickTime = clamp(d.pickTime, 15, 180, s.pickTime);
    s.actTime = clamp(d.actTime, 15, 120, s.actTime);
    s.talkTime = clamp(d.talkTime, 20, 300, s.talkTime);
    s.specials = d.specials === undefined ? s.specials : (+d.specials ? 1 : 0);
    s.finalTime = clamp(d.finalTime, 15, 120, s.finalTime);
  }

  function act(r, me, d) {
    if (!r.sub || !d) return;
    if (d.a === 'pick') pick(r, me, d);
    else if (d.a === 'send') send(r, me);
    else if (d.a === 'play') play(r, me, d);
    else if (d.a === 'chat') chat(r, me, d);
    else if (d.a === 'suspect') suspect(r, me, d);
    else if (d.a === 'ready') ready(r, me);
    else if (d.a === 'fselect') finalSelect(r, me, d);
    else if (d.a === 'fconfirm') finalConfirm(r, me);
  }

  return { view, start, skip, act, remove, settings, DEFAULTS, MIN_PLAYERS };
};
