/**
 * Escalating stage progression from Autumn Barnyard to Pumpkin Orchard
 * to the blazing Farmhouse Kitchen Gauntlet, plus Endless Harvest mode.
 */

import { STAGE_DISTANCES } from './config.js';

export const STAGES = Object.freeze([
  {
    id: 1,
    key: 'barnyard',
    name: 'Barnyard Breakout',
    shortName: '1. BARNYARD',
    subtitle: 'Vault hay bales, hide from Farmer Jed, dodge thrown carving knives!',
    startMeters: 0,
    endMeters: STAGE_DISTANCES.barnyardEnd,
    baseSpeed: 335,
    hazardInterval: [1.55, 2.25],
    coverInterval: [2.6, 3.8],
    farmerAggression: 0.78,
    hasOvens: false,
    hasGravy: false,
    knifeTypes: ['thrown', 'high_glide'],
    coverType: 'haybale',
    accentColor: '#C83B28',
  },
  {
    id: 2,
    key: 'orchard',
    name: 'Pumpkin Orchard',
    shortName: '2. ORCHARD',
    subtitle: 'Weave through giant pumpkins, rolling barrels & field smokehouse embers!',
    startMeters: STAGE_DISTANCES.barnyardEnd,
    endMeters: STAGE_DISTANCES.orchardEnd,
    baseSpeed: 390,
    hazardInterval: [1.22, 1.85],
    coverInterval: [2.4, 3.5],
    farmerAggression: 0.96,
    hasOvens: true,
    hasGravy: false,
    knifeTypes: ['thrown', 'high_glide', 'arc_cleaver'],
    coverType: 'pumpkin_stack',
    accentColor: '#E47B24',
  },
  {
    id: 3,
    key: 'kitchen',
    name: 'Farmhouse Kitchen Gauntlet',
    shortName: '3. KITCHEN',
    subtitle: 'Dodge the 450°F brick roasting oven, flying carving knives & gravy slicks!',
    startMeters: STAGE_DISTANCES.orchardEnd,
    endMeters: STAGE_DISTANCES.kitchenEnd,
    baseSpeed: 435,
    hazardInterval: [0.95, 1.5],
    coverInterval: [2.3, 3.3],
    farmerAggression: 1.15,
    hasOvens: true,
    hasGravy: true,
    knifeTypes: ['thrown', 'high_glide', 'arc_cleaver', 'chopper'],
    coverType: 'butcher_block',
    accentColor: '#B82B1D',
  },
]);

/**
 * Resolves the active stage definition for a given escape distance in meters.
 * In Endless mode past 1300m, cycles through escalated themes with rising intensity.
 */
export function getStageForDistance(meters, endlessMode = false) {
  if (!endlessMode) {
    if (meters < STAGE_DISTANCES.barnyardEnd) return STAGES[0];
    if (meters < STAGE_DISTANCES.orchardEnd) return STAGES[1];
    return STAGES[2];
  }
  const extra = Math.max(0, meters - STAGE_DISTANCES.kitchenEnd);
  const lap = Math.floor(extra / 450);
  const base = STAGES[(lap + 2) % STAGES.length];
  const speedBoost = Math.min(130, 30 + lap * 22);
  return {
    ...base,
    id: 4 + lap,
    name: `Endless Harvest — ${base.name}`,
    shortName: `ENDLESS #${lap + 1}`,
    baseSpeed: base.baseSpeed + speedBoost,
    hazardInterval: [
      Math.max(0.68, base.hazardInterval[0] - lap * 0.06),
      Math.max(1.12, base.hazardInterval[1] - lap * 0.08),
    ],
    farmerAggression: Math.min(1.45, base.farmerAggression + 0.1 + lap * 0.06),
    hasOvens: true,
    hasGravy: true,
  };
}

/**
 * Normalized [0..1] progress across the 3-stage campaign toward the Freedom Gate.
 */
export function getCampaignProgress(meters) {
  return Math.max(0, Math.min(1, meters / STAGE_DISTANCES.kitchenEnd));
}
