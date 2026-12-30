// Kedai Tipu - server. Semua kartu dan peluru disimpan di server supaya tidak bisa diintip.
const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public'), { etag: true, setHeaders: (res, p) => { res.setHeader('Cache-Control', /\.(webp|png|jpe?g|mp3|ogg)$/i.test(p) ? 'public, max-age=3600' : 'no-cache'); } }));

const SPEED = Number(process.env.SPEED || 1); // dipakai tes otomatis
const rooms = new Map();
const COLORS = ['#c0392b', '#2e86c1', '#229954', '#d4ac0d', '#8e44ad', '#d35400', '#16a085', '#e75480', '#7f8c8d', '#5d6d1f'];
const NAMES = { K: 'King', Q: 'Queen', J: 'Jack', A: 'As' };
const DEFAULTS = {
  maxPlayers: 10, perRank: 0, prize: 100000000, handSize: 5, maxPlay: 3, jokers: 2, targets: ['K', 'Q', 'J', 'A'],
  gameMode: 'standar', unoOn: 1, unoChance: 20, unoDraws: 2, bossOn: 1, mode: 'revolver', chambers: 6, bullets: 1, chance: 25, turnTime: 45,
};

const clamp = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// ---------- skill (mode ilegal) ----------
const SKILLS = { eye: { target: true }, sleight: {}, swap: { target: true }, curse: { target: true }, charm: {}, peek: {}, hunter: {}, chaos: {}, blind: { target: true } };
const BLIND_CHANCE = 50; // peluang Telunjuk Takdir berhasil (%)
const SKILL_NAMES = { eye: 'Mata Elang', sleight: 'Tangan Dewa', swap: 'Rampas Takdir', curse: 'Peluru Terkutuk', charm: 'Jimat Nasib', peek: 'Mata Ketiga', hunter: 'Jejak Pemburu', chaos: 'Badai Kekacauan', blind: 'Telunjuk Takdir' };
const SKILL_IDS = Object.keys(SKILLS);
const MAX_SKILLS = 3;
const CURSE_BONUS = 0.3; // peluang tambahan kena tembak
const CHARM_SAVE = 0.5; // peluang peluru meleset
const RANK_ORDER = { A: 0, K: 1, Q: 2, J: 3, JOKER: 4 };
const sortHand = (p) => p.hand.sort((a, b) => RANK_ORDER[a.r] - RANK_ORDER[b.r]);
function pickSkill(have) {
  const pool = SKILL_IDS.filter((x) => !have.includes(x));
  const src = pool.length ? pool : SKILL_IDS;
  return src[crypto.randomInt(src.length)];
}
function giveSkills(p, n) {
  p.skills = [];
  for (let i = 0; i < n; i++) p.skills.push(pickSkill(p.skills));
}
const toast = (p, msg) => p.socketId && io.to(p.socketId).emit('toast', msg);
const privately = (p, data) => p.socketId && io.to(p.socketId).emit('skillresult', data);

const alive = (r) => r.players.filter((p) => p.alive);
const byId = (r, id) => r.players.find((p) => p.id === id);

// Jumlah kartu per jenis: otomatis = pemain hidup + 2 (4 orang = 6), minimal cukup untuk dibagikan.
function rankCount(r) {
  const s = r.settings;
  const n = alive(r).length;
  const needed = Math.ceil((n * s.handSize - s.jokers) / 4);
  return Math.max(s.perRank || n + 2, needed);
}

function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do c = Array.from({ length: 5 }, () => abc[crypto.randomInt(abc.length)]).join('');
  while (rooms.has(c));
  return c;
}

function nextAfter(r, id, ok) {
  const n = r.players.length;
  const start = r.players.findIndex((p) => p.id === id);
  for (let i = 1; i <= n; i++) {
    const p = r.players[(start + i + n) % n];
    if (ok(p)) return p;
  }
  return null;
}

function setTimer(r, seconds, fn) {
  clearTimeout(r.timer);
  const ms = (seconds * 1000) / SPEED;
  r.deadline = Date.now() + ms;
  r.timer = setTimeout(fn, ms);
}
function clearTimer(r) {
  clearTimeout(r.timer);
  r.deadline = 0;
}

function log(r, text) {
  r.log.push(text);
  if (r.log.length > 6) r.log.shift();
}
const fx = (r, type, data = {}) => io.to(r.code).emit('fx', { type, ...data });

function mustAccuse(r) {
  return !!r.lastPlay && !r.players.some((p) => p.alive && p.id !== r.turnId && p.hand.length);
}

