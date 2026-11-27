/**
 * Player character ("Barnaby"): tight 4-move escape kit:
 * 1. Jump + Hold Flutter-Glide (rides wind updrafts!)
 * 2. Fast-Drop / Belly-Slide & Cover-Hide (S/Down)
 * 3. Feather-Burst Dash (Shift/R-Click — i-frames + smashes crates!)
 * 4. Gobble Decoy (E/G — startles Farmer Jed & Biscuit!)
 */

import { GROUND_Y, PALETTE, PHYSICS } from './config.js';
import { clamp } from './random.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = PHYSICS.turkeyCruiseX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.canFlutter = true;
    this.gliding = false;
    this.inUpdraft = false;
    this.ducking = false;
    this.hiddenInCover = false;
    this.wasHidden = false;
    this.coverProp = null;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.gobbleCooldown = 0;
    this.gobbleTimer = 0;
    this.stamina = PHYSICS.staminaMax;
    this.lives = 3;
    this.maxLives = 3;
    this.invulnTimer = 0;
    this.hitFlash = 0;
    this.slowTimer = 0;
    this.speedBoostTimer = 0;
    this.runPhase = 0;
    this.wingPhase = 0;
    this.lookBack = 0;
    this.scarfWave = 0;
    this.standingOnCover = null;
  }

  get isDashing() {
    return this.dashTimer > 0;
  }

  get isInvulnerable() {
    return this.invulnTimer > 0 || this.dashTimer > 0;
  }

  getHurtbox() {
    const h = this.ducking ? 34 : 58;
    const w = this.ducking ? 52 : 46;
    return { x: this.x - w * 0.5, y: this.y - h, w, h };
  }

  evaluateCover(covers) {
    this.coverProp = null;
    this.hiddenInCover = false;
    if (!this.ducking || !this.grounded || this.standingOnCover) return;
    for (const cover of covers) {
      if (cover.smashed) continue;
      if (this.x >= cover.x - cover.w * 0.55 && this.x <= cover.x + cover.w * 0.55) {
        this.hiddenInCover = true;
        this.coverProp = cover;
        return;
      }
    }
  }

  /**
   * Advances Barnaby's 4-move kit physics and returns triggered ability events ('gobble' | 'dash' | null).
   */
  update(dt, input, covers, updrafts, particles, audio, rng) {
    this.wasHidden = this.hiddenInCover;
    let actionEvent = null;

    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.gobbleCooldown > 0) this.gobbleCooldown = Math.max(0, this.gobbleCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    if (this.gobbleTimer > 0) this.gobbleTimer = Math.max(0, this.gobbleTimer - dt);

    const prevDash = this.dashTimer;
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);

    // Horizontal freedom to weave, duck into cover, or press ahead
    const axis = input.getHorizontalAxis();
    const paceMult = this.slowTimer > 0 ? 0.58 : this.speedBoostTimer > 0 ? 1.25 : 1.0;
    if (axis !== 0) {
      this.vx = axis * PHYSICS.turkeyMoveSpeed * paceMult + (this.dashTimer > 0 ? 190 : 0);
    } else if (this.dashTimer > 0) {
      this.vx = PHYSICS.dashSpeedBoost;
    } else {
      this.vx = clamp((PHYSICS.turkeyCruiseX - this.x) * 1.15, -145, 145);
    }

    // 4th Move: Gobble Decoy (E / G) — startles Farmer Jed & Biscuit!
    if (input.isGobblePressed() && this.gobbleCooldown <= 0) {
      this.gobbleCooldown = PHYSICS.gobbleCooldown;
      this.gobbleTimer = 0.65;
      particles.spawnRing(this.x + 28, this.y - 52, 220, PALETTE.harvestGold, 0.52);
      particles.addCallout(this.x + 14, this.y - 108, 'GOBBLE!!', PALETTE.harvestGold, 1.12, 0.95);
      audio.playGobble(0.15);
      actionEvent = 'gobble';
    }

    // 2nd Move: Fast-Drop (in air) or Belly-Slide / Cover-Hide (on ground)
    const duckHeld = input.isDuckHeld() && this.dashTimer <= 0;
    if (!this.grounded && input.isDuckPressed() && this.vy < PHYSICS.fastDropVelocity) {
      this.vy = PHYSICS.fastDropVelocity;
      this.gliding = false;
    }
    this.ducking = duckHeld;
    if (this.ducking && this.grounded) this.vx *= 0.52;

    // 3rd Move: Feather-Burst Dash (Shift / Right-Click)
    if (input.isDashPressed() && this.dashCooldown <= 0 && this.stamina >= PHYSICS.dashCost) {
      this.stamina -= PHYSICS.dashCost;
      this.dashTimer = PHYSICS.dashDuration;
      this.dashCooldown = PHYSICS.dashCooldown;
      this.ducking = false;
      this.gobbleTimer = 0.25;
      if (!this.grounded && this.vy > -140) this.vy = -210;
      particles.spawnFeathers(this.x - 16, this.y - 36, 11, rng);
      particles.spawnRing(this.x, this.y - 36, 95, PALETTE.plumageGold, 0.32);
      audio.playDash();
      actionEvent = 'dash';
    }

    // 1st Move: Jump + Mid-Air Flutter & Hold to Flutter-Glide
    if (input.isJumpPressed() || input.pointer.clicked) {
      this.jumpBuffer = PHYSICS.jumpBufferSeconds;
    }
    if (this.jumpBuffer > 0) {
      if (this.grounded || this.coyoteTimer > 0) {
        this.vy = PHYSICS.jumpVelocity;
        this.grounded = false;
        this.standingOnCover = null;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.canFlutter = true;
        this.ducking = false;
        particles.spawnDust(this.x - 8, this.y, 7, '#E3C393', rng);
        particles.spawnFeathers(this.x - 14, this.y - 26, 4, rng);
        audio.playJump();
      } else if (this.canFlutter) {
        this.vy = PHYSICS.flutterVelocity;
        this.canFlutter = false;
        this.jumpBuffer = 0;
        this.ducking = false;
        particles.spawnFeathers(this.x - 10, this.y - 30, 6, rng);
        audio.playFlutter();
      }
    }

    // Updraft check for exhilarating aerial glides!
    this.inUpdraft = false;
    for (const u of updrafts) {
      if (Math.abs(this.x - u.x) < u.w * 0.55 && this.y > u.topY && this.y <= GROUND_Y + 8) {
        this.inUpdraft = true;
        break;
      }
    }

    // Gravity, Flutter-Glide & Updraft lift
    this.gliding = false;
    let grav = PHYSICS.gravity;
    if (this.dashTimer > 0) {
      grav = PHYSICS.gravity * 0.22;
    } else if (!this.grounded && input.isJumpHeld() && (this.vy > 0 || this.inUpdraft) && this.stamina > 3) {
      this.gliding = true;
      grav = this.inUpdraft ? PHYSICS.updraftLift : PHYSICS.glideGravity;
      this.stamina = Math.max(0, this.stamina - (this.inUpdraft ? 6 : PHYSICS.glideDrainPerSec) * dt);
      if (this.inUpdraft && this.vy < -340) this.vy = -340;
      if (!this.inUpdraft && this.vy > 190) this.vy = 190;
    } else if (!this.grounded && this.vy < 0 && !input.isJumpHeld()) {
      grav = PHYSICS.gravity * 1.68;
    }

    const prevY = this.y;
    this.vy += grav * dt;
    if (this.vy > 1020) this.vy = 1020;
    this.x = clamp(this.x + this.vx * dt, PHYSICS.turkeyMinX, PHYSICS.turkeyMaxX);
    this.y += this.vy * dt;

    // Platform landing on top of cover props
    this.grounded = false;
    this.standingOnCover = null;
    if (!this.ducking && this.vy >= 0) {
      for (const cover of covers) {
        if (cover.smashed) continue;
        const topY = GROUND_Y - cover.h;
        if (this.x >= cover.x - cover.w * 0.48 && this.x <= cover.x + cover.w * 0.48 && prevY <= topY + 16 && this.y >= topY) {
          this.y = topY;
          this.vy = 0;
          this.grounded = true;
          this.standingOnCover = cover;
          this.coyoteTimer = PHYSICS.coyoteSeconds;
          this.canFlutter = true;
          break;
        }
      }
    }

    if (this.y >= GROUND_Y) {
      const landedHard = prevY < GROUND_Y - 12 && this.vy > 340;
      this.y = GROUND_Y;
      this.vy = 0;
      this.grounded = true;
      this.coyoteTimer = PHYSICS.coyoteSeconds;
      this.canFlutter = true;
      if (landedHard) particles.spawnDust(this.x, GROUND_Y, 6, '#D8B785', rng);
    }

    this.evaluateCover(covers);

    if (this.dashTimer <= 0 && prevDash <= 0 && !this.gliding) {
      const regen = this.hiddenInCover ? PHYSICS.staminaHideRegen : PHYSICS.staminaRegen;
      this.stamina = clamp(this.stamina + regen * dt, 0, PHYSICS.staminaMax);
    }

    const strideRate = this.hiddenInCover ? 4 : this.dashTimer > 0 ? 30 : this.slowTimer > 0 ? 11 : 20;
    this.runPhase += dt * strideRate;
    this.wingPhase += dt * (this.gliding ? 30 : this.grounded ? (this.dashTimer > 0 ? 34 : 9) : 24);
    this.scarfWave += dt * (this.dashTimer > 0 ? 22 : 12);

    return actionEvent;
  }

  takeHit(particles, audio, rng) {
    if (this.isInvulnerable) return false;
    this.lives = Math.max(0, this.lives - 1);
    this.invulnTimer = PHYSICS.invulnSeconds;
    this.hitFlash = 0.42;
    this.gobbleTimer = 0.5;
    this.vy = -340;
    this.grounded = false;
    particles.spawnFeathers(this.x, this.y - 38, 16, rng);
    audio.playHit();
    return true;
  }

  healFeather() {
    if (this.lives < this.maxLives) {
      this.lives += 1;
      return true;
    }
    return false;
  }
}
