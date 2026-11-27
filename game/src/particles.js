/**
 * Visual particle & floating comic callout system: turkey feathers, autumn leaves,
 * oven embers, dust puffs, graze starbursts, and crisp floating score banners.
 */

import { PALETTE } from './config.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.callouts = [];
  }

  clear() {
    this.particles.length = 0;
    this.callouts.length = 0;
  }

  /**
   * Emits colorful scalloped turkey feathers when dashing, fluttering, or hit.
   */
  spawnFeathers(x, y, count = 8, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    const colors = [
      PALETTE.plumageWarm,
      PALETTE.harvestGold,
      PALETTE.plumageMid,
      PALETTE.plumageCream,
      PALETTE.mapleCrimson,
    ];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.15 - rand() * Math.PI * 0.85;
      const speed = 110 + rand() * 230;
      this.particles.push({
        kind: 'feather',
        x: x + (rand() - 0.5) * 20,
        y: y + (rand() - 0.5) * 18,
        vx: Math.cos(angle) * speed - 60,
        vy: Math.sin(angle) * speed - 40,
        size: 9 + rand() * 7,
        rot: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 7,
        color: colors[Math.floor(rand() * colors.length)],
        life: 0.75 + rand() * 0.65,
        maxLife: 1.4,
        gravity: 220,
        flutter: rand() * Math.PI * 2,
      });
    }
  }

  /**
   * Emits warm dust puffs beneath running feet or landing jumps.
   */
  spawnDust(x, y, count = 4, tint = '#DFC398', rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: x + (rand() - 0.5) * 16,
        y: y - rand() * 6,
        vx: -80 - rand() * 110,
        vy: -25 - rand() * 55,
        size: 7 + rand() * 10,
        rot: 0,
        vrot: 0,
        color: tint,
        life: 0.35 + rand() * 0.25,
        maxLife: 0.6,
        gravity: -20,
        flutter: 0,
      });
    }
  }

  /**
   * Emits glowing sparks and heat embers from the brick roasting oven.
   */
  spawnEmbers(x, y, count = 5, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    const colors = [PALETTE.ovenGlowCore, PALETTE.ovenGlowMid, PALETTE.ovenGlowHot];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'ember',
        x: x + (rand() - 0.5) * 44,
        y: y + (rand() - 0.5) * 28,
        vx: -40 - rand() * 140,
        vy: -70 - rand() * 160,
        size: 3.5 + rand() * 4.5,
        rot: 0,
        vrot: 0,
        color: colors[Math.floor(rand() * colors.length)],
        life: 0.55 + rand() * 0.55,
        maxLife: 1.1,
        gravity: -55,
        flutter: rand() * Math.PI * 2,
      });
    }
  }

  /**
   * Emits crisp golden star-sparks on pickups or close-call grazes.
   */
  spawnSparkle(x, y, count = 10, color = PALETTE.harvestGold, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand() * 0.35;
      const spd = 95 + rand() * 165;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + rand() * 5,
        rot: rand() * Math.PI,
        vrot: (rand() - 0.5) * 9,
        color,
        life: 0.42 + rand() * 0.25,
        maxLife: 0.67,
        gravity: 90,
        flutter: 0,
      });
    }
  }

  /**
   * Emits drifting golden-hour autumn maple leaves across outdoor stages.
   */
  spawnAutumnLeaf(x, y, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    const colors = [PALETTE.mapleCrimson, PALETTE.ciderAmber, PALETTE.harvestGold, '#D95D24'];
    this.particles.push({
      kind: 'leaf',
      x,
      y,
      vx: -95 - rand() * 90,
      vy: 28 + rand() * 42,
      size: 8 + rand() * 7,
      rot: rand() * Math.PI * 2,
      vrot: (rand() - 0.5) * 3.5,
      color: colors[Math.floor(rand() * colors.length)],
      life: 2.8 + rand() * 1.8,
      maxLife: 4.6,
      gravity: 0,
      flutter: rand() * Math.PI * 2,
    });
  }

  /**
   * Adds a bold comic floating callout banner (e.g., "CLOSE CALL! +150", "HIDDEN!").
   */
  addCallout(x, y, text, color = PALETTE.harvestGold, scale = 1.0, duration = 1.15) {
    this.callouts.push({
      x,
      y,
      text,
      color,
      scale,
      life: duration,
      maxLife: duration,
      vy: -56,
    });
  }

  update(dt, scrollSpeed = 0) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'feather' || p.kind === 'leaf') {
        p.flutter += dt * 6.5;
        p.vx += Math.sin(p.flutter) * 35 * dt;
      }
      p.vy += p.gravity * dt;
      p.x += (p.vx - (p.kind === 'dust' ? scrollSpeed * 0.45 : 0)) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
        continue;
      }
      c.y += c.vy * dt;
      c.vy *= 0.95;
    }
  }
}