function view(r, me) {
  const v = viewBase(r, me);
  v.skins = Object.fromEntries(r.players.map((p) => [p.color, p.skin | 0]));
  v.skinIds = Object.fromEntries(r.players.map((p) => [p.id, p.skin | 0]));
  return v;
}
function viewBase(r, me) {
  if (r.game === 'sub') return subGame.view(r, me);
  if (r.game === 'kecil') return kc.view(r, me);
  if (r.game === 'uno') return uno.view(r, me);
  return {
    code: r.code,
    phase: r.phase,
    you: me.id,
    hostId: r.hostId,
    settings: r.settings,
    round: r.round,
    target: ['deal', 'play', 'reveal', 'roulette', 'result'].includes(r.phase) ? r.target : null,
    shufflerId: r.shufflerId,
    turnId: r.turnId,
    pile: r.pile,
    deck: r.deck,
    claimed: r.claimed,
    lastPlay: r.lastPlay && { playerId: r.lastPlay.playerId, count: r.lastPlay.cards.length },
    reveal: r.reveal,
    roulette: r.roulette,
    winnerId: r.winnerId,
    bossResult: r.bossResult || null,
    boss: r.boss && {
      playerId: r.boss.playerId, wins: r.boss.wins, round: r.boss.round, stage: r.boss.stage, result: r.boss.result, reason: r.boss.reason,
      hand: r.boss.hand, hidden: r.boss.hidden, deckLeft: r.boss.deck.length, pTotal: bjTotal(r.boss.hand),
      dealer: r.boss.dealer.map((c, i) => (i === 1 && r.boss.hidden ? null : c)),
      dTotal: r.boss.dealer.length ? bjTotal(r.boss.hidden ? [r.boss.dealer[0]] : r.boss.dealer) : 0,
    },
    mustAccuse: r.phase === 'play' && mustAccuse(r),
    msLeft: r.deadline ? Math.max(0, r.deadline - Date.now()) : 0,
    log: r.log,
    hand: me.hand,
    skills: me.skills,
    extras: me.extras,
    // pemain yang sudah tersingkir boleh mengintip tangan pemain yang masih hidup
    spy: !me.alive && !['lobby', 'intro', 'over', 'bossintro', 'boss'].includes(r.phase)
      ? r.players.filter((p) => p.alive).map((p) => ({
        id: p.id,
        hand: p.hand.map((c) => ({ id: c.id, r: c.r })),
        sel: r.phase === 'play' && r.turnId === p.id ? (p.sel || []).filter((id) => p.hand.some((c) => c.id === id)) : [],
        extras: p.extras.map((c) => ({ k: c.k, c: c.c })),
        skills: p.skills.slice(),
      }))
      : null,
    players: r.players.map((p) => ({
      id: p.id, name: p.name, color: p.color, alive: p.alive, connected: p.connected,
      cards: p.hand.length, shots: p.shots, sk: p.skills.length,
    })),
  };
}
function syncDead(r) {
  for (const p of r.players) if (!p.alive && p.socketId) io.to(p.socketId).emit('state', view(r, p));
}
function sync(r) {
  for (const p of r.players) if (p.socketId) io.to(p.socketId).emit('state', view(r, p));
}

// ---------- alur permainan ----------
function startGame(r) {
  const s = r.settings;
  for (const p of r.players) {
    p.alive = true;
    p.shots = 0;
    p.hand = [];
    p.curse = false;
    p.shield = false;
    p.bounty = false;
    p.nextBonus = false;
    giveSkills(p, s.gameMode === 'ilegal' ? 2 : 0);
    const slots = shuffle([...Array(s.chambers).keys()]);
    p.bulletSlots = new Set(slots.slice(0, s.bullets));
  }
  r.round = 0;
  r.winnerId = null;
  r.boss = null;
  r.bossResult = null;
  r.log = [];
  r.shufflerId = r.players[crypto.randomInt(r.players.length)].id;
  // cerita pembuka dulu, baru ronde 1
  r.phase = 'intro';
  r.target = null;
  r.turnId = null;
  r.lastPlay = null;
  r.deck = null;
  r.pile = 0;
  r.skips = new Set();
  setTimer(r, 60, () => startRound(r, true)); // cutscene maks 60 detik
  sync(r);
}

function startRound(r, first = false) {
  const living = alive(r);
  if (living.length <= 1) return endGame(r);
  if (!first) r.shufflerId = nextAfter(r, r.shufflerId, (p) => p.alive).id;
  r.round++;
  r.phase = 'shuffle';
  r.target = null;
  r.turnId = null;
  r.lastPlay = null;
  r.reveal = null;
  r.roulette = null;
  r.pile = 0;
  r.claimed = 0;
  r.deck = null;
  for (const p of r.players) {
    p.curse = false;
    p.shield = false;
    p.extras = [];
    p.bounty = false;
  }
  // tiap ronde baru: 1 skill acak untuk pemain hidup (maks 3 disimpan)
  if (r.settings.gameMode === 'ilegal' && !first) {
    for (const p of alive(r)) if (p.skills.length < MAX_SKILLS) p.skills.push(pickSkill(p.skills));
  }
  if (!byId(r, r.shufflerId)?.alive) r.shufflerId = nextAfter(r, r.shufflerId, (p) => p.alive).id;
  for (const p of r.players) p.hand = [];
  log(r, `Ronde ${r.round}: ${byId(r, r.shufflerId).name} mengocok kartu.`);
  setTimer(r, byId(r, r.shufflerId).connected ? 15 : 3, () => deal(r));
  sync(r);
}

