/**
 * Farmer Jed finite-state pursuit AI: patrols, searches behind cover when
 * Barnaby hides, spots with a visible sightline cone, chases relentlessly,
 * and telegraphs cornering lunges with his catching net / carving fork.
 */

import { GROUND_Y, PALETTE } from './config.js';
import { clamp } from './random.js';

export const FARMER_STATES = Object.freeze({
  PATROL: 'PATROL',
  SEARCH: 'SEARCH',
  CHASE: 'CHASE',
  LUNGE: 'LUNGE',
  STUNNED: 'STUNNED',
});

export class FarmerJed {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 138;
    this.y = GROUND_Y;
    this.state = FARMER_STATES.CHASE;
    this.stateTimer = 0;
    this.alertLevel = 0.85;
    this.sightAngle = -0.05;
    this.sightRange = 390;
    this.lungeWindup = 0;
    this.lungeActive = 0;
    this.lungeCooldown = 2.8;
    this.lungeGrazed = false;
    this.stridePhase = 0;
    this.hatLift = 0;
    this.slipTimer = 0;
    this.isKitchenChef = false;
    this.spottedBannerTimer = 0;
    this.searchCalloutDone = false;
  }

  /**
   * Hurtbox of Farmer Jed's outstretched catching net / basting fork during chase & lunge.
   */
  getGrabBox() {
    const reach = this.lungeActive > 0 ? 78 : 42;
    return {
      x: this.x - 18,
      y: this.y - 98,
      w: 54 + reach,
      h: 92,
    };
  }

  /**
   * Advances Farmer Jed's pursuit, sightline evaluation, cover search, and cornering lunges.
   * Returns event strings ('spotted' | 'slipped_past' | 'lunge_start' | null).
   */
  update(dt, turkey, stage, slicks, particles, audio, rng) {
    this.isKitchenChef = stage.key === 'kitchen';
    this.stateTimer += dt;
    if (this.lungeCooldown > 0) this.lungeCooldown = Math.max(0, this.lungeCooldown - dt);
    if (this.spottedBannerTimer > 0) this.spottedBannerTimer = Math.max(0, this.spottedBannerTimer - dt);
    if (this.slipTimer > 0) this.slipTimer = Math.max(0, this.slipTimer - dt);
    if (this.hatLift > 0) this.hatLift = Math.max(0, this.hatLift - dt * 2.8);

    let event = null;
    const gap = turkey.x - this.x;

    // Update turkey's anxious look-back cue based on proximity
    turkey.lookBack = clamp(1 - (gap - 120) / 360, 0, 1);

    // Check if Farmer Jed slips on a mud puddle or spilled gravy slick!
    if (this.state !== FARMER_STATES.STUNNED && this.slipTimer <= 0) {
      for (const slick of slicks) {
        if (!slick.trippedFarmer && Math.abs(this.x - slick.x) < slick.w * 0.42) {
          slick.trippedFarmer = true;
          this.slipTimer = 1.6;
          this.state = FARMER_STATES.STUNNED;
          this.stateTimer = 0;
          this.hatLift = 1.0;
          particles.addCallout(this.x + 12, this.y - 128, 'FARMER SLIPPED!', PALETTE.harvestGold, 0.95);
          particles.spawnSparkle(this.x + 10, this.y - 108, 7, PALETTE.harvestGold, rng);
          audio.playSlip();
          break;
        }
      }
    }

    // Stunned recovery (after missing a lunge or slipping in gravy)
    if (this.state === FARMER_STATES.STUNNED) {
      this.x = clamp(this.x - 145 * dt, 62, 340);
      this.stridePhase += dt * 4;
      this.sightAngle = -0.35;
      if (this.stateTimer >= 0.92) {
        this.state = FARMER_STATES.SEARCH;
        this.stateTimer = 0;
        this.alertLevel = 0.45;
      }
      return event;
    }

    // Evaluate line-of-sight against Barnaby's stealth cover
    const visible = !turkey.hiddenInCover;
    if (!visible) {
      this.alertLevel = clamp(this.alertLevel - dt * 1.45, 0, 1);
      if (this.state === FARMER_STATES.CHASE || this.state === FARMER_STATES.LUNGE) {
        if (this.alertLevel <= 0.35) {
          this.state = FARMER_STATES.SEARCH;
          this.stateTimer = 0;
          this.lungeWindup = 0;
          this.lungeActive = 0;
          this.searchCalloutDone = false;
        }
      }
    } else {
      const prevAlert = this.alertLevel;
      this.alertLevel = clamp(this.alertLevel + dt * (1.2 + stage.farmerAggression * 0.55), 0, 1);
      if (this.state === FARMER_STATES.SEARCH && this.stateTimer > 0.45 && turkey.wasHidden) {
        // Barnaby emerged cleanly after fooling Jed!
        event = 'slipped_past';
        this.x = clamp(this.x - 85, 68, 360);
      }
      if (this.state !== FARMER_STATES.CHASE && this.state !== FARMER_STATES.LUNGE && this.alertLevel >= 0.72) {
        this.state = FARMER_STATES.CHASE;
        this.stateTimer = 0;
        if (prevAlert < 0.72) {
          this.spottedBannerTimer = 1.0;
          this.hatLift = 0.65;
          event = event || 'spotted';
          audio.playSpotted();
        }
      }
    }

    // State movement & cornering behavior
    if (this.state === FARMER_STATES.SEARCH || this.state === FARMER_STATES.PATROL) {
      // Sweeps sight cone high & drifts back slightly while confused
      this.sightAngle = -0.22 + Math.sin(this.stateTimer * 4.5) * 0.24;
      const targetX = 112 + Math.sin(this.stateTimer * 2.2) * 28;
      this.x += (targetX - this.x) * Math.min(1, dt * 2.8);
      this.stridePhase += dt * 7;
      if (!this.searchCalloutDone && this.stateTimer > 0.18) {
        this.searchCalloutDone = true;
        particles.addCallout(this.x + 28, this.y - 134, 'WHERE\'D HE GO?!', PALETTE.parchment, 0.88, 1.0);
      }
    } else if (this.state === FARMER_STATES.CHASE) {
      // Aims sightline directly toward Barnaby
      const dy = (turkey.y - 36) - (this.y - 84);
      this.sightAngle = clamp(Math.atan2(dy, Math.max(90, gap)), -0.42, 0.24);

      // Desired chase distance narrows as stage aggression rises or turkey slows down
      let pressure = 24 + stage.farmerAggression * 32;
      if (turkey.slowTimer > 0) pressure += 95;
      if (turkey.isDashing) pressure -= 180;
      if (turkey.speedBoostTimer > 0) pressure -= 90;

      const desiredX = clamp(turkey.x - (250 - stage.farmerAggression * 46), 92, 420);
      const delta = desiredX - this.x;
      const chaseSpeed = clamp(delta * 1.45 + pressure * 0.45, -165, 130 * stage.farmerAggression);
      this.x = clamp(this.x + chaseSpeed * dt, 78, turkey.x - 52);
      this.stridePhase += dt * (13 + stage.farmerAggression * 3);

      // Cornering lunge trigger when Jed gets close and Barnaby isn't hiding
      if (
        visible &&
        gap < 235 &&
        this.lungeCooldown <= 0 &&
        !turkey.isDashing &&
        turkey.invulnTimer <= 0
      ) {
        this.state = FARMER_STATES.LUNGE;
        this.stateTimer = 0;
        this.lungeWindup = 0.44;
        this.lungeActive = 0;
        this.lungeGrazed = false;
        this.hatLift = 0.55;
        particles.addCallout(this.x + 26, this.y - 136, 'LUNGING!', PALETTE.dangerRed, 0.95, 0.75);
        audio.playLungeTelegraph();
        event = 'lunge_start';
      }
    } else if (this.state === FARMER_STATES.LUNGE) {
      this.sightAngle = -0.04;
      if (this.lungeWindup > 0) {
        this.lungeWindup = Math.max(0, this.lungeWindup - dt);
        this.x = clamp(this.x - 32 * dt, 78, 420);
        this.stridePhase += dt * 10;
        if (this.lungeWindup === 0) {
          this.lungeActive = 0.34;
          particles.spawnDust(this.x - 16, GROUND_Y, 6, '#C8A776', rng);
        }
      } else if (this.lungeActive > 0) {
        this.lungeActive = Math.max(0, this.lungeActive - dt);
        this.x = clamp(this.x + 390 * dt, 88, Math.min(turkey.x - 34, 520));
        this.stridePhase += dt * 24;
      } else {
        // Missed lunge leaves Jed momentarily off-balance!
        this.state = FARMER_STATES.STUNNED;
        this.stateTimer = 0;
        this.lungeCooldown = clamp(3.8 - stage.farmerAggression * 0.9, 1.9, 3.6);
        this.hatLift = 0.85;
      }
    }

    return event;
  }

  /**
   * Pushes Jed back briefly after landing a hit so Barnaby always has a fair escape window.
   */
  recoilAfterHit() {
    this.x = clamp(this.x - 115, 72, 260);
    this.state = FARMER_STATES.CHASE;
    this.lungeWindup = 0;
    this.lungeActive = 0;
    this.lungeCooldown = 2.6;
  }
}
