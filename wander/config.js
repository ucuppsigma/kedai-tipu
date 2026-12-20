// Konfigurasi Wanderland: semua angka game ada di sini, terpisah dari mekanik.
const REGIONS = [
  { id: 'greenfield', name: 'Greenfield Village', color: '#7bc74d', angle: 100 },
  { id: 'coast', name: 'Sunny Coast', color: '#35b9d8', angle: 40 },
  { id: 'candy', name: 'Candy Kingdom', color: '#f57fb5', angle: -20 },
  { id: 'capital', name: 'Royal Capital', color: '#a074dc', angle: -80 },
  { id: 'frost', name: 'Frostpeak Mountain', color: '#a8dcf2', angle: -140 },
  { id: 'frontier', name: 'Dusty Frontier', color: '#dc8f40', angle: 160 },
];
const PROPS = {
  windmill: { name: 'Windmill Farm', region: 'greenfield', price: 200, fee: 30 },
  cottage: { name: 'Cozy Cottage', region: 'greenfield', price: 250, fee: 40 },
  market: { name: 'Village Market', region: 'greenfield', price: 300, fee: 50 },
  cafe: { name: 'Seaside Cafe', region: 'coast', price: 400, fee: 70 },
  lighthouse: { name: 'Lighthouse', region: 'coast', price: 500, fee: 85 },
  resort: { name: 'Beach Resort', region: 'coast', price: 600, fee: 100 },
  candy: { name: 'Candy Shop', region: 'candy', price: 300, fee: 50 },
  gummy: { name: 'Gummy Gardens', region: 'candy', price: 450, fee: 75 },
  funpark: { name: 'Fun Park', region: 'candy', price: 900, fee: 160 },
  plaza: { name: 'Grand Plaza', region: 'capital', price: 1000, fee: 180 },
  opera: { name: 'Opera House', region: 'capital', price: 1200, fee: 210 },
  castle: { name: 'Royal Castle', region: 'capital', price: 1500, fee: 280 },
  lodge: { name: 'Ice Lodge', region: 'frost', price: 500, fee: 85 },
  obs: { name: 'Snow Observatory', region: 'frost', price: 700, fee: 120 },
  cave: { name: 'Crystal Cave', region: 'frost', price: 800, fee: 140 },
  saloon: { name: 'Dusty Saloon', region: 'frontier', price: 450, fee: 75 },
  ranch: { name: 'Sunset Ranch', region: 'frontier', price: 550, fee: 95 },
  mine: { name: 'Gold Mine', region: 'frontier', price: 650, fee: 110 },
};
const BIZ_KINDS = {
  bakery: { name: 'Bakery', inv: 400, inc: 80, cost: 20 },
  potion: { name: 'Potion Shop', inv: 700, inc: 140, cost: 40 },
  hotel: { name: 'Grand Hotel', inv: 1200, inc: 240, cost: 70 },
};
const CFG = {
  START_COINS: 1500, START_BONUS: 150, MAX_ITEMS: 3,
  UPGRADE_COST: [200, 400, 700], UPGRADE_FEE: [0, 0.3, 0.6, 1.0], GROUP_FEE_BONUS: 0.25, GROUP_COIN_BONUS: 50, OWN_VISIT_BONUS: 20, SELL_RATE: 0.6,
  BIZ_INC_MULT: [1, 1.5, 2], BIZ_COST_MULT: [1, 1.25, 1.5], BIZ_UPG_FRAC: [0, 0.5, 0.8],
  STAR_COST: 700, TOKENS_FOR_STAR: 3, SHRINE_COOLDOWN_ROUNDS: 2, TRANSPORT_FEE: 0, REST_COINS: 50, ITEM_PRICE: 150,
  MINI_REWARDS: [250, 150, 100, 50], SLIDE_STEPS_MS: 320,
  POINTS: { STAR: 1000, PER100: 10, ASSET_RATE: 0.1, ITEM: 25 },
  ROUNDS: [15, 20, 25], TIMERS: [30, 45, 60], WORLD_EVENT_EVERY: { normal: 4, frequent: 2 }, WORLD_EVENT_DURATION: 2,
  MIN_PLAYERS: 4, MAX_PLAYERS: 8,
};
const CHARS = [
  { id: 0, name: 'Pip', color: '#e74c3c' }, { id: 1, name: 'Marlo', color: '#3498db' },
  { id: 2, name: 'Fern', color: '#2ecc71' }, { id: 3, name: 'Sunny', color: '#f1c40f' },
  { id: 4, name: 'Plum', color: '#9b59b6' }, { id: 5, name: 'Rusty', color: '#e67e22' },
  { id: 6, name: 'Misty', color: '#1abc9c' }, { id: 7, name: 'Bloom', color: '#ec6fa6' },
];
const ITEMS = {
  rocket: { name: 'Rocket', rarity: 'common', desc: 'Extra movement: +3 tiles on your next roll.', target: 'none' },
  banana: { name: 'Banana', rarity: 'common', desc: 'Target player moves back 2 tiles.', target: 'player' },
  magnet: { name: 'Magnet', rarity: 'rare', desc: 'Takes 100 Coins from a target player.', target: 'player' },
  shield: { name: 'Shield', rarity: 'rare', desc: 'Automatically blocks one negative effect.', target: 'passive' },
  lucky: { name: 'Lucky Dice', rarity: 'rare', desc: 'Your next roll is between 4 and 6.', target: 'none' },
  teleporter: { name: 'Teleporter', rarity: 'epic', desc: 'Move to a Transport station you have unlocked.', target: 'station' },
  double: { name: 'Double Coins', rarity: 'epic', desc: 'Doubles your next eligible Coins reward.', target: 'none' },
  swap: { name: 'Swap Ticket', rarity: 'legendary', desc: 'Switch positions with another player.', target: 'player' },
};
const RARITY = [['common', 55], ['rare', 30], ['epic', 12], ['legendary', 3]];
const WORLD_EVENTS = {
  golden: { name: 'Golden Week', desc: 'Business income +50%.' },
  tax: { name: 'Tax Season', desc: 'Every player pays tax once.' },
  lucky: { name: 'Lucky Festival', desc: 'Lucky tiles give double rewards.' },
  snow: { name: 'Snowstorm', desc: 'The Frostpeak explorer route is closed.' },
  shopping: { name: 'Shopping Day', desc: 'Property prices drop 25% in one region.' },
};
const MISSIONS = {
  daily: [
    { id: 'd_props', text: 'Visit 3 properties', goal: 3, reward: { coins: 200 }, points: 50 },
    { id: 'd_item', text: 'Use 1 item', goal: 1, reward: { coins: 200 }, points: 50 },
    { id: 'd_biz', text: 'Earn 300 Coins from businesses', goal: 300, reward: { coins: 200 }, points: 50 },
  ],
  personal: [
    { id: 'p_biz3', text: 'Own 3 businesses', goal: 3, reward: { stars: 1 }, points: 100 },
    { id: 'p_regions4', text: 'Visit 4 regions', goal: 4, reward: { stars: 1 }, points: 100 },
    { id: 'p_coins2000', text: 'Hold 2,000 Coins', goal: 2000, reward: { stars: 1 }, points: 100 },
    { id: 'p_income', text: 'Finish with the highest business income', goal: 1, reward: { stars: 1 }, points: 100, atEnd: true },
  ],
  world: [
    { id: 'w_regions', text: 'Visit all 6 regions', goal: 6, reward: { stars: 1 }, points: 150 },
    { id: 'w_group', text: 'Control a full property group', goal: 1, reward: { stars: 1 }, points: 150 },
    { id: 'w_mini2', text: 'Win 2 mini-games', goal: 2, reward: { stars: 1 }, points: 150 },
  ],
  DAILY_CYCLE: 5,
};
module.exports = { REGIONS, PROPS, BIZ_KINDS, CFG, CHARS, ITEMS, RARITY, WORLD_EVENTS, MISSIONS };
