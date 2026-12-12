// Emberfall Spire — shared view size, palette and tuning constants.
// The whole game is drawn on one 1280x720 canvas and scaled to fit,
// so screenshot scenes and the browser frame are the same picture.

export const VIEW = { width: 1280, height: 720 };

export const COLORS = {
  abyss: '#0b1026',
  deepIndigo: '#151c3f',
  indigo: '#232c5c',
  stone: '#2e3866',
  stoneLight: '#46539a',
  parchment: '#f3e5c3',
  parchmentDim: '#cbb98d',
  amber: '#ffb347',
  ember: '#ff7a3c',
  emberDeep: '#c94f2e',
  teal: '#3fd9c0',
  tealDeep: '#1d8f7d',
  violet: '#9a6bff',
  rose: '#ff6b8a',
  hpGreen: '#7ee06b',
  hpRed: '#e84a4a',
  ink: '#1a1430',
  white: '#ffffff',
};

export const TUNING = {
  playerMaxHp: 80,
  energyPerTurn: 3,
  drawPerTurn: 5,
  startingGold: 99,
  floors: 9, // regular rows of rooms, then the boss row on top
  restHealFraction: 0.3,
  cardRewardChoices: 3,
};

// Card frame colours by type, used by the renderer and the deck view.
export const CARD_TYPE_COLORS = {
  attack: '#c94f2e',
  skill: '#1d8f7d',
  power: '#7a4fd0',
};

// Room kinds on the spire map, with the label the map legend prints.
export const ROOM_KINDS = {
  battle: { label: 'Battle', color: '#ff7a3c' },
  elite: { label: 'Elite', color: '#ff6b8a' },
  rest: { label: 'Rest', color: '#7ee06b' },
  shop: { label: 'Shop', color: '#ffb347' },
  event: { label: 'Event', color: '#9a6bff' },
  treasure: { label: 'Treasure', color: '#3fd9c0' },
  boss: { label: 'BOSS', color: '#e84a4a' },
};