function deal(r, forced = false) {
  if (r.phase !== 'shuffle' && !forced) return;
  const s = r.settings;
  const living = alive(r);
  const perRank = rankCount(r);
  r.deck = { perRank, jokers: s.jokers };
  r.claimed = 0;
  const deck = [];
  let n = 0;
  const add = (rank) => deck.push({ id: `${r.round}-${n++}`, r: rank });
  for (const rank of ['K', 'Q', 'J', 'A']) for (let i = 0; i < perRank; i++) add(rank);
  for (let i = 0; i < s.jokers; i++) add('JOKER');
  shuffle(deck);
  const order = { A: 0, K: 1, Q: 2, J: 3, JOKER: 4 };
  for (const p of living) p.hand = deck.splice(0, s.handSize).sort((a, b) => order[a.r] - order[b.r]);
  // kartu ekstra (mode ilegal): beberapa undian per pemain, tiap undian belum tentu dapat
  if (!forced && s.gameMode === 'ilegal' && s.unoOn) {
    const colors = ['red', 'yellow', 'green', 'blue'];
    let x = 0;
    for (const p of living) {
      p.extras = [];
      for (let i = 0; i < s.unoDraws; i++) {
        if (crypto.randomInt(100) >= s.unoChance) continue;
        p.extras.push({ id: `${r.round}-x${x++}`, k: crypto.randomInt(2) ? 'reverse' : 'skip', c: colors[crypto.randomInt(4)] });
      }
    }
  }
  r.target = s.targets[crypto.randomInt(s.targets.length)];
  // Jejak Pemburu: pemain yang berhasil menuduh ronde lalu dijamin pegang >= 2 kartu target
  for (const p of living) {
    if (!p.nextBonus) continue;
    p.nextBonus = false;
    const have = () => p.hand.filter((c) => c.r === r.target).length;
    while (have() < 2) {
      const mine = p.hand.findIndex((c) => c.r !== r.target && c.r !== 'JOKER');
      if (mine < 0) break;
      const fromDeck = deck.findIndex((c) => c.r === r.target);
      if (fromDeck >= 0) {
        [p.hand[mine], deck[fromDeck]] = [deck[fromDeck], p.hand[mine]];
        continue;
      }
      const donor = living.find((q) => q !== p && !q.nextBonus && q.hand.some((c) => c.r === r.target));
      if (!donor) break;
      const di = donor.hand.findIndex((c) => c.r === r.target);
      [p.hand[mine], donor.hand[di]] = [donor.hand[di], p.hand[mine]];
    }
    p.hand.sort((a, b) => order[a.r] - order[b.r]);
    for (const q of living) q.hand.sort((a, b) => order[a.r] - order[b.r]);
    privately(p, { skill: 'hunter', text: `Jejak Pemburu: kamu dijamin memegang minimal 2 kartu ${NAMES[r.target]} ronde ini.` });
  }
  r.phase = 'deal';
  fx(r, 'shuffle');
  log(r, `Penjaga bar: "Kartu ronde ini ${NAMES[r.target]}!"`);
  setTimer(r, 4, () => {
    r.phase = 'play';
    startTurn(r, r.shufflerId);
  });
  sync(r);
}

function startTurn(r, id) {
  r.turnId = id;
  for (const q of r.players) q.sel = [];
  const p = byId(r, id);
  setTimer(r, p.connected ? r.settings.turnTime : 8, () => autoMove(r));
  sync(r);
}

function autoMove(r) {
  if (r.phase !== 'play') return;
  const p = byId(r, r.turnId);
  if (mustAccuse(r) || !p.hand.length) return accuse(r, p);
  play(r, p, [p.hand[crypto.randomInt(p.hand.length)].id]);
}

function play(r, p, ids) {
  if (r.phase !== 'play' || r.turnId !== p.id || mustAccuse(r)) return;
  if (!Array.isArray(ids)) return;
  const unique = [...new Set(ids)];
  if (unique.length < 1 || unique.length > r.settings.maxPlay) return;
  const cards = unique.map((id) => p.hand.find((c) => c.id === id));
  if (cards.some((c) => !c)) return;
  p.hand = p.hand.filter((c) => !unique.includes(c.id));
  p.sel = [];
  r.lastPlay = { playerId: p.id, cards };
  r.pile += cards.length;
  r.claimed += cards.length;
  log(r, `${p.name} melempar ${cards.length} kartu "${NAMES[r.target]}".`);
  fx(r, 'throw', { from: p.id, count: cards.length });
  const next = nextAfter(r, p.id, (q) => q.alive && q.hand.length);
  if (next && next.id !== p.id) return startTurn(r, next.id);
  // semua kartu habis dan tinggal pemain ini: pemain hidup berikutnya wajib menuduh
  startTurn(r, nextAfter(r, p.id, (q) => q.alive).id);
}

