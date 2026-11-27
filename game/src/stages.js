/**
 * Four visually distinct, escalating Thanksgiving escape biomes across 2,000m:
 * 1. Red Barn Farmyard -> 2. Amber Cornfield Maze -> 3. Cider Orchard Dusk ->
 * 4. Farmhouse Kitchen Gauntlet -> Sanctuary Freedom Gate (+ Endless Overdrive).
 */

import { STAGE_DISTANCES } from './config.js';

export const STAGES = Object.freeze([
  {
    id: 1,
    key: 'farmyard',
    name: 'Red Barn Farmyard',
    shortName: '1. BARN',
    subtitle: 'Leap hay bales, duck clotheslines & dodge Farmer Jed\'s net and carving knives!',
    startMeters: 0,
    endMeters: STAGE_DISTANCES.farmyardEnd,
    baseSpeed: 345,
    hazardInterval: [1.55, 2.25],
    coverInterval: [2.5, 3.6],
    farmerAggression: 0.78,
    hasOvens: false,
    hasGravy: false,
    hasHound: true,
    knifeTypes: ['thrown', 'high_glide'],
    coverType: 'haybale',
    accentColor: '#B83225',
  },
  {
    id: 2,
    key: 'cornfield',
    name: 'Amber Cornfield Maze',
    shortName: '2. CORNFIELD',
    subtitle: 'Ride scarecrow wind-updrafts, smash pumpkin crates & outrun Biscuit the hound!',
    startMeters: STAGE_DISTANCES.farmyardEnd,
    endMeters: STAGE_DISTANCES.cornfieldEnd,
    baseSpeed: 385,
    hazardInterval: [1.3, 1.9],
    coverInterval: [2.4, 3.4],
    farmerAggression: 0.92,
    hasOvens: true,
    hasGravy: false,
    hasHound: true,
    knifeTypes: ['thrown', 'high_glide', 'arc_cleaver'],
    coverType: 'pumpkin_stack',
    accentColor: '#DF751D',
  },
  {
    id: 3,
    key: 'orchard',
    name: 'Cider Orchard Dusk',
    shortName: '3. ORCHARD',
    subtitle: 'Slide under covered bridge beams, vault rolling cider barrels & duck glowing lanterns!',
    startMeters: STAGE_DISTANCES.cornfieldEnd,
    endMeters: STAGE_DISTANCES.orchardEnd,
    baseSpeed: 418,
    hazardInterval: [1.12, 1.65],
    coverInterval: [2.3, 3.3],
    farmerAggression: 1.05,
    hasOvens: true,
    hasGravy: false,
    hasHound: true,
    knifeTypes: ['thrown', 'high_glide', 'arc_cleaver'],
    coverType: 'cider_crate',
    accentColor: '#A8322C',
  },
  {
    id: 4,
    key: 'kitchen',
    name: 'Farmhouse Kitchen Gauntlet',
    shortName: '4. KITCHEN',
    subtitle: 'Escape the blazing 450°F brick roasting oven, flying carving knives & gravy slicks!',
    startMeters: STAGE_DISTANCES.orchardEnd,
    endMeters: STAGE_DISTANCES.kitchenEnd,
    baseSpeed: 448,
    hazardInterval: [0.94, 1.45],
    coverInterval: [2.3, 3.2],
    farmerAggression: 1.18,
    hasOvens: true,
    hasGravy: true,
    hasHound: false,
    knifeTypes: ['thrown', 'high_glide', 'arc_cleaver', 'chopper'],
    coverType: 'butcher_block',
    accentColor: '#B52418',
  },
]);

/**
 * Resolves the active biome stage for a given escape distance in meters.
 */
export function getStageForDistance(meters, endlessMode = false) {
  if (!endlessMode) {
    if (meters < STAGE_DISTANCES.farmyardEnd) return STAGES[0];
    if (meters < STAGE_DISTANCES.cornfieldEnd) return STAGES[1];
    if (meters < STAGE_DISTANCES.orchardEnd) return STAGES[2];
    return STAGES[3];
  }
  const extra = Math.max(0, meters - STAGE_DISTANCES.kitchenEnd);
  const lap = Math.floor(extra / 500);
  const base = STAGES[lap % STAGES.length];
  return {
    ...base,
    id: 5 + lap,
    name: `Freedom Overdrive — ${base.name}`,
    shortName: `OVERDRIVE #${lap + 1}`,
    baseSpeed: base.baseSpeed + Math.min(135, 34 + lap * 20),
    hazardInterval: [
      Math.max(0.66, base.hazardInterval[0] - lap * 0.05),
      Math.max(1.08, base.hazardInterval[1] - lap * 0.07),
    ],
    farmerAggression: Math.min(1.48, base.farmerAggression + 0.1 + lap * 0.05),
    hasOvens: true,
    hasGravy: true,
  };
}

export function getCampaignProgress(meters) {
  return Math.max(0, Math.min(1, meters / STAGE_DISTANCES.kitchenEnd));
}
