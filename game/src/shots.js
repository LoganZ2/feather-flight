/**
 * Deterministic ?shot= showcase states for capturing 4 breathtaking real browser
 * renders: Full-bleed Title Cover, Sunlit Barnyard/Cornfield Chase, Blazing Farmhouse
 * Kitchen Gauntlet, and Twilight Sanctuary Victory Screen.
 */

import { GROUND_Y, PALETTE, STAGE_DISTANCES } from './config.js';
import { FARMER_STATES } from './farmerAI.js';
import { getStageForDistance } from './stages.js';
import { GAME_MODES } from './world.js';

export function applyShotState(world, shotName) {
  if (!shotName) return false;
  const key = shotName.toLowerCase();
  world.isShowcaseShot = true;

  if (key === 'title' || key === 'start') {
    world.resetRunState(false, 0, false);
    world.mode = GAME_MODES.TITLE;
    world.time = 1.65;
    world.scrollOffset = 310;
    world.bestScore = 7240;
    world.turkey.runPhase = 2.4;
    world.turkey.wingPhase = 1.6;
    world.turkey.scarfWave = 2.1;
    world.farmer.stridePhase = 1.9;
    world.farmer.houndPhase = 2.2;
    const leaves = [
      [120, 195, PALETTE.mapleCrimson],
      [295, 132, PALETTE.harvestGold],
      [485, 290, PALETTE.ciderAmber],
      [815, 195, PALETTE.mapleCrimson],
      [1045, 175, PALETTE.harvestGold],
      [1205, 145, PALETTE.ciderAmber],
    ];
    for (const [lx, ly, color] of leaves) {
      world.particles.particles.push({
        kind: 'leaf', x: lx, y: ly, vx: -80, vy: 28, size: 11, rot: lx * 0.02, vrot: 1, color, life: 3, maxLife: 4, gravity: 0, flutter: 1,
      });
    }
    return true;
  }

  if (key === 'farmyard' || key === 'play') {
    world.resetRunState(true, 0, false);
    world.time = 9.2;
    world.scrollOffset = 3840;
    world.distance = 365;
    world.stage = getStageForDistance(world.distance, false);
    world.score = 2140;
    world.bestScore = 7240;
    world.combo = 3;
    world.comboTimer = 3.8;
    world.cornCollected = 14;
    world.closeCalls = 3;
    world.stageBanner.timer = 0;

    world.turkey.x = 568;
    world.turkey.y = GROUND_Y - 134;
    world.turkey.grounded = false;
    world.turkey.gliding = true;
    world.turkey.dashTimer = 0.18;
    world.turkey.stamina = 74;
    world.turkey.lives = 3;
    world.turkey.runPhase = 4.2;
    world.turkey.wingPhase = 2.1;
    world.turkey.scarfWave = 1.8;
    world.turkey.lookBack = 0.85;
    world.turkey.gobbleTimer = 0.2;

    world.farmer.x = 188;
    world.farmer.y = GROUND_Y;
    world.farmer.houndX = 296;
    world.farmer.houndPhase = 1.9;
    world.farmer.state = FARMER_STATES.CHASE;
    world.farmer.alertLevel = 1.0;
    world.farmer.sightAngle = -0.14;
    world.farmer.sightRange = 430;
    world.farmer.stridePhase = 1.2;
    world.farmer.hatLift = 0.25;
    world.farmer.isKitchenChef = false;
    world.farmer.hasHound = true;
    world.farmer.shoutText = 'GET BACK HERE!';
    world.farmer.shoutTimer = 1.0;

    world.hazards.updrafts = [
      { kind: 'wind_gust', x: 678, w: 112, topY: GROUND_Y - 295, phase: 1.2 },
    ];
    world.hazards.covers = [
      { kind: 'haybale', x: 565, y: GROUND_Y, w: 112, h: 74, smashable: false, smashed: false },
      { kind: 'pumpkin_stack', x: 965, y: GROUND_Y, w: 106, h: 72, smashable: true, smashed: false },
    ];
    world.hazards.slicks = [
      { kind: 'mud_puddle', x: 398, y: GROUND_Y, w: 118, h: 18, rollSpeed: 0, rot: 0, harmful: false },
    ];
    world.hazards.knives = [
      { kind: 'thrown', x: 830, y: GROUND_Y - 128, vx: -380, vy: 0, angle: 0, spin: 0, w: 88, h: 22, telegraph: 0, age: 0.6, grazed: false },
      { kind: 'arc_cleaver', x: 1135, y: GROUND_Y - 215, vx: -300, vy: -120, angle: -0.6, spin: -9, w: 58, h: 36, telegraph: 0, age: 0.3, grazed: false },
    ];
    world.hazards.pickups = [
      { kind: 'corn', x: 688, y: GROUND_Y - 210, r: 18, bobPhase: 0.2, collected: false },
      { kind: 'corn', x: 760, y: GROUND_Y - 246, r: 18, bobPhase: 1.1, collected: false },
      { kind: 'corn', x: 838, y: GROUND_Y - 212, r: 18, bobPhase: 2.0, collected: false },
      { kind: 'cranberry', x: 1082, y: GROUND_Y - 104, r: 18, bobPhase: 0.8, collected: false },
    ];
    world.particles.spawnFeathers(485, GROUND_Y - 150, 9, world.rng);
    world.particles.addCallout(574, GROUND_Y - 256, 'FEATHER DASH x3!', PALETTE.harvestGold, 1.1, 1.5);
    return true;
  }

  if (key === 'kitchen') {
    world.resetRunState(true, 3, false);
    world.time = 21.4;
    world.scrollOffset = 7420;
    world.distance = 1795;
    world.stage = getStageForDistance(world.distance, false);
    world.score = 5280;
    world.bestScore = 7240;
    world.combo = 4;
    world.comboTimer = 4.0;
    world.cornCollected = 31;
    world.closeCalls = 7;
    world.stageBanner.timer = 0;

    world.turkey.x = 576;
    world.turkey.y = GROUND_Y - 108;
    world.turkey.grounded = false;
    world.turkey.dashTimer = 0.22;
    world.turkey.stamina = 64;
    world.turkey.lives = 2;
    world.turkey.runPhase = 6.1;
    world.turkey.wingPhase = 3.2;
    world.turkey.scarfWave = 3.1;
    world.turkey.gobbleTimer = 0.25;
    world.turkey.lookBack = 0.92;

    world.farmer.x = 228;
    world.farmer.y = GROUND_Y;
    world.farmer.state = FARMER_STATES.LUNGE;
    world.farmer.lungeWindup = 0;
    world.farmer.lungeActive = 0.26;
    world.farmer.alertLevel = 1.0;
    world.farmer.sightAngle = -0.06;
    world.farmer.sightRange = 430;
    world.farmer.stridePhase = 2.4;
    world.farmer.hatLift = 0.35;
    world.farmer.isKitchenChef = true;
    world.farmer.hasHound = false;
    world.farmer.shoutText = 'DINNER TIME!';
    world.farmer.shoutTimer = 1.0;

    world.hazards.ovens = [
      { kind: 'brick_oven', x: 1086, y: GROUND_Y, w: 194, h: 228, tempF: 450, flamePhase: 1.4, fireTimer: 1.2, grazed: false },
    ];
    world.hazards.blasts = [
      { kind: 'fireball', x: 794, y: GROUND_Y - 64, vx: -310, vy: 0, r: 28, age: 0.7, grazed: true },
    ];
    world.hazards.knives = [
      { kind: 'high_glide', x: 710, y: GROUND_Y - 190, vx: -380, vy: 0, angle: 0, spin: 0, w: 88, h: 22, telegraph: 0, age: 0.5, grazed: true },
      { kind: 'chopper', x: 912, pivotY: 158, armLen: 210, tipX: 858, tipY: 360, y: 360, vx: 0, vy: 0, angle: -0.26, spin: 0, swingPhase: 1.2, w: 62, h: 34, telegraph: 0, age: 1.1, grazed: false },
    ];
    world.hazards.covers = [
      { kind: 'butcher_block', x: 428, y: GROUND_Y, w: 122, h: 82, smashable: false, smashed: false },
    ];
    world.hazards.slicks = [
      { kind: 'gravy_slick', x: 642, y: GROUND_Y, w: 132, h: 18, rollSpeed: 0, rot: 0, harmful: false },
    ];
    world.hazards.pickups = [
      { kind: 'corn', x: 944, y: GROUND_Y - 210, r: 18, bobPhase: 0.6, collected: false },
      { kind: 'golden_feather', x: 790, y: GROUND_Y - 290, r: 22, bobPhase: 1.5, collected: false },
    ];

    world.particles.spawnFeathers(505, GROUND_Y - 134, 9, world.rng);
    world.particles.spawnEmbers(1084, GROUND_Y - 240, 10, world.rng);
    world.particles.spawnSparkle(672, GROUND_Y - 188, 7, PALETTE.harvestGold, world.rng);
    world.particles.addCallout(584, GROUND_Y - 258, 'CLOSE CALL! +600', PALETTE.harvestGold, 1.26, 1.5);
    return true;
  }

  if (key === 'end' || key === 'escaped') {
    world.resetRunState(true, 3, false);
    world.time = 24.2;
    world.scrollOffset = 9420;
    world.distance = STAGE_DISTANCES.kitchenEnd;
    world.stage = getStageForDistance(STAGE_DISTANCES.kitchenEnd, false);
    world.score = 7840;
    world.bestScore = 7840;
    world.cornCollected = 42;
    world.closeCalls = 9;
    world.turkey.lives = 3;
    world.freedomGateX = 196;
    world.mode = GAME_MODES.ESCAPED;
    world.particles.spawnFeathers(170, 500, 8, world.rng);
    world.particles.spawnSparkle(240, 440, 9, PALETTE.harvestGold, world.rng);
    return true;
  }

  if (key === 'caught') {
    world.resetRunState(true, 3, false);
    world.time = 18.0;
    world.scrollOffset = 6800;
    world.distance = 1642;
    world.stage = getStageForDistance(1642, false);
    world.score = 3890;
    world.bestScore = 7240;
    world.cornCollected = 24;
    world.closeCalls = 5;
    world.turkey.lives = 0;
    world.caughtBy = 'the 450°F roasting oven';
    world.mode = GAME_MODES.CAUGHT;
    return true;
  }

  return false;
}
