// The card pool of Emberfall Spire. A card is data: cost, type, target
// and an effects bag the battle engine interprets (damage, block, draw,
// burn and friends). `up` holds the upgraded numbers a rest site grants;
// the renderer prints `text` / `upText` on the card face.

export const CARDS = {
  emberStrike: {
    name: 'Ember Strike', cost: 1, type: 'attack', target: 'enemy', rarity: 'starter', art: 'flame',
    text: 'Deal 7 damage.', effects: { damage: 7 },
    upText: 'Deal 10 damage.', up: { damage: 10 },
  },
  lanternGuard: {
    name: 'Lantern Guard', cost: 1, type: 'skill', target: 'none', rarity: 'starter', art: 'shield',
    text: 'Gain 6 Block.', effects: { block: 6 },
    upText: 'Gain 9 Block.', up: { block: 9 },
  },
  kindle: {
    name: 'Kindle', cost: 0, type: 'skill', target: 'none', rarity: 'common', art: 'spark',
    text: 'Gain 1 Energy. Exhaust.', effects: { energy: 1, exhaust: true },
    upText: 'Gain 2 Energy. Exhaust.', up: { energy: 2 },
  },
  cinderLash: {
    name: 'Cinder Lash', cost: 1, type: 'attack', target: 'enemy', rarity: 'common', art: 'whip',
    text: 'Deal 4 damage. Apply 2 Burn.', effects: { damage: 4, burn: 2 },
    upText: 'Deal 6 damage. Apply 3 Burn.', up: { damage: 6, burn: 3 },
  },
  twinSparks: {
    name: 'Twin Sparks', cost: 1, type: 'attack', target: 'enemy', rarity: 'common', art: 'sparks',
    text: 'Deal 3 damage twice.', effects: { damage: 3, hits: 2 },
    upText: 'Deal 4 damage twice.', up: { damage: 4 },
  },
  glassWard: {
    name: 'Glass Ward', cost: 1, type: 'skill', target: 'none', rarity: 'common', art: 'ward',
    text: 'Gain 7 Block. Draw 1 card.', effects: { block: 7, draw: 1 },
    upText: 'Gain 10 Block. Draw 1 card.', up: { block: 10 },
  },
  oilSlick: {
    name: 'Oil Slick', cost: 1, type: 'skill', target: 'enemy', rarity: 'common', art: 'drop',
    text: 'Apply 2 Vulnerable.', effects: { vulnerable: 2 },
    upText: 'Apply 3 Vulnerable.', up: { vulnerable: 3 },
  },
  sootVeil: {
    name: 'Soot Veil', cost: 1, type: 'skill', target: 'enemy', rarity: 'common', art: 'veil',
    text: 'Apply 2 Weak.', effects: { weak: 2 },
    upText: 'Apply 3 Weak.', up: { weak: 3 },
  },
  flareArc: {
    name: 'Flare Arc', cost: 2, type: 'attack', target: 'all', rarity: 'uncommon', art: 'arc',
    text: 'Deal 8 damage to ALL enemies.', effects: { damage: 8 },
    upText: 'Deal 11 damage to ALL enemies.', up: { damage: 11 },
  },
  hearthstone: {
    name: 'Hearthstone', cost: 2, type: 'skill', target: 'none', rarity: 'uncommon', art: 'stone',
    text: 'Gain 12 Block.', effects: { block: 12 },
    upText: 'Gain 16 Block.', up: { block: 16 },
  },
  stokeTheFire: {
    name: 'Stoke the Fire', cost: 1, type: 'power', target: 'none', rarity: 'uncommon', art: 'stoke',
    text: 'Gain 2 Strength.', effects: { strength: 2 },
    upText: 'Gain 3 Strength.', up: { strength: 3 },
  },
  ashReading: {
    name: 'Ash Reading', cost: 1, type: 'skill', target: 'none', rarity: 'uncommon', art: 'eye',
    text: 'Draw 3 cards. Exhaust.', effects: { draw: 3, exhaust: true },
    upText: 'Draw 4 cards. Exhaust.', up: { draw: 4 },
  },
  moltenEdge: {
    name: 'Molten Edge', cost: 2, type: 'attack', target: 'enemy', rarity: 'uncommon', art: 'sword',
    text: 'Deal 14 damage.', effects: { damage: 14 },
    upText: 'Deal 19 damage.', up: { damage: 19 },
  },
  emberRain: {
    name: 'Ember Rain', cost: 2, type: 'attack', target: 'all', rarity: 'uncommon', art: 'rain',
    text: 'Apply 3 Burn to ALL enemies.', effects: { burn: 3 },
    upText: 'Apply 5 Burn to ALL enemies.', up: { burn: 5 },
  },
  wickAndWax: {
    name: 'Wick and Wax', cost: 1, type: 'skill', target: 'none', rarity: 'uncommon', art: 'candle',
    text: 'Heal 4 HP. Exhaust.', effects: { heal: 4, exhaust: true },
    upText: 'Heal 7 HP. Exhaust.', up: { heal: 7 },
  },
  pyreDance: {
    name: 'Pyre Dance', cost: 2, type: 'attack', target: 'enemy', rarity: 'rare', art: 'dance',
    text: 'Deal 5 damage 3 times.', effects: { damage: 5, hits: 3 },
    upText: 'Deal 6 damage 3 times.', up: { damage: 6 },
  },
  sunkenBell: {
    name: 'Sunken Bell', cost: 3, type: 'attack', target: 'all', rarity: 'rare', art: 'bell',
    text: 'Deal 12 damage to ALL. Apply 1 Weak to ALL.', effects: { damage: 12, weak: 1 },
    upText: 'Deal 16 damage to ALL. Apply 2 Weak to ALL.', up: { damage: 16, weak: 2 },
  },
  everburning: {
    name: 'Everburning', cost: 2, type: 'power', target: 'none', rarity: 'rare', art: 'eternal',
    text: 'At the start of your turn, gain 1 Energy.', effects: { energyEachTurn: 1 },
    upText: 'Gain 1 Energy. Each turn, gain 1 Energy.', up: { energy: 1 },
  },
  phoenixHeart: {
    name: 'Phoenix Heart', cost: 2, type: 'power', target: 'none', rarity: 'rare', art: 'heart',
    text: 'Gain 3 Strength. Heal 6 HP.', effects: { strength: 3, heal: 6 },
    upText: 'Gain 4 Strength. Heal 10 HP.', up: { strength: 4, heal: 10 },
  },
  bastionOfAsh: {
    name: 'Bastion of Ash', cost: 2, type: 'skill', target: 'none', rarity: 'rare', art: 'bastion',
    text: 'Gain 16 Block. Draw 1 card.', effects: { block: 16, draw: 1 },
    upText: 'Gain 22 Block. Draw 1 card.', up: { block: 22 },
  },
};

