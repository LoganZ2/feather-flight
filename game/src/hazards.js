/**
 * Stage hazard, cover prop, roasting oven, carving knife, and collectible spawner/updater.
 * Encapsulates all dodging, jumping, hiding, and grazing targets across all 3 stages.
 */

import { CANVAS_WIDTH, GROUND_Y, PALETTE } from './config.js';
import { clamp } from './random.js';

export class HazardDirector {
  constructor() {
    this.reset();
  }

  reset() {
    this.knives = [];
    this.ovens = [];
    this.blasts = [];
    this.covers = [];
    this.slicks = [];
    this.pickups = [];
    this.hazardTimer = 1.1;
    this.coverTimer = 1.6;
    this.pickupTimer = 0.8;
    this.ovenTimer = 2.2;
    this.slickTimer = 3.2;
    this.leafTimer = 0.25;
  }

  /**
   * Updates all active hazards and spawns fair, readable waves for the active stage.
   */
  update(dt, scrollSpeed, stage, turkey, particles, audio, rng) {
    // 1. Spawn ambient drifting autumn leaves in outdoor stages
    if (stage.key !== 'kitchen') {
      this.leafTimer -= dt;
      if (this.leafTimer <= 0) {
        this.leafTimer = rng.range(0.18, 0.42);
        particles.spawnAutumnLeaf(CANVAS_WIDTH + 30, rng.range(80, 360), rng);
      }
    }

    // 2. Spawn interactive cover props (haybales, pumpkin stacks, butcher blocks)
    this.coverTimer -= dt;
    if (this.coverTimer <= 0) {
      this.coverTimer = rng.range(stage.coverInterval[0], stage.coverInterval[1]);
      this.spawnCover(stage, rng);
    }

    // 3. Spawn carving knives & stage hazards
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      this.hazardTimer = rng.range(stage.hazardInterval[0], stage.hazardInterval[1]);
      const kind = rng.pick(stage.knifeTypes);
      this.spawnKnife(kind, stage, turkey, audio, rng);
    }

    // 4. Spawn brick roasting ovens (Stage 3 centerpiece) & field smokehouse roasters (Stage 2)
    if (stage.hasOvens) {
      this.ovenTimer -= dt;
      if (this.ovenTimer <= 0) {
        this.ovenTimer = stage.key === 'kitchen' ? rng.range(3.2, 4.4) : rng.range(5.2, 6.8);
        this.spawnOven(stage, rng);
      }
    }

    // 5. Spawn mud puddles, gravy slicks, and rolling barrels/pins
    this.slickTimer -= dt;
    if (this.slickTimer <= 0) {
      this.slickTimer = rng.range(3.1, 4.9);
      this.spawnGroundObstacle(stage, rng);
    }

