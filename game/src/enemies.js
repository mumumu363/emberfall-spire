// The things that live in the sunken spire. Each enemy kind has a body
// the renderer draws (`shape`), a health range and a move table; the
// battle engine rolls the next move and shows it as the enemy's intent
// before the player commits a single card.

export const ENEMIES = {
  gloomImp: {
    name: 'Gloom Imp', shape: 'imp', hp: [21, 26], scale: 1,
    moves: [
      { kind: 'attack', amount: 6, weight: 3 },
      { kind: 'attack', amount: 4, hits: 2, weight: 2 },
      { kind: 'buff', amount: 2, weight: 1 },
    ],
  },
  tideWraith: {
    name: 'Tide Wraith', shape: 'wraith', hp: [27, 33], scale: 1.05,
    moves: [
      { kind: 'attack', amount: 8, weight: 3 },
      { kind: 'debuff', status: 'weak', amount: 1, weight: 1 },
      { kind: 'defend', amount: 9, weight: 2 },
    ],
  },
  cinderBeetle: {
    name: 'Cinder Beetle', shape: 'beetle', hp: [33, 39], scale: 1.1,
    moves: [
      { kind: 'attack', amount: 9, weight: 3 },
      { kind: 'defend', amount: 12, weight: 2 },
      { kind: 'attack', amount: 6, hits: 2, weight: 1 },
    ],
  },
  mirrorKnight: {
    name: 'Mirror Knight', shape: 'knight', hp: [42, 49], scale: 1.15,
    moves: [
      { kind: 'attack', amount: 11, weight: 3 },
      { kind: 'defend', amount: 14, weight: 2 },
      { kind: 'buff', amount: 3, weight: 1 },
    ],
  },
  bellGolem: {
    name: 'Bell Golem', shape: 'golem', hp: [58, 66], scale: 1.35, elite: true,
    moves: [
      { kind: 'attack', amount: 13, weight: 3 },
      { kind: 'attack', amount: 7, hits: 2, weight: 2 },
      { kind: 'defend', amount: 14, weight: 1 },
    ],
  },
  drownedAbbess: {
    name: 'Drowned Abbess', shape: 'abbess', hp: [54, 62], scale: 1.3, elite: true,
    moves: [
      { kind: 'attack', amount: 10, weight: 3 },
      { kind: 'debuff', status: 'weak', amount: 2, weight: 1 },
      { kind: 'buff', amount: 3, weight: 2 },
    ],
  },
  lanternLeviathan: {
    name: 'Lantern Leviathan', shape: 'leviathan', hp: [104, 104], scale: 1.62, boss: true,
    moves: [
      { kind: 'attack', amount: 14, weight: 3 },
      { kind: 'attack', amount: 7, hits: 3, weight: 2 },
      { kind: 'defend', amount: 20, weight: 1 },
      { kind: 'buff', amount: 3, weight: 1 },
    ],
  },
};

// Which enemies can appear, by how deep into the spire the room sits.
// Early rooms are gentle; elites and the boss have their own tables.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['lanternLeviathan'];
  if (kind === 'elite') return [rng.pick(['bellGolem', 'drownedAbbess'])];
  if (floor <= 1) return rng.pick([['gloomImp'], ['gloomImp', 'gloomImp'], ['tideWraith']]);
  if (floor <= 4) {
    return rng.pick([
      ['gloomImp', 'tideWraith'],
      ['cinderBeetle'],
      ['tideWraith', 'tideWraith'],
      ['gloomImp', 'gloomImp', 'gloomImp'],
    ]);
  }
  return rng.pick([
    ['mirrorKnight'],
    ['cinderBeetle', 'tideWraith'],
    ['mirrorKnight', 'gloomImp'],
    ['cinderBeetle', 'cinderBeetle'],
    ['tideWraith', 'gloomImp', 'tideWraith'],
  ]);
}

let nextEnemyUid = 1;

export function makeEnemy(rng, kindId, floor) {
  const def = ENEMIES[kindId];
  const hp = rng.range(def.hp[0], def.hp[1]) + (def.boss || def.elite ? 0 : Math.floor(floor / 2));
  return {
    uid: nextEnemyUid++,
    kind: kindId,
    name: def.name,
    shape: def.shape,
    scale: def.scale,
    elite: Boolean(def.elite),
    boss: Boolean(def.boss),
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    burn: 0,
    vulnerable: 0,
    weak: 0,
    intent: null,
    flash: 0, // renderer: white flash timer after taking a hit
    lunge: 0, // renderer: attack lunge timer
  };
}

// Roll the enemy's next move. The intent is public information: the
// renderer prints it above the enemy so the player can plan around it.
export function rollIntent(rng, enemy) {
  const moves = ENEMIES[enemy.kind].moves;
  const total = moves.reduce((sum, move) => sum + move.weight, 0);
  let roll = rng.next() * total;
  let chosen = moves[0];
  for (const move of moves) {
    roll -= move.weight;
    if (roll <= 0) {
      chosen = move;
      break;
    }
  }
  enemy.intent = { ...chosen };
  return enemy.intent;
}

// The one-line intent label shown above an enemy, e.g. "ATK 9x2".
export function intentLabel(enemy) {
  const intent = enemy.intent;
  if (!intent) return '';
  if (intent.kind === 'attack') {
    const perHit = Math.max(0, intent.amount + enemy.strength);
    const weakened = enemy.weak > 0 ? Math.floor(perHit * 0.75) : perHit;
    return intent.hits > 1 ? `ATK ${weakened}x${intent.hits}` : `ATK ${weakened}`;
  }
  if (intent.kind === 'defend') return `DEFEND ${intent.amount}`;
  if (intent.kind === 'buff') return `GROW +${intent.amount} STR`;
  if (intent.kind === 'debuff') return 'HEX: WEAK';
  return '';
}
