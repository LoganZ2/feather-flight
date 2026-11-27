/**
 * Core game constants, autumn storybook palette, physics tuning, and scoring rules.
 */

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 592;
export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const STORAGE_KEY_BEST = 'feather_flight_best_score_v1';

export const PALETTE = Object.freeze({
  ink: '#2A1710',
  inkSoft: '#4A2B1D',
  parchment: '#FDF4E1',
  parchmentDark: '#EFE0BE',
  parchmentBorder: '#7D4B24',
  skyTop: '#F3B462',
  skyMid: '#F9D68A',
  skyHorizon: '#FFEBC0',
  orchardSkyTop: '#D96B38',
  orchardSkyMid: '#F2A34F',
  orchardSkyHorizon: '#FCE19C',
  kitchenWallTop: '#6B3B26',
  kitchenWallWarm: '#8C4E32',
  kitchenTileA: '#C78A5B',
  kitchenTileB: '#A6693E',
  barnRed: '#AE3427',
  barnRedDark: '#7C221A',
  meadowLight: '#8E9B4B',
  meadowDark: '#637133',
  soilLight: '#A87443',
  soilDark: '#7A4E29',
  harvestGold: '#F4B93B',
  ciderAmber: '#E47B24',
  mapleCrimson: '#C83B28',
  sageLeaf: '#527345',
  ovenBrick: '#9E3E29',
  ovenBrickDark: '#6E2618',
  ovenGlowCore: '#FFF2A6',
  ovenGlowMid: '#FF9426',
  ovenGlowHot: '#E83F1A',
  steelLight: '#F4F7FA',
  steelMid: '#BCC7D4',
  steelDark: '#6E7C8D',
  plumageDark: '#5C2C16',
  plumageMid: '#8F4821',
  plumageWarm: '#C96B27',
  plumageCream: '#F8E7C2',
  wattleRed: '#D92B2B',
  beakGold: '#F5B52E',
  denim: '#365880',
  denimDark: '#233B59',
  strawHat: '#EBC667',
  flannelRed: '#B5382B',
  dangerRed: '#E53928',
  safeGreen: '#3C8C47',
  stealthTeal: '#2E7D6F',
});

export const PHYSICS = Object.freeze({
  gravity: 2150,
  flutterGravity: 680,
  jumpVelocity: -760,
  flutterVelocity: -520,
  coyoteSeconds: 0.13,
  jumpBufferSeconds: 0.14,
  turkeyMinX: 210,
  turkeyMaxX: 930,
  turkeyCruiseX: 460,
  turkeyMoveSpeed: 390,
  dashDuration: 0.28,
  dashCooldown: 0.45,
  dashCost: 34,
  dashSpeedBoost: 240,
  staminaMax: 100,
  staminaRegen: 21,
  staminaHideRegen: 32,
  invulnSeconds: 1.45,
  grazePadding: 44,
  metersPerPixel: 0.0155,
});

export const SCORING = Object.freeze({
  cornBase: 50,
  cranberryBase: 90,
  featherHealBonus: 150,
  closeCallBase: 150,
  slipPastBonus: 120,
  stageClearBonus: 400,
  escapeVictoryBonus: 1200,
  distancePointsPerMeter: 2,
  comboTimeout: 4.5,
  maxMultiplier: 5,
});

export const STAGE_DISTANCES = Object.freeze({
  barnyardEnd: 420,
  orchardEnd: 860,
  kitchenEnd: 1300,
});
