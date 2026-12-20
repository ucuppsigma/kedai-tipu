// 12 tipe tile, masing-masing modul sendiri. enter() dipanggil saat pemain mendarat; resolve() menangani keputusan pemain.
const { CFG, PROPS, BIZ_KINDS, WORLD_EVENTS } = require('./config');
const events = require('./events');
const items = require('./items');

const propPrice = (E, r, p, tile) => {
  const def = PROPS[tile.prop];
  let price = def.price;
  const w = r.w.world;
  if (w && w.key === 'shopping' && w.region === def.region) price = Math.round(price * 0.75);
  if (p.w.buff.discount) price = Math.round(price * 0.7);
  return price;
};
const T = {};

T.start = { enter() {} };

T.property = {
  enter(E, r, p, tile) {
    const W = r.w;
    const o = W.props[tile.id];
    p.w.c.propVisits++;
    if (!o) {
      const price = propPrice(E, r, p, tile);
      E.ask(r, p, { kind: 'buyProp', tile: tile.id, price, can: p.w.coins >= price });
      return;
    }
    if (o.o === p.id) { E.log(r, `${p.name} visits their own ${tile.name}.`); E.coins(r, p, CFG.OWN_VISIT_BONUS, `Own property: ${tile.name}`, { double: true }); return; }
    const owner = E.byId(r, o.o);
    const fee = E.propFee(r, tile.id);
    E.log(r, `${p.name} pays a visitor fee at ${owner.name}'s ${tile.name}.`);
    E.pay(r, p, owner, fee, `Visitor fee: ${tile.name}`);
  },
  resolve(E, r, p, pend, choice) {
    if (choice !== 'buy') { E.log(r, `${p.name} skips ${r.w.tileDef[pend.tile].name}.`); return; }
    if (p.w.coins < pend.price) return E.err(p, 'Not enough Coins.');
    E.coins(r, p, -pend.price, `Bought ${r.w.tileDef[pend.tile].name}`);
    r.w.props[pend.tile] = { o: p.id, l: 0 };
    delete p.w.buff.discount;
    E.log(r, `${p.name} bought ${r.w.tileDef[pend.tile].name} for ${pend.price}.`);
    E.fx(r, 'wbuy', { pid: p.id, tile: pend.tile });
    return true;
  },
};

T.business = {
  enter(E, r, p, tile) {
    const o = r.w.biz[tile.id];
    const def = BIZ_KINDS[tile.biz];
    if (!o) { E.ask(r, p, { kind: 'buyBiz', tile: tile.id, price: def.inv, can: p.w.coins >= def.inv }); return; }
    if (o.o === p.id) { E.log(r, `${p.name} checks on their ${tile.name}.`); return; }
    E.log(r, `${p.name} browses ${E.byId(r, o.o).name}'s ${tile.name}.`);
  },
  resolve(E, r, p, pend, choice) {
    const t = r.w.tileDef[pend.tile];
    if (choice !== 'buy') return;
    if (p.w.coins < pend.price) return E.err(p, 'Not enough Coins.');
    E.coins(r, p, -pend.price, `Invested in ${t.name}`);
    r.w.biz[pend.tile] = { o: p.id, l: 0 };
    E.log(r, `${p.name} invested in ${t.name}.`);
    E.fx(r, 'wbuy', { pid: p.id, tile: pend.tile });
    return true;
  },
};

T.lucky = {
  enter(E, r, p) {
    const mult = r.w.world && r.w.world.key === 'lucky' ? 2 : 1;
    const n = E.rnd();
    if (n < 0.45) { const a = [100, 150, 200, 300][Math.floor(E.rnd() * 4)]; E.log(r, `${p.name} landed on Lucky!`); E.coins(r, p, a * mult, 'Lucky tile', { double: true }); }
    else if (n < 0.7) { E.log(r, `${p.name} landed on Lucky and found an item!`); E.give(r, p); if (mult > 1) E.give(r, p); }
    else if (n < 0.85) { p.w.tokens += mult; E.log(r, `${p.name} won ${mult} Star Token${mult > 1 ? 's' : ''}!`); E.checkTokens(r, p); }
    else { E.log(r, `${p.name} got a Lucky boost: +2 tiles!`); E.forward(r, p, 2); }
  },
};

T.chaos = {
  enter(E, r, p) {
    const n = E.rnd();
    E.fx(r, 'wchaos', { pid: p.id });
    if (n < 0.3) {
      if (E.shield(r, p, 'Chaos')) return;
      const a = Math.min(p.w.coins, 100 + Math.floor(E.rnd() * 3) * 50);
      E.log(r, `Chaos! ${p.name} loses ${a} Coins.`);
      E.coins(r, p, -a, 'Chaos tile');
    } else if (n < 0.5) {
      if (E.shield(r, p, 'Chaos')) return;
      E.log(r, `Chaos! ${p.name} is blown back 3 tiles.`);
      E.back(r, p, 3);
    } else if (n < 0.65) {
      if (E.shield(r, p, 'Chaos')) return;
      if (p.w.items.length) { const it = p.w.items.splice(Math.floor(E.rnd() * p.w.items.length), 1)[0]; E.log(r, `Chaos! ${p.name} drops an item.`); } else { E.log(r, `Chaos! ${p.name} has nothing to lose.`); }
    } else if (n < 0.85) {
      E.log(r, `Chaos smiles on ${p.name}: a gift!`);
      E.coins(r, p, 150, 'Chaos gift', { double: true });
    } else {
      const others = E.active(r).filter((q) => q.id !== p.id);
      const q = others[Math.floor(E.rnd() * others.length)];
      if (!q || E.shield(r, p, 'Chaos swap')) return;
      const a = p.w.pos; p.w.pos = q.w.pos; q.w.pos = a;
      E.log(r, `Chaos! ${p.name} swaps places with ${q.name}.`);
      E.fx(r, 'wjump', { pid: p.id, to: p.w.pos }); E.fx(r, 'wjump', { pid: q.id, to: q.w.pos });
    }
  },
};

