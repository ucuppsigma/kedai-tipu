// Misi Daily / Personal / World. Setiap misi punya id, tujuan, progres, hadiah, status dan validasi sisi server.
const { MISSIONS, PROPS, CFG } = require('./config');
const { REGIONS } = require('./config');

function def(id) {
  return [...MISSIONS.daily, ...MISSIONS.personal, ...MISSIONS.world].find((m) => m.id === id);
}
function groupOwned(W, pid) {
  return REGIONS.some((reg) => {
    const ids = Object.keys(PROPS).filter((k) => PROPS[k].region === reg.id);
    return ids.every((k) => Object.entries(W.props).some(([tid, o]) => W.tileDef[tid].prop === k && o.o === pid));
  });
}
function progress(W, p, id) {
  const w = p.w;
  switch (id) {
    case 'd_props': return w.c.propVisits;
    case 'd_item': return w.c.itemsUsed;
    case 'd_biz': return w.c.bizEarn;
    case 'p_biz3': return Object.values(W.biz).filter((o) => o.o === p.id).length;
    case 'p_regions4': return w.regions.size;
    case 'p_coins2000': return w.coins;
    case 'p_income': return 0;
    case 'w_regions': return w.regions.size;
    case 'w_group': return groupOwned(W, p.id) ? 1 : 0;
    case 'w_mini2': return w.c.miniWins;
    default: return 0;
  }
}
function setup(W, players, rnd) {
  W.daily = { cycle: 0 };
  W.worldClaim = {};
  for (const p of players) {
    const pool = MISSIONS.personal.filter((m) => !m.atEnd);
    const picks = rnd(pool).slice(0, 2).map((m) => m.id);
    picks.push('p_income');
    p.w.personal = picks;
    p.w.done = {};
  }
}
function resetDaily(W, players) {
  W.daily.cycle++;
  for (const p of players) {
    p.w.c.propVisits = 0; p.w.c.itemsUsed = 0; p.w.c.bizEarn = 0;
    for (const m of MISSIONS.daily) delete p.w.done[`${m.id}#${W.daily.cycle - 1}`];
  }
}
function key(W, id) { return id.startsWith('d_') ? `${id}#${W.daily.cycle}` : id; }

// Cek semua misi pemain; hadiah diberikan lewat E (atomik + tercatat).
function check(E, r, p) {
  const W = r.w;
  const list = [...MISSIONS.daily, ...MISSIONS.personal.filter((m) => p.w.personal.includes(m.id) && !m.atEnd), ...MISSIONS.world];
  for (const m of list) {
    const k = key(W, m.id);
    if (p.w.done[k]) continue;
    if (m.id.startsWith('w_') && W.worldClaim[m.id]) continue;
    if (progress(W, p, m.id) >= m.goal) complete(E, r, p, m, k);
  }
}
function complete(E, r, p, m, k) {
  const W = r.w;
  p.w.done[k] = true;
  if (m.id.startsWith('w_')) W.worldClaim[m.id] = p.id;
  p.w.missionPoints += m.points;
  if (m.reward.coins) E.coins(r, p, m.reward.coins, `Mission: ${m.text}`);
  if (m.reward.stars) E.stars(r, p, m.reward.stars, `Mission: ${m.text}`);
  E.log(r, `${p.name} completed mission "${m.text}"`);
  E.fx(r, 'wmission', { pid: p.id, text: m.text });
}
function finalCheck(E, r, players) {
  const W = r.w;
  const m = MISSIONS.personal.find((x) => x.id === 'p_income');
  const inc = players.map((p) => ({ p, v: E.bizIncome(r, p) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  if (inc.length && inc[0].p.w.personal.includes('p_income') && !inc[0].p.w.done.p_income) complete(E, r, inc[0].p, m, 'p_income');
}
function view(W, p) {
  const st = (m, id) => ({ id: m.id, text: m.text, goal: m.goal, progress: Math.min(m.goal, progress(W, p, m.id)), reward: m.reward, done: !!p.w.done[key(W, m.id)] });
  return {
    daily: MISSIONS.daily.map((m) => st(m, m.id)),
    personal: MISSIONS.personal.filter((m) => p.w.personal.includes(m.id)).map((m) => st(m, m.id)),
    world: MISSIONS.world.map((m) => ({ ...st(m, m.id), claimedBy: W.worldClaim[m.id] || null })),
  };
}
module.exports = { setup, resetDaily, check, finalCheck, view, def };
