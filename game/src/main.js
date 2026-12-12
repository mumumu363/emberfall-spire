// Emberfall Spire — the browser loop. Scales the fixed 1280x720 stage
// to the window, forwards mouse and keyboard input in stage
// coordinates, ages floating combat text and enemy flashes, and draws
// every animation frame. `?shot=<scene>` stages a screenshot scene
// and `?seed=<n>` fixes the run seed.

import { VIEW } from './config.js';
import { createGame } from './world.js';
import { drawGame } from './render.js';
import { handleClick, handleKey, updateHover } from './input.js';
import { stageShot } from './shots.js';

const canvas = typeof document !== 'undefined' ? document.getElementById('game') : null;
const status = typeof document !== 'undefined' ? document.getElementById('status') : null;

const params = new URLSearchParams(
  typeof location !== 'undefined' ? location.search : '',
);
const seed = Number(params.get('seed')) || 20261213;
const game = createGame(seed);
game.hover = null;
game.hoverCard = null;
if (params.get('shot')) stageShot(game, params.get('shot'));

function announce() {
  if (status) status.textContent = game.message || 'Emberfall Spire';
}

if (canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.round(VIEW.width * scale);
    canvas.height = Math.round(VIEW.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
    canvas.style.left = `${(window.innerWidth - canvas.width) / 2}px`;
    canvas.style.top = `${(window.innerHeight - canvas.height) / 2}px`;
    canvas.style.position = 'fixed';
  }
  window.addEventListener('resize', resize);
  resize();

  function stageCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const pos = stageCoords(event);
    updateHover(game, pos.x, pos.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const pos = stageCoords(event);
    handleClick(game, pos.x, pos.y);
    announce();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.preventDefault();
    handleKey(game, event.key);
    announce();
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.time += dt;
    for (const effect of game.effects) effect.t += dt;
    game.effects = game.effects.filter((effect) => effect.t < 1.3);
    if (game.battle) {
      for (const enemy of game.battle.enemies) {
        if (enemy.flash > 0) enemy.flash -= dt;
        if (enemy.lunge > 0) enemy.lunge -= dt;
      }
    }
    const scaleX = canvas.width / VIEW.width;
    const scaleY = canvas.height / VIEW.height;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    drawGame(ctx, game, game.time);
    requestAnimationFrame(frame);
  }
  announce();
  requestAnimationFrame(frame);
}
