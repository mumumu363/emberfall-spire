// Emberfall Spire — input. Mouse clicks and keys are translated into
// world calls here; hit-testing reuses the renderer's own layout
// rectangles, so what you click is always exactly what you see.

import { buttonsFor, handLayout, enemyLayout } from './render.js';
import {
  startRun, enterNode, playCard, endTurn, chooseReward, claimRewardRelic,
  restHeal, shopBuy, shopHeal, shopRemoveCard, leaveShop, restUpgrade,
  chooseEvent, takeTreasure,
} from './world.js';
import { cardDef } from './cards.js';
import { playTone } from './sound.js';

function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function updateHover(game, x, y) {
  game.hover = { x, y };
  game.hoverCard = null;
  if (game.screen === 'battle' && !game.showDeck) {
    // Topmost card first: later cards overlap earlier ones.
    const slots = handLayout(game).slice().reverse();
    for (const slot of slots) {
      if (inside(x, y, slot)) {
        game.hoverCard = slot.index;
        break;
      }
    }
  }
}

// Try to play a hand card: untargeted cards fire at once, targeted
// cards arm themselves and wait for an enemy click.
function attemptCard(game, handIndex) {
  const battle = game.battle;
  const card = battle && battle.hand[handIndex];
  if (!card) return;
  const def = cardDef(card);
  if (def.cost > battle.energy) {
    game.message = `Not enough Energy for that card (costs ${def.cost}).`;
    playTone('deny');
    return;
  }
  if (def.target === 'enemy') {
    game.selectedCard = game.selectedCard === handIndex ? null : handIndex;
    playTone('select');
  } else if (playCard(game, handIndex)) {
    playTone(def.type === 'attack' ? 'hit' : 'card');
  }
}

export function handleClick(game, x, y) {
  updateHover(game, x, y);

  if (game.screen === 'battle' && !game.showDeck) {
    // Enemy click resolves an armed targeted card.
    if (game.selectedCard !== null) {
      for (const slot of enemyLayout(game)) {
        if (slot.enemy.hp > 0 && inside(x, y, slot)) {
          if (playCard(game, game.selectedCard, slot.enemy.uid)) playTone('hit');
          return;
        }
      }
    }
    const slots = handLayout(game).slice().reverse();
    for (const slot of slots) {
      if (inside(x, y, slot)) {
        attemptCard(game, slot.index);
        return;
      }
    }
  }

  const buttons = buttonsFor(game).slice().reverse();
  for (const button of buttons) {
    if (!inside(x, y, button)) continue;
    dispatchButton(game, button.id);
    return;
  }
  // Clicking empty space disarms a targeted card.
  if (game.screen === 'battle') game.selectedCard = null;
}

function dispatchButton(game, id) {
  const [head, tail] = id.split(':');
  if (id === 'title:start' || id === 'end:again') {
    game.seed = (game.seed * 1103515245 + 12345) >>> 0 || 7;
    startRun(game);
    playTone('start');
  } else if (id === 'deck:open') {
    game.showDeck = true;
    playTone('select');
  } else if (id === 'deck:close') {
    game.showDeck = false;
  } else if (head === 'node') {
    if (enterNode(game, tail)) playTone(game.screen === 'battle' ? 'battle' : 'step');
  } else if (id === 'battle:endTurn') {
    if (endTurn(game)) playTone('turn');
  } else if (head === 'reward') {
    if (tail === 'skip') chooseReward(game, null);
    else if (tail === 'relic') claimRewardRelic(game);
    else chooseReward(game, Number(tail));
    playTone('reward');
  } else if (id === 'rest:heal') {
    restHeal(game);
    playTone('heal');
  } else if (id === 'rest:upgrade') {
    game.screen = 'upgrade';
    playTone('select');
  } else if (head === 'upgrade') {
    if (tail === 'back') game.screen = 'rest';
    else if (restUpgrade(game, Number(tail))) playTone('reward');
  } else if (head === 'shop') {
    if (tail === 'leave') leaveShop(game);
    else if (tail === 'heal') shopHeal(game);
    else if (tail === 'remove') {
      if (game.shop && !game.shop.removed && game.player.gold >= game.shop.removePrice) {
        game.screen = 'remove';
      } else {
        game.message = game.shop && game.shop.removed
          ? 'The tide-witch has already eaten one card.'
          : 'Not enough gold for card removal.';
      }
    } else shopBuy(game, Number(tail));
    playTone('coin');
  } else if (head === 'remove') {
    if (tail === 'back') game.screen = 'shop';
    else shopRemoveCard(game, Number(tail));
    playTone('card');
  } else if (head === 'event') {
    chooseEvent(game, Number(tail));
    playTone('step');
  } else if (id === 'treasure:take') {
    takeTreasure(game);
    playTone('reward');
  }
}

export function handleKey(game, key) {
  if (key === 'd' || key === 'D') {
    if (game.player) game.showDeck = !game.showDeck;
    return;
  }
  if (game.showDeck) {
    if (key === 'Escape') game.showDeck = false;
    return;
  }
  if (game.screen === 'title' && (key === 'Enter' || key === ' ')) {
    dispatchButton(game, 'title:start');
    return;
  }
  if (game.screen !== 'battle') return;
  if (key === ' ' || key === 'Enter') {
    if (endTurn(game)) playTone('turn');
  } else if (key === 'Escape') {
    game.selectedCard = null;
  } else if (/^[1-9]$/.test(key)) {
    attemptCard(game, Number(key) - 1);
  }
}