function accuse(r, p) {
  if (r.phase !== 'play' || r.turnId !== p.id || !r.lastPlay) return;
  const accused = byId(r, r.lastPlay.playerId);
  const lied = r.lastPlay.cards.some((c) => c.r !== r.target && c.r !== 'JOKER');
  const loser = lied ? accused : p;
  if (lied && p.bounty) {
    p.nextBonus = true;
    privately(p, { skill: 'hunter', text: 'Tuduhanmu berhasil! Ronde depan kamu dapat minimal 2 kartu yang diminta bartender.' });
  }
  r.phase = 'reveal';
  r.turnId = null;
  r.reveal = { accuserId: p.id, accusedId: accused.id, cards: r.lastPlay.cards, lied, loserId: loser.id };
  log(r, `${p.name} menuduh ${accused.name}: ${lied ? 'BOHONG!' : 'ternyata jujur.'}`);
  fx(r, 'accuse');
  const other = loser.id === accused.id ? p : accused;
  setTimer(r, 4.5, () => startRoulette(r, loser.id, other.id));
  sync(r);
}

function odds(r, p) {
  const s = r.settings;
  let b = s.mode === 'tetap' ? s.chance : (s.bullets / Math.max(1, s.chambers - p.shots)) * 100;
  if (p.curse) b += (100 - b) * CURSE_BONUS;
  if (p.shield) b *= 1 - CHARM_SAVE;
  return Math.round(b);
}

function startRoulette(r, id, otherId = null, n = 1) {
  const p = byId(r, id);
  if (!p || !p.alive) return startRound(r);
  r.phase = 'roulette';
  r.roulette = { playerId: id, odds: odds(r, p), bang: null, curse: p.curse, shield: p.shield, saved: false, otherId, n, skipped: false, card: null };
  setTimer(r, p.connected ? 15 : 3, () => pull(r));
  sync(r);
}

function pull(r) {
  if (r.phase !== 'roulette') return;
  const p = byId(r, r.roulette.playerId);
  const s = r.settings;
  let bang = s.mode === 'tetap' ? crypto.randomInt(100) < s.chance : p.bulletSlots.has(p.shots);
  if (!bang && p.curse && crypto.randomInt(100) < CURSE_BONUS * 100) bang = true;
  let saved = false;
  if (bang && p.shield && crypto.randomInt(100) < CHARM_SAVE * 100) {
    bang = false;
    saved = true;
  }
  p.shots++;
  r.roulette.bang = bang;
  r.roulette.saved = saved;
  r.phase = 'result';
  if (bang) {
    p.alive = false;
    p.hand = [];
    log(r, `DOR! ${p.name} tersingkir.`);
  } else log(r, saved ? `Jimat Nasib menyelamatkan ${p.name}!` : `Klik... ${p.name} selamat.`);
  fx(r, bang ? 'bang' : 'click');
  setTimer(r, 4.5, () => startRound(r));
  sync(r);
}

function useSkill(r, p, d) {
  if (r.settings.gameMode !== 'ilegal' || r.phase !== 'play' || r.turnId !== p.id) return toast(p, 'Skill hanya bisa dipakai saat giliranmu.');
  const id = d?.id;
  const rule = SKILLS[id];
  if (!rule || !p.skills.includes(id)) return;
  let t = null;
  if (rule.target) {
    t = byId(r, d.target);
    if (!t || !t.alive || t.id === p.id) return toast(p, 'Pilih lawan yang masih hidup.');
  }
  let text = '';
  if (id === 'eye') {
    if (!t.hand.length) return toast(p, `${t.name} sudah tidak punya kartu.`);
    const n = t.hand.filter((c) => c.r === r.target).length;
    const j = t.hand.filter((c) => c.r === 'JOKER').length;
    text = `${t.name} memegang ${n} kartu ${NAMES[r.target]} dan ${j} Joker (dari ${t.hand.length} kartu).`;
  } else if (id === 'sleight') {
    const pool = p.hand.filter((c) => c.r !== r.target && c.r !== 'JOKER');
    if (!pool.length) return toast(p, `Kartumu sudah semuanya ${NAMES[r.target]} atau Joker.`);
    const c = pool[crypto.randomInt(pool.length)];
    text = `Satu kartu ${NAMES[c.r]}-mu berubah menjadi ${NAMES[r.target]}!`;
    c.r = r.target;
    c.id += '*';
    sortHand(p);
  } else if (id === 'swap') {
    if (!p.hand.length || !t.hand.length) return toast(p, 'Kamu atau lawanmu tidak punya kartu untuk ditukar.');
    const i = crypto.randomInt(p.hand.length);
    const j = crypto.randomInt(t.hand.length);
    [p.hand[i], t.hand[j]] = [t.hand[j], p.hand[i]];
    text = `Kamu merampas ${NAMES[p.hand[i].r]} dari ${t.name} dan memberinya ${NAMES[t.hand[j].r]}.`;
    sortHand(p);
    sortHand(t);
    privately(t, { skill: id, text: `${p.name} menukar paksa salah satu kartumu!` });
  } else if (id === 'curse') {
    t.curse = true;
    text = `${t.name} lebih berbahaya saat roulette ronde ini.`;
  } else if (id === 'charm') {
    p.shield = true;
    text = 'Jimat aktif: kalau kamu kena roulette ronde ini, 50% peluru meleset.';
  } else if (id === 'hunter') {
    if (p.bounty) return toast(p, 'Jejak Pemburu sudah aktif ronde ini.');
    p.bounty = true;
    text = 'Aktif. Kalau tuduhanmu berhasil ronde ini, ronde depan kamu dapat minimal 2 kartu target.';
  } else if (id === 'chaos') {
    shuffle(r.players);
    r.shufflerId = r.players.find((q) => q.alive).id;
    r.lastPlay = null;
    r.pile = 0;
    text = 'Kekacauan! Urutan duduk, kartu, dan perintah bartender diacak ulang.';
  } else if (id === 'blind') {
    text = `Kamu menunjuk ${t.name} tanpa bukti. Peluang berhasil ${BLIND_CHANCE}%...`;
  } else if (id === 'peek') {
    if (!r.lastPlay || r.lastPlay.playerId === p.id) return toast(p, 'Belum ada kartu yang dilempar.');
    const c = r.lastPlay.cards[crypto.randomInt(r.lastPlay.cards.length)];
    text = `Salah satu kartu lemparan ${byId(r, r.lastPlay.playerId).name}: ${NAMES[c.r]}.`;
  }
  p.skills.splice(p.skills.indexOf(id), 1);
  log(r, `${p.name} memakai ${SKILL_NAMES[id]}${t ? ` pada ${t.name}` : ''}.`);
  fx(r, 'skill', { skill: id, from: p.id, to: t ? t.id : null });
  privately(p, { skill: id, text });
  sync(r);
  if (id === 'chaos') deal(r, true);
  if (id === 'blind') blindAccuse(r, p, t);
}