    // 6. Spawn harvest corn arcs, cranberry stamina boosts, and rare golden feathers
    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0) {
      this.pickupTimer = rng.range(1.6, 2.5);
      this.spawnPickupArc(turkey, rng);
    }

    // Advance covers
    for (let i = this.covers.length - 1; i >= 0; i--) {
      const c = this.covers[i];
      c.x -= scrollSpeed * dt;
      if (c.x < -160) this.covers.splice(i, 1);
    }

    // Advance carving knives
    for (let i = this.knives.length - 1; i >= 0; i--) {
      const k = this.knives[i];
      k.age += dt;
      if (k.telegraph > 0) {
        k.telegraph = Math.max(0, k.telegraph - dt);
        continue;
      }
      if (k.kind === 'arc_cleaver') {
        k.vy += 680 * dt;
        k.x += (k.vx - scrollSpeed * 0.35) * dt;
        k.y += k.vy * dt;
        k.angle += k.spin * dt;
      } else if (k.kind === 'chopper') {
        k.x -= scrollSpeed * dt;
        k.swingPhase += dt * 4.4;
        k.angle = Math.sin(k.swingPhase) * 0.72;
        k.tipX = k.x + Math.sin(k.angle) * k.armLen;
        k.tipY = k.pivotY + Math.cos(k.angle) * k.armLen;
      } else {
        k.x += (k.vx - scrollSpeed * 0.32) * dt;
        k.y += k.vy * dt;
        k.angle += k.spin * dt;
      }
      if (k.x < -180 || k.y > CANVAS_WIDTH) {
        this.knives.splice(i, 1);
      }
    }

    // Advance ovens & fire heat blasts/embers
    for (let i = this.ovens.length - 1; i >= 0; i--) {
      const o = this.ovens[i];
      o.x -= scrollSpeed * dt;
      o.flamePhase += dt * 11;
      o.fireTimer -= dt;
      if (o.x < CANVAS_WIDTH + 40 && o.x > 80 && rng.chance(dt * 9)) {
        particles.spawnEmbers(o.x, o.y - o.h * 0.45, 2, rng);
      }
      if (o.fireTimer <= 0 && o.x < CANVAS_WIDTH - 40 && o.x > turkey.x + 120) {
        o.fireTimer = o.kind === 'brick_oven' ? 1.55 : 2.1;
        this.spawnOvenBlast(o, audio, rng);
      }
      if (o.x < -260) this.ovens.splice(i, 1);
    }

    // Advance oven fireballs / heat blasts
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i];
      b.age += dt;
      b.x += (b.vx - scrollSpeed * 0.25) * dt;
      b.y += b.vy * dt;
      if (b.kind === 'steam_jet') {
        b.y = GROUND_Y - 38 - Math.sin(b.age * 5.2) * 30;
      }
      if (rng.chance(dt * 14)) {
        particles.spawnEmbers(b.x + 12, b.y, 1, rng);
      }
      if (b.x < -140 || b.age > 4.5) {
        this.blasts.splice(i, 1);
      }
    }

    // Advance mud/gravy slicks & rolling obstacles
    for (let i = this.slicks.length - 1; i >= 0; i--) {
      const s = this.slicks[i];
      s.x -= (scrollSpeed + (s.rollSpeed || 0)) * dt;
      if (s.rollSpeed) {
        s.rot -= dt * 7.5;
      }
      if (s.x < -160) this.slicks.splice(i, 1);
    }

    // Advance pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.x -= scrollSpeed * dt;
      p.bobPhase += dt * 4.8;
      if (p.x < -80) this.pickups.splice(i, 1);
    }
  }

  spawnCover(stage, rng) {
    const type = stage.coverType;
    const dims =
      type === 'haybale'
        ? { w: 108, h: 72 }
        : type === 'pumpkin_stack'
          ? { w: 102, h: 70 }
          : { w: 120, h: 80 };
    this.covers.push({
      kind: type,
      x: CANVAS_WIDTH + rng.range(90, 170),
      y: GROUND_Y,
      w: dims.w,
      h: dims.h,
    });
  }

  spawnKnife(kind, stage, turkey, audio, rng) {
    if (kind === 'chopper') {
      this.knives.push({
        kind: 'chopper',
        x: CANVAS_WIDTH + 130,
        pivotY: 168,
        armLen: 265,
        tipX: CANVAS_WIDTH + 130,
        tipY: 433,
        y: 433,
        vx: 0,
        vy: 0,
        angle: 0,
        spin: 0,
        swingPhase: rng.range(0, Math.PI * 2),
        w: 62,
        h: 34,
        telegraph: 0,
        age: 0,
        grazed: false,
      });
      return;
    }

    if (kind === 'high_glide') {
      const y = GROUND_Y - rng.range(76, 94);
      this.knives.push({
        kind: 'high_glide',
        x: CANVAS_WIDTH + 60,
        y,
        vx: -rng.range(320, 410) * (0.9 + stage.farmerAggression * 0.14),
        vy: 0,
        angle: 0,
        spin: 0,
        w: 84,
        h: 22,
        telegraph: 0.42,
        age: 0,
        grazed: false,
      });
      audio.playKnifeSwish();
      return;
    }

    if (kind === 'arc_cleaver') {
      this.knives.push({
        kind: 'arc_cleaver',
        x: CANVAS_WIDTH + 40,
        y: GROUND_Y - rng.range(135, 190),
        vx: -rng.range(290, 360),
        vy: -rng.range(240, 320),
        angle: 0,
        spin: -9.5,
        w: 58,
        h: 36,
        telegraph: 0.32,
        age: 0,
        grazed: false,
      });
      audio.playKnifeSwish();
      return;
    }

    // Default: aimed mid-low thrown carving knife
    const targetY = clamp(turkey.y - rng.range(24, 58), GROUND_Y - 125, GROUND_Y - 26);
    this.knives.push({
      kind: 'thrown',
      x: CANVAS_WIDTH + 55,
      y: targetY,
      vx: -rng.range(350, 450),
      vy: 0,
      angle: 0,
      spin: 0,
      w: 86,
      h: 22,
      telegraph: 0.45,
      age: 0,
      grazed: false,
    });
    audio.playKnifeSwish();
  }

  spawnOven(stage, rng) {
    const isKitchen = stage.key === 'kitchen';
    this.ovens.push({
      kind: isKitchen ? 'brick_oven' : 'field_roaster',
      x: CANVAS_WIDTH + 180,
      y: GROUND_Y,
      w: isKitchen ? 176 : 126,
      h: isKitchen ? 210 : 148,
      tempF: isKitchen ? 450 : 375,
      flamePhase: rng.range(0, 6),
      fireTimer: 0.65,
      grazed: false,
    });
  }

  spawnOvenBlast(oven, audio, rng) {
    const isKitchen = oven.kind === 'brick_oven';
    this.blasts.push({
      kind: isKitchen && rng.chance(0.45) ? 'heat_wave' : 'fireball',
      x: oven.x - oven.w * 0.42,
      y: GROUND_Y - rng.range(42, 92),
      vx: -rng.range(260, 355),
      vy: rng.range(-18, 18),
      r: isKitchen ? 26 : 20,
      age: 0,
      grazed: false,
    });
    audio.playOvenRoar();
  }

  spawnGroundObstacle(stage, rng) {
    if (stage.key === 'orchard' && rng.chance(0.5)) {
      this.slicks.push({
        kind: 'cider_barrel',
        x: CANVAS_WIDTH + 90,
        y: GROUND_Y,
        w: 58,
        h: 58,
        rollSpeed: 135,
        rot: 0,
        harmful: true,
        grazed: false,
      });
      return;
    }
    if (stage.key === 'kitchen' && rng.chance(0.42)) {
      this.slicks.push({
        kind: 'rolling_pin',
        x: CANVAS_WIDTH + 90,
        y: GROUND_Y,
        w: 54,
        h: 34,
        rollSpeed: 165,
        rot: 0,
        harmful: true,
        grazed: false,
      });
      return;
    }
    this.slicks.push({
      kind: stage.hasGravy ? 'gravy_slick' : 'mud_puddle',
      x: CANVAS_WIDTH + 110,
      y: GROUND_Y,
      w: 118,
      h: 18,
      rollSpeed: 0,
      rot: 0,
      harmful: false,
      trippedFarmer: false,
    });
  }

  spawnPickupArc(turkey, rng) {
    const baseX = CANVAS_WIDTH + 90;
    const pattern = rng.next();
    if (turkey.lives < turkey.maxLives && pattern < 0.14) {
      this.pickups.push({
        kind: 'golden_feather',
        x: baseX,
        y: GROUND_Y - 138,
        r: 22,
        bobPhase: rng.range(0, 6),
        collected: false,
      });
      return;
    }
    if (pattern < 0.34) {
      this.pickups.push({
        kind: 'cranberry',
        x: baseX,
        y: GROUND_Y - rng.range(64, 130),
        r: 18,
        bobPhase: rng.range(0, 6),
        collected: false,
      });
      return;
    }
    // Inviting arc of 3 golden harvest corn ears
    const count = 3;
    const peak = rng.range(105, 160);
    for (let i = 0; i < count; i++) {
      const arc = Math.sin(((i + 0.5) / count) * Math.PI);
      this.pickups.push({
        kind: 'corn',
        x: baseX + i * 56,
        y: GROUND_Y - 46 - arc * peak,
        r: 18,
        bobPhase: i * 0.9,
        collected: false,
      });
    }
  }

  /**
   * Computes an axis-aligned hitbox for any carving knife variant.
   */
  getKnifeBox(k) {
    if (k.kind === 'chopper') {
      return {
        x: k.tipX - 28,
        y: k.tipY - 18,
        w: 56,
        h: 36,
      };
    }
    return {
      x: k.x - k.w * 0.42,
      y: k.y - k.h * 0.42,
      w: k.w * 0.84,
      h: k.h * 0.84,
    };
  }
}

export const HAZARD_COLORS = Object.freeze({
  warning: PALETTE.dangerRed,
});
