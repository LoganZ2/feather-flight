/**
 * Deterministic ?shot= showcase states for capturing real, reproducible browser
 * renders of Title, Barnyard/Orchard Run, Farmhouse Kitchen Gauntlet, and End Screens.
 * Every shot configures genuine World engine state and renders through the live game pipeline.
 */

import { GROUND_Y, PALETTE, STAGE_DISTANCES } from './config.js';
import { FARMER_STATES } from './farmerAI.js';
import { getStageForDistance } from './stages.js';
import { GAME_MODES } from './world.js';

/**
 * Configures the live World instance into a deterministic showcase moment when ?shot=... is present.
 * Returns true if a shot was configured.
 * @param {import('./world.js').World} world
 * @param {string | null} shotName
 */
export function applyShotState(world, shotName) {
  if (!shotName) return false;
  const key = shotName.toLowerCase();
  world.isShowcaseShot = true;

  if (key === 'title' || key === 'start') {
    world.resetRunState(false, 0, false);
    world.mode = GAME_MODES.TITLE;
    world.time = 1.45;
    world.scrollOffset = 220;
    world.bestScore = 4850;
    world.turkey.runPhase = 2.4;
    world.turkey.wingPhase = 1.6;
    world.farmer.stridePhase = 1.8;
    // Scatter drifting golden autumn leaves across the cover
    const leaves = [
      [140, 210, PALETTE.mapleCrimson],
      [310, 125, PALETTE.harvestGold],
      [530, 240, PALETTE.ciderAmber],
      [890, 165, PALETTE.mapleCrimson],
      [1045, 220, PALETTE.harvestGold],
      [1190, 145, PALETTE.ciderAmber],
    ];
    for (const [lx, ly, color] of leaves) {
      world.particles.particles.push({
        kind: 'leaf',
        x: lx,
        y: ly,
        vx: -80,
        vy: 30,
        size: 11,
        rot: lx * 0.02,
        vrot: 1,
        color,
        life: 3,
        maxLife: 4,
        gravity: 0,
        flutter: 1,
      });
    }
    return true;
  }

  if (key === 'farmyard' || key === 'play') {
    world.resetRunState(true, 0, false);
    world.time = 8.4;
    // Frame red barn behind Farmer Jed and open golden-hour sky behind Barnaby!
    world.scrollOffset = 3580;
    world.distance = 315;
    world.stage = getStageForDistance(world.distance, false);
    world.score = 1640;
    world.bestScore = 4850;
    world.combo = 3;
    world.comboTimer = 3.6;
    world.cornCollected = 11;
    world.closeCalls = 2;
    world.stageBanner.timer = 0;

    // Barnaby leaping/fluttering over a hay bale & pumpkin patch toward corn!
    world.turkey.x = 550;
    world.turkey.y = GROUND_Y - 128;
    world.turkey.grounded = false;
    world.turkey.canFlutter = false;
    world.turkey.dashTimer = 0.16;
    world.turkey.stamina = 68;
    world.turkey.lives = 3;
    world.turkey.runPhase = 4.2;
    world.turkey.wingPhase = 2.1;
    world.turkey.lookBack = 0.85;
    world.turkey.gobbleTimer = 0.2;

    // Farmer Jed in fierce CHASE with visible red-amber sightline cone!
    world.farmer.x = 224;
    world.farmer.y = GROUND_Y;
    world.farmer.state = FARMER_STATES.CHASE;
    world.farmer.alertLevel = 1.0;
    world.farmer.sightAngle = -0.14;
    world.farmer.sightRange = 420;
    world.farmer.stridePhase = 1.2;
    world.farmer.hatLift = 0.25;
    world.farmer.isKitchenChef = false;

    // Interactive hay bales & pumpkins (with HIDE [S] cue visible on approaching hay bale)
    world.hazards.covers = [
      { kind: 'haybale', x: 560, y: GROUND_Y, w: 112, h: 74 },
      { kind: 'pumpkin_stack', x: 960, y: GROUND_Y, w: 106, h: 72 },
    ];
    // Mud puddle behind hay bale
    world.hazards.slicks = [
      { kind: 'mud_puddle', x: 378, y: GROUND_Y, w: 118, h: 18, rollSpeed: 0, rot: 0, harmful: false },
    ];
    // Gleaming carving knives — crisp mid-air flight and spinning butcher cleaver!
    world.hazards.knives = [
      {
        kind: 'thrown',
        x: 815,
        y: GROUND_Y - 128,
        vx: -380,
        vy: 0,
        angle: 0,
        spin: 0,
        w: 86,
        h: 22,
        telegraph: 0,
        age: 0.6,
        grazed: false,
      },
      {
        kind: 'arc_cleaver',
        x: 1125,
        y: GROUND_Y - 215,
        vx: -300,
        vy: -120,
        angle: -0.6,
        spin: -9,
        w: 58,
        h: 36,
        telegraph: 0,
        age: 0.3,
        grazed: false,
      },
    ];
    // Inviting arc of golden harvest corn & ruby cranberry boost
    world.hazards.pickups = [
      { kind: 'corn', x: 670, y: GROUND_Y - 196, r: 18, bobPhase: 0.2, collected: false },
      { kind: 'corn', x: 745, y: GROUND_Y - 228, r: 18, bobPhase: 1.1, collected: false },
      { kind: 'corn', x: 825, y: GROUND_Y - 198, r: 18, bobPhase: 2.0, collected: false },
      { kind: 'cranberry', x: 1065, y: GROUND_Y - 102, r: 18, bobPhase: 0.8, collected: false },
    ];
    world.particles.spawnFeathers(492, GROUND_Y - 146, 7, world.rng);
    world.particles.addCallout(555, GROUND_Y - 236, 'CORN COMBO x3!', PALETTE.harvestGold, 1.08, 1.5);
    return true;
  }

  if (key === 'kitchen') {
    world.resetRunState(true, 2, false);
    world.time = 19.6;
    world.scrollOffset = 6820;
    world.distance = 1145;
    world.stage = getStageForDistance(world.distance, false);
    world.score = 4180;
    world.bestScore = 4850;
    world.combo = 4;
    world.comboTimer = 3.9;
    world.cornCollected = 26;
    world.closeCalls = 6;
    world.stageBanner.timer = 0;

    // Barnaby performing a dramatic Flap-Dash narrow escape past oven blast & carving knife!
    world.turkey.x = 568;
    world.turkey.y = GROUND_Y - 104;
    world.turkey.grounded = false;
    world.turkey.dashTimer = 0.22;
    world.turkey.stamina = 58;
    world.turkey.lives = 2;
    world.turkey.runPhase = 6.1;
    world.turkey.wingPhase = 3.2;
    world.turkey.gobbleTimer = 0.25;
    world.turkey.lookBack = 0.92;

    // Farmer Jed in kitchen chef apron LUNGING with giant carving fork!
    world.farmer.x = 242;
    world.farmer.y = GROUND_Y;
    world.farmer.state = FARMER_STATES.LUNGE;
    world.farmer.lungeWindup = 0;
    world.farmer.lungeActive = 0.26;
    world.farmer.alertLevel = 1.0;
    world.farmer.sightAngle = -0.06;
    world.farmer.sightRange = 430;
    world.farmer.stridePhase = 2.4;
    world.farmer.hatLift = 0.42;
    world.farmer.isKitchenChef = true;

    // Iconic blazing 450°F Brick Roasting Oven right in the kitchen!
    world.hazards.ovens = [
      {
        kind: 'brick_oven',
        x: 1082,
        y: GROUND_Y,
        w: 186,
        h: 222,
        tempF: 450,
        flamePhase: 1.4,
        fireTimer: 1.2,
        grazed: false,
      },
    ];
    // Fireball blast narrowly dodged by Barnaby!
    world.hazards.blasts = [
      {
        kind: 'fireball',
        x: 790,
        y: GROUND_Y - 62,
        vx: -310,
        vy: 0,
        r: 28,
        age: 0.7,
        grazed: true,
      },
    ];
    // Flying carving knife + overhead pendulum kitchen chopper!
    world.hazards.knives = [
      {
        kind: 'high_glide',
        x: 705,
        y: GROUND_Y - 188,
        vx: -380,
        vy: 0,
        angle: 0,
        spin: 0,
        w: 88,
        h: 22,
        telegraph: 0,
        age: 0.5,
        grazed: true,
      },
      {
        kind: 'chopper',
        x: 905,
        pivotY: 162,
        armLen: 210,
        tipX: 850,
        tipY: 365,
        y: 365,
        vx: 0,
        vy: 0,
        angle: -0.26,
        spin: 0,
        swingPhase: 1.2,
        w: 62,
        h: 34,
        telegraph: 0,
        age: 1.1,
        grazed: false,
      },
    ];
    // Oak butcher block cover & spilled gravy slick
    world.hazards.covers = [
      { kind: 'butcher_block', x: 432, y: GROUND_Y, w: 120, h: 80 },
    ];
    world.hazards.slicks = [
      { kind: 'gravy_slick', x: 642, y: GROUND_Y, w: 132, h: 18, rollSpeed: 0, rot: 0, harmful: false },
    ];
    world.hazards.pickups = [
      { kind: 'corn', x: 938, y: GROUND_Y - 210, r: 18, bobPhase: 0.6, collected: false },
      { kind: 'golden_feather', x: 785, y: GROUND_Y - 285, r: 22, bobPhase: 1.5, collected: false },
    ];

    world.particles.spawnFeathers(505, GROUND_Y - 128, 9, world.rng);
    world.particles.spawnEmbers(1035, GROUND_Y - 138, 9, world.rng);
    world.particles.spawnSparkle(645, GROUND_Y - 155, 8, PALETTE.harvestGold, world.rng);
    world.particles.addCallout(582, GROUND_Y - 246, 'CLOSE CALL! +600', PALETTE.harvestGold, 1.26, 1.5);
    return true;
  }

  if (key === 'end' || key === 'escaped') {
    world.resetRunState(true, 2, false);
    world.time = 24.2;
    world.scrollOffset = 8240;
    world.distance = STAGE_DISTANCES.kitchenEnd;
    // Keep genuine Stage 3 / 3 completion while renderSceneBackground shows the golden Freedom Meadow!
    world.stage = getStageForDistance(STAGE_DISTANCES.kitchenEnd, false);
    world.score = 6420;
    world.bestScore = 6420;
    world.cornCollected = 34;
    world.closeCalls = 8;
    world.turkey.lives = 3;
    world.freedomGateX = 205;
    world.mode = GAME_MODES.ESCAPED;
    world.particles.spawnFeathers(170, 505, 8, world.rng);
    world.particles.spawnSparkle(245, 445, 9, PALETTE.harvestGold, world.rng);
    return true;
  }

  if (key === 'caught') {
    world.resetRunState(true, 2, false);
    world.time = 18.0;
    world.scrollOffset = 6100;
    world.distance = 1042;
    world.stage = getStageForDistance(1042, false);
    world.score = 3290;
    world.bestScore = 4850;
    world.cornCollected = 21;
    world.closeCalls = 5;
    world.turkey.lives = 0;
    world.caughtBy = 'the 450°F roasting oven';
    world.mode = GAME_MODES.CAUGHT;
    return true;
  }

  return false;
}
