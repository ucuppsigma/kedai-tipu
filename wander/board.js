// Papan Wanderland sebagai graph terarah: tiap tile punya id unik dan daftar `next`.
const { REGIONS } = require('./config');
const CX = 1500; const CY = 1000; const RX = 1050; const RY = 640;
// Slot tiap wilayah: main (8 tile, jalur aman), inner (3 tile, jalur ekonomi), outer (3 tile, jalur eksplorasi/berisiko)
const SLOTS = {
  greenfield: { main: ['start', 'P:windmill', 'L', 'T', 'P:cottage', 'M', 'B:bakery', 'R'], inner: ['P:market', 'B:bakery', 'E'], outer: ['C', 'S', 'SC>coast_m4'] },
  coast: { main: ['E', 'P:cafe', 'L', 'T', 'P:resort', 'M', 'C', 'R'], inner: ['P:lighthouse', 'B:hotel', 'L'], outer: ['L', 'E', 'SL>greenfield_m6'] },
  candy: { main: ['L', 'P:candy', 'M', 'T', 'P:gummy', 'B:bakery', 'E', 'R'], inner: ['P:funpark', 'L', 'B:potion'], outer: ['C', 'S', 'SC>capital_m4'] },
  capital: { main: ['E', 'P:plaza', 'L', 'M', 'P:opera', 'T', 'E', 'R'], inner: ['P:castle', 'B:hotel', 'L'], outer: ['C', 'S', 'SL>candy_m5'] },
  frost: { main: ['L', 'P:lodge', 'E', 'M', 'P:obs', 'T', 'C', 'R'], inner: ['P:cave', 'B:potion', 'L'], outer: ['C', 'E', 'S'] },
  frontier: { main: ['E', 'P:saloon', 'M', 'L', 'P:mine', 'C', 'T', 'R'], inner: ['P:ranch', 'B:potion', 'L'], outer: ['C', 'SC>greenfield_m2', 'E'] },
};
const TYPE = { start: 'start', P: 'property', B: 'business', L: 'lucky', C: 'chaos', M: 'minigame', S: 'star', SC: 'shortcut', SL: 'slide', T: 'transport', E: 'event', R: 'rest' };
const LABEL = { start: 'Start', lucky: 'Lucky', chaos: 'Chaos', minigame: 'Mini-game', star: 'Star Shrine', shortcut: 'Shortcut', slide: 'Slide', transport: 'Transport', event: 'Event', rest: 'Rest Area' };

function build() {
  const { PROPS, BIZ_KINDS } = require('./config');
  const tiles = {};
  const list = [];
  const pt = (reg, k, ring) => {
    const a = ((reg.angle + 27 - (54 * k) / 7) * Math.PI) / 180;
    const wob = Math.sin(k * 1.7 + reg.angle) * 28;
    return { x: Math.round(CX + Math.cos(a) * (RX * ring + wob)), y: Math.round(CY + Math.sin(a) * (RY * ring + wob * 0.6)) };
  };
  let bizN = 0;
  const mk = (reg, branch, idx, token, k, ring) => {
    const [head, target] = token.split('>');
    const key = head.split(':')[0];
    const id = token === 'start' ? 'start' : `${reg.id}_${branch[0]}${idx}`;
    const t = { id, type: TYPE[key], region: reg.id, branch, ...pt(reg, k, ring), next: [], name: LABEL[TYPE[key]] };
    if (key === 'P') { t.prop = head.split(':')[1]; t.name = PROPS[t.prop].name; }
    if (key === 'B') { t.biz = head.split(':')[1]; t.name = `${BIZ_KINDS[t.biz].name} #${++bizN}`; }
    if (target) { t[key === 'SC' ? 'shortcutTo' : 'slideTo'] = target; }
    if (reg.id === 'frost' && branch === 'outer') t.closable = 'snow';
    tiles[id] = t;
    list.push(t);
    return t;
  };
  const rows = {};
  for (const reg of REGIONS) {
    const s = SLOTS[reg.id];
    rows[reg.id] = {
      main: s.main.map((tok, i) => mk(reg, 'main', i, tok, i, 1)),
      inner: s.inner.map((tok, i) => mk(reg, 'inner', i, tok, 1.5 + i, 0.6)),
      outer: s.outer.map((tok, i) => mk(reg, 'outer', i, tok, 3.5 + i, 1.4)),
    };
  }
  REGIONS.forEach((reg, ri) => {
    const { main, inner, outer } = rows[reg.id];
    for (let i = 0; i < 7; i++) main[i].next.push(main[i + 1].id);
    main[7].next.push(rows[REGIONS[(ri + 1) % REGIONS.length].id].main[0].id);
    main[1].next.push(inner[0].id);
    inner.forEach((t, i) => t.next.push(i < 2 ? inner[i + 1].id : main[4].id));
    main[3].next.push(outer[0].id);
    outer.forEach((t, i) => t.next.push(i < 2 ? outer[i + 1].id : main[6].id));
  });
  for (const t of list) {
    if (t.shortcutTo && !tiles[t.shortcutTo]) throw new Error(`bad shortcut ${t.id}`);
    if (t.slideTo && !tiles[t.slideTo]) throw new Error(`bad slide ${t.id}`);
  }
  return { tiles, list, start: 'start', regions: REGIONS, props: PROPS, bizKinds: BIZ_KINDS, world: [3000, 2000], center: [CX, CY] };
}
module.exports = build();
