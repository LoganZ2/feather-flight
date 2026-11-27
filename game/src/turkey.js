/**
 * Player character ("Barnaby" the heritage turkey): responsive movement,
 * coyote time, jump buffering, mid-air wing flutter, flap-dash with i-frames,
 * and stealth crouch/hide behind farmyard & kitchen cover.
 */

import { GROUND_Y, PHYSICS } from './config.js';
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
    this.width = 58;
    this.height = 66;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.canFlutter = true;
    this.flutterTimer = 0;
    this.ducking = false;
    this.hiddenInCover = false;
    this.wasHidden = false;
    this.coverProp = null;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.stamina = PHYSICS.staminaMax;
    this.lives = 3;
    this.maxLives = 3;
    this.invulnTimer = 0;
    this.hitFlash = 0;
    this.slowTimer = 0;
    this.speedBoostTimer = 0;
    this.runPhase = 0;
    this.wingPhase = 0;
    this.gobbleTimer = 0;
    this.lookBack = 0;
    this.standingOnCover = null;
  }

  get isDashing() {
    return this.dashTimer > 0;
  }

  get isInvulnerable() {
    return this.invulnTimer > 0 || this.dashTimer > 0;
  }

  /**
   * Tight, fair hurtbox positioned inside the turkey's visual body.
   */
  getHurtbox() {
    const h = this.ducking ? 34 : 52;
    const w = this.ducking ? 46 : 42;
    return {
      x: this.x - w * 0.5,
      y: this.y - h,
      w,
      h,
    };
  }

  /**
   * Checks whether Barnaby is currently tucked safely behind an eligible cover prop.
   */
  evaluateCover(covers) {
    this.coverProp = null;
    this.hiddenInCover = false;
    if (!this.ducking || !this.grounded || this.standingOnCover) {
      return;
    }
    for (const cover of covers) {
      const left = cover.x - cover.w * 0.55;
      const right = cover.x + cover.w * 0.55;
      if (this.x >= left && this.x <= right) {
        this.hiddenInCover = true;
        this.coverProp = cover;
        return;
      }
    }
  }

  /**
   * Advances Barnaby's physics, actions, cover platforming, and animation timers.
   */
  update(dt, input, covers, particles, audio, rng) {
    this.wasHidden = this.hiddenInCover;

    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    if (this.gobbleTimer > 0) this.gobbleTimer = Math.max(0, this.gobbleTimer - dt);
    if (this.flutterTimer > 0) this.flutterTimer = Math.max(0, this.flutterTimer - dt);

    const prevDash = this.dashTimer;
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
    }

    // Horizontal freedom so the player can sprint ahead, juke back, or align behind cover.
    const axis = input.getHorizontalAxis();
    const paceMult = this.slowTimer > 0 ? 0.58 : this.speedBoostTimer > 0 ? 1.24 : 1.0;
    const dashBonus = this.dashTimer > 0 ? PHYSICS.dashSpeedBoost : 0;

    if (axis !== 0) {
      this.vx = axis * PHYSICS.turkeyMoveSpeed * paceMult + (this.dashTimer > 0 ? 180 : 0);
    } else if (this.dashTimer > 0) {
      this.vx = dashBonus;
    } else {
      // Gently drift back toward natural cruising position when no left/right key is held
      const pull = (PHYSICS.turkeyCruiseX - this.x) * 1.15;
      this.vx = clamp(pull, -140, 140);
    }

    // Duck & hide input
    this.ducking = input.isDuckHeld() && this.dashTimer <= 0;
    if (this.ducking && this.grounded) {
      this.vx *= 0.48;
    }

    // Buffer jump requests (keyboard or left-click on canvas)
    const jumpTriggered = input.isJumpPressed() || input.pointer.clicked;
    if (jumpTriggered) {
      this.jumpBuffer = PHYSICS.jumpBufferSeconds;
    }

    // Flap-Dash burst escape
    if (
      input.isDashPressed() &&
      this.dashCooldown <= 0 &&
      this.stamina >= PHYSICS.dashCost
    ) {
      this.stamina -= PHYSICS.dashCost;
      this.dashTimer = PHYSICS.dashDuration;
      this.dashCooldown = PHYSICS.dashCooldown;
      this.ducking = false;
      this.gobbleTimer = 0.25;
      if (!this.grounded && this.vy > -120) {
        this.vy = -210;
      }
      particles.spawnFeathers(this.x - 16, this.y - 32, 7, rng);
      audio.playDash();
    }

    // Jump or Mid-Air Wing Flutter
    if (this.jumpBuffer > 0) {
      if (this.grounded || this.coyoteTimer > 0) {
        this.vy = PHYSICS.jumpVelocity;
        this.grounded = false;
        this.standingOnCover = null;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.canFlutter = true;
        this.ducking = false;
        particles.spawnDust(this.x - 6, this.y, 6, '#DFC191', rng);
        particles.spawnFeathers(this.x - 12, this.y - 24, 3, rng);
        audio.playJump();
      } else if (this.canFlutter) {
        this.vy = PHYSICS.flutterVelocity;
        this.canFlutter = false;
        this.flutterTimer = 0.34;
        this.jumpBuffer = 0;
        this.ducking = false;
        particles.spawnFeathers(this.x - 10, this.y - 28, 5, rng);
        audio.playFlutter();
      }
    }

    // Variable jump height & slow-fall wing glide while holding jump
    let grav = PHYSICS.gravity;
    if (this.dashTimer > 0) {
      grav = PHYSICS.gravity * 0.25;
    } else if (!this.grounded && this.vy > 0 && input.isJumpHeld()) {
      grav = PHYSICS.flutterGravity;
      this.wingPhase += dt * 28;
    } else if (!this.grounded && this.vy < 0 && !input.isJumpHeld()) {
      grav = PHYSICS.gravity * 1.65;
    }

    const prevY = this.y;
    this.vy += grav * dt;
    if (this.vy > 980) this.vy = 980;
    this.x = clamp(this.x + this.vx * dt, PHYSICS.turkeyMinX, PHYSICS.turkeyMaxX);
    this.y += this.vy * dt;

    // Platform landing on top of cover props (hay bales, pumpkin stacks, butcher blocks)
    this.grounded = false;
    this.standingOnCover = null;
    if (!this.ducking && this.vy >= 0) {
      for (const cover of covers) {
        const topY = GROUND_Y - cover.h;
        const withinX = this.x >= cover.x - cover.w * 0.48 && this.x <= cover.x + cover.w * 0.48;
        if (withinX && prevY <= topY + 14 && this.y >= topY) {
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

    // Ground landing
    if (this.y >= GROUND_Y) {
      const landedHard = prevY < GROUND_Y - 12 && this.vy > 340;
      this.y = GROUND_Y;
      this.vy = 0;
      this.grounded = true;
      this.coyoteTimer = PHYSICS.coyoteSeconds;
      this.canFlutter = true;
      if (landedHard) {
        particles.spawnDust(this.x, GROUND_Y, 5, '#D4B483', rng);
      }
    }

    // Evaluate cover stealth
    this.evaluateCover(covers);

    // Stamina regeneration (faster when hiding behind cover!)
    if (this.dashTimer <= 0 && prevDash <= 0) {
      const regen = this.hiddenInCover ? PHYSICS.staminaHideRegen : PHYSICS.staminaRegen;
      this.stamina = clamp(this.stamina + regen * dt, 0, PHYSICS.staminaMax);
    }

    // Animation cycles
    const strideRate = this.hiddenInCover ? 4 : this.dashTimer > 0 ? 28 : this.slowTimer > 0 ? 11 : 19;
    this.runPhase += dt * strideRate;
    this.wingPhase += dt * (this.grounded ? (this.dashTimer > 0 ? 32 : 9) : 24);
  }

  /**
   * Applies damage if Barnaby is not currently invulnerable. Returns true if hit landed.
   */
  takeHit(particles, audio, rng) {
    if (this.isInvulnerable) return false;
    this.lives = Math.max(0, this.lives - 1);
    this.invulnTimer = PHYSICS.invulnSeconds;
    this.hitFlash = 0.42;
    this.gobbleTimer = 0.5;
    this.vy = -340;
    this.grounded = false;
    particles.spawnFeathers(this.x, this.y - 34, 15, rng);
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
