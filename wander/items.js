// Item: rarity, validasi target, cooldown (1 item per giliran) dan efek.
const { ITEMS, RARITY, CFG } = require('./config');

function roll(rnd) {
  let n = rnd() * 100;
  let rarity = 'common';
  for (const [k, w] of RARITY) { if (n < w) { rarity = k; break; } n -= w; }
  const pool = Object.keys(ITEMS).filter((k) => ITEMS[k].rarity === rarity);
  return pool[Math.floor(rnd() * pool.length)];
}

// return {ok:true} atau {err}
function use(E, r, p, d) {
  const W = r.w;
  const T = W.turn;
  const key = d.item;
  const def = ITEMS[key];
  if (!def) return { err: 'Unknown item.' };
  if (def.target === 'passive') return { err: 'Shield works automatically.' };
  if (!p.w.items.includes(key)) return { err: 'You do not own that item.' };
  if (T.usedItem) return { err: 'Only one item per turn.' };
  if (!['roll', 'post'].includes(T.stage)) return { err: 'You cannot use items right now.' };
  let target = null;
  if (def.target === 'player') {
    target = E.byId(r, d.target);
    if (!target || target.id === p.id || target.gone) return { err: 'Choose another player as the target.' };
  }
  if (key === 'teleporter') {
    if (!p.w.stations.includes(d.tile) || d.tile === p.w.pos) return { err: 'Choose one of your unlocked Transport stations.' };
  }
  if (key === 'rocket' && p.w.buff.rocket) return { err: 'Rocket already armed.' };
  if (key === 'lucky' && p.w.buff.lucky) return { err: 'Lucky Dice already armed.' };
  if (key === 'double' && p.w.buff.double) return { err: 'Double Coins already armed.' };
  if (key === 'lucky' && T.stage !== 'roll') return { err: 'Lucky Dice must be used before rolling.' };
  if (key === 'rocket' && T.stage !== 'roll') return { err: 'Rocket must be used before rolling.' };
  p.w.items.splice(p.w.items.indexOf(key), 1);
  T.usedItem = true;
  p.w.c.itemsUsed++;
  E.log(r, `${p.name} used ${def.name}${target ? ` on ${target.name}` : ''}.`);
  E.fx(r, 'witem', { pid: p.id, item: key, target: target ? target.id : null });
  switch (key) {
    case 'rocket': p.w.buff.rocket = true; break;
    case 'lucky': p.w.buff.lucky = true; break;
    case 'double': p.w.buff.double = true; break;
    case 'banana':
      if (E.shield(r, target, 'Banana')) break;
      E.back(r, target, 2);
      break;
    case 'magnet':
      if (E.shield(r, target, 'Magnet')) break;
      E.pay(r, target, p, 100, 'Magnet');
      break;
    case 'swap': {
      if (E.shield(r, target, 'Swap Ticket')) break;
      const a = p.w.pos; p.w.pos = target.w.pos; target.w.pos = a;
      E.fx(r, 'wjump', { pid: p.id, to: p.w.pos });
      E.fx(r, 'wjump', { pid: target.id, to: target.w.pos });
      break;
    }
    case 'teleporter':
      E.jump(r, p, d.tile);
      break;
    default: break;
  }
  E.check(r, p);
  return { ok: true };
}
module.exports = { roll, use };