function blindAccuse(r, p, t) {
  const lied = crypto.randomInt(100) < BLIND_CHANCE;
  const loser = lied ? t : p;
  if (lied && p.bounty) {
    p.nextBonus = true;
    privately(p, { skill: 'hunter', text: 'Tuduhanmu berhasil! Ronde depan kamu dapat minimal 2 kartu yang diminta bartender.' });
  }
  r.phase = 'reveal';
  r.turnId = null;
  r.reveal = { accuserId: p.id, accusedId: t.id, cards: [], lied, loserId: loser.id, blind: true, chance: BLIND_CHANCE };
  log(r, `${p.name} menuduh ${t.name} secara buta: ${lied ? 'KENA!' : 'MELESET!'}`);
  const other = loser.id === t.id ? p : t;
  setTimer(r, 6, () => startRoulette(r, loser.id, other.id));
  sync(r);
}

function useExtra(r, p, d) {
  if (r.phase !== 'roulette' || r.roulette.playerId !== p.id) return;
  const card = p.extras.find((c) => c.id === d?.id);
  if (!card) return;
  const other = byId(r, r.roulette.otherId);
  if (card.k === 'reverse') {
    if (!other || !other.alive) return toast(p, 'Tidak ada lawan untuk dibalikkan.');
    p.extras = p.extras.filter((c) => c !== card);
    log(r, `${p.name} memakai Kartu Balik! Roulette berpindah ke ${other.name}.`);
    fx(r, 'extra', { kind: 'reverse', color: card.c, from: p.id, to: other.id });
    startRoulette(r, other.id, p.id, r.roulette.n + 1);
  } else {
    p.extras = p.extras.filter((c) => c !== card);
    r.roulette.skipped = true;
    r.roulette.bang = false;
    r.roulette.card = { k: card.k, c: card.c };
    r.phase = 'result';
    log(r, `${p.name} memakai Kartu Lewati dan lolos dari pelatuk.`);
    fx(r, 'extra', { kind: 'skip', color: card.c, from: p.id, to: null });
    setTimer(r, 4.5, () => startRound(r));
    sync(r);
  }
}

