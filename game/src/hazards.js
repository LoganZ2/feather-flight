/**
 * Biome-specific hazard, updraft, smashable crate, cover prop, roasting oven,
 * carving knife, and collectible spawner/updater across all 4 Thanksgiving biomes.
 */

import { CANVAS_WIDTH, GROUND_Y } from './config.js';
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
    this.overheads = [];
    this.updrafts = [];
    this.pickups = [];
    this.hazardTimer = 1.1;
    this.coverTimer = 1.5;
    this.pickupTimer = 0.8;
    this.ovenTimer = 2.1;
    this.slickTimer = 3.0;
    this.updraftTimer = 2.6;
    this.overheadTimer = 3.4;
    this.leafTimer = 0.22;
  }

  update(dt, scrollSpeed, stage, turkey, particles, audio, rng) {
    if (stage.key !== 'kitchen') {
      this.leafTimer -= dt;
      if (this.leafTimer <= 0) {
        this.leafTimer = rng.range(0.16, 0.36);
        particles.spawnAutumnLeaf(CANVAS_WIDTH + 30, rng.range(70, 350), rng);
      }
    }

    this.coverTimer -= dt;
    if (this.coverTimer <= 0) {
      this.coverTimer = rng.range(stage.coverInterval[0], stage.coverInterval[1]);
      this.spawnCover(stage, rng);
    }

    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      this.hazardTimer = rng.range(stage.hazardInterval[0], stage.hazardInterval[1]);
      this.spawnKnife(rng.pick(stage.knifeTypes), stage, turkey, audio, rng);
    }

    if (stage.hasOvens) {
      this.ovenTimer -= dt;
      if (this.ovenTimer <= 0) {
        this.ovenTimer = stage.key === 'kitchen' ? rng.range(3.0, 4.2) : rng.range(4.8, 6.4);
        this.spawnOven(stage, rng);
      }
    }

    this.slickTimer -= dt;
    if (this.slickTimer <= 0) {
      this.slickTimer = rng.range(3.0, 4.7);
      this.spawnGroundObstacle(stage, rng);
    }

    // Wind updrafts (outdoor scarecrow gusts / kitchen steam vents) feeding aerial acorn arcs!
    this.updraftTimer -= dt;
    if (this.updraftTimer <= 0) {
      this.updraftTimer = rng.range(4.2, 6.2);
      this.spawnUpdraft(stage, rng);
    }

    // Low overhead obstacles to belly-slide under (clotheslines / covered bridge beams / hanging pot racks)
    this.overheadTimer -= dt;
    if (this.overheadTimer <= 0) {
      this.overheadTimer = rng.range(4.4, 6.4);
      this.spawnOverhead(stage, rng);
    }

    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0) {
      this.pickupTimer = rng.range(1.5, 2.3);
      this.spawnPickupArc(turkey, rng);
    }

    // Advance entities
    for (let i = this.covers.length - 1; i >= 0; i--) {
      this.covers[i].x -= scrollSpeed * dt;
      if (this.covers[i].x < -170 || this.covers[i].smashed) this.covers.splice(i, 1);
    }

    for (let i = this.updrafts.length - 1; i >= 0; i--) {
      const u = this.updrafts[i];
      u.x -= scrollSpeed * dt;
      u.phase += dt * 7;
      if (u.x < -160) this.updrafts.splice(i, 1);
    }

    for (let i = this.overheads.length - 1; i >= 0; i--) {
      this.overheads[i].x -= scrollSpeed * dt;
      if (this.overheads[i].x < -200) this.overheads.splice(i, 1);
    }

    for (let i = this.knives.length - 1; i >= 0; i--) {
      const k = this.knives[i];
      k.age += dt;
      if (k.telegraph > 0) {
        k.telegraph = Math.max(0, k.telegraph - dt);
        continue;
      }
      if (k.kind === 'arc_cleaver') {
        k.vy += 680 * dt;
        k.x += (k.vx - scrollSpeed * 0.34) * dt;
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
      if (k.x < -180 || k.y > CANVAS_WIDTH) this.knives.splice(i, 1);
    }

    for (let i = this.ovens.length - 1; i >= 0; i--) {
      const o = this.ovens[i];
      o.x -= scrollSpeed * dt;
      o.flamePhase += dt * 11;
      o.fireTimer -= dt;
      if (o.x < CANVAS_WIDTH + 40 && o.x > 80 && rng.chance(dt * 9)) {
        particles.spawnEmbers(o.x, o.y - o.h * 0.45, 2, rng);
      }
      if (o.fireTimer <= 0 && o.x < CANVAS_WIDTH - 40 && o.x > turkey.x + 120) {
        o.fireTimer = o.kind === 'brick_oven' ? 1.5 : 2.05;
        this.spawnOvenBlast(o, audio, rng);
      }
      if (o.x < -260) this.ovens.splice(i, 1);
    }

    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i];
      b.age += dt;
      b.x += (b.vx - scrollSpeed * 0.25) * dt;
      b.y += b.vy * dt;
      if (rng.chance(dt * 14)) particles.spawnEmbers(b.x + 12, b.y, 1, rng);
      if (b.x < -140 || b.age > 4.5) this.blasts.splice(i, 1);
    }

    for (let i = this.slicks.length - 1; i >= 0; i--) {
      const s = this.slicks[i];
      s.x -= (scrollSpeed + (s.rollSpeed || 0)) * dt;
      if (s.rollSpeed) s.rot -= dt * 7.5;
      if (s.x < -160) this.slicks.splice(i, 1);
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.x -= scrollSpeed * dt;
      p.bobPhase += dt * 4.8;
      if (p.x < -80) this.pickups.splice(i, 1);
    }
  }

  spawnCover(stage, rng) {
    const type = stage.coverType;
    const smashable = type === 'pumpkin_stack' || type === 'cider_crate';
    const dims =
      type === 'haybale'
        ? { w: 112, h: 74 }
        : type === 'butcher_block'
          ? { w: 122, h: 82 }
          : { w: 104, h: 72 };
    this.covers.push({
      kind: type,
      x: CANVAS_WIDTH + rng.range(90, 170),
      y: GROUND_Y,
      w: dims.w,
      h: dims.h,
      smashable,
      smashed: false,
    });
  }

  spawnUpdraft(stage, rng) {
    const x = CANVAS_WIDTH + rng.range(120, 200);
    const topY = GROUND_Y - 295;
    this.updrafts.push({
      kind: stage.key === 'kitchen' ? 'steam_vent' : 'wind_gust',
      x,
      w: 110,
      topY,
      phase: rng.range(0, 6),
    });
    // High aerial golden acorn/corn arc rewarding daring glides!
    for (let i = 0; i < 3; i++) {
      this.pickups.push({
        kind: i === 1 ? 'cranberry' : 'corn',
        x: x + 20 + i * 64,
        y: GROUND_Y - 220 - Math.sin(((i + 0.5) / 3) * Math.PI) * 55,
        r: 18,
        bobPhase: i * 0.8,
        collected: false,
      });
    }
  }

  spawnOverhead(stage, rng) {
    const kind =
      stage.key === 'farmyard'
        ? 'clothesline'
        : stage.key === 'kitchen'
          ? 'copper_beam'
          : 'bridge_beam';
    this.overheads.push({
      kind,
      x: CANVAS_WIDTH + 150,
      y: GROUND_Y - 96,
      w: 132,
      h: 44,
      grazed: false,
    });
  }

  spawnKnife(kind, stage, turkey, audio, rng) {
    if (kind === 'chopper') {
      this.knives.push({
        kind: 'chopper',
        x: CANVAS_WIDTH + 130,
        pivotY: 162,
        armLen: 260,
        tipX: CANVAS_WIDTH + 130,
        tipY: 422,
        y: 422,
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
      const y = GROUND_Y - rng.range(78, 96);
      this.knives.push({
        kind: 'high_glide',
        x: CANVAS_WIDTH + 60,
        y,
        vx: -rng.range(325, 415) * (0.9 + stage.farmerAggression * 0.13),
        vy: 0,
        angle: 0,
        spin: 0,
        w: 88,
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

    const targetY = clamp(turkey.y - rng.range(26, 62), GROUND_Y - 125, GROUND_Y - 28);
    this.knives.push({
      kind: 'thrown',
      x: CANVAS_WIDTH + 55,
      y: targetY,
      vx: -rng.range(350, 450),
      vy: 0,
      angle: 0,
      spin: 0,
      w: 88,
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
      x: CANVAS_WIDTH + 185,
      y: GROUND_Y,
      w: isKitchen ? 192 : 132,
      h: isKitchen ? 228 : 154,
      tempF: isKitchen ? 450 : 375,
      flamePhase: rng.range(0, 6),
      fireTimer: 0.65,
      grazed: false,
    });
  }

  spawnOvenBlast(oven, audio, rng) {
    this.blasts.push({
      kind: 'fireball',
      x: oven.x - oven.w * 0.42,
      y: GROUND_Y - rng.range(42, 92),
      vx: -rng.range(265, 355),
      vy: rng.range(-16, 16),
      r: oven.kind === 'brick_oven' ? 27 : 21,
      age: 0,
      grazed: false,
    });
    audio.playOvenRoar();
  }

  spawnGroundObstacle(stage, rng) {
    if ((stage.key === 'orchard' || stage.key === 'cornfield') && rng.chance(0.5)) {
      this.slicks.push({
        kind: stage.key === 'orchard' ? 'cider_barrel' : 'rolling_pumpkin',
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
      w: 122,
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
      this.pickups.push({ kind: 'golden_feather', x: baseX, y: GROUND_Y - 142, r: 22, bobPhase: 0, collected: false });
      return;
    }
    if (pattern < 0.34) {
      this.pickups.push({ kind: 'cranberry', x: baseX, y: GROUND_Y - rng.range(68, 134), r: 18, bobPhase: 0, collected: false });
      return;
    }
    const peak = rng.range(108, 165);
    for (let i = 0; i < 3; i++) {
      const arc = Math.sin(((i + 0.5) / 3) * Math.PI);
      this.pickups.push({
        kind: 'corn',
        x: baseX + i * 58,
        y: GROUND_Y - 48 - arc * peak,
        r: 18,
        bobPhase: i * 0.9,
        collected: false,
      });
    }
  }

  getKnifeBox(k) {
    if (k.kind === 'chopper') {
      return { x: k.tipX - 28, y: k.tipY - 18, w: 56, h: 36 };
    }
    return { x: k.x - k.w * 0.42, y: k.y - k.h * 0.42, w: k.w * 0.84, h: k.h * 0.84 };
  }
}
