/**
 * Farmer Jed & Barn Dog "Biscuit" pursuit AI: patrols, searches behind cover,
 * spots with a dramatic sightline cone, chases relentlessly, reacts to Gobble
 * Decoys and Feather-Burst shoves, and executes telegraphed cornering lunges.
 */

import { GROUND_Y, PALETTE } from './config.js';
import { clamp } from './random.js';

export const FARMER_STATES = Object.freeze({
  PATROL: 'PATROL',
  SEARCH: 'SEARCH',
  CHASE: 'CHASE',
  LUNGE: 'LUNGE',
  STARTLED: 'STARTLED',
  STUNNED: 'STUNNED',
});

export class FarmerJed {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 152;
    this.y = GROUND_Y;
    this.houndX = 238;
    this.houndPhase = 0;
    this.state = FARMER_STATES.CHASE;
    this.stateTimer = 0;
    this.alertLevel = 0.9;
    this.sightAngle = -0.05;
    this.sightRange = 410;
    this.lungeWindup = 0;
    this.lungeActive = 0;
    this.lungeCooldown = 2.8;
    this.lungeGrazed = false;
    this.stridePhase = 0;
    this.hatLift = 0;
    this.slipTimer = 0;
    this.isKitchenChef = false;
    this.hasHound = true;
    this.shoutText = '';
    this.shoutTimer = 0;
    this.searchCalloutDone = false;
  }

  getGrabBox() {
    const reach = this.lungeActive > 0 ? 84 : 46;
    return { x: this.x - 18, y: this.y - 102, w: 58 + reach, h: 96 };
  }

  /** Proximity threat ratio [0..1] used for diegetic HUD bar & dynamic music tempo. */
  getProximity(turkey) {
    return clamp(1 - (turkey.x - this.x - 110) / 340, 0, 1);
  }

  /** Startled by Barnaby's Gobble Decoy (E/G) or pushed back by Feather-Burst Dash! */
  startle(particles, rng) {
    this.state = FARMER_STATES.STARTLED;
    this.stateTimer = 0;
    this.lungeWindup = 0;
    this.lungeActive = 0;
    this.hatLift = 1.1;
    this.shoutText = 'WHAT THE—?!';
    this.shoutTimer = 1.4;
    particles.spawnSparkle(this.x + 12, this.y - 118, 8, PALETTE.harvestGold, rng);
  }

  shoveBack() {
    this.x = clamp(this.x - 70, 68, 340);
    this.hatLift = Math.max(this.hatLift, 0.65);
  }

  update(dt, turkey, stage, slicks, particles, audio, rng) {
    this.isKitchenChef = stage.key === 'kitchen';
    this.hasHound = Boolean(stage.hasHound);
    this.stateTimer += dt;
    if (this.lungeCooldown > 0) this.lungeCooldown = Math.max(0, this.lungeCooldown - dt);
    if (this.slipTimer > 0) this.slipTimer = Math.max(0, this.slipTimer - dt);
    if (this.shoutTimer > 0) this.shoutTimer = Math.max(0, this.shoutTimer - dt);
    if (this.hatLift > 0) this.hatLift = Math.max(0, this.hatLift - dt * 2.5);

    let event = null;
    const gap = turkey.x - this.x;
    turkey.lookBack = clamp(1 - (gap - 125) / 360, 0, 1);

    // Bound Biscuit the barn hound eagerly alongside Farmer Jed in outdoor stages
    const targetHoundX =
      this.state === FARMER_STATES.STARTLED || this.state === FARMER_STATES.STUNNED
        ? this.x - 42
        : this.x + 84 + Math.sin(this.stridePhase * 0.7) * 14;
    this.houndX += (targetHoundX - this.houndX) * Math.min(1, dt * 6);
    this.houndPhase += dt * (this.state === FARMER_STATES.CHASE ? 18 : 10);

    // Slip on mud or gravy slick!
    if (this.state !== FARMER_STATES.STUNNED && this.state !== FARMER_STATES.STARTLED && this.slipTimer <= 0) {
      for (const slick of slicks) {
        if (!slick.harmful && !slick.trippedFarmer && Math.abs(this.x - slick.x) < slick.w * 0.42) {
          slick.trippedFarmer = true;
          this.slipTimer = 1.65;
          this.state = FARMER_STATES.STUNNED;
          this.stateTimer = 0;
          this.hatLift = 1.0;
          particles.addCallout(this.x + 18, this.y - 134, 'FARMER SLIPPED!', PALETTE.harvestGold, 0.96);
          audio.playSlip();
          break;
        }
      }
    }

    if (this.state === FARMER_STATES.STARTLED) {
      this.x = clamp(this.x - 135 * dt, 62, 340);
      this.stridePhase += dt * 4;
      this.sightAngle = -0.4;
      if (this.stateTimer >= 1.45) {
        this.state = FARMER_STATES.SEARCH;
        this.stateTimer = 0;
        this.alertLevel = 0.45;
      }
      return event;
    }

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

    const visible = !turkey.hiddenInCover;
    if (!visible) {
      this.alertLevel = clamp(this.alertLevel - dt * 1.45, 0, 1);
      if ((this.state === FARMER_STATES.CHASE || this.state === FARMER_STATES.LUNGE) && this.alertLevel <= 0.35) {
        this.state = FARMER_STATES.SEARCH;
        this.stateTimer = 0;
        this.lungeWindup = 0;
        this.lungeActive = 0;
        this.searchCalloutDone = false;
      }
    } else {
      const prevAlert = this.alertLevel;
      this.alertLevel = clamp(this.alertLevel + dt * (1.25 + stage.farmerAggression * 0.55), 0, 1);
      if (this.state === FARMER_STATES.SEARCH && this.stateTimer > 0.45 && turkey.wasHidden) {
        event = 'slipped_past';
        this.x = clamp(this.x - 85, 68, 360);
      }
      if (this.state !== FARMER_STATES.CHASE && this.state !== FARMER_STATES.LUNGE && this.alertLevel >= 0.72) {
        this.state = FARMER_STATES.CHASE;
        this.stateTimer = 0;
        if (prevAlert < 0.72) {
          this.hatLift = 0.65;
          this.shoutText = this.isKitchenChef ? 'INTO THE OVEN!' : 'GET BACK HERE!';
          this.shoutTimer = 1.1;
          event = event || 'spotted';
          audio.playSpotted();
        }
      }
    }

    if (this.state === FARMER_STATES.SEARCH || this.state === FARMER_STATES.PATROL) {
      this.sightAngle = -0.22 + Math.sin(this.stateTimer * 4.5) * 0.24;
      const targetX = 114 + Math.sin(this.stateTimer * 2.2) * 28;
      this.x += (targetX - this.x) * Math.min(1, dt * 2.8);
      this.stridePhase += dt * 7;
      if (!this.searchCalloutDone && this.stateTimer > 0.18) {
        this.searchCalloutDone = true;
        particles.addCallout(this.x + 28, this.y - 138, 'WHERE\'D HE GO?!', PALETTE.parchment, 0.9, 1.0);
      }
    } else if (this.state === FARMER_STATES.CHASE) {
      const dy = (turkey.y - 40) - (this.y - 88);
      this.sightAngle = clamp(Math.atan2(dy, Math.max(90, gap)), -0.42, 0.24);
      let pressure = 26 + stage.farmerAggression * 32;
      if (turkey.slowTimer > 0) pressure += 95;
      if (turkey.isDashing) pressure -= 190;
      if (turkey.speedBoostTimer > 0) pressure -= 90;

      const desiredX = clamp(turkey.x - (258 - stage.farmerAggression * 44), 94, 430);
      const chaseSpeed = clamp((desiredX - this.x) * 1.45 + pressure * 0.45, -165, 132 * stage.farmerAggression);
      this.x = clamp(this.x + chaseSpeed * dt, 78, turkey.x - 58);
      this.stridePhase += dt * (13 + stage.farmerAggression * 3);

      if (rng.chance(dt * 4.5)) particles.spawnDust(this.x - 16, GROUND_Y, 1, '#D5B584', rng);

      if (visible && gap < 245 && this.lungeCooldown <= 0 && !turkey.isDashing && turkey.invulnTimer <= 0) {
        this.state = FARMER_STATES.LUNGE;
        this.stateTimer = 0;
        this.lungeWindup = 0.44;
        this.lungeActive = 0;
        this.lungeGrazed = false;
        this.hatLift = 0.55;
        this.shoutText = this.isKitchenChef ? 'DINNER TIME!' : 'GOTCHA!!';
        this.shoutTimer = 0.9;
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
        this.x = clamp(this.x + 395 * dt, 88, Math.min(turkey.x - 36, 520));
        this.stridePhase += dt * 24;
      } else {
        this.state = FARMER_STATES.STUNNED;
        this.stateTimer = 0;
        this.lungeCooldown = clamp(3.7 - stage.farmerAggression * 0.85, 1.85, 3.5);
        this.hatLift = 0.85;
      }
    }
    return event;
  }

  recoilAfterHit() {
    this.x = clamp(this.x - 120, 72, 260);
    this.state = FARMER_STATES.CHASE;
    this.lungeWindup = 0;
    this.lungeActive = 0;
    this.lungeCooldown = 2.6;
  }
}
