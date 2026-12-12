// Relics: permanent trinkets the keeper picks up from elites and
// treasure rooms. Each one bends a single rule of the run, and the
// top bar shows the collection as labelled chips.

export const RELICS = {
  brassKey: {
    name: 'Brass Key', art: 'key',
    text: 'Gain 12 max HP when picked up.',
  },
  firstFlame: {
    name: 'First Flame', art: 'flame',
    text: 'Draw 2 extra cards on turn 1 of each battle.',
  },
  deepPockets: {
    name: 'Deep Pockets', art: 'coin',
    text: 'Gain 50% more gold from battles.',
  },
  ironWick: {
    name: 'Iron Wick', art: 'wick',
    text: 'Start each battle with 2 Strength.',
  },
  warmCloak: {
    name: 'Warm Cloak', art: 'cloak',
    text: 'Heal 6 HP after each battle.',
  },
  tidePearl: {
    name: 'Tide Pearl', art: 'pearl',
    text: 'Start each battle with 8 Block.',
  },
};

export function rollRelic(rng, ownedIds) {
  const pool = Object.keys(RELICS).filter((id) => !ownedIds.includes(id));
  return pool.length ? rng.pick(pool) : null;
}