// The deck every lantern keeper starts the climb with: 5 strikes,
// 4 guards and 1 cinder lash — ten cards, room to grow.
export function starterDeck() {
  const ids = [
    'emberStrike', 'emberStrike', 'emberStrike', 'emberStrike', 'emberStrike',
    'lanternGuard', 'lanternGuard', 'lanternGuard', 'lanternGuard',
    'cinderLash',
  ];
  return ids.map((id) => makeCard(id));
}

let nextCardUid = 1;

// A physical card in a deck: a definition plus whether a rest site
// has upgraded this copy.
export function makeCard(id, upgraded = false) {
  return { uid: nextCardUid++, id, upgraded };
}

export function cardDef(card) {
  return CARDS[card.id];
}

export function cardName(card) {
  return CARDS[card.id].name + (card.upgraded ? '+' : '');
}

export function cardText(card) {
  const def = CARDS[card.id];
  return card.upgraded && def.upText ? def.upText : def.text;
}

// Effects with the upgrade numbers folded in.
export function cardEffects(card) {
  const def = CARDS[card.id];
  return card.upgraded && def.up ? { ...def.effects, ...def.up } : def.effects;
}

// Cards that can appear as battle rewards and in the shop.
export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}

export function rollRewardCards(rng, count) {
  const pool = rewardPool();
  const weighted = [];
  for (const id of pool) {
    const rarity = CARDS[id].rarity;
    const copies = rarity === 'rare' ? 1 : rarity === 'uncommon' ? 3 : 5;
    for (let i = 0; i < copies; i++) weighted.push(id);
  }
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const id = rng.pick(weighted);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map((id) => makeCard(id));
}

export function cardPrice(card) {
  const rarity = CARDS[card.id].rarity;
  return rarity === 'rare' ? 150 : rarity === 'uncommon' ? 95 : 55;
}
