// The sunken spire as a branching room map: nine rows of rooms that
// narrow toward a single boss room at the top. The player picks one
// reachable room per row, so every run is a route-planning decision —
// chase elites for relics, or detour through rest sites and shops.

import { TUNING } from './config.js';

// Build the map for one run. Nodes carry their row, column position
// (x as a 0..1 fraction for the renderer) and the ids they connect to
// in the row above.
export function generateMap(rng) {
  const rows = [];
  for (let floor = 0; floor < TUNING.floors; floor++) {
    const count = floor === 0 ? 3 : rng.range(3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `f${floor}n${i}`,
        floor,
        index: i,
        x: count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1) + (rng.next() - 0.5) * 0.05,
        kind: 'battle',
        next: [],
        visited: false,
      });
    }
    rows.push(row);
  }
  const boss = {
    id: 'boss', floor: TUNING.floors, index: 0, x: 0.5,
    kind: 'boss', next: [], visited: false,
  };
  rows.push([boss]);

  // Connect each room to one or two rooms in the row above, preferring
  // neighbours so paths braid instead of crossing the whole spire.
  for (let floor = 0; floor < rows.length - 1; floor++) {
    const row = rows[floor];
    const above = rows[floor + 1];
    for (const node of row) {
      const sorted = above
        .slice()
        .sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Make sure every room above is reachable from somewhere below.
    for (const target of above) {
      const reachable = row.some((node) => node.next.includes(target.id));
      if (!reachable) {
        const nearest = row
          .slice()
          .sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }

  assignRoomKinds(rng, rows);
  return { rows, bossId: boss.id };
}

function assignRoomKinds(rng, rows) {
  for (let floor = 1; floor < TUNING.floors; floor++) {
    for (const node of rows[floor]) {
      const roll = rng.next();
      if (floor >= 3 && roll < 0.16) node.kind = 'elite';
      else if (roll < 0.3) node.kind = 'event';
      else if (roll < 0.42) node.kind = 'rest';
      else if (roll < 0.52) node.kind = 'shop';
      else if (roll < 0.58) node.kind = 'treasure';
      else node.kind = 'battle';
    }
  }
  // The row just under the boss is always a rest row: one last chance
  // to heal or upgrade before the Leviathan.
  for (const node of rows[TUNING.floors - 1]) node.kind = 'rest';
  // And guarantee at least one shop in the middle of the spire.
  const middle = rows[4];
  if (!middle.some((node) => node.kind === 'shop')) {
    middle[rng.range(0, middle.length - 1)].kind = 'shop';
  }
}

export function nodeById(map, id) {
  for (const row of map.rows) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

// Rooms the player may enter next: the whole first row at the start,
// then whatever the current room connects to.
export function reachableNodes(map, currentId) {
  if (!currentId) return map.rows[0].slice();
  const current = nodeById(map, currentId);
  return current.next.map((id) => nodeById(map, id)).filter(Boolean);
}
