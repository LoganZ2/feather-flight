/**
 * Full-bleed borderless storybook Cover Title (NO bulky center modal hiding the art!),
 * ultra-clean compact <8.5% diegetic top HUD strip, Pause menu, and Twilight Sanctuary
 * Victory / Caught End Screens with clickable canvas buttons.
 */

import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, PALETTE, PHYSICS, STAGE_DISTANCES } from './config.js';
import { getCampaignProgress, STAGES } from './stages.js';
import { getTextures } from './textures.js';
import { GAME_MODES } from './world.js';
import {
  drawBarnDog,
  drawCarvingBlade,
  drawFarmerJed,
  drawRoastingOven,
  drawStar,
  drawTurkey,
} from './renderEntities.js';

export function renderUI(ctx, world, pointer) {
  const buttons = [];

  if (world.mode === GAME_MODES.TITLE) {
    renderTitleCover(ctx, world, pointer, buttons);
    return buttons;
  }

  if (world.damageVignette > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5, 280, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5, 740);
    grad.addColorStop(0, 'rgba(229, 57, 40, 0)');
    grad.addColorStop(1, `rgba(229, 57, 40, ${world.damageVignette * 0.46})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  if (world.mode === GAME_MODES.PLAYING || world.mode === GAME_MODES.PAUSED) {
    renderCompactHUD(ctx, world, pointer, buttons);
    if (world.stageBanner.timer > 0 && world.mode === GAME_MODES.PLAYING) {
      renderStageBanner(ctx, world.stageBanner);
    }
  }

  if (world.mode === GAME_MODES.PAUSED) renderPauseOverlay(ctx, world, pointer, buttons);
  else if (world.mode === GAME_MODES.ESCAPED || world.mode === GAME_MODES.CAUGHT) renderEndScreen(ctx, world, pointer, buttons);

  return buttons;
}

/**
 * Compact, non-intrusive top HUD strip (< 8.5% height = 60px) keeping 91%+ of the scene open!
 */
function renderCompactHUD(ctx, world, pointer, buttons) {
  const { turkey, farmer, stage, score, combo, distance } = world;

  // --- LEFT PILL: SCORE, COMBO & 3 IRIDESCENT FEATHER LIVES ---
  drawHudPill(ctx, 16, 12, 326, 58, 14);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 30, 27);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 28px "Trebuchet MS", sans-serif';
  ctx.fillText(String(Math.floor(score)).padStart(5, '0'), 29, 57);

  if (combo > 1) {
    ctx.fillStyle = PALETTE.mapleCrimson;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(132, 26, 46, 26, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`x${combo}`, 155, 45);
  }

  for (let i = 0; i < turkey.maxLives; i++) {
    drawHudFeather(ctx, 218 + i * 36, 41, i < turkey.lives);
  }

  // --- CENTER PILL: 4-BIOME 2,000m ESCAPE TRACK + FARMER PROXIMITY ---
  drawHudPill(ctx, 356, 12, 542, 58, 14);
  ctx.fillStyle = stage.accentColor;
  ctx.font = '900 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`STAGE ${Math.min(stage.id, 4)}/4: ${stage.name.toUpperCase()}`, 372, 31);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  const distText = world.endlessMode ? `${Math.floor(distance)}m (OVERDRIVE)` : `${Math.floor(distance)}m / ${STAGE_DISTANCES.kitchenEnd}m`;
  ctx.fillText(distText, 882, 31);

  const barX = 372;
  const barY = 40;
  const barW = 510;
  const barH = 14;
  const progress = world.endlessMode ? (distance % 500) / 500 : getCampaignProgress(distance);

  ctx.fillStyle = '#DFC8A0';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 7);
  ctx.fill();
  ctx.stroke();

  const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  fillGrad.addColorStop(0, PALETTE.harvestGold);
  fillGrad.addColorStop(0.55, PALETTE.ciderAmber);
  fillGrad.addColorStop(1, PALETTE.safeGreen);
  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.roundRect(barX + 2, barY + 2, Math.max(12, (barW - 4) * progress), barH - 4, 5);
  ctx.fill();

  for (const frac of [0.25, 0.5, 0.75]) {
    const mx = barX + barW * frac;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(mx, barY);
    ctx.lineTo(mx, barY + barH);
    ctx.stroke();
  }

  // Diegetic mini Farmer & Turkey icons on progress bar showing real chase gap!
  const turkeyKnob = barX + barW * progress;
  const prox = farmer.getProximity(turkey);
  const farmerKnob = Math.max(barX + 6, turkeyKnob - (1 - prox) * 44 - 14);
  ctx.fillStyle = PALETTE.dangerRed;
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(farmerKnob, barY + 7, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.harvestGold;
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(turkeyKnob, barY + 7, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // --- RIGHT PILL: 3 FEATHER-DASH PIPS + GOBBLE DECOY READY + SFX/PAUSE ---
  drawHudPill(ctx, 912, 12, 352, 58, 14);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(turkey.hiddenInCover ? 'HIDDEN IN COVER!' : 'FEATHER STAMINA [SHIFT]', 926, 27);

  // 3 Crisp Stamina Pips
  const pips = 3;
  const pipW = 46;
  for (let i = 0; i < pips; i++) {
    const px = 926 + i * 51;
    const fill = Math.max(0, Math.min(1, (turkey.stamina - i * 33.3) / 33.3));
    ctx.fillStyle = '#DFC8A0';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, 34, pipW, 18, 6);
    ctx.fill();
    ctx.stroke();
    if (fill > 0.04) {
      ctx.fillStyle = turkey.hiddenInCover ? PALETTE.stealthTeal : '#2C9283';
      ctx.beginPath();
      ctx.roundRect(px + 2, 36, (pipW - 4) * fill, 14, 4);
      ctx.fill();
    }
  }

  // Gobble Decoy [E] Ready indicator
  const gobbleReady = turkey.gobbleCooldown <= 0;
  ctx.fillStyle = gobbleReady ? PALETTE.harvestGold : '#D9C39D';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(1086, 21, 74, 38, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE', 1123, 37);
  ctx.font = '900 10px "Trebuchet MS", sans-serif';
  ctx.fillText(gobbleReady ? '[E] READY' : `${Math.ceil(turkey.gobbleCooldown)}s`, 1123, 52);

  const muteRect = { x: 1170, y: 21, w: 38, h: 38 };
  drawIconButton(ctx, muteRect, world.audio.muted ? 'OFF' : 'SFX', pointer, world.audio.muted ? '#C5795C' : PALETTE.parchmentDark);
  buttons.push({ id: 'mute', rect: muteRect });

  const pauseRect = { x: 1214, y: 21, w: 38, h: 38 };
  drawIconButton(ctx, pauseRect, '||', pointer, PALETTE.parchmentDark);
  buttons.push({ id: 'pause', rect: pauseRect });

  // Whisper-thin controls reminder at bottom edge
  ctx.save();
  ctx.fillStyle = 'rgba(32, 16, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(270, CANVAS_HEIGHT - 32, 740, 24, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'SPACE/Click: Jump & Glide   •   S/Down: Slide & Hide   •   SHIFT/R-Click: Feather Dash   •   E/G: Gobble Decoy',
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT - 16
  );
  ctx.restore();
}

/**
 * Full-bleed magazine-cover Title Screen! ZERO opaque center modal blocking the art!
 * Hand-crafted floating storybook title crest + dramatic foreground Thanksgiving escape action!
 */
function renderTitleCover(ctx, world, pointer, buttons) {
  const t = world.time;
  const tex = getTextures(ctx);

  // --- FULL-BLEED DRAMATIC THANKSGIVING ESCAPE DIORAMA ---
  // 1. Blazing 450°F Brick Roasting Oven on right with additive firelight bloom
  drawRoastingOven(
    ctx,
    { kind: 'brick_oven', x: 1098, y: GROUND_Y, w: 194, h: 228, tempF: 450, flamePhase: t * 2.2 },
    t,
    tex
  );

  // 2. Farmer Jed 2.0 + Barn Dog Biscuit charging hard from the left!
  drawBarnDog(ctx, 294, GROUND_Y, world.farmer.houndPhase, false, 1.18);
  drawFarmerJed(
    ctx,
    {
      x: 158,
      y: GROUND_Y,
      state: 'CHASE',
      lungeActive: 0,
      lungeWindup: 0,
      stridePhase: world.farmer.stridePhase,
      hatLift: Math.max(0, Math.sin(t * 4) * 0.3),
      isKitchenChef: false,
      shoutText: 'GET BACK HERE!',
      shoutTimer: 1,
      sightAngle: -0.06,
      sightRange: 290,
    },
    t,
    1.36,
    158,
    GROUND_Y
  );
  // Comic speech shout above Farmer Jed on Cover
  ctx.save();
  ctx.translate(182, 366);
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-84, -20, 168, 34, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.barnRed;
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GET BACK HERE!', 0, 2);
  ctx.restore();

  // 3. GIANT HEROIC BARNABY 2.0 leaping through golden sunbeams right across center stage!
  drawTurkey(
    ctx,
    {
      x: 612,
      y: GROUND_Y - 56 - Math.abs(Math.sin(t * 4.5)) * 18,
      grounded: false,
      ducking: false,
      gliding: true,
      isDashing: true,
      invulnTimer: 0,
      hitFlash: 0,
      runPhase: world.turkey.runPhase,
      wingPhase: world.turkey.wingPhase,
      scarfWave: world.turkey.scarfWave,
      gobbleTimer: 0.3,
      lookBack: 0.78,
    },
    t,
    1.72,
    612,
    GROUND_Y - 56 - Math.abs(Math.sin(t * 4.5)) * 18
  );

  // 4. Gleaming metallic carving knife slicing dramatically through golden sunlight!
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
  ctx.lineWidth = 4.2;
  ctx.setLineDash([14, 9]);
  ctx.beginPath();
  ctx.moveTo(1060, 248);
  ctx.quadraticCurveTo(975, 286, 892, 336);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(888, 334 + Math.sin(t * 3.2) * 8);
  ctx.rotate(-0.42);
  ctx.scale(1.64, 1.64);
  drawCarvingBlade(ctx, t);
  ctx.restore();

  // --- FLOATING HAND-LETTERED STORYBOOK TITLE CREST IN UPPER SKY (NO BULKY BOX!) ---
  ctx.save();
  ctx.translate(CANVAS_WIDTH * 0.5, 114);
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';

  // Subtle warm radial halo behind lettering for effortless thumbnail contrast
  const halo = ctx.createRadialGradient(0, 0, 30, 0, 0, 380);
  halo.addColorStop(0, 'rgba(66, 26, 12, 0.38)');
  halo.addColorStop(1, 'rgba(66, 26, 12, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-380, -90, 760, 180);

  // Hand-painted 3D extruded serif-feel display title
  ctx.font = '900 84px Georgia, "Trebuchet MS", serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('FEATHER FLIGHT', 0, 8);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 13;
  ctx.strokeText('FEATHER FLIGHT', 0, 0);
  const titleGrad = ctx.createLinearGradient(0, -68, 0, 6);
  titleGrad.addColorStop(0, '#FFFDF0');
  titleGrad.addColorStop(0.5, '#FCD566');
  titleGrad.addColorStop(1, '#DF7620');
  ctx.fillStyle = titleGrad;
  ctx.fillText('FEATHER FLIGHT', 0, 0);

  // Curved autumn scroll ribbon underneath
  ctx.fillStyle = PALETTE.barnRed;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-248, 18, 496, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFF6DF';
  ctx.font = '900 18px "Trebuchet MS", sans-serif';
  ctx.fillText('THE GREAT THANKSGIVING ESCAPE', 0, 42);

  // Sparkling accent stars cleanly flanking outside the lettering
  drawStar(ctx, -432, -28, 13, PALETTE.harvestGold);
  drawStar(ctx, 432, -28, 13, PALETTE.harvestGold);
  drawStar(ctx, -404, 10, 7, '#FFF7D0');
  drawStar(ctx, 404, 10, 7, '#FFF7D0');
  ctx.restore();

  // --- SLEEK FLOATING PLAY CTA & COMPACT STAGE PILLS (NEVER COVERS BARNABY OR OVEN!) ---
  const playRect = { x: CANVAS_WIDTH * 0.5 - 146, y: 192, w: 292, h: 64 };
  drawPrimaryButton(ctx, playRect, 'PLAY ESCAPE RUN', pointer, '#2A843E', '#42AA58');
  buttons.push({ id: 'play', rect: playRect });

  // Compact translucent stage jump chips directly under Play button
  const stageLabels = ['1. BARN', '2. CORNFIELD', '3. ORCHARD', '4. KITCHEN'];
  const startX = CANVAS_WIDTH * 0.5 - 224;
  for (let i = 0; i < 4; i++) {
    const r = { x: startX + i * 114, y: 268, w: 106, h: 30 };
    drawSecondaryButton(ctx, r, stageLabels[i], pointer, 11);
    buttons.push({ id: `stage_${i}`, rect: r });
  }

  // Top-right compact audio pill
  const muteRect = { x: CANVAS_WIDTH - 116, y: 18, w: 96, h: 34 };
  drawSecondaryButton(ctx, muteRect, world.audio.muted ? 'SFX: OFF' : 'SFX: ON', pointer, 12);
  buttons.push({ id: 'mute', rect: muteRect });

  // Sleek bottom 1-line controls ribbon
  ctx.save();
  ctx.fillStyle = 'rgba(32, 16, 8, 0.84)';
  ctx.strokeStyle = PALETTE.harvestGold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(118, CANVAS_HEIGHT - 56, 1044, 40, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'SPACE / Click: Jump & Glide   •   S / Down: Slide & Hide   •   SHIFT / R-Click: Feather Dash   •   E / G: Gobble Decoy',
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT - 30
  );
  ctx.restore();
}

function renderStageBanner(ctx, banner) {
  const alpha = Math.min(1, banner.timer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  drawParchmentCard(ctx, 320, 88, 640, 70, 16);
  ctx.fillStyle = PALETTE.barnRed;
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, CANVAS_WIDTH * 0.5, 118);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  ctx.fillText(banner.subtitle, CANVAS_WIDTH * 0.5, 144);
  ctx.restore();
}

function renderPauseOverlay(ctx, world, pointer, buttons) {
  ctx.save();
  ctx.fillStyle = 'rgba(26, 12, 8, 0.58)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.restore();

  drawParchmentCard(ctx, 430, 185, 420, 330, 22);
  ctx.fillStyle = PALETTE.barnRed;
  ctx.font = '900 36px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RUN PAUSED', CANVAS_WIDTH * 0.5, 245);

  const resumeRect = { x: 495, y: 278, w: 290, h: 56 };
  drawPrimaryButton(ctx, resumeRect, 'RESUME ESCAPE', pointer, '#2A843E', '#42AA58');
  buttons.push({ id: 'resume', rect: resumeRect });

  const restartRect = { x: 495, y: 350, w: 290, h: 52 };
  drawSecondaryButton(ctx, restartRect, 'RESTART FROM BARN', pointer, 17);
  buttons.push({ id: 'restart', rect: restartRect });

  const titleRect = { x: 495, y: 418, w: 290, h: 52 };
  drawSecondaryButton(ctx, titleRect, 'TITLE SCREEN', pointer, 17);
  buttons.push({ id: 'title', rect: titleRect });
}

function renderEndScreen(ctx, world, pointer, buttons) {
  const escaped = world.mode === GAME_MODES.ESCAPED;
  const t = world.time;
  const tex = getTextures(ctx);

  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(18, 16, 32, 0.28)' : 'rgba(30, 12, 8, 0.54)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.restore();

  if (escaped) {
    drawTurkey(
      ctx,
      {
        x: 196,
        y: 534 - Math.abs(Math.sin(t * 4.5)) * 16,
        grounded: false,
        ducking: false,
        gliding: false,
        isDashing: false,
        invulnTimer: 0,
        hitFlash: 0,
        runPhase: t * 10,
        wingPhase: t * 18,
        scarfWave: t * 12,
        gobbleTimer: 0.2,
        lookBack: 0,
      },
      t,
      1.58,
      196,
      534 - Math.abs(Math.sin(t * 4.5)) * 16
    );

    ctx.save();
    ctx.translate(196, 582);
    ctx.fillStyle = PALETTE.safeGreen;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-108, -22, 216, 44, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 19px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OFFICIAL PARDON!', 0, 7);
    ctx.restore();

    // Defeated Farmer Jed + Biscuit facing LEFT in comic defeat!
    ctx.save();
    ctx.translate(1118, 0);
    ctx.scale(-1, 1);
    drawBarnDog(ctx, 98, 578, t * 5, true, 1.0);
    drawFarmerJed(
      ctx,
      {
        x: 0,
        y: 572,
        state: 'STUNNED',
        lungeActive: 0,
        lungeWindup: 0,
        stridePhase: 0.5,
        hatLift: 0.4 + Math.sin(t * 6) * 0.12,
        isKitchenChef: true,
        sightAngle: 0,
        sightRange: 0,
      },
      t,
      1.28,
      0,
      572
    );
    ctx.restore();

    ctx.save();
    ctx.translate(1112, 318);
    ctx.fillStyle = PALETTE.parchment;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-76, -20, 152, 34, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.barnRed;
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT YEAR!!', 0, 3);
    ctx.restore();
  } else {
    drawFarmerJed(
      ctx,
      {
        x: 182,
        y: 562,
        state: 'CHASE',
        lungeActive: 0.2,
        lungeWindup: 0,
        stridePhase: 0.4,
        hatLift: 0,
        isKitchenChef: world.stage.key === 'kitchen',
        sightAngle: 0,
        sightRange: 0,
      },
      t,
      1.32,
      182,
      562
    );
    drawRoastingOven(ctx, { kind: 'brick_oven', x: 1110, y: 568, w: 168, h: 196, tempF: 450, flamePhase: t * 2 }, t, tex);
  }

  // --- CENTER STORYBOOK RUN SUMMARY PLAQUE ---
  const cardX = 336;
  const cardY = 82;
  const cardW = 608;
  const cardH = 556;
  drawParchmentCard(ctx, cardX, cardY, cardW, cardH, 24);

  ctx.fillStyle = escaped ? PALETTE.safeGreen : PALETTE.barnRed;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(cardX + 26, cardY + 22, cardW - 52, 72, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(escaped ? 'TURKEY ESCAPED!' : 'CAUGHT FOR DINNER!', CANVAS_WIDTH * 0.5, cardY + 71);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 16px "Trebuchet MS", sans-serif';
  const epilogue = escaped
    ? 'Barnaby reached Sanctuary Gate — mashed potatoes for Jed!'
    : `Stopped by ${world.caughtBy || 'Farmer Jed'} in ${world.stage.name}!`;
  ctx.fillText(epilogue, CANVAS_WIDTH * 0.5, cardY + 123);

  const medal = world.getMedalRank();
  ctx.save();
  ctx.translate(cardX + 108, cardY + 216);
  ctx.fillStyle = medal === 'S' ? PALETTE.harvestGold : medal === 'A' ? PALETTE.ciderAmber : '#C9B48B';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RANK', 0, -20);
  ctx.font = '900 50px "Trebuchet MS", sans-serif';
  ctx.fillText(medal, 0, 26);
  ctx.restore();

  ctx.fillStyle = '#F2E2BF';
  ctx.strokeStyle = PALETTE.parchmentBorder;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(cardX + 188, cardY + 152, 392, 126, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 14px "Trebuchet MS", sans-serif';
  ctx.fillText('FINAL SCORE', cardX + 210, cardY + 182);
  ctx.fillStyle = PALETTE.barnRed;
  ctx.font = '900 46px "Trebuchet MS", sans-serif';
  ctx.fillText(String(Math.floor(world.score)), cardX + 210, cardY + 232);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`BEST SCORE: ${world.bestScore}`, cardX + 210, cardY + 262);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 12px "Trebuchet MS", sans-serif';
  ctx.fillText('FEATHERS LEFT', cardX + 492, cardY + 182);
  for (let i = 0; i < world.turkey.maxLives; i++) {
    drawHudFeather(ctx, cardX + 456 + i * 36, cardY + 224, i < world.turkey.lives);
  }

  const stats = [
    { label: 'DISTANCE', value: `${Math.floor(world.distance)}m` },
    { label: 'BIOMES', value: `${Math.min(world.stage.id, 4)} / 4` },
    { label: 'CLOSE CALLS', value: String(world.closeCalls) },
    { label: 'CORN SAVED', value: String(world.cornCollected) },
  ];
  for (let i = 0; i < stats.length; i++) {
    const sx = cardX + 28 + i * 141;
    const sy = cardY + 302;
    ctx.fillStyle = '#EFE0BE';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(sx, sy, 129, 86, 12);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '900 12px "Trebuchet MS", sans-serif';
    ctx.fillText(stats[i].label, sx + 64.5, sy + 27);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '900 30px "Trebuchet MS", sans-serif';
    ctx.fillText(stats[i].value, sx + 64.5, sy + 67);
  }

  const restartRect = { x: cardX + 34, y: cardY + 416, w: 262, h: 68 };
  drawPrimaryButton(ctx, restartRect, 'PLAY AGAIN [R]', pointer, '#2A843E', '#42AA58');
  buttons.push({ id: 'restart', rect: restartRect });

  if (escaped) {
    const endlessRect = { x: cardX + 312, y: cardY + 416, w: 262, h: 68 };
    drawPrimaryButton(ctx, endlessRect, 'ENDLESS OVERDRIVE', pointer, '#CE6518', '#EA832E');
    buttons.push({ id: 'endless', rect: endlessRect });
  } else {
    const titleRect = { x: cardX + 312, y: cardY + 416, w: 262, h: 68 };
    drawSecondaryButton(ctx, titleRect, 'TITLE SCREEN', pointer, 21);
    buttons.push({ id: 'title', rect: titleRect });
  }

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER, SPACE, or R to run again immediately', CANVAS_WIDTH * 0.5, cardY + 520);
}

function drawHudPill(ctx, x, y, w, h, r) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 12, 6, 0.28)';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 4, w, h, r);
  ctx.fill();
  ctx.fillStyle = 'rgba(253, 243, 223, 0.94)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawParchmentCard(ctx, x, y, w, h, radius) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 12, 6, 0.32)';
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 6, w, h, radius);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, PALETTE.parchment);
  grad.addColorStop(1, PALETTE.parchmentDark);
  ctx.fillStyle = grad;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPrimaryButton(ctx, rect, label, pointer, colorA, colorB) {
  const hover = pointer.x >= rect.x && pointer.x <= rect.x + rect.w && pointer.y >= rect.y && pointer.y <= rect.y + rect.h;
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y + 5, rect.w, rect.h, 14);
  ctx.fill();
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, hover ? colorB : colorA);
  grad.addColorStop(1, colorA);
  ctx.fillStyle = grad;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y + (hover ? -1 : 0), rect.w, rect.h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 21px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 7 + (hover ? -1 : 0));
  ctx.restore();
}

function drawSecondaryButton(ctx, rect, label, pointer, fontSize = 14) {
  const hover = pointer.x >= rect.x && pointer.x <= rect.x + rect.w && pointer.y >= rect.y && pointer.y <= rect.y + rect.h;
  ctx.save();
  ctx.fillStyle = hover ? '#FAE3B4' : 'rgba(250, 236, 208, 0.92)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 ${fontSize}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + fontSize * 0.34);
  ctx.restore();
}

function drawIconButton(ctx, rect, label, pointer, fill) {
  const hover = pointer.x >= rect.x && pointer.x <= rect.x + rect.w && pointer.y >= rect.y && pointer.y <= rect.y + rect.h;
  ctx.save();
  ctx.fillStyle = hover ? PALETTE.harvestGold : fill;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 4);
  ctx.restore();
}

function drawHudFeather(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.28);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  if (filled) {
    ctx.fillStyle = PALETTE.ciderAmber;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.2, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.harvestGold;
    ctx.beginPath();
    ctx.ellipse(0, -5, 6.2, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.parchment;
    ctx.beginPath();
    ctx.arc(0, -12, 4.2, Math.PI, 0);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(125, 75, 36, 0.2)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.8, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export { STAGES };