// ---------- boss fight: blackjack melawan bartender (mode ilegal) ----------
const BJ_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
function bjDeck() {
  const d = [];
  for (const s of ['S', 'H', 'D', 'C']) for (const k of BJ_RANKS) d.push({ k, s });
  return shuffle(d);
}
function bjTotal(hand) {
  let t = 0;
  let aces = 0;
  for (const c of hand) {
    if (c.k === 'A') { aces++; t += 11; } else if ('JQK'.includes(c.k)) t += 10; else t += Number(c.k);
  }
  while (t > 21 && aces > 0) { t -= 10; aces--; }
  return t;
}
function startBoss(r, p) {
  r.boss = { playerId: p.id, wins: { p: 0, b: 0 }, round: 0, deck: [], hand: [], dealer: [], hidden: true, stage: 'idle', result: null, reason: '' };
  r.phase = 'bossintro';
  r.target = null;
  r.lastPlay = null;
  r.reveal = null;
  r.roulette = null;
  r.turnId = null;
  for (const q of r.players) q.hand = [];
  r.skips = new Set();
  log(r, 'Bartender menantang pemain terakhir bermain blackjack!');
  setTimer(r, 120, () => bossRound(r));
  sync(r);
}
function bossRound(r) {
  const b = r.boss;
  if (!b || !['bossintro', 'boss'].includes(r.phase)) return;
  b.round++;
  b.deck = bjDeck();
  b.hand = [b.deck.pop(), b.deck.pop()];
  b.dealer = [b.deck.pop(), b.deck.pop()];
  b.hidden = true;
  b.result = null;
  b.reason = '';
  r.phase = 'boss';
  fx(r, 'bjdeal');
  if (bjTotal(b.hand) === 21) {
    b.stage = 'wait';
    sync(r);
    return setTimer(r, 1.8, () => bossDealer(r));
  }
  b.stage = 'player';
  setTimer(r, byId(r, b.playerId).connected ? 30 : 2, () => bossStand(r));
  sync(r);
}
function bossHit(r) {
  const b = r.boss;
  if (!b || r.phase !== 'boss' || b.stage !== 'player') return;
  b.hand.push(b.deck.pop());
  fx(r, 'bjdraw', { who: 'p' });
  const t = bjTotal(b.hand);
  if (t >= 21) {
    b.stage = 'wait';
    sync(r);
    return setTimer(r, 1.3, () => (t > 21 ? bossResolve(r) : bossDealer(r)));
  }
  setTimer(r, 30, () => bossStand(r));
  sync(r);
}
function bossStand(r) {
  const b = r.boss;
  if (!b || r.phase !== 'boss' || b.stage !== 'player') return;
  bossDealer(r);
}
function bossDealer(r) {
  const b = r.boss;
  b.stage = 'dealer';
  b.hidden = false;
  fx(r, 'bjflip');
  sync(r);
  const step = () => {
    if (bjTotal(b.hand) <= 21 && bjTotal(b.dealer) < 17) {
      b.dealer.push(b.deck.pop());
      fx(r, 'bjdraw', { who: 'b' });
      sync(r);
      setTimer(r, 1.2, step);
    } else bossResolve(r);
  };
  setTimer(r, 1.4, step);
}
function bossResolve(r) {
  const b = r.boss;
  b.hidden = false;
  b.stage = 'result';
  const pv = bjTotal(b.hand);
  const dv = bjTotal(b.dealer);
  b.result = pv > 21 ? 'lose' : dv > 21 ? 'win' : pv > dv ? 'win' : pv < dv ? 'lose' : 'push';
  b.reason = pv > 21 ? 'bust' : dv > 21 ? 'dealerbust' : '';
  if (b.result === 'win') b.wins.p++;
  if (b.result === 'lose') b.wins.b++;
  log(r, `Blackjack ronde ${b.round}: ${pv} lawan ${dv} (${b.result === 'win' ? 'pemain menang' : b.result === 'lose' ? 'bartender menang' : 'seri'}).`);
  fx(r, 'bjresult', { result: b.result });
  setTimer(r, 4.5, () => {
    if (b.wins.p >= 2) bossEnd(r, true);
    else if (b.wins.b >= 2) bossEnd(r, false);
    else bossRound(r);
  });
  sync(r);
}
function bossEnd(r, won) {
  clearTimer(r);
  const p = byId(r, r.boss.playerId);
  r.bossResult = won ? 'win' : 'lose';
  r.phase = 'over';
  r.turnId = null;
  r.winnerId = won ? p.id : null;
  log(r, won ? `${p.name} mengalahkan bartender!` : 'Bartender menang. Pemain pulang dengan tangan kosong.');
  fx(r, won ? 'win' : 'bossLose');
  sync(r);
}

function endGame(r) {
  clearTimer(r);
  r.turnId = null;
  const last = alive(r)[0];
  if (last && r.settings.gameMode === 'ilegal' && r.settings.bossOn && !r.boss) return startBoss(r, last);
  if (r.boss && !r.bossResult) r.bossResult = 'lose';
  r.phase = 'over';
  r.winnerId = r.bossResult === 'lose' ? null : last?.id || null;
  fx(r, 'win');
  sync(r);
}

function removePlayer(r, p) {
  const inGame = !['lobby', 'over'].includes(r.phase);
  if (r.game === 'uno' && (inGame || r.phase === 'over')) {
    uno.remove(r, p);
    p.connected = false; p.socketId = null;
    if (r.hostId === p.id) r.hostId = r.players.find((q) => !q.gone)?.id;
    if (!r.players.some((q) => !q.gone)) {
      clearTimer(r);
      rooms.delete(r.code);
    } else sync(r);
    return;
  }
  if (r.game === 'kecil' && (inGame || r.phase === 'over')) {
    kc.remove(r, p);
    if (!r.players.some((q) => !q.gone)) {
      clearTimer(r);
      rooms.delete(r.code);
    } else sync(r);
    return;
  }
  if (inGame && r.game === 'sub') {
    subGame.remove(r, p);
    if (!r.players.some((q) => !q.gone)) {
      clearTimer(r);
      rooms.delete(r.code);
    } else sync(r);
    return;
  }
  if (inGame) {
    // keluar di tengah game = tersingkir, ronde diulang
    const wasAlive = p.alive;
    p.alive = false;
    p.hand = [];
    p.gone = true;
    p.connected = false;
    p.socketId = null;
    log(r, `${p.name} keluar dari bar.`);
    if (r.hostId === p.id) r.hostId = r.players.find((q) => !q.gone)?.id;
    if (wasAlive) {
      if (alive(r).length <= 1) endGame(r);
      else if (r.phase !== 'intro') {
        clearTimer(r);
        startRound(r);
      }
    }
  } else {
    r.players = r.players.filter((q) => q !== p);
    if (r.hostId === p.id) r.hostId = r.players[0]?.id;
  }
  if (!r.players.some((q) => !q.gone)) {
    clearTimer(r);
    rooms.delete(r.code);
  } else sync(r);
}