T.minigame = {
  enter(E, r, p) {
    if (!r.settings.minigames) { E.log(r, `${p.name} found a Mini-game tile, but mini-games are off: +50 Coins.`); E.coins(r, p, 50, 'Mini-game tile (off)', { double: true }); return; }
    E.startMini(r, p);
  },
};

T.star = {
  enter(E, r, p) {
    const W = r.w;
    const cd = Math.max(0, W.shrineCdUntil - W.round + 1);
    E.ask(r, p, { kind: 'shrine', cooldown: cd, tokens: p.w.tokens, cost: CFG.STAR_COST, can: { pay: cd === 0 && p.w.coins >= CFG.STAR_COST, challenge: cd === 0, tokens: cd === 0 && p.w.tokens >= CFG.TOKENS_FOR_STAR } });
  },
  resolve(E, r, p, pend, choice) {
    const W = r.w;
    if (W.shrineCdUntil >= W.round) return E.err(p, 'The Star Shrine is resting.');
    const done = () => { W.shrineCdUntil = W.round + CFG.SHRINE_COOLDOWN_ROUNDS - 1; E.stars(r, p, 1, 'Star Shrine'); E.fx(r, 'wstar', { pid: p.id }); return true; };
    if (choice === 'pay') {
      if (p.w.coins < CFG.STAR_COST) return E.err(p, 'Not enough Coins.');
      E.coins(r, p, -CFG.STAR_COST, 'Star Shrine offering');
      E.log(r, `${p.name} made an offering and earned a Star!`);
      return done();
    }
    if (choice === 'tokens') {
      if (p.w.tokens < CFG.TOKENS_FOR_STAR) return E.err(p, 'You need 3 Star Tokens.');
      p.w.tokens -= CFG.TOKENS_FOR_STAR;
      E.log(r, `${p.name} traded ${CFG.TOKENS_FOR_STAR} Star Tokens for a Star!`);
      return done();
    }
    if (choice === 'challenge') {
      const d = 1 + Math.floor(E.rnd() * 6);
      E.fx(r, 'wdice', { pid: p.id, v: d, why: 'shrine' });
      if (d >= 5) { E.log(r, `${p.name} rolled ${d} and passed the Shrine Challenge!`); return done(); }
      p.w.tokens += 1;
      E.log(r, `${p.name} rolled ${d} and failed the challenge, but earns a Star Token.`);
      E.checkTokens(r, p);
      return true;
    }
    return undefined;
  },
};

T.shortcut = {
  enter(E, r, p, tile) { E.ask(r, p, { kind: 'shortcut', from: tile.id, to: tile.shortcutTo }); },
  resolve(E, r, p, pend, choice) {
    if (choice === 'take') { E.log(r, `${p.name} takes the shortcut.`); E.jump(r, p, pend.to); }
    return true;
  },
};

T.slide = {
  enter(E, r, p, tile) {
    if (E.shield(r, p, 'Slide')) return;
    E.log(r, `${p.name} slides down!`);
    E.jump(r, p, tile.slideTo);
  },
};

T.transport = {
  enter(E, r, p, tile) {
    if (!p.w.stations.includes(tile.id)) { p.w.stations.push(tile.id); E.log(r, `${p.name} unlocked the ${tile.name} station (${E.regionName(tile.region)}).`); }
    const dests = p.w.stations.filter((s) => s !== tile.id);
    if (dests.length) E.ask(r, p, { kind: 'transport', dests });
  },
  resolve(E, r, p, pend, choice) {
    if (pend.dests.includes(choice)) { E.log(r, `${p.name} rides the Transport to ${E.regionName(r.w.tileDef[choice].region)}.`); E.jump(r, p, choice); }
    return true;
  },
};

T.event = {
  enter(E, r, p) { events.random(E, r, p); },
};

T.rest = {
  enter(E, r, p) {
    E.log(r, `${p.name} rests and gains ${CFG.REST_COINS} Coins.`);
    E.coins(r, p, CFG.REST_COINS, 'Rest Area', { double: true });
    if (p.w.items.length < CFG.MAX_ITEMS && p.w.coins >= CFG.ITEM_PRICE) E.ask(r, p, { kind: 'shop', price: CFG.ITEM_PRICE });
  },
  resolve(E, r, p, pend, choice) {
    if (choice !== 'buy') return true;
    if (p.w.coins < pend.price || p.w.items.length >= CFG.MAX_ITEMS) return E.err(p, 'Cannot buy an item now.');
    E.coins(r, p, -pend.price, 'Mystery item');
    E.give(r, p);
    return true;
  },
};
module.exports = T;
