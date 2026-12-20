// Skor akhir Wanderland (sesuai spesifikasi): 1 Star = 1000, 100 Coins = 10, aset bersih = 10%, item = 25, misi = poin misi.
const { PROPS, BIZ_KINDS, CFG } = require('./config');

function assetValue(W, pid, split) {
  let v = 0; let pv = 0;
  for (const [id, o] of Object.entries(W.props)) {
    if (o.o !== pid) continue;
    const def = PROPS[W.tileDef[id].prop];
    v += def.price;
    for (let i = 0; i < o.l; i++) v += CFG.UPGRADE_COST[i];
  }
  pv = v;
  for (const [id, o] of Object.entries(W.biz)) {
    if (o.o !== pid) continue;
    const def = BIZ_KINDS[W.tileDef[id].biz];
    v += def.inv;
    for (let i = 0; i < o.l; i++) v += Math.round(def.inv * CFG.BIZ_UPG_FRAC[i + 1]);
  }
  return split ? { prop: pv, biz: v - pv } : v;
}
function counts(W, pid) {
  return Object.values(W.props).filter((o) => o.o === pid).length + Object.values(W.biz).filter((o) => o.o === pid).length;
}
function score(W, p) {
  const w = p.w;
  const sp = assetValue(W, p.id, true); const asset = sp.prop + sp.biz;
  const parts = {
    stars: w.stars * CFG.POINTS.STAR,
    coins: Math.floor(w.coins / 100) * CFG.POINTS.PER100,
    assets: Math.floor(asset * CFG.POINTS.ASSET_RATE),
    items: w.items.length * CFG.POINTS.ITEM,
    missions: w.missionPoints,
  };
  const total = parts.stars + parts.coins + parts.assets + parts.items + parts.missions;
  return { id: p.id, total, parts, asset, propValue: sp.prop, bizValue: sp.biz, missionsDone: Object.keys(w.done).length, wealth: w.coins + asset, stars: w.stars, coins: w.coins, owned: counts(W, p.id), miniWins: w.c.miniWins, items: w.items.length, laps: w.laps };
}
function ranking(W, players) {
  const rows = players.map((p) => score(W, p));
  rows.sort((a, b) => b.total - a.total || b.stars - a.stars || b.wealth - a.wealth || b.owned - a.owned || b.miniWins - a.miniWins);
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
module.exports = { assetValue, counts, score, ranking };
