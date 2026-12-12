// Screenshot scenes for Emberfall Spire. Each scene stages a real run
// through the game's own functions (startRun, startBattle, the map
// generator) and then poses the exact moment the screenshot should
// show, so the images are honest frames of the game as played.
//   ?shot=cover   mid-battle: hand, energy, piles, enemy intents
//   ?shot=map     the branching room map, mid-climb
//   ?shot=reward  choosing a card after an elite fight
//   ?shot=boss    the Lantern Leviathan at the spire crown

import { startRun, startBattle, gainRelic } from './world.js';
import { makeCard } from './cards.js';
import { makeEnemy, rollIntent } from './enemies.js';
import { nodeById } from './map.js';

function growDeck(game, ids) {
  for (const id of ids) game.player.deck.push(makeCard(id));
}

function stageCover(game) {
  startRun(game);
  growDeck(game, ['flareArc', 'glassWard', 'stokeTheFire', 'twinSparks']);
  gainRelic(game, 'ironWick');
  gainRelic(game, 'tidePearl');
  game.player.hp = 54;
  game.player.gold = 137;
  const node = game.map.rows[5][1];
  node.kind = 'battle';
  game.currentNodeId = node.id;
  node.visited = true;
  startBattle(game, node);
  const battle = game.battle;
  battle.enemies = ['tideWraith', 'gloomImp', 'cinderBeetle'].map((id) => makeEnemy(game.rng, id, 5));
  battle.enemies[0].maxHp = 33;
  battle.enemies[0].hp = 24;
  battle.enemies[0].vulnerable = 2;
  battle.enemies[1].maxHp = 26;
  battle.enemies[1].hp = 13;
  battle.enemies[1].burn = 3;
  battle.enemies[2].maxHp = 44;
  battle.enemies[2].hp = 37;
  battle.enemies[2].block = 6;
  battle.enemies[0].intent = { kind: 'attack', amount: 9, weight: 1 };
  battle.enemies[1].intent = { kind: 'attack', amount: 4, hits: 2, weight: 1 };
  battle.enemies[2].intent = { kind: 'defend', amount: 12, weight: 1 };
  battle.hand = [
    makeCard('emberStrike'), makeCard('flareArc'), makeCard('lanternGuard', true),
    makeCard('cinderLash'), makeCard('glassWard'),
  ];
  battle.drawPile = game.player.deck.slice(0, 6);
  battle.discardPile = game.player.deck.slice(6, 9);
  battle.energy = 2;
  battle.block = 8;
  battle.strength = 2;
  battle.turn = 3;
  battle.log = [
    'Cinder Beetle braces behind 6 Block.',
    'You play Cinder Lash.',
    'Gloom Imp burns for 3.',
  ];
  game.selectedCard = 0;
  game.effects = [
    { anchor: battle.enemies[1].uid, text: '-9', color: '#ffd166', t: 0.25 },
    { anchor: 'player', text: '+8 BLOCK', color: '#9fd8ff', t: 0.45 },
  ];
  game.message = 'Ember Strike is armed. Intents show who strikes next.';
}

function stageMap(game) {
  startRun(game);
  growDeck(game, ['flareArc', 'glassWard', 'kindle', 'moltenEdge']);
  gainRelic(game, 'warmCloak');
  game.player.hp = 47;
  game.player.gold = 164;
  game.stats.battlesWon = 3;
  // Walk a real path up the generated map so the travelled route and
  // the reachable next rooms are exactly what a player would see.
  let node = game.map.rows[0][1];
  node.visited = true;
  for (let step = 0; step < 3; step++) {
    const nextId = node.next[node.next.length - 1];
    node = nodeById(game.map, nextId);
    node.visited = true;
  }
  game.currentNodeId = node.id;
  game.screen = 'map';
  game.effects = [];
  game.message = 'Floor 4 cleared. An elite guards the next stair.';
}

function stageReward(game) {
  startRun(game);
  growDeck(game, ['twinSparks', 'oilSlick', 'glassWard']);
  game.player.hp = 41;
  game.player.gold = 208;
  game.stats.battlesWon = 5;
  const node = game.map.rows[5][0];
  node.visited = true;
  game.currentNodeId = node.id;
  game.effects = [];
  game.reward = {
    cards: [makeCard('pyreDance'), makeCard('emberRain'), makeCard('bastionOfAsh')],
    gold: 58,
    relicId: 'firstFlame',
    elite: true,
  };
  game.screen = 'reward';
  game.message = 'The Bell Golem cracks open. Its hoard is yours.';
}

function stageBoss(game) {
  startRun(game);
  growDeck(game, [
    'flareArc', 'moltenEdge', 'stokeTheFire', 'glassWard',
    'pyreDance', 'hearthstone', 'kindle', 'emberRain',
  ]);
  gainRelic(game, 'ironWick');
  gainRelic(game, 'warmCloak');
  gainRelic(game, 'deepPockets');
  game.player.hp = 38;
  game.player.gold = 96;
  const boss = nodeById(game.map, game.map.bossId);
  boss.visited = true;
  game.currentNodeId = boss.id;
  startBattle(game, boss);
  const battle = game.battle;
  battle.enemies[0].hp = 94;
  battle.enemies[0].burn = 4;
  battle.enemies[0].vulnerable = 1;
  battle.enemies[0].intent = { kind: 'attack', amount: 14, weight: 1 };
  battle.hand = [
    makeCard('pyreDance'), makeCard('lanternGuard', true), makeCard('moltenEdge'),
    makeCard('kindle'), makeCard('emberStrike', true), makeCard('glassWard'),
  ];
  battle.drawPile = game.player.deck.slice(0, 8);
  battle.discardPile = game.player.deck.slice(8, 12);
  battle.energy = 3;
  battle.block = 5;
  battle.strength = 3;
  battle.turn = 6;
  battle.log = [
    'The Lantern Leviathan uncoils around the crown!',
    'You play Stoke the Fire.',
    'Lantern Leviathan burns for 4.',
  ];
  game.effects = [
    { anchor: battle.enemies[0].uid, text: 'BURN -4', color: '#ff9a3c', t: 0.3 },
  ];
  game.message = 'It intends to strike for 14. Block, burn, or finish it?';
}

export const SHOT_SCENES = {
  cover: stageCover,
  map: stageMap,
  reward: stageReward,
  boss: stageBoss,
};

export function stageShot(game, scene) {
  const stage = SHOT_SCENES[scene];
  if (!stage) return false;
  stage(game);
  game.hover = null;
  game.hoverCard = null;
  return true;
}
