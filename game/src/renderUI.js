/**
 * High-contrast autumn storybook HUD, Title Screen, Pause Menu, Stage Banner,
 * and Escaped / Caught End Screens with clickable canvas button hitboxes.
 */

import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, PALETTE, PHYSICS, STAGE_DISTANCES } from './config.js';
import { getCampaignProgress, STAGES } from './stages.js';
import { GAME_MODES } from './world.js';
import {
  drawCarvingBlade,
  drawFarmerJed,
  drawRoastingOven,
  drawStar,
  drawTurkey,
} from './renderEntities.js';

/**
 * Renders all active UI overlays and returns clickable button definitions for this frame.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./world.js').World} world
 * @param {{ x: number, y: number }} pointer
 */
export function renderUI(ctx, world, pointer) {
  const buttons = [];

  if (world.mode === GAME_MODES.TITLE) {
    renderTitleOverlay(ctx, world, pointer, buttons);
    return buttons;
  }

  // Damage flash vignette on hit
  if (world.damageVignette > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      260,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      720
    );
    grad.addColorStop(0, 'rgba(229, 57, 40, 0)');
    grad.addColorStop(1, `rgba(229, 57, 40, ${world.damageVignette * 0.48})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  // Always show HUD during PLAYING and PAUSED
  if (world.mode === GAME_MODES.PLAYING || world.mode === GAME_MODES.PAUSED) {
    renderGameplayHUD(ctx, world, pointer, buttons);
    if (world.stageBanner.timer > 0 && world.mode === GAME_MODES.PLAYING) {
      renderStageBanner(ctx, world.stageBanner);
    }
  }

  if (world.mode === GAME_MODES.PAUSED) {
    renderPauseOverlay(ctx, world, pointer, buttons);
  } else if (world.mode === GAME_MODES.ESCAPED || world.mode === GAME_MODES.CAUGHT) {
    renderEndScreen(ctx, world, pointer, buttons);
  }

  return buttons;
}

/**
 * Renders the crisp, high-contrast parchment gameplay HUD designed to read at a glance.
 */
function renderGameplayHUD(ctx, world, pointer, buttons) {
  const { turkey, stage, score, combo, distance } = world;

  // --- LEFT PLAQUE: SCORE, COMBO & FEATHER LIVES ---
  drawParchmentCard(ctx, 18, 14, 344, 78, 14);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 34, 34);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 32px "Trebuchet MS", sans-serif';
  ctx.fillText(String(Math.floor(score)).padStart(5, '0'), 34, 68);

  if (combo > 1) {
    ctx.fillStyle = PALETTE.mapleCrimson;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(148, 37, 52, 28, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`x${combo}`, 174, 57);
  }

  // 3 Big Scalloped Feather Lives
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FEATHERS', 284, 33);
  for (let i = 0; i < turkey.maxLives; i++) {
    drawHudFeather(ctx, 248 + i * 36, 59, i < turkey.lives);
  }

  // --- CENTER PLAQUE: STAGE NAME & 3-STAGE ESCAPE PROGRESS BAR ---
  drawParchmentCard(ctx, 378, 14, 524, 78, 14);

  ctx.fillStyle = stage.accentColor;
  ctx.font = '900 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `STAGE ${Math.min(stage.id, 3)}: ${stage.name.toUpperCase()}`,
    396,
    37
  );

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  const distLabel = world.endlessMode
    ? `${Math.floor(distance)}m (ENDLESS)`
    : `${Math.floor(distance)}m / ${STAGE_DISTANCES.kitchenEnd}m`;
  ctx.fillText(distLabel, 884, 37);

  // Track bar
  const barX = 398;
  const barY = 50;
  const barW = 484;
  const barH = 18;
  const progress = world.endlessMode ? ((distance % 450) / 450) : getCampaignProgress(distance);

  ctx.fillStyle = '#DEC8A2';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 9);
  ctx.fill();
  ctx.stroke();

  const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  fillGrad.addColorStop(0, PALETTE.harvestGold);
  fillGrad.addColorStop(0.6, PALETTE.ciderAmber);
  fillGrad.addColorStop(1, PALETTE.safeGreen);
  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.roundRect(barX + 2, barY + 2, Math.max(14, (barW - 4) * progress), barH - 4, 7);
  ctx.fill();

  // Stage milestone ticks (Barn -> Orchard -> Kitchen -> Gate)
  for (const frac of [STAGE_DISTANCES.barnyardEnd / STAGE_DISTANCES.kitchenEnd, STAGE_DISTANCES.orchardEnd / STAGE_DISTANCES.kitchenEnd]) {
    const mx = barX + barW * frac;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx, barY - 2);
    ctx.lineTo(mx, barY + barH + 2);
    ctx.stroke();
  }

  // Mini marker labels under bar
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '800 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BARN', barX, 82);
  ctx.textAlign = 'center';
  ctx.fillText('ORCHARD', barX + barW * 0.49, 82);
  ctx.fillText('KITCHEN', barX + barW * 0.81, 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.safeGreen;
  ctx.fillText('FREEDOM', barX + barW, 82);

  // Mini turkey progress head dot
  const knobX = barX + barW * progress;
  ctx.fillStyle = PALETTE.barnRed;
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(knobX, barY + barH * 0.5, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // --- RIGHT PLAQUE: FLAP-DASH STAMINA & ACTION BUTTONS ---
  drawParchmentCard(ctx, 918, 14, 344, 78, 14);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    turkey.hiddenInCover ? 'STEALTH COVER ACTIVE!' : 'FLAP-DASH [SHIFT / R-CLICK]',
    934,
    35
  );

  const stamFrac = turkey.stamina / PHYSICS.staminaMax;
  ctx.fillStyle = '#DEC8A2';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(934, 46, 206, 22, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = turkey.hiddenInCover
    ? PALETTE.stealthTeal
    : stamFrac >= 0.34
      ? '#2F9485'
      : PALETTE.ciderAmber;
  ctx.beginPath();
  ctx.roundRect(936, 48, Math.max(8, 202 * stamFrac), 18, 8);
  ctx.fill();

  // Mute button
  const muteRect = { x: 1152, y: 27, w: 46, h: 46 };
  drawIconButton(ctx, muteRect, world.audio.muted ? 'MUTE' : 'SFX', pointer, world.audio.muted ? '#B86A4D' : PALETTE.parchmentDark);
  buttons.push({ id: 'mute', rect: muteRect });

  // Pause button
  const pauseRect = { x: 1206, y: 27, w: 46, h: 46 };
  drawIconButton(ctx, pauseRect, '||', pointer, PALETTE.parchmentDark);
  buttons.push({ id: 'pause', rect: pauseRect });

  // Bottom subtle control reminder pill during gameplay
  ctx.save();
  ctx.fillStyle = 'rgba(42, 23, 16, 0.72)';
  ctx.beginPath();
  ctx.roundRect(356, CANVAS_HEIGHT - 36, 568, 26, 13);
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'A/D Move   •   SPACE / Click: Jump & Flutter   •   SHIFT / R-Click: Flap-Dash   •   S: Duck / Hide',
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT - 18
  );
  ctx.restore();
}

/**
 * Renders the cover-worthy Title Screen over the animated golden-hour autumn farmyard,
 * featuring Barnaby sprinting, Farmer Jed chasing, carving knife & roasting oven visual storytelling!
 */
function renderTitleOverlay(ctx, world, pointer, buttons) {
  const t = world.time;

  // Showcase characters & iconic Thanksgiving hazards arranged cleanly in lower foreground!
  // 1. Roaring Brick Roasting Oven on the right foreground
  drawRoastingOven(
    ctx,
    {
      kind: 'brick_oven',
      x: 1110,
      y: GROUND_Y,
      w: 174,
      h: 204,
      tempF: 450,
      flamePhase: t * 2,
    },
    t
  );

  // 2. Farmer Jed charging hard from far left-foreground with raised net
  drawFarmerJed(
    ctx,
    {
      x: 152,
      y: GROUND_Y,
      state: 'CHASE',
      lungeActive: 0,
      lungeWindup: 0,
      stridePhase: world.farmer.stridePhase,
      hatLift: Math.max(0, Math.sin(t * 4) * 0.35),
      isKitchenChef: false,
      sightAngle: -0.08,
      sightRange: 260,
    },
    t,
    1.24,
    152,
    GROUND_Y
  );

  // 3. Hero Turkey Barnaby mid-heroic sprint & flutter with clean separation from Farmer Jed!
  drawTurkey(
    ctx,
    {
      x: 398,
      y: GROUND_Y - 14 - Math.abs(Math.sin(t * 6)) * 16,
      grounded: false,
      ducking: false,
      isDashing: true,
      invulnTimer: 0,
      hitFlash: 0,
      runPhase: world.turkey.runPhase,
      wingPhase: world.turkey.wingPhase,
      gobbleTimer: 0.2,
      lookBack: 0.72,
    },
    t,
    1.34,
    398,
    GROUND_Y - 14 - Math.abs(Math.sin(t * 5.2)) * 16
  );

  // Warm parchment & autumn wood TITLE EMBLEM centered upper-middle
  ctx.save();
  ctx.translate(CANVAS_WIDTH * 0.5, 134);

  // Decorative autumn maple emblem crest behind title
  ctx.fillStyle = PALETTE.barnRed;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-348, -86, 696, 148, 24);
  ctx.fill();
  ctx.stroke();

  // Inner cream storybook border trim
  ctx.strokeStyle = PALETTE.harvestGold;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-336, -74, 672, 124, 18);
  ctx.stroke();

  // Bold 3D storybook title typography: "FEATHER FLIGHT"
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.font = '900 74px "Trebuchet MS", "Arial Black", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('FEATHER FLIGHT', 0, -2);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.strokeText('FEATHER FLIGHT', 0, -8);
  const titleGrad = ctx.createLinearGradient(0, -64, 0, -4);
  titleGrad.addColorStop(0, '#FFF8DF');
  titleGrad.addColorStop(0.55, '#FAD264');
  titleGrad.addColorStop(1, '#E58A28');
  ctx.fillStyle = titleGrad;
  ctx.fillText('FEATHER FLIGHT', 0, -8);

  // Ribbon subtitle banner
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-265, 12, 530, 38, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.barnRedDark;
  ctx.font = '900 20px "Trebuchet MS", sans-serif';
  ctx.fillText('THE GREAT THANKSGIVING ESCAPE', 0, 38);

  // Decorative stars flanking title
  drawStar(ctx, -304, -34, 12, PALETTE.harvestGold);
  drawStar(ctx, 304, -34, 12, PALETTE.harvestGold);
  ctx.restore();

  // --- CENTER PLAY PANEL (framed cleanly between Barnaby on left and Carving Knife + Oven on right!) ---
  drawParchmentCard(ctx, 494, 240, 360, 246, 20);

  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OUTRUN FARMER JED • DODGE KNIVES & OVEN', 674, 270);

  // Primary PLAY NOW button
  const playRect = { x: 530, y: 288, w: 288, h: 68 };
  drawPrimaryButton(ctx, playRect, 'PLAY ESCAPE RUN', pointer, '#2E8540', '#45A857');
  buttons.push({ id: 'play', rect: playRect });

  // 3 Stage Quick-Select pills
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '800 12px "Trebuchet MS", sans-serif';
  ctx.fillText('OR JUMP STRAIGHT TO A STAGE:', 674, 379);

  const stageNames = ['1. BARNYARD', '2. ORCHARD', '3. KITCHEN'];
  for (let i = 0; i < 3; i++) {
    const r = { x: 516 + i * 108, y: 390, w: 100, h: 36 };
    drawSecondaryButton(ctx, r, stageNames[i], pointer, 12);
    buttons.push({ id: `stage_${i}`, rect: r });
  }

  // Best score & mute toggle row
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`BEST SCORE: ${world.bestScore || 0}`, 522, 460);

  const muteRect = { x: 740, y: 436, w: 94, h: 34 };
  drawSecondaryButton(ctx, muteRect, world.audio.muted ? 'SFX: OFF' : 'SFX: ON', pointer, 13);
  buttons.push({ id: 'mute', rect: muteRect });

  // 4. Gleaming carving knife swooping cleanly in open right sky above the roasting oven!
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.72)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(1062, 238);
  ctx.quadraticCurveTo(1010, 260, 962, 286);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(972, 282 + Math.sin(t * 3.2) * 8);
  ctx.rotate(-0.34);
  ctx.scale(1.52, 1.52);
  drawCarvingBlade(ctx, t);
  ctx.restore();

  // Crisp bottom controls bar
  ctx.save();
  ctx.fillStyle = 'rgba(42, 23, 16, 0.86)';
  ctx.strokeStyle = PALETTE.harvestGold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(120, CANVAS_HEIGHT - 66, 1040, 46, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'A/D: Run   •   SPACE / Click: Jump & Flutter   •   SHIFT / R-Click: Flap-Dash   •   S / Down: Duck & Hide Behind Cover',
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT - 37
  );
  ctx.restore();
}

function renderStageBanner(ctx, banner) {
  const alpha = Math.min(1, banner.timer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  drawParchmentCard(ctx, 320, 108, 640, 74, 16);
  ctx.fillStyle = PALETTE.barnRed;
  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, CANVAS_WIDTH * 0.5, 140);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  ctx.fillText(banner.subtitle, CANVAS_WIDTH * 0.5, 166);
  ctx.restore();
}

function renderPauseOverlay(ctx, world, pointer, buttons) {
  ctx.save();
  ctx.fillStyle = 'rgba(28, 15, 10, 0.58)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.restore();

  drawParchmentCard(ctx, 430, 185, 420, 330, 22);
  ctx.fillStyle = PALETTE.barnRed;
  ctx.font = '900 36px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RUN PAUSED', CANVAS_WIDTH * 0.5, 245);

  const resumeRect = { x: 495, y: 278, w: 290, h: 56 };
  drawPrimaryButton(ctx, resumeRect, 'RESUME ESCAPE', pointer, '#2E8540', '#45A857');
  buttons.push({ id: 'resume', rect: resumeRect });

  const restartRect = { x: 495, y: 350, w: 290, h: 52 };
  drawSecondaryButton(ctx, restartRect, 'RESTART FROM BARN', pointer, 18);
  buttons.push({ id: 'restart', rect: restartRect });

  const titleRect = { x: 495, y: 418, w: 290, h: 52 };
  drawSecondaryButton(ctx, titleRect, 'TITLE SCREEN', pointer, 18);
  buttons.push({ id: 'title', rect: titleRect });
}

/**
 * Renders the celebratory ESCAPED victory or hilarious CAUGHT ending screen
 * with full run summary stats, medal badge, comic epilogue illustration, and bold Restart button!
 */
function renderEndScreen(ctx, world, pointer, buttons) {
  const escaped = world.mode === GAME_MODES.ESCAPED;
  const t = world.time;

  // Warm atmospheric wash that keeps the storybook scene visible around the edges
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(42, 24, 10, 0.42)' : 'rgba(34, 14, 10, 0.56)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.restore();

  // Left-side comic epilogue vignette illustration
  if (escaped) {
    // Barnaby perched victoriously with golden glow!
    ctx.save();
    const glow = ctx.createRadialGradient(205, 470, 20, 205, 470, 170);
    glow.addColorStop(0, 'rgba(255, 238, 150, 0.85)');
    glow.addColorStop(1, 'rgba(255, 210, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(30, 290, 350, 350);
    ctx.restore();

    drawTurkey(
      ctx,
      {
        x: 205,
        y: 530 - Math.abs(Math.sin(t * 4.5)) * 18,
        grounded: false,
        ducking: false,
        isDashing: false,
        invulnTimer: 0,
        hitFlash: 0,
        runPhase: t * 10,
        wingPhase: t * 18,
        gobbleTimer: 0.2,
        lookBack: 0,
      },
      t,
      1.55,
      205,
      530 - Math.abs(Math.sin(t * 4.5)) * 18
    );

    // PARDONED crimson-gold ribbon badge
    ctx.save();
    ctx.translate(205, 578);
    ctx.fillStyle = PALETTE.safeGreen;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-108, -22, 216, 44, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OFFICIAL PARDON!', 0, 7);
    ctx.restore();

    // Grumpy defeated Farmer Jed on far right, flipped LEFT to glare furiously at Barnaby!
    ctx.save();
    ctx.translate(1115, 0);
    ctx.scale(-1, 1);
    drawFarmerJed(
      ctx,
      {
        x: 0,
        y: 565,
        state: 'STUNNED',
        lungeActive: 0,
        lungeWindup: 0,
        stridePhase: 0.6,
        hatLift: 0.45 + Math.sin(t * 6) * 0.15,
        isKitchenChef: true,
        sightAngle: 0,
        sightRange: 0,
      },
      t,
      1.26,
      0,
      565
    );
    ctx.restore();
    // Comic anger bubble cleanly above Farmer Jed's popped straw hat
    ctx.save();
    ctx.translate(1112, 344);
    ctx.fillStyle = PALETTE.parchment;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-74, -20, 148, 34, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.barnRed;
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT YEAR!!', 0, 3);
    ctx.restore();
  } else {
    // Caught vignette: Farmer Jed triumphant on left, steaming brick oven on right
    drawFarmerJed(
      ctx,
      {
        x: 185,
        y: 555,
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
      185,
      555
    );
    drawRoastingOven(
      ctx,
      { kind: 'brick_oven', x: 1110, y: 565, w: 162, h: 190, tempF: 450, flamePhase: t * 2 },
      t
    );
  }

  // --- CENTER PARCHMENT SUMMARY CARD ---
  const cardX = 336;
  const cardY = 82;
  const cardW = 608;
  const cardH = 556;
  drawParchmentCard(ctx, cardX, cardY, cardW, cardH, 24);

  // Header ribbon
  ctx.fillStyle = escaped ? PALETTE.safeGreen : PALETTE.barnRed;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(cardX + 26, cardY + 22, cardW - 52, 72, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(escaped ? 'TURKEY ESCAPED!' : 'CAUGHT FOR DINNER!', CANVAS_WIDTH * 0.5, cardY + 71);

  // Comic epilogue subtitle (kept crisply inside card width!)
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 16px "Trebuchet MS", sans-serif';
  const epilogue = escaped
    ? 'Barnaby reached the Freedom Gate — mashed potatoes for Jed!'
    : `Stopped by ${world.caughtBy || 'Farmer Jed'} in ${world.stage.name}!`;
  ctx.fillText(epilogue, CANVAS_WIDTH * 0.5, cardY + 123);

  // Big Golden Medal Seal (S / A / B / C)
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

  // Final Score, Best Score & Remaining Feathers highlight block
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

  // Feathers preserved mini-badge inside right side of score panel
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '900 12px "Trebuchet MS", sans-serif';
  ctx.fillText('FEATHERS LEFT', cardX + 492, cardY + 182);
  for (let i = 0; i < world.turkey.maxLives; i++) {
    drawHudFeather(ctx, cardX + 456 + i * 36, cardY + 224, i < world.turkey.lives);
  }

  // 4 Crisp Stat Tiles
  const stats = [
    { label: 'DISTANCE', value: `${Math.floor(world.distance)}m` },
    { label: 'STAGE', value: `${Math.min(world.stage.id, 3)} / 3` },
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

  // Big primary RESTART button + Endless / Menu secondary button
  const restartRect = { x: cardX + 34, y: cardY + 416, w: 262, h: 68 };
  drawPrimaryButton(ctx, restartRect, 'PLAY AGAIN [R]', pointer, '#2E8540', '#45A857');
  buttons.push({ id: 'restart', rect: restartRect });

  if (escaped) {
    const endlessRect = { x: cardX + 312, y: cardY + 416, w: 262, h: 68 };
    drawPrimaryButton(ctx, endlessRect, 'ENDLESS RUN', pointer, '#D16A1C', '#E8852E');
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

function drawParchmentCard(ctx, x, y, w, h, radius) {
  ctx.save();
  ctx.fillStyle = 'rgba(28, 15, 8, 0.28)';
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

  ctx.strokeStyle = 'rgba(125, 75, 36, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, w - 10, h - 10, Math.max(4, radius - 4));
  ctx.stroke();
  ctx.restore();
}

function drawPrimaryButton(ctx, rect, label, pointer, colorA, colorB) {
  const hover =
    pointer.x >= rect.x &&
    pointer.x <= rect.x + rect.w &&
    pointer.y >= rect.y &&
    pointer.y <= rect.y + rect.h;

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
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 8 + (hover ? -1 : 0));
  ctx.restore();
}

function drawSecondaryButton(ctx, rect, label, pointer, fontSize = 15) {
  const hover =
    pointer.x >= rect.x &&
    pointer.x <= rect.x + rect.w &&
    pointer.y >= rect.y &&
    pointer.y <= rect.y + rect.h;

  ctx.save();
  ctx.fillStyle = hover ? '#F5DCA8' : '#E7CFA1';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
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
  const hover =
    pointer.x >= rect.x &&
    pointer.x <= rect.x + rect.w &&
    pointer.y >= rect.y &&
    pointer.y <= rect.y + rect.h;
  ctx.save();
  ctx.fillStyle = hover ? PALETTE.harvestGold : fill;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 5);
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
    ctx.ellipse(0, 0, 9.5, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.harvestGold;
    ctx.beginPath();
    ctx.ellipse(0, -6, 6.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.parchment;
    ctx.beginPath();
    ctx.arc(0, -13, 4.5, Math.PI, 0);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(125, 75, 36, 0.22)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export { STAGES };
