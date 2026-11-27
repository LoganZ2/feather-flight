/**
 * Master game simulation orchestrating Title vista, 4-biome 2,000m Thanksgiving
 * escape run, 4-move kit interactions (crate smash, gobble decoy, updraft glide,
 * cover stealth), close-call grazing, hit-stop, micro-screenshake, and end screens.
 */

import {
  GROUND_Y,
  PALETTE,
  PHYSICS,
  SCORING,
  STAGE_DISTANCES,
  STORAGE_KEY_BEST,
} from './config.js';
import { createSeededRng, clamp, rectsOverlap } from './random.js';
import { getStageForDistance, STAGES } from './stages.js';
import { Turkey } from './turkey.js';
import { FarmerJed } from './farmerAI.js';
import { HazardDirector } from './hazards.js';
import { ParticleSystem } from './particles.js';

export const GAME_MODES = Object.freeze({
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  ESCAPED: 'ESCAPED',
  CAUGHT: 'CAUGHT',
});

export class World {
  constructor(audio, seed = 42) {
    this.audio = audio;
    this.seed = seed;
    this.rng = createSeededRng(seed);
    this.turkey = new Turkey();
    this.farmer = new FarmerJed();
    this.hazards = new HazardDirector();
    this.particles = new ParticleSystem();
    this.bestScore = this.loadBestScore();
    this.endlessMode = false;
    this.isShowcaseShot = false;
    this.resetRunState(false);
    this.mode = GAME_MODES.TITLE;
  }

  loadBestScore() {
    try {
      const num = Number(window.localStorage?.getItem(STORAGE_KEY_BEST));
      return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
    } catch {
      return 0;
    }
  }

  saveBestScore() {
    if (this.score > this.bestScore) {
      this.bestScore = Math.floor(this.score);
      try {
        window.localStorage?.setItem(STORAGE_KEY_BEST, String(this.bestScore));
      } catch {
        // Offline sandbox without storage
      }
    }
  }

  resetRunState(startPlaying = true, startingStageIndex = 0, endlessMode = false) {
    this.rng = createSeededRng(this.seed);
    this.turkey.reset();
    this.farmer.reset();
    this.hazards.reset();
    this.particles.clear();

    const startDists = [0, STAGE_DISTANCES.farmyardEnd, STAGE_DISTANCES.cornfieldEnd, STAGE_DISTANCES.orchardEnd];
    this.endlessMode = endlessMode;
    this.time = 0;
    this.scrollOffset = 0;
    this.scrollSpeed = STAGES[startingStageIndex]?.baseSpeed ?? 345;
    this.distance = startDists[startingStageIndex] ?? 0;
    this.lastDistanceAward = Math.floor(this.distance);
    this.stage = getStageForDistance(this.distance, this.endlessMode);
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.cornCollected = 0;
    this.closeCalls = 0;
    this.cratesSmashed = 0;
    this.caughtBy = '';
    this.stageBanner = { title: this.stage.name, subtitle: this.stage.subtitle, timer: 2.2 };
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.damageVignette = 0;
    this.freedomGateX = null;
    this.mode = startPlaying ? GAME_MODES.PLAYING : GAME_MODES.TITLE;
  }

  startGame(stageIndex = 0) {
    this.audio.unlock();
    this.seed = ((this.seed * 1664525 + 1013904223) >>> 0) || 42;
    this.resetRunState(true, stageIndex, false);
    this.audio.playGobble(0.12);
  }

  startEndless() {
    this.audio.unlock();
    this.endlessMode = true;
    this.mode = GAME_MODES.PLAYING;
    this.turkey.lives = Math.max(this.turkey.lives, 2);
    this.turkey.invulnTimer = 1.5;
    this.farmer.x = 120;
    this.freedomGateX = null;
    this.stage = getStageForDistance(this.distance + 5, true);
    this.stageBanner = {
      title: 'ENDLESS FREEDOM OVERDRIVE!',
      subtitle: 'Outrun Thanksgiving across all 4 autumn biomes!',
      timer: 2.4,
    };
    this.audio.playGobble(0.13);
  }

