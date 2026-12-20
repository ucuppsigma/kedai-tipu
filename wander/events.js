// Event acak (personal), event dunia (global), dan efek yang dibawa kartu Chaos/Lucky.
const { WORLD_EVENTS, REGIONS, CFG } = require('./config');
const items = require('./items');

const RANDOM = ['festival', 'treasure', 'boom', 'package', 'tax'];
const RANDOM_NAMES = { festival: 'Festival Discount', treasure: 'Treasure Hunt', boom: 'Business Boom', package: 'Lost Package', tax: 'Tax Event' };

function random(E, r, p) {
  const k = RANDOM[Math.floor(E.rnd() * RANDOM.length)];
  E.fx(r, 'wevent', { pid: p.id, name: RANDOM_NAMES[k] });
  switch (k) {
    case 'festival':
      p.w.buff.discount = true;
      E.log(r, `${p.name} found a Festival Discount: next property is 30% off.`);
      break;
    case 'treasure': {
      const amt = 150 + Math.floor(E.rnd() * 4) * 75;
      E.log(r, `${p.name} dug up a Treasure!`);
      E.coins(r, p, amt, 'Treasure Hunt', { double: true });
      break;
    }
    case 'boom': {
      const inc = E.bizIncome(r, p);
      if (inc > 0) { E.log(r, `${p.name}'s Business Boom pays out right now!`); E.coins(r, p, inc, 'Business Boom', { biz: true }); } else {
        E.log(r, `${p.name} triggered a Business Boom but owns no business. A consolation gift!`);
        E.coins(r, p, 100, 'Business Boom (consolation)', { double: true });
      }
      break;
    }
    case 'package': E.log(r, `${p.name} found a Lost Package.`); E.give(r, p); break;
    case 'tax': {
      if (E.shield(r, p, 'Tax Event')) break;
      const amt = Math.min(200, Math.floor(p.w.coins * 0.1));
      E.log(r, `${p.name} owes a Tax Event.`);
      E.coins(r, p, -amt, 'Tax Event');
      break;
    }
    default: break;
  }
}

function startWorld(E, r) {
  const W = r.w;
  const keys = Object.keys(WORLD_EVENTS);
  const k = keys[Math.floor(E.rnd() * keys.length)];
  const ev = { key: k, name: WORLD_EVENTS[k].name, desc: WORLD_EVENTS[k].desc, until: W.round + CFG.WORLD_EVENT_DURATION - 1, region: null };
  if (k === 'shopping') { ev.region = REGIONS[Math.floor(E.rnd() * REGIONS.length)].id; ev.desc = `Property prices drop 25% in ${REGIONS.find((x) => x.id === ev.region).name}.`; }
  W.world = ev;
  E.log(r, `WORLD EVENT: ${ev.name}! ${ev.desc}`);
  E.fx(r, 'wworld', { name: ev.name, desc: ev.desc });
  if (k === 'tax') {
    for (const p of E.active(r)) {
      if (E.shield(r, p, 'Tax Season')) continue;
      E.coins(r, p, -Math.min(300, Math.floor(p.w.coins * 0.08)), 'Tax Season');
    }
  }
}
function tick(E, r) {
  const W = r.w;
  if (W.world && W.round > W.world.until) { E.log(r, `${W.world.name} has ended.`); W.world = null; }
  const every = CFG.WORLD_EVENT_EVERY[r.settings.events] || 4;
  if (!W.world && W.round > 1 && (W.round - 1) % every === 0) startWorld(E, r);
}
module.exports = { random, tick, startWorld };
