/**
 * Core game constants, painterly autumn storybook palettes, physics tuning,
 * and 4-biome 2,000m Thanksgiving escape thresholds.
 */

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 596;
export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const STORAGE_KEY_BEST = 'feather_flight_v2_best_score';

export const PALETTE = Object.freeze({
  ink: '#24120B',
  inkSoft: '#4E2D1C',
  parchment: '#FDF3DF',
  parchmentDark: '#ECD7B0',
  parchmentBorder: '#7B4A23',
  barnRed: '#A62D22',
  barnRedDark: '#731C15',
  harvestGold: '#F6BE3F',
  ciderAmber: '#E27A22',
  mapleCrimson: '#C53624',
  sageLeaf: '#567844',
  ovenBrick: '#973824',
  ovenBrickDark: '#632014',
  ovenGlowCore: '#FFF6BA',
  ovenGlowMid: '#FF9829',
  ovenGlowHot: '#E83E17',
  steelLight: '#F4F8FC',
  steelMid: '#B7C4D4',
  steelDark: '#617084',
  plumageDeep: '#4C2010',
  plumageMid: '#88401C',
  plumageCopper: '#C76522',
  plumageGold: '#F0AF3C',
  plumageCream: '#FAF0D4',
  wattleRed: '#DF2927',
  beakGold: '#F7B72C',
  denim: '#33557C',
  denimDark: '#203854',
  strawHat: '#ECC664',
  flannelRed: '#B63427',
  dangerRed: '#E63526',
  safeGreen: '#348844',
  stealthTeal: '#287D72',
  twilightTop: '#1D2747',
  twilightMid: '#4E3F63',
  twilightGlow: '#DF8A46',
});

export const PHYSICS = Object.freeze({
  gravity: 2180,
  glideGravity: 390,
  fastDropVelocity: 880,
  jumpVelocity: -775,
  flutterVelocity: -490,
  updraftLift: -1650,
  coyoteSeconds: 0.13,
  jumpBufferSeconds: 0.14,
  turkeyMinX: 230,
  turkeyMaxX: 920,
  turkeyCruiseX: 485,
  turkeyMoveSpeed: 400,
  dashDuration: 0.3,
  dashCooldown: 0.45,
  dashCost: 34,
  dashSpeedBoost: 270,
  glideDrainPerSec: 36,
  gobbleCooldown: 5.5,
  staminaMax: 100,
  staminaRegen: 23,
  staminaHideRegen: 38,
  invulnSeconds: 1.45,
  grazePadding: 46,
  metersPerPixel: 0.0215,
});

export const SCORING = Object.freeze({
  cornBase: 55,
  cranberryBase: 100,
  crateSmashBonus: 120,
  gobbleStartleBonus: 140,
  featherHealBonus: 160,
  closeCallBase: 150,
  slipPastBonus: 130,
  stageClearBonus: 450,
  escapeVictoryBonus: 1500,
  distancePointsPerMeter: 2,
  comboTimeout: 4.6,
  maxMultiplier: 5,
});

export const STAGE_DISTANCES = Object.freeze({
  farmyardEnd: 500,
  cornfieldEnd: 1000,
  orchardEnd: 1500,
  kitchenEnd: 2000,
});
