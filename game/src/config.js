// Neon Kick — Street Soccer: shared tuning and team definitions.
// Every number here is picked for a fast 2-minute street match on a
// walled pitch: no throw-ins, no corners, the ball always stays in play.

const CONFIG = {
  // Logical pitch size; the canvas scales it to fit the window.
  pitchWidth: 1000,
  pitchHeight: 620,
  goalMouth: 150,
  goalDepth: 34,
  ballRadius: 9,
  playerRadius: 15,
  // A full match lasts two minutes of playing time.
  matchSeconds: 120,
  // Shots wobble a little off the perfect line so no two look identical.
  shotSpread: 70,
  // How long the GOAL! banner and crowd roar last before kick-off.
  goalCelebrationSeconds: 3,
  // Sprinting drains stamina; walking and standing refill it.
  sprintDrainPerSecond: 26,
  staminaRegenPerSecond: 15,
  sprintMultiplier: 1.45,
  // Passing, shooting and tackling.
  passSpeed: 560,
  shotSpeed: 760,
  tackleRange: 20,
  tackleCooldownSeconds: 0.9,
  // Ball friction per second (multiplied each frame).
  ballFriction: 0.42,
  playerFriction: 0.55,
};

// The two street teams. Ember Foxes attack left-to-right in the first
// kick-off; Azure Sharks defend the right goal at the start.
const TEAMS = {
  ember: {
    id: 'ember',
    name: 'Ember Foxes',
    short: 'EMB',
    kit: '#ff7a1a',
    kitTrim: '#ffd23f',
    skin: '#f2c89b',
    attackDirection: 1,
  },
  azure: {
    id: 'azure',
    name: 'Azure Sharks',
    short: 'AZU',
    kit: '#1f8fff',
    kitTrim: '#7ee7ff',
    skin: '#8a5a3b',
    attackDirection: -1,
  },
};

// Starting spots (x, y in pitch coordinates) for a 5-a-side team.
// role: GK stays home, DF holds the back, MF links play, FW hunts goals.
const FORMATION = [
  { role: 'GK', x: 0.06, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.26 },
  { role: 'DF', x: 0.24, y: 0.74 },
  { role: 'MF', x: 0.46, y: 0.5 },
  { role: 'FW', x: 0.68, y: 0.5 },
];

// Crowd palettes: the stands are drawn from these on every repaint.
const CROWD_COLORS = [
  '#ff5d5d', '#ffd23f', '#7ee787', '#6cb6ff', '#c792ea',
  '#ff9f43', '#f8f8f2', '#ff7ad9', '#4dd0e1', '#a5d6a7',
];
