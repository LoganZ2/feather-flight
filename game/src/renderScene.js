/**
 * Layered golden-hour autumn storybook environment renderer for all three stages:
 * Barnyard Breakout, Pumpkin Orchard, Farmhouse Kitchen Gauntlet, and the Freedom Gate.
 */

import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, PALETTE } from './config.js';
import { GAME_MODES } from './world.js';

/**
 * Draws the full multi-layer parallax environment matching the active stage theme.
 * Renders the golden sunset sanctuary meadow automatically when Barnaby escapes!
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./world.js').World} world
 */
export function renderSceneBackground(ctx, world) {
  const key = world.mode === GAME_MODES.ESCAPED ? 'barnyard' : (world.stage?.key || 'barnyard');
  if (key === 'kitchen') {
    drawKitchenBackdrop(ctx, world);
  } else if (key === 'orchard') {
    drawOutdoorBackdrop(ctx, world, true);
  } else {
    drawOutdoorBackdrop(ctx, world, false);
  }

  if (world.freedomGateX !== null) {
    drawFreedomGate(ctx, world.freedomGateX, world.time);
  }
}

/**
 * Draws golden-hour autumn farmyard (Stage 1 / Title) or deep amber pumpkin orchard (Stage 2).
 */
function drawOutdoorBackdrop(ctx, world, isOrchard) {
  const scroll = world.scrollOffset;
  const t = world.time;

  // 1. Warm autumn sunset sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  if (isOrchard) {
    sky.addColorStop(0, PALETTE.orchardSkyTop);
    sky.addColorStop(0.52, PALETTE.orchardSkyMid);
    sky.addColorStop(1, PALETTE.orchardSkyHorizon);
  } else {
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyHorizon);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

  // 2. Low golden harvest sun & crepuscular sunbeams
  const sunX = isOrchard ? 980 : 940;
  const sunY = isOrchard ? 210 : 190;
  const sunHalo = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 270);
  sunHalo.addColorStop(0, 'rgba(255, 249, 212, 0.92)');
  sunHalo.addColorStop(0.32, 'rgba(255, 220, 130, 0.42)');
  sunHalo.addColorStop(1, 'rgba(255, 190, 95, 0)');
  ctx.fillStyle = sunHalo;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);

  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = '#FFF5D0';
  for (let i = 0; i < 5; i++) {
    const beamX = sunX - 260 + i * 130 + Math.sin(t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(beamX - 90, GROUND_Y);
    ctx.lineTo(beamX + 35, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft warm storybook clouds
  drawCloudLayer(ctx, scroll * 0.05, isOrchard ? '#FDE4BA' : '#FFF4DC');

  // 3. Far misty autumn hills
  drawRollingHills(
    ctx,
    scroll * 0.12,
    400,
    55,
    isOrchard ? '#A85834' : '#948653',
    isOrchard ? '#823E24' : '#736B3F'
  );

  // 4. Midground maple/oak tree ridge & iconic farm buildings
  drawRollingHills(
    ctx,
    scroll * 0.24,
    462,
    38,
    isOrchard ? '#7B5F2B' : '#7D8D42',
    isOrchard ? '#5C451F' : '#5F6E31'
  );

  if (isOrchard) {
    drawOrchardMidground(ctx, scroll * 0.36);
  } else {
    drawBarnyardMidground(ctx, scroll * 0.34, t);
  }

  // 5. Split-rail wooden fence & hedgerow along lane edge
  drawSplitRailFence(ctx, scroll * 0.65);

  // 6. Rich dirt farm road & tufted autumn grass border
  drawFarmGround(ctx, scroll, isOrchard);
}

function drawCloudLayer(ctx, offset, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.62;
  const span = 460;
  for (let i = -1; i < 5; i++) {
    const cx = ((i * span - (offset % span)) + span) % (span * 5) - 180;
    const cy = 118 + (i % 2) * 44;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.arc(cx + 34, cy - 12, 42, 0, Math.PI * 2);
    ctx.arc(cx + 76, cy - 2, 32, 0, Math.PI * 2);
    ctx.arc(cx + 38, cy + 10, 32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRollingHills(ctx, offset, baseY, amp, fillTop, fillBottom) {
  const grad = ctx.createLinearGradient(0, baseY - amp, 0, GROUND_Y);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBottom);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= CANVAS_WIDTH + 40; x += 40) {
    const wx = x + offset;
    const h =
      Math.sin(wx * 0.0038) * amp +
      Math.cos(wx * 0.0081) * (amp * 0.42);
    ctx.lineTo(x, baseY + h);
  }
  ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawBarnyardMidground(ctx, offset, time) {
  const span = 920;
  const startIdx = Math.floor(offset / span) - 1;
  for (let idx = startIdx; idx <= startIdx + 3; idx++) {
    const baseX = idx * span - offset;
    // Autumn maple trees flanking the red barn
    drawAutumnTree(ctx, baseX + 120, 495, 1.05, PALETTE.mapleCrimson, '#E56926');
    drawAutumnTree(ctx, baseX + 545, 502, 0.92, '#E58A29', PALETTE.harvestGold);
    drawAutumnTree(ctx, baseX + 765, 492, 1.15, '#B83924', '#DF7528');

    // Iconic red heritage barn + white silo
    drawHeritageBarn(ctx, baseX + 275, 508, time);

    // Distant warm farmhouse window glowing on alternate tiles
    drawDistantFarmhouse(ctx, baseX + 640, 505, time);
  }
}

function drawOrchardMidground(ctx, offset) {
  const span = 760;
  const startIdx = Math.floor(offset / span) - 1;
  for (let idx = startIdx; idx <= startIdx + 3; idx++) {
    const baseX = idx * span - offset;
    drawAutumnTree(ctx, baseX + 95, 495, 1.2, '#C83B28', '#F29F38');
    drawAutumnTree(ctx, baseX + 290, 490, 1.1, '#DF6722', '#F4C144');
    drawScarecrow(ctx, baseX + 455, 512);
    drawAutumnTree(ctx, baseX + 610, 496, 1.25, '#A82E22', '#E57A25');

    // Scattered distant pumpkins in the field
    for (let p = 0; p < 4; p++) {
      const px = baseX + 155 + p * 145;
      const py = 516 + (p % 2) * 8;
      ctx.fillStyle = '#E0681E';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A6E31';
      ctx.fillRect(px - 2, py - 16, 4, 6);
    }
  }
}

function drawHeritageBarn(ctx, x, groundY, time) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;

  // Silo beside barn
  ctx.fillStyle = '#E8DAC0';
  ctx.fillRect(118, -142, 42, 142);
  ctx.strokeRect(118, -142, 42, 142);
  ctx.fillStyle = '#8C3B2A';
  ctx.beginPath();
  ctx.arc(139, -142, 21, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gambrel barn walls
  ctx.fillStyle = PALETTE.barnRed;
  ctx.beginPath();
  ctx.moveTo(-78, 0);
  ctx.lineTo(-78, -92);
  ctx.lineTo(-56, -138);
  ctx.lineTo(22, -162);
  ctx.lineTo(100, -138);
  ctx.lineTo(122, -92);
  ctx.lineTo(122, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Barn roof trim
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-84, -90);
  ctx.lineTo(-56, -138);
  ctx.lineTo(22, -162);
  ctx.lineTo(100, -138);
  ctx.lineTo(128, -90);
  ctx.stroke();

  // White X-braced double barn doors
  ctx.fillStyle = PALETTE.barnRedDark;
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 3;
  ctx.fillRect(-20, -68, 84, 68);
  ctx.strokeRect(-20, -68, 84, 68);
  ctx.beginPath();
  ctx.moveTo(22, -68);
  ctx.lineTo(22, 0);
  ctx.moveTo(-20, -68);
  ctx.lineTo(22, 0);
  ctx.moveTo(22, -68);
  ctx.lineTo(-20, 0);
  ctx.moveTo(22, -68);
  ctx.lineTo(64, 0);
  ctx.moveTo(64, -68);
  ctx.lineTo(22, 0);
  ctx.stroke();

  // Hay loft glowing window
  ctx.fillStyle = '#FFE499';
  ctx.fillRect(6, -124, 32, 28);
  ctx.strokeRect(6, -124, 32, 28);

  // Weathervane on peak
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(22, -162);
  ctx.lineTo(22, -184);
  const vane = Math.sin(time * 2) * 3;
  ctx.moveTo(10, -178 + vane * 0.2);
  ctx.lineTo(35, -178 - vane * 0.2);
  ctx.stroke();

  ctx.restore();
}

function drawDistantFarmhouse(ctx, x, groundY, time) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;

  // Chimney puffing smoke (foreshadowing the kitchen oven!)
  ctx.fillStyle = PALETTE.ovenBrick;
  ctx.fillRect(46, -122, 18, 48);
  ctx.strokeRect(46, -122, 18, 48);

  ctx.fillStyle = 'rgba(255, 244, 224, 0.55)';
  for (let s = 0; s < 3; s++) {
    const sy = -134 - ((time * 24 + s * 22) % 62);
    const sx = 56 + Math.sin(time * 2 + s) * 8;
    ctx.beginPath();
    ctx.arc(sx, sy, 8 + s * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clapboard cottage body
  ctx.fillStyle = '#F2E2C4';
  ctx.fillRect(-42, -78, 118, 78);
  ctx.strokeRect(-42, -78, 118, 78);

  // Slate-brown roof
  ctx.fillStyle = '#6E3B25';
  ctx.beginPath();
  ctx.moveTo(-54, -76);
  ctx.lineTo(17, -118);
  ctx.lineTo(88, -76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm orange kitchen window glow
  const glow = 0.85 + Math.sin(time * 7) * 0.15;
  ctx.fillStyle = `rgba(255, 168, 56, ${glow})`;
  ctx.fillRect(-20, -56, 30, 28);
  ctx.fillRect(28, -56, 30, 28);
  ctx.strokeRect(-20, -56, 30, 28);
  ctx.strokeRect(28, -56, 30, 28);
  ctx.restore();
}

function drawScarecrow(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  // Wooden cross post
  ctx.fillStyle = '#6C4124';
  ctx.fillRect(-5, -102, 10, 102);
  ctx.fillRect(-44, -76, 88, 9);
  ctx.strokeRect(-5, -102, 10, 102);
  // Flannel shirt & pumpkin head
  ctx.fillStyle = '#B83F28';
  ctx.fillRect(-20, -82, 40, 42);
  ctx.strokeRect(-20, -82, 40, 42);
  ctx.fillStyle = '#E87324';
  ctx.beginPath();
  ctx.arc(0, -100, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Pointy hat
  ctx.fillStyle = '#4B2E1C';
  ctx.beginPath();
  ctx.moveTo(-24, -110);
  ctx.lineTo(24, -110);
  ctx.lineTo(4, -138);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAutumnTree(ctx, x, groundY, scale, colorA, colorB) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;

  // Trunk
  ctx.fillStyle = '#5B351E';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-8, -76);
  ctx.lineTo(8, -76);
  ctx.lineTo(13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clustered storybook canopy (outer outline ring first, then clean interior fills — zero stray chords!)
  const puffs = [
    [-26, -84, 32],
    [26, -82, 30],
    [0, -110, 38],
  ];
  ctx.fillStyle = PALETTE.ink;
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr + 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colorA;
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm sunlit highlight clusters
  ctx.fillStyle = colorB;
  ctx.beginPath();
  ctx.arc(10, -114, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-14, -92, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSplitRailFence(ctx, offset) {
  const postGap = 150;
  const start = -(offset % postGap);
  ctx.save();
  ctx.fillStyle = '#8F5A32';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;

  // Horizontal rails
  ctx.fillRect(0, GROUND_Y - 58, CANVAS_WIDTH, 10);
  ctx.strokeRect(-4, GROUND_Y - 58, CANVAS_WIDTH + 8, 10);
  ctx.fillRect(0, GROUND_Y - 30, CANVAS_WIDTH, 10);
  ctx.strokeRect(-4, GROUND_Y - 30, CANVAS_WIDTH + 8, 10);

  // Fence posts
  for (let x = start; x < CANVAS_WIDTH + postGap; x += postGap) {
    ctx.fillStyle = '#754624';
    ctx.fillRect(x, GROUND_Y - 76, 15, 76);
    ctx.strokeRect(x, GROUND_Y - 76, 15, 76);
  }
  ctx.restore();
}

function drawFarmGround(ctx, scroll, isOrchard) {
  // Lush autumn grass strip along ground edge
  ctx.fillStyle = isOrchard ? '#6B7732' : PALETTE.meadowLight;
  ctx.fillRect(0, GROUND_Y - 6, CANVAS_WIDTH, 20);

  // Dirt path body
  const dirt = ctx.createLinearGradient(0, GROUND_Y + 12, 0, CANVAS_HEIGHT);
  dirt.addColorStop(0, isOrchard ? '#9B6639' : PALETTE.soilLight);
  dirt.addColorStop(1, isOrchard ? '#663E1E' : PALETTE.soilDark);
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y + 12, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

  // Dark walnut ink horizon ground line
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
  ctx.stroke();

  // Scrolling grass tufts, pebbles, and autumn fallen leaves on the road
  const step = 96;
  const start = -(scroll % step);
  for (let x = start; x < CANVAS_WIDTH + step; x += step) {
    ctx.fillStyle = isOrchard ? '#535F25' : PALETTE.meadowDark;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 2);
    ctx.lineTo(x + 7, GROUND_Y - 12);
    ctx.lineTo(x + 14, GROUND_Y + 2);
    ctx.lineTo(x + 21, GROUND_Y - 9);
    ctx.lineTo(x + 27, GROUND_Y + 2);
    ctx.fill();

    // Road pebbles & ruts
    ctx.fillStyle = 'rgba(42, 23, 16, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x + 42, GROUND_Y + 42, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ciderAmber;
    ctx.beginPath();
    ctx.ellipse(x + 74, GROUND_Y + 68, 7, 3.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws Stage 3: Farmhouse Hearth Kitchen Gauntlet!
 * Warm plaster & timber beams, glowing brick hearth archway, hanging copper pots,
 * checkered wainscoting, autumn window, and terracotta tile floor.
 */
function drawKitchenBackdrop(ctx, world) {
  const scroll = world.scrollOffset;
  const t = world.time;

  // 1. Warm hearth-lit plaster wall gradient
  const wall = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  wall.addColorStop(0, '#5A2F1E');
  wall.addColorStop(0.35, '#8A4D30');
  wall.addColorStop(0.75, '#C47D4A');
  wall.addColorStop(1, '#DDA064');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

  // 2. Rustic oak timber beams across ceiling
  ctx.fillStyle = '#4B2816';
  ctx.fillRect(0, 74, CANVAS_WIDTH, 32);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 106);
  ctx.lineTo(CANVAS_WIDTH, 106);
  ctx.stroke();

  // 3. Repeating kitchen wall modules: autumn dusk window, brick hearth fireplace, plate shelves
  const baySpan = 640;
  const startBay = Math.floor((scroll * 0.42) / baySpan) - 1;
  for (let b = startBay; b <= startBay + 3; b++) {
    const bx = b * baySpan - scroll * 0.42;

    // Exposed oak vertical wall timber
    ctx.fillStyle = '#57301B';
    ctx.fillRect(bx, 106, 26, GROUND_Y - 106);
    ctx.strokeRect(bx, 106, 26, GROUND_Y - 106);

    // Arched kitchen window showing glowing golden-hour autumn twilight
    drawKitchenWindow(ctx, bx + 115, 165);

    // Background brick chimney & roaring hearth fire glow
    drawBackgroundHearth(ctx, bx + 385, GROUND_Y - 145, t);

    // Wooden spice & plate shelf
    ctx.fillStyle = '#6D3E22';
    ctx.fillRect(bx + 215, 240, 128, 14);
    ctx.strokeRect(bx + 215, 240, 128, 14);
    // Ceramic harvest bowls & gravy boat on shelf
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k === 1 ? PALETTE.barnRed : PALETTE.parchment;
      ctx.beginPath();
      ctx.arc(bx + 240 + k * 38, 224, 15, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 4. Warm muted gingham wainscoting along lower wall (keeps foreground characters super crisp!)
  const tileW = 48;
  const startTile = -((scroll * 0.6) % (tileW * 2));
  for (let row = 0; row < 3; row++) {
    const y = GROUND_Y - 135 + row * 45;
    for (let x = startTile - tileW * 2; x < CANVAS_WIDTH + tileW * 2; x += tileW) {
      const idx = Math.round((x - startTile) / tileW) + row;
      ctx.fillStyle = idx % 2 === 0 ? '#E5CCA3' : '#C3694C';
      ctx.fillRect(x, y, tileW, 45);
    }
  }
  ctx.fillStyle = '#6B3B21';
  ctx.fillRect(0, GROUND_Y - 145, CANVAS_WIDTH, 14);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-4, GROUND_Y - 145, CANVAS_WIDTH + 8, 14);

  // 5. Overhead hanging copper pots & skillets rack
  drawHangingCopperRack(ctx, scroll * 0.55, t);

  // 6. Warm hearth firelight glow wash across floor
  const pulse = 0.22 + Math.sin(t * 9) * 0.05;
  const fireWash = ctx.createRadialGradient(840, GROUND_Y - 60, 40, 840, GROUND_Y - 40, 460);
  fireWash.addColorStop(0, `rgba(255, 165, 45, ${pulse})`);
  fireWash.addColorStop(1, 'rgba(255, 100, 20, 0)');
  ctx.fillStyle = fireWash;
  ctx.fillRect(0, 120, CANVAS_WIDTH, GROUND_Y);

  // 7. Terracotta checkerboard kitchen floor
  drawKitchenFloor(ctx, scroll);
}

function drawKitchenWindow(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;

  // Sunset view outside window
  const g = ctx.createLinearGradient(0, 0, 0, 120);
  g.addColorStop(0, '#E87E3C');
  g.addColorStop(1, '#FDE49B');
  ctx.fillStyle = g;
  ctx.fillRect(-52, 0, 104, 118);

  // Distant autumn tree silhouette through glass
  ctx.fillStyle = '#A83525';
  ctx.beginPath();
  ctx.arc(-18, 92, 28, 0, Math.PI * 2);
  ctx.arc(24, 96, 24, 0, Math.PI * 2);
  ctx.fill();

  // Window sash panes & cream curtains
  ctx.strokeStyle = '#61341D';
  ctx.lineWidth = 7;
  ctx.strokeRect(-52, 0, 104, 118);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 118);
  ctx.moveTo(-52, 58);
  ctx.lineTo(52, 58);
  ctx.stroke();

  // Checkered gingham valance top
  ctx.fillStyle = PALETTE.barnRed;
  ctx.fillRect(-58, -8, 116, 22);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-58, -8, 116, 22);
  ctx.restore();
}

function drawBackgroundHearth(ctx, x, baseY, time) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;

  // Brick chimney breast
  ctx.fillStyle = '#9C422B';
  ctx.fillRect(-82, -335, 164, 335);
  ctx.strokeRect(-82, -335, 164, 335);

  // Subtle brick courses
  ctx.fillStyle = '#843420';
  for (let row = 0; row < 9; row++) {
    const offset = (row % 2) * 24;
    for (let c = -74 + offset; c < 68; c += 48) {
      ctx.fillRect(c, -315 + row * 34, 34, 18);
    }
  }

  // Heavy oak hearth mantel
  ctx.fillStyle = '#532D1A';
  ctx.fillRect(-98, -148, 196, 22);
  ctx.strokeRect(-98, -148, 196, 22);

  // Arched glowing oven firebox inside chimney
  ctx.fillStyle = '#2B140C';
  ctx.beginPath();
  ctx.arc(0, -68, 52, Math.PI, 0);
  ctx.lineTo(52, 0);
  ctx.lineTo(-52, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Animated roaring hearth flames
  const flick = Math.sin(time * 13) * 6;
  ctx.fillStyle = PALETTE.ovenGlowHot;
  ctx.beginPath();
  ctx.moveTo(-36, -4);
  ctx.quadraticCurveTo(-22, -74 + flick, -4, -36);
  ctx.quadraticCurveTo(10, -86 - flick, 26, -34);
  ctx.quadraticCurveTo(38, -64 + flick, 38, -4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ovenGlowCore;
  ctx.beginPath();
  ctx.moveTo(-20, -4);
  ctx.quadraticCurveTo(0, -54 - flick, 20, -4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawHangingCopperRack(ctx, offset, time) {
  const span = 340;
  const start = -(offset % span);
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;

  // Wrought iron rail
  ctx.fillStyle = '#2F2623';
  ctx.fillRect(0, 122, CANVAS_WIDTH, 7);

  for (let x = start; x < CANVAS_WIDTH + span; x += span) {
    const sway = Math.sin(time * 2.2 + x * 0.01) * 0.05;
    // Copper skillet
    ctx.save();
    ctx.translate(x + 70, 128);
    ctx.rotate(sway);
    ctx.fillStyle = '#C96D3B';
    ctx.fillRect(-4, 0, 8, 34);
    ctx.strokeRect(-4, 0, 8, 34);
    ctx.beginPath();
    ctx.arc(0, 56, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2A96B';
    ctx.beginPath();
    ctx.arc(-7, 49, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Copper stockpot
    ctx.save();
    ctx.translate(x + 195, 128);
    ctx.rotate(-sway * 0.8);
    ctx.fillStyle = '#B85D2F';
    ctx.fillRect(-20, 22, 40, 38);
    ctx.strokeRect(-20, 22, 40, 38);
    ctx.fillStyle = '#E89B5A';
    ctx.fillRect(-13, 28, 9, 24);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 22);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawKitchenFloor(ctx, scroll) {
  const tileW = 86;
  const start = -(scroll % (tileW * 2));
  for (let row = 0; row < 3; row++) {
    const y = GROUND_Y + row * 44;
    for (let x = start - tileW * 2; x < CANVAS_WIDTH + tileW * 2; x += tileW) {
      const idx = Math.round((x - start) / tileW) + row;
      ctx.fillStyle = idx % 2 === 0 ? PALETTE.kitchenTileA : PALETTE.kitchenTileB;
      ctx.fillRect(x, y, tileW, 44);
      ctx.strokeStyle = 'rgba(42, 23, 16, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, tileW, 44);
    }
  }
  // Crisp floor horizon border
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
  ctx.stroke();
}

/**
 * Draws the sunlit Freedom Gate arch marking victory at 1300m.
 */
export function drawFreedomGate(ctx, x, time) {
  ctx.save();
  ctx.translate(x, GROUND_Y);

  // Radiant golden exit sunbeam glow
  const glow = ctx.createRadialGradient(0, -140, 20, 0, -140, 220);
  glow.addColorStop(0, 'rgba(255, 245, 175, 0.85)');
  glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-220, -360, 440, 360);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;

  // Heavy oak posts
  ctx.fillStyle = '#6E3E21';
  ctx.fillRect(-74, -245, 26, 245);
  ctx.fillRect(48, -245, 26, 245);
  ctx.strokeRect(-74, -245, 26, 245);
  ctx.strokeRect(48, -245, 26, 245);

  // Arched Freedom banner signboard
  ctx.fillStyle = PALETTE.parchment;
  ctx.beginPath();
  ctx.roundRect(-108, -292, 216, 62, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.safeGreen;
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM GATE', 0, -264);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.fillText('TURKEY SANCTUARY AHEAD', 0, -242);

  // Fluttering harvest bunting ribbons
  const wave = Math.sin(time * 7) * 5;
  const colors = [PALETTE.harvestGold, PALETTE.barnRed, PALETTE.safeGreen, PALETTE.ciderAmber];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(-48 + i * 24, -228);
    ctx.lineTo(-36 + i * 24, -206 + (i % 2 ? wave : -wave));
    ctx.lineTo(-24 + i * 24, -228);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
