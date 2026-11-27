/**
 * Atmospheric particle & comic callout system: iridescent feather explosions,
 * drifting maple leaves, pumpkin splinters, oven fire embers, gobble shockwaves,
 * speed dust clouds, and bold storybook score starbursts.
 */

import { PALETTE } from './config.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.callouts = [];
    this.rings = [];
  }

  clear() {
    this.particles.length = 0;
    this.callouts.length = 0;
    this.rings.length = 0;
  }

  spawnFeathers(x, y, count = 9, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    const colors = [
      PALETTE.plumageCopper,
      PALETTE.plumageGold,
      PALETTE.plumageMid,
      PALETTE.plumageCream,
      PALETTE.mapleCrimson,
    ];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.1 - rand() * Math.PI * 0.9;
      const speed = 120 + rand() * 250;
      this.particles.push({
        kind: 'feather',
        x: x + (rand() - 0.5) * 22,
        y: y + (rand() - 0.5) * 20,
        vx: Math.cos(angle) * speed - 65,
        vy: Math.sin(angle) * speed - 45,
        size: 10 + rand() * 8,
        rot: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 7.5,
        color: colors[Math.floor(rand() * colors.length)],
        life: 0.78 + rand() * 0.65,
        maxLife: 1.43,
        gravity: 210,
        flutter: rand() * Math.PI * 2,
      });
    }
  }

  spawnSmashChunks(x, y, color = '#E87320', count = 12, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.85 + rand() * Math.PI * 0.7;
      const spd = 160 + rand() * 280;
      this.particles.push({
        kind: 'chunk',
        x: x + (rand() - 0.5) * 24,
        y: y + (rand() - 0.5) * 24,
        vx: Math.cos(a) * spd + 70,
        vy: Math.sin(a) * spd - 90,
        size: 6 + rand() * 7,
        rot: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 12,
        color: i % 3 === 0 ? '#7D4722' : color,
        life: 0.55 + rand() * 0.4,
        maxLife: 0.95,
        gravity: 820,
        flutter: 0,
      });
    }
  }

  spawnDust(x, y, count = 5, tint = '#E2C396', rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: x + (rand() - 0.5) * 18,
        y: y - rand() * 8,
        vx: -85 - rand() * 125,
        vy: -24 - rand() * 58,
        size: 8 + rand() * 11,
        rot: 0,
        vrot: 0,
        color: tint,
        life: 0.36 + rand() * 0.28,
        maxLife: 0.64,
        gravity: -18,
        flutter: 0,
      });
    }
  }

  spawnEmbers(x, y, count = 5, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    const colors = [PALETTE.ovenGlowCore, PALETTE.ovenGlowMid, PALETTE.ovenGlowHot];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'ember',
        x: x + (rand() - 0.5) * 48,
        y: y + (rand() - 0.5) * 30,
        vx: -45 - rand() * 155,
        vy: -75 - rand() * 170,
        size: 3.5 + rand() * 4.5,
        rot: 0,
        vrot: 0,
        color: colors[Math.floor(rand() * colors.length)],
        life: 0.55 + rand() * 0.6,
        maxLife: 1.15,
        gravity: -55,
        flutter: rand() * Math.PI * 2,
      });
    }
  }

  spawnSparkle(x, y, count = 10, color = PALETTE.harvestGold, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand() * 0.3;
      const spd = 95 + rand() * 175;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + rand() * 5.5,
        rot: rand() * Math.PI,
        vrot: (rand() - 0.5) * 9,
        color,
        life: 0.42 + rand() * 0.26,
        maxLife: 0.68,
        gravity: 90,
        flutter: 0,
      });
    }
  }

  spawnAutumnLeaf(x, y, rng = Math) {
    const rand = typeof rng.next === 'function' ? () => rng.next() : Math.random;
    const colors = [PALETTE.mapleCrimson, PALETTE.ciderAmber, PALETTE.harvestGold, '#D95A22'];
    this.particles.push({
      kind: 'leaf',
      x,
      y,
      vx: -95 - rand() * 95,
      vy: 24 + rand() * 40,
      size: 9 + rand() * 7,
      rot: rand() * Math.PI * 2,
      vrot: (rand() - 0.5) * 3.8,
      color: colors[Math.floor(rand() * colors.length)],
      life: 2.8 + rand() * 2.0,
      maxLife: 4.8,
      gravity: 0,
      flutter: rand() * Math.PI * 2,
    });
  }

  spawnRing(x, y, maxRadius = 150, color = PALETTE.harvestGold, duration = 0.48) {
    this.rings.push({ x, y, r: 16, maxR: maxRadius, color, life: duration, maxLife: duration });
  }

  addCallout(x, y, text, color = PALETTE.harvestGold, scale = 1.0, duration = 1.15) {
    this.callouts.push({ x, y, text, color, scale, life: duration, maxLife: duration, vy: -52 });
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
        p.vx += Math.sin(p.flutter) * 38 * dt;
      }
      p.vy += p.gravity * dt;
      p.x += (p.vx - (p.kind === 'dust' ? scrollSpeed * 0.45 : 0)) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.r = 16 + (r.maxR - 16) * (1 - (1 - prog) * (1 - prog));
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