const subGame = require('./sub')({ io, shuffle, clamp, setTimer, clearTimer, byId, nextAfter, sync });
const uno = require('./uno/engine')({ io, shuffle, clamp, setTimer, clearTimer, byId, sync });
const kc = require('./kecil')({ io, shuffle, clamp, setTimer, clearTimer, byId, sync });

// ---------- koneksi ----------
io.on('connection', (socket) => {
  let room = null;
  let me = null;
  const fail = (cb, msg) => typeof cb === 'function' && cb({ error: msg });

  function attach(r, p, cb) {
    room = r;
    me = p;
    p.socketId = socket.id;
    p.connected = true;
    clearTimeout(p.dropTimer);
    clearTimeout(r.emptyTimer);
    socket.join(r.code);
    if (typeof cb === 'function') cb({ code: r.code, token: p.token });
    sync(r);
  }

  const validSkin = (n) => Number.isInteger(n) && n >= 0 && n < 8;
  function makePlayer(r, name, skin) {
    const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Tamu';
    const used = new Set(r.players.map((p) => p.color));
    return {
      id: crypto.randomUUID().slice(0, 8), token: crypto.randomUUID(), name: clean,
      color: COLORS.find((c) => !used.has(c)), skin: validSkin(skin) ? skin : r.players.length % 8, alive: true, connected: true, hand: [], shots: 0, skills: [], extras: [], curse: false, shield: false, bounty: false, nextBonus: false,
    };
  }

  socket.on('create', (d, cb) => {
    if (room) return;
    const r = { code: newCode(), phase: 'lobby', players: [], settings: { ...DEFAULTS }, log: [], round: 0, pile: 0 };
    if (d?.mode === 'ilegal') r.settings.gameMode = 'ilegal';
    if (d?.mode === 'sub') {
      r.game = 'sub';
      r.settings = { ...subGame.DEFAULTS };
    }
    if (d?.mode === 'kecil') {
      r.game = 'kecil';
      r.settings = { ...kc.DEFAULTS };
    }
    if (d?.mode === 'uno') {
      r.game = 'uno';
      r.settings = { ...uno.DEFAULTS };
    }
    const p = makePlayer(r, d?.name, d?.skin);
    r.hostId = p.id;
    r.players.push(p);
    rooms.set(r.code, r);
    attach(r, p, cb);
  });

  socket.on('join', (d, cb) => {
    if (room) return;
    const r = rooms.get(String(d?.code || '').toUpperCase().trim());
    if (!r) return fail(cb, 'Kode room tidak ditemukan.');
    if (r.phase !== 'lobby') return fail(cb, 'Game di room ini sudah mulai.');
    if (r.players.length >= r.settings.maxPlayers) return fail(cb, 'Room sudah penuh.');
    const p = makePlayer(r, d?.name, d?.skin);
    r.players.push(p);
    attach(r, p, cb);
  });

  socket.on('resume', (d, cb) => {
    if (room) return;
    const r = rooms.get(String(d?.code || ''));
    const p = r?.players.find((q) => q.token === d?.token && !q.gone);
    if (!p) return fail(cb, 'Sesi sudah berakhir.');
    attach(r, p, cb);
  });

  const on = (event, fn) => socket.on(event, (d) => {
    if (room && me && me.socketId === socket.id) fn(d);
  });
  const isHost = () => room.hostId === me.id;

  on('skin', (d) => {
    if (!validSkin(d?.i)) return;
    me.skin = d.i; sync(room);
  });
  on('taunt', (d) => {
    const i = d?.i;
    if (!Number.isInteger(i) || i < 0 || i > 4) return;
    const now = Date.now();
    if (me._tt && now - me._tt < 1400) return;
    me._tt = now;
    for (const q of room.players) if (q.socketId) io.to(q.socketId).emit('taunt', { pid: me.id, i, skin: me.skin | 0, name: me.name });
  });

  on('settings', (d) => {
    if (!isHost() || room.phase !== 'lobby' || !d) return;
    if (room.game === 'sub') {
      subGame.settings(room, d);
      return sync(room);
    }
    if (room.game === 'kecil') {
      kc.settings(room, d);
      return sync(room);
    }
    if (room.game === 'uno') {
      uno.settings(room, d);
      return sync(room);
    }
    const s = room.settings;
    s.maxPlayers = clamp(d.maxPlayers, Math.max(2, room.players.length), 10, s.maxPlayers);
    s.handSize = clamp(d.handSize, 2, 7, s.handSize);
    s.maxPlay = clamp(d.maxPlay, 1, 4, s.maxPlay);
    s.perRank = clamp(d.perRank, 0, 20, s.perRank);
    s.prize = clamp(d.prize, 0, 1e12, s.prize);
    s.jokers = clamp(d.jokers, 0, 8, s.jokers);
    s.chambers = clamp(d.chambers, 2, 8, s.chambers);
    s.bullets = clamp(d.bullets, 1, s.chambers, Math.min(s.bullets, s.chambers));
    s.chance = clamp(d.chance, 1, 100, s.chance);
    s.turnTime = clamp(d.turnTime, 15, 120, s.turnTime);
    if (d.mode === 'revolver' || d.mode === 'tetap') s.mode = d.mode;
    if (d.gameMode === 'standar' || d.gameMode === 'ilegal') s.gameMode = d.gameMode;
    s.unoOn = clamp(d.unoOn, 0, 1, s.unoOn);
    s.unoChance = clamp(d.unoChance, 1, 100, s.unoChance);
    s.unoDraws = clamp(d.unoDraws, 1, 3, s.unoDraws);
    s.bossOn = clamp(d.bossOn, 0, 1, s.bossOn);
    if (Array.isArray(d.targets)) {
      const t = ['K', 'Q', 'J', 'A'].filter((x) => d.targets.includes(x));
      if (t.length) s.targets = t;
    }
    sync(room);
  });
  on('start', () => {
    if (!isHost() || room.phase !== 'lobby') return;
    if (room.game === 'sub') {
      if (room.players.length >= subGame.MIN_PLAYERS) subGame.start(room);
      return;
    }
    if (room.game === 'kecil') {
      if (kc.canStart(room)) kc.start(room);
      else socket.emit('kerr', `Butuh minimal ${kc.MIN_PLAYERS} pemain.`);
      return;
    }
    if (room.game === 'uno') {
      if (!uno.start(room)) socket.emit('uerr', 'Butuh minimal 2 pemain.');
      return;
    }
    if (room.players.length < 2) return;
    startGame(room);
  });
  on('skip', () => {
    if (room.game === 'sub') return subGame.skip(room, me);
    if (room.phase === 'bossintro') {
      if (room.boss?.playerId === me.id) bossRound(room);
      return;
    }
    if (room.phase !== 'intro') return;
    room.skips.add(me.id);
    if (room.players.every((p) => !p.connected || room.skips.has(p.id))) startRound(room, true);
  });
  on('sub', (d) => room.game === 'sub' && subGame.act(room, me, d));
  on('u', (d) => room.game === 'uno' && uno.act(room, me, d));
  on('k', (d) => room.game === 'kecil' && kc.act(room, me, d));
  on('shuffle', () => room.shufflerId === me.id && deal(room));
  on('play', (d) => play(room, me, d?.ids));
  on('skill', (d) => useSkill(room, me, d));
  on('extra', (d) => useExtra(room, me, d));
  on('select', (d) => {
    if (room.phase !== 'play' || room.turnId !== me.id || !Array.isArray(d?.ids)) return;
    me.sel = [...new Set(d.ids)].filter((id) => me.hand.some((c) => c.id === id)).slice(0, room.settings.maxPlay);
    syncDead(room);
  });
  on('accuse', () => accuse(room, me));
  on('bjhit', () => room.boss?.playerId === me.id && bossHit(room));
  on('bjstand', () => room.boss?.playerId === me.id && bossStand(room));
  on('pull', () => room.phase === 'roulette' && room.roulette.playerId === me.id && pull(room));
  on('again', () => {
    if (!isHost() || room.phase !== 'over') return;
    room.players = room.players.filter((p) => !p.gone);
    if (room.game === 'uno') {
      uno.reset(room);
      return sync(room);
    }
    if (room.game === 'kecil') {
      kc.reset(room);
      return sync(room);
    }
    for (const p of room.players) Object.assign(p, { alive: true, hand: [], shots: 0, skills: [], extras: [], curse: false, shield: false });
    room.phase = 'lobby';
    room.log = [];
    room.boss = null;
    room.bossResult = null;
    room.sub = null;
    sync(room);
  });
  on('leave', () => {
    socket.leave(room.code);
    removePlayer(room, me);
    room = me = null;
  });

  socket.on('disconnect', () => {
    if (!room || !me || me.socketId !== socket.id) return;
    const r = room;
    const p = me;
    p.connected = false;
    p.socketId = null;
    if (r.phase === 'lobby') p.dropTimer = setTimeout(() => removePlayer(r, p), 30000);
    if ((r.game === 'uno' || r.game === 'kecil') && r.hostId === p.id && r.phase !== 'lobby') {
      const nh = r.players.find((q) => !q.gone && q.connected);
      if (nh) r.hostId = nh.id;
    }
    if (!r.players.some((q) => q.connected)) {
      r.emptyTimer = setTimeout(() => {
        clearTimer(r);
        rooms.delete(r.code);
      }, 5 * 60000);
    }
    sync(r);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, process.env.IP, () => console.log(`Kedai Tipu jalan di http://localhost:${PORT}`));