  togglePause() {
    if (this.mode === GAME_MODES.PLAYING) this.mode = GAME_MODES.PAUSED;
    else if (this.mode === GAME_MODES.PAUSED) this.mode = GAME_MODES.PLAYING;
  }

  triggerShake(magnitude = 9, duration = 0.24) {
    this.shakeMag = Math.max(this.shakeMag, magnitude);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  addScore(points, boostCombo = false) {
    if (boostCombo) {
      this.combo = clamp(this.combo + 1, 1, SCORING.maxMultiplier);
      this.comboTimer = SCORING.comboTimeout;
    }
    this.score += Math.round(points * this.combo);
    if (this.score > this.bestScore) this.bestScore = Math.floor(this.score);
  }

  getMedalRank() {
    if (this.mode === GAME_MODES.ESCAPED) {
      if (this.score >= 6500 || (this.turkey.lives === 3 && this.closeCalls >= 3)) return 'S';
      if (this.score >= 4200) return 'A';
      return 'B';
    }
    if (this.score >= 3200) return 'A';
    if (this.score >= 1600) return 'B';
    return 'C';
  }

  update(dt, input) {
    if (input.isMutePressed()) this.audio.toggleMute();

    if (this.mode === GAME_MODES.TITLE) {
      this.time += dt;
      this.scrollOffset += 155 * dt;
      this.turkey.runPhase += dt * 16;
      this.turkey.wingPhase += dt * 15;
      this.turkey.scarfWave += dt * 12;
      this.farmer.stridePhase += dt * 13;
      this.farmer.houndPhase += dt * 16;
      this.particles.update(dt, 140);
      if (this.rng.chance(dt * 3)) {
        this.particles.spawnAutumnLeaf(1300, this.rng.range(50, 340), this.rng);
      }
      if (input.isConfirmPressed()) this.startGame(0);
      return;
    }

    if (this.mode === GAME_MODES.PAUSED) {
      if (input.isPausePressed()) this.togglePause();
      else if (input.isRestartPressed()) this.startGame(0);
      return;
    }

    if (this.mode === GAME_MODES.ESCAPED || this.mode === GAME_MODES.CAUGHT) {
      this.time += dt;
      this.particles.update(dt, 30);
      if (input.isRestartPressed() || input.isConfirmPressed()) this.startGame(0);
      return;
    }

    if (input.isPausePressed()) {
      this.togglePause();
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.particles.update(dt * 0.35, 0);
      return;
    }

    this.time += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.damageVignette > 0) this.damageVignette = Math.max(0, this.damageVignette - dt * 1.9);
    if (this.stageBanner.timer > 0) this.stageBanner.timer = Math.max(0, this.stageBanner.timer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    const nextStage = getStageForDistance(this.distance, this.endlessMode);
    if (nextStage.id !== this.stage.id) {
      this.stage = nextStage;
      this.score += SCORING.stageClearBonus;
      this.stageBanner = {
        title: `STAGE ${Math.min(this.stage.id, 4)}: ${this.stage.name.toUpperCase()}`,
        subtitle: this.stage.subtitle,
        timer: 2.5,
      };
      this.particles.addCallout(this.turkey.x, this.turkey.y - 122, `BIOME CLEAR! +${SCORING.stageClearBonus}`, PALETTE.harvestGold, 1.15, 1.4);
      this.audio.playStageClear();
    }

    let speedFactor = 1.0;
    if (this.turkey.hiddenInCover) speedFactor = 0.28;
    else if (this.turkey.slowTimer > 0) speedFactor = 0.62;
    else if (this.turkey.isDashing) speedFactor = 1.52;
    else if (this.turkey.speedBoostTimer > 0) speedFactor = 1.24;

    this.scrollSpeed += (this.stage.baseSpeed * speedFactor - this.scrollSpeed) * Math.min(1, dt * 8);
    this.scrollOffset += this.scrollSpeed * dt;
    this.distance += this.scrollSpeed * dt * PHYSICS.metersPerPixel;

    const wholeMeters = Math.floor(this.distance);
    if (wholeMeters > this.lastDistanceAward) {
      this.score += (wholeMeters - this.lastDistanceAward) * SCORING.distancePointsPerMeter;
      this.lastDistanceAward = wholeMeters;
    }

    // Sanctuary Freedom Gate at 2,000m!
    if (!this.endlessMode && this.distance >= STAGE_DISTANCES.kitchenEnd - 42) {
      if (this.freedomGateX === null) this.freedomGateX = 1360;
      this.freedomGateX -= this.scrollSpeed * dt;
      if (this.freedomGateX <= this.turkey.x + 18) {
        this.triggerEscapeVictory();
        return;
      }
    }

    const action = this.turkey.update(
      dt,
      input,
      this.hazards.covers,
      this.hazards.updrafts,
      this.particles,
      this.audio,
      this.rng
    );
    if (action === 'gobble') {
      this.farmer.startle(this.particles, this.rng);
      this.addScore(SCORING.gobbleStartleBonus, true);
      this.triggerShake(5, 0.16);
    } else if (action === 'dash') {
      this.farmer.shoveBack();
      this.triggerShake(4, 0.14);
    }

    const farmerEvent = this.farmer.update(
      dt,
      this.turkey,
      this.stage,
      this.hazards.slicks,
      this.particles,
      this.audio,
      this.rng
    );
    if (farmerEvent === 'slipped_past') {
      this.addScore(SCORING.slipPastBonus, true);
      this.particles.addCallout(this.turkey.x + 16, this.turkey.y - 98, `SLIPPED PAST! +${SCORING.slipPastBonus * this.combo}`, PALETTE.safeGreen, 1.08);
      this.particles.spawnSparkle(this.turkey.x, this.turkey.y - 45, 9, PALETTE.safeGreen, this.rng);
      this.audio.playCloseCall();
    }

    this.hazards.update(dt, this.scrollSpeed, this.stage, this.turkey, this.particles, this.audio, this.rng);
    this.particles.update(dt, this.scrollSpeed);

    const urgency = this.stage.farmerAggression + this.farmer.getProximity(this.turkey) * 0.55;
    this.audio.updateMusic(dt, true, urgency);

    this.resolveCollisions();
  }

  resolveCollisions() {
    const hurtbox = this.turkey.getHurtbox();

    // 1. Feather-Burst Dash smashes through pumpkin stacks & cider crates!
    if (this.turkey.isDashing) {
      for (const c of this.hazards.covers) {
        if (!c.smashable || c.smashed) continue;
        const box = { x: c.x - c.w * 0.5, y: GROUND_Y - c.h, w: c.w, h: c.h };
        if (rectsOverlap(hurtbox, box, 12)) {
          c.smashed = true;
          this.cratesSmashed += 1;
          this.addScore(SCORING.crateSmashBonus, true);
          this.hitStopTimer = 0.036;
          this.triggerShake(8, 0.2);
          this.particles.spawnSmashChunks(c.x, GROUND_Y - c.h * 0.5, c.kind === 'pumpkin_stack' ? '#EB741E' : '#B57135', 14, this.rng);
          this.particles.addCallout(c.x, GROUND_Y - c.h - 24, `SMASH! +${SCORING.crateSmashBonus * this.combo}`, PALETTE.harvestGold, 1.15);
          this.audio.playSmash();
        }
      }
    }

    // 2. Collectibles
    for (const p of this.hazards.pickups) {
      if (p.collected) continue;
      const box = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
      if (rectsOverlap(hurtbox, box, 9)) {
        p.collected = true;
        if (p.kind === 'corn') {
          this.cornCollected += 1;
          this.turkey.stamina = clamp(this.turkey.stamina + 16, 0, PHYSICS.staminaMax);
          this.addScore(SCORING.cornBase, true);
          this.particles.spawnSparkle(p.x, p.y, 7, PALETTE.harvestGold, this.rng);
          this.particles.addCallout(p.x, p.y - 18, `+${SCORING.cornBase * this.combo} x${this.combo}`, PALETTE.harvestGold, 0.88, 0.72);
          this.audio.playCorn(this.combo);
        } else if (p.kind === 'cranberry') {
          this.turkey.stamina = PHYSICS.staminaMax;
          this.turkey.speedBoostTimer = 2.1;
          this.addScore(SCORING.cranberryBase, true);
          this.particles.spawnSparkle(p.x, p.y, 11, PALETTE.mapleCrimson, this.rng);
          this.particles.addCallout(p.x, p.y - 22, 'TURBO BERRY!', PALETTE.mapleCrimson, 1.0, 0.95);
          this.audio.playCloseCall();
        } else {
          const healed = this.turkey.healFeather();
          this.addScore(SCORING.featherHealBonus, false);
          this.particles.spawnFeathers(p.x, p.y, 8, this.rng);
          this.particles.addCallout(p.x, p.y - 24, healed ? '+1 FEATHER LIFE!' : 'GOLDEN FEATHER!', PALETTE.harvestGold, 1.08, 1.1);
          this.audio.playStageClear();
        }
      }
    }

    // 3. Low overhead beams / clotheslines (Belly-Slide under!)
    for (const ov of this.hazards.overheads) {
      const box = { x: ov.x - ov.w * 0.45, y: ov.y, w: ov.w * 0.9, h: ov.h };
      if (rectsOverlap(hurtbox, box, -4)) {
        if (this.turkey.isDashing && !ov.grazed) {
          this.awardCloseCall(ov, ov.x, ov.y);
          continue;
        }
        this.applyHazardHit('a low farm beam');
        ov.x = -500;
        return;
      }
      if (!ov.grazed && this.turkey.ducking && Math.abs(ov.x - this.turkey.x) < 42) {
        this.awardCloseCall(ov, this.turkey.x, this.turkey.y - 68);
      }
    }

    // 4. Carving knives (damage + close-call grazing)
    for (const k of this.hazards.knives) {
      if (k.telegraph > 0) continue;
      const box = this.hazards.getKnifeBox(k);
      if (rectsOverlap(hurtbox, box, -4)) {
        if (this.turkey.isDashing && !k.grazed) {
          this.awardCloseCall(k, k.kind === 'chopper' ? k.tipX : k.x, k.kind === 'chopper' ? k.tipY : k.y);
          continue;
        }
        this.applyHazardHit('a flying carving knife');
        k.x = -500;
        return;
      }
      if (!k.grazed && rectsOverlap(hurtbox, box, PHYSICS.grazePadding)) {
        const kx = k.kind === 'chopper' ? k.tipX : k.x;
        if (kx < this.turkey.x + 12) this.awardCloseCall(k, this.turkey.x + 10, this.turkey.y - 72);
      }
    }

    // 5. Oven fireballs & roaring oven mouths
    for (const b of this.hazards.blasts) {
      const box = { x: b.x - b.r * 0.72, y: b.y - b.r * 0.72, w: b.r * 1.44, h: b.r * 1.44 };
      if (rectsOverlap(hurtbox, box, -3)) {
        if (this.turkey.isDashing && !b.grazed) {
          this.awardCloseCall(b, b.x, b.y);
          continue;
        }
        this.applyHazardHit('the 450°F roasting oven');
        b.x = -500;
        return;
      }
      if (!b.grazed && rectsOverlap(hurtbox, box, PHYSICS.grazePadding) && b.x < this.turkey.x + 10) {
        this.awardCloseCall(b, this.turkey.x + 10, this.turkey.y - 74);
      }
    }

    for (const o of this.hazards.ovens) {
      const fireBox = { x: o.x - o.w * 0.34, y: GROUND_Y - o.h * 0.42, w: o.w * 0.68, h: o.h * 0.42 };
      if (rectsOverlap(hurtbox, fireBox, -6)) {
        if (this.turkey.isDashing && !o.grazed) {
          this.awardCloseCall(o, o.x, GROUND_Y - o.h * 0.65);
          continue;
        }
        this.applyHazardHit('the roaring roasting oven');
        return;
      }
      if (!o.grazed && rectsOverlap(hurtbox, fireBox, PHYSICS.grazePadding + 10) && o.x < this.turkey.x) {
        this.awardCloseCall(o, this.turkey.x, this.turkey.y - 82);
      }
    }

    // 6. Ground slicks & rolling barrels/pumpkins/pins
    for (const s of this.hazards.slicks) {
      const box = { x: s.x - s.w * 0.44, y: GROUND_Y - s.h, w: s.w * 0.88, h: s.h };
      if (s.harmful) {
        if (rectsOverlap(hurtbox, box, -4)) {
          if (this.turkey.isDashing && !s.grazed) {
            this.awardCloseCall(s, s.x, GROUND_Y - s.h - 24);
            s.x = -500;
            this.particles.spawnSmashChunks(this.turkey.x + 24, GROUND_Y - 30, '#E87320', 10, this.rng);
            this.audio.playSmash();
            continue;
          }
          this.applyHazardHit(s.kind === 'rolling_pin' ? 'a rolling pin' : 'a runaway harvest barrel');
          s.x = -500;
          return;
        }
        if (!s.grazed && rectsOverlap(hurtbox, box, PHYSICS.grazePadding) && s.x < this.turkey.x) {
          this.awardCloseCall(s, this.turkey.x, this.turkey.y - 72);
        }
      } else if (this.turkey.grounded && rectsOverlap(hurtbox, box, 0)) {
        if (this.turkey.slowTimer <= 0.1) {
          this.particles.addCallout(this.turkey.x, this.turkey.y - 80, s.kind === 'gravy_slick' ? 'GRAVY SLICK!' : 'MUDDY!', '#D98B38', 0.85, 0.7);
          this.audio.playSlip();
        }
        this.turkey.slowTimer = 0.72;
      }
    }

    // 7. Farmer Jed grab / lunge
    if (this.farmer.state !== 'STUNNED' && this.farmer.state !== 'STARTLED' && !this.turkey.hiddenInCover) {
      const grab = this.farmer.getGrabBox();
      if (rectsOverlap(hurtbox, grab, -8)) {
        if (this.turkey.isDashing) {
          if (!this.farmer.lungeGrazed) {
            this.farmer.lungeGrazed = true;
            this.awardCloseCall(this.farmer, this.turkey.x, this.turkey.y - 84);
          }
        } else {
          this.farmer.recoilAfterHit();
          this.applyHazardHit('Farmer Jed\'s net');
        }
      } else if (this.farmer.lungeActive > 0 && !this.farmer.lungeGrazed && rectsOverlap(hurtbox, grab, PHYSICS.grazePadding)) {
        this.farmer.lungeGrazed = true;
        this.awardCloseCall(this.farmer, this.turkey.x + 12, this.turkey.y - 88);
      }
    }
  }

  awardCloseCall(target, x, y) {
    target.grazed = true;
    this.closeCalls += 1;
    this.addScore(SCORING.closeCallBase, true);
    this.hitStopTimer = 0.034;
    this.particles.spawnSparkle(x, y, 12, PALETTE.harvestGold, this.rng);
    this.particles.addCallout(x, y - 16, `CLOSE CALL! +${SCORING.closeCallBase * this.combo}`, PALETTE.harvestGold, 1.2, 1.15);
    this.audio.playCloseCall();
  }

  applyHazardHit(cause) {
    const landed = this.turkey.takeHit(this.particles, this.audio, this.rng);
    if (!landed) return;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitStopTimer = 0.068;
    this.damageVignette = 0.92;
    this.triggerShake(13, 0.32);
    this.particles.addCallout(this.turkey.x, this.turkey.y - 98, this.turkey.lives > 0 ? 'FEATHERS RUFFLED!' : 'CAUGHT!', PALETTE.dangerRed, 1.14, 1.0);
    if (this.turkey.lives <= 0) {
      this.caughtBy = cause;
      this.mode = GAME_MODES.CAUGHT;
      this.saveBestScore();
      this.audio.playCaughtSting();
    }
  }

  triggerEscapeVictory() {
    this.score += SCORING.escapeVictoryBonus + this.turkey.lives * 250;
    this.mode = GAME_MODES.ESCAPED;
    this.saveBestScore();
    this.particles.spawnFeathers(this.turkey.x, this.turkey.y - 44, 24, this.rng);
    this.particles.spawnSparkle(this.turkey.x + 20, this.turkey.y - 64, 18, PALETTE.harvestGold, this.rng);
    this.audio.playEscapeFanfare();
  }
}
