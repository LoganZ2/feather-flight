/**
 * Painterly 2.5D atmospheric storybook environment renderer across all 4 biomes
 * (Red Barn Farmyard, Amber Cornfield Maze, Cider Orchard Dusk, Farmhouse Kitchen Gauntlet)
 * plus the magical Twilight Sanctuary Escape meadow. Uses atmospheric perspective
 * (no harsh ink outlines on distant layers), volumetric god-rays, and firelight bloom.
 */

import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, PALETTE } from './config.js';
import { getTextures } from './textures.js';
import { GAME_MODES } from './world.js';

export function renderSceneBackground(ctx, world) {
  const tex = getTextures(ctx);
  if (world.mode === GAME_MODES.ESCAPED) {
    drawTwilightSanctuary(ctx, world, tex);
  } else {
    const key = world.stage?.key || 'farmyard';
    if (key === 'kitchen') drawKitchenBackdrop(ctx, world, tex);
    else drawOutdoorBiome(ctx, world, key, tex);
  }

  if (world.freedomGateX !== null) {
    drawFreedomGate(ctx, world.freedomGateX, world.time, world.mode === GAME_MODES.ESCAPED);
  }
}

/**
 * Post-pass warm storybook paper grain & subtle cinema edge framing.
 */
export function renderAtmosphereFinish(ctx, world) {
  const tex = getTextures(ctx);
  ctx.save();
  ctx.fillStyle = tex.grainPattern;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const vig = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT * 0.48,
    380,
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT * 0.5,
    780
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, world.stage?.key === 'kitchen' ? 'rgba(22, 8, 4, 0.34)' : 'rgba(42, 20, 8, 0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.restore();
}

function drawOutdoorBiome(ctx, world, biome, tex) {
  const scroll = world.scrollOffset;
  const t = world.time;
  const isCorn = biome === 'cornfield';
  const isOrchard = biome === 'orchard';

  // 1. Rich multi-stop painterly sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  if (isOrchard) {
    sky.addColorStop(0, '#592B44');
    sky.addColorStop(0.38, '#B84B39');
    sky.addColorStop(0.75, '#EB9546');
    sky.addColorStop(1, '#FCE09B');
  } else if (isCorn) {
    sky.addColorStop(0, '#B85432');
    sky.addColorStop(0.42, '#E99441');
    sky.addColorStop(0.78, '#F9C96E');
    sky.addColorStop(1, '#FFF0BE');
  } else {
    sky.addColorStop(0, '#D98548');
    sky.addColorStop(0.36, '#F2BA63');
    sky.addColorStop(0.74, '#FBE09B');
    sky.addColorStop(1, '#FFF5D1');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

  // 2. Radiant golden sun & volumetric god-rays (additive light bloom!)
  const sunX = isOrchard ? 880 : 920;
  const sunY = isOrchard ? 250 : 195;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 340);
  sunGlow.addColorStop(0, 'rgba(255, 250, 215, 0.85)');
  sunGlow.addColorStop(0.28, 'rgba(255, 212, 120, 0.36)');
  sunGlow.addColorStop(0.65, 'rgba(245, 148, 66, 0.12)');
  sunGlow.addColorStop(1, 'rgba(245, 148, 66, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 340, sunY - 340, 680, 680);

  // Diagonal volumetric sunbeams
  for (let i = 0; i < 6; i++) {
    const bx = sunX - 420 + i * 155 + Math.sin(t * 0.35 + i) * 18;
    const beamGrad = ctx.createLinearGradient(sunX, sunY, bx, GROUND_Y);
    beamGrad.addColorStop(0, 'rgba(255, 245, 200, 0.14)');
    beamGrad.addColorStop(1, 'rgba(255, 232, 165, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(sunX - 10, sunY);
    ctx.lineTo(bx - 85, GROUND_Y);
    ctx.lineTo(bx + 45, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft two-tone painterly clouds (NO dark outlines!)
  drawPainterlyClouds(ctx, scroll * 0.04, isOrchard);

  // 3. Distant hazy Blue Ridge mountain silhouettes (atmospheric perspective!)
  drawMountainRidge(
    ctx,
    scroll * 0.07,
    372,
    68,
    isOrchard ? '#7B4657' : isCorn ? '#B8725A' : '#B5896A',
    isOrchard ? '#99534E' : isCorn ? '#D89668' : '#D9AE7D'
  );

  // 4. Rolling warm autumn hills dissolving into golden haze
  drawMountainRidge(
    ctx,
    scroll * 0.15,
    438,
    44,
    isOrchard ? '#6B4232' : isCorn ? '#A6632E' : '#858546',
    isOrchard ? '#523026' : isCorn ? '#7C4823' : '#646A34'
  );

  // Horizon golden valley mist ribbon
  const mist = ctx.createLinearGradient(0, 400, 0, 520);
  mist.addColorStop(0, 'rgba(255, 235, 180, 0)');
  mist.addColorStop(0.55, isOrchard ? 'rgba(240, 155, 92, 0.22)' : 'rgba(255, 234, 175, 0.26)');
  mist.addColorStop(1, 'rgba(255, 234, 175, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 400, CANVAS_WIDTH, 120);

  // 5. Midground pasture & biome architecture (NO harsh black strokes!)
  drawMountainRidge(
    ctx,
    scroll * 0.26,
    494,
    26,
    isOrchard ? '#594226' : isCorn ? '#966A29' : '#6A7B35',
    isOrchard ? '#3E2B19' : isCorn ? '#694A1E' : '#4C5A26'
  );

  if (isCorn) drawCornfieldMidground(ctx, scroll * 0.36, t);
  else if (isOrchard) drawOrchardMidground(ctx, scroll * 0.36, t);
  else drawFarmyardMidground(ctx, scroll * 0.34, t, tex);

  // 6. Weathered split-rail timber fence with subtle ground shadow
  drawPainterlyFence(ctx, scroll * 0.66, tex);

  // 7. Rich textured autumn dirt road & layered foreground grass tufts
  drawPainterlyRoad(ctx, scroll, biome);

  // Drifting golden sun-motes in the air
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255, 244, 196, 0.45)';
  for (let i = 0; i < 16; i++) {
    const mx = ((i * 97 - scroll * 0.45 + Math.sin(t + i) * 28) % (CANVAS_WIDTH + 40) + CANVAS_WIDTH + 40) % (CANVAS_WIDTH + 40) - 20;
    const my = 150 + ((i * 53) % 360) + Math.cos(t * 1.4 + i) * 14;
    ctx.beginPath();
    ctx.arc(mx, my, 1.8 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPainterlyClouds(ctx, offset, isDusk) {
  const span = 520;
  for (let i = -1; i < 4; i++) {
    const cx = ((i * span - (offset % span)) + span * 4) % (span * 4) - 200;
    const cy = 96 + (i % 2) * 46;
    ctx.save();
    // Soft warm underside shadow
    ctx.fillStyle = isDusk ? 'rgba(148, 72, 74, 0.42)' : 'rgba(224, 152, 92, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx + 42, cy + 16, 76, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit cream puff tops
    ctx.fillStyle = isDusk ? 'rgba(255, 212, 168, 0.56)' : 'rgba(255, 248, 224, 0.68)';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 28, 0, Math.PI * 2);
    ctx.arc(cx + 34, cy - 10, 38, 0, Math.PI * 2);
    ctx.arc(cx + 76, cy - 2, 30, 0, Math.PI * 2);
    ctx.arc(cx + 104, cy + 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMountainRidge(ctx, offset, baseY, amp, topColor, bottomColor) {
  const g = ctx.createLinearGradient(0, baseY - amp, 0, GROUND_Y);
  g.addColorStop(0, topColor);
  g.addColorStop(1, bottomColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= CANVAS_WIDTH + 32; x += 32) {
    const wx = x + offset;
    const h = Math.sin(wx * 0.0032) * amp + Math.cos(wx * 0.0074) * (amp * 0.44) + Math.sin(wx * 0.015) * (amp * 0.14);
    ctx.lineTo(x, baseY + h);
  }
  ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws an organic painterly autumn maple/oak tree with gnarled trunk and dappled sunlit leaf clusters.
 */
function drawPainterlyTree(ctx, x, groundY, scale, darkCol, midCol, litCol) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Soft ground shadow ellipse
  ctx.fillStyle = 'rgba(42, 20, 10, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 42, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted trunk + forked limbs (warm highlight on right sunlit side)
  ctx.fillStyle = '#4B2A18';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-8, -42, -9, -82);
  ctx.lineTo(-26, -104);
  ctx.lineTo(-18, -108);
  ctx.lineTo(-2, -88);
  ctx.lineTo(14, -110);
  ctx.lineTo(22, -105);
  ctx.lineTo(8, -80);
  ctx.quadraticCurveTo(9, -40, 16, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#734224';
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(4, -40, 4, -82);
  ctx.lineTo(14, -104);
  ctx.lineTo(18, -102);
  ctx.lineTo(8, -80);
  ctx.quadraticCurveTo(9, -40, 13, 0);
  ctx.closePath();
  ctx.fill();

  // Layered brush-dappled canopy: deep shadow base -> rich mid maple -> sunlit golden rim puffs
  const backPuffs = [
    [-34, -88, 28], [32, -86, 26], [-18, -114, 30], [18, -116, 32], [0, -126, 34], [-4, -92, 28],
  ];
  ctx.fillStyle = darkCol;
  for (const [px, py, r] of backPuffs) {
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const midPuffs = [
    [-26, -94, 24], [24, -92, 24], [-10, -118, 26], [14, -118, 26], [0, -102, 24],
  ];
  ctx.fillStyle = midCol;
  for (const [px, py, r] of midPuffs) {
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const litPuffs = [
    [14, -124, 18], [26, -104, 16], [-4, -130, 17], [8, -108, 14],
  ];
  ctx.fillStyle = litCol;
  for (const [px, py, r] of litPuffs) {
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFarmyardMidground(ctx, offset, time, tex) {
  const span = 980;
  const startIdx = Math.floor(offset / span) - 1;
  for (let idx = startIdx; idx <= startIdx + 3; idx++) {
    const bx = idx * span - offset;
    drawPainterlyTree(ctx, bx + 115, 514, 1.12, '#7D221B', '#C23D24', '#F4A63B');
    drawPainterlyBarn(ctx, bx + 310, 520, time, tex);
    drawPainterlyTree(ctx, bx + 570, 516, 0.96, '#8F4218', '#DA7822', '#FAD262');
    drawCottage(ctx, bx + 715, 518, time, false);
    drawPainterlyTree(ctx, bx + 865, 512, 1.2, '#6E1E19', '#B33522', '#EF8C34');
  }
}

function drawCornfieldMidground(ctx, offset, time) {
  const span = 780;
  const startIdx = Math.floor(offset / span) - 1;
  for (let idx = startIdx; idx <= startIdx + 3; idx++) {
    const bx = idx * span - offset;
    drawPainterlyTree(ctx, bx + 110, 512, 1.15, '#78221A', '#C84423', '#F5A53A');
    drawWindmill(ctx, bx + 315, 518, time);
    drawPainterlyTree(ctx, bx + 520, 514, 1.05, '#924819', '#DF8022', '#FBE072');
    drawScarecrowSil(ctx, bx + 650, 524, time);
  }
  // Swaying golden cornfield horizon wall behind fence!
  const stalkStep = 26;
  const startStalk = -(offset * 1.45 % stalkStep);
  for (let x = startStalk; x < CANVAS_WIDTH + stalkStep; x += stalkStep) {
    const sway = Math.sin(time * 2.4 + x * 0.04) * 6;
    const h = 76 + ((Math.abs(Math.floor(x)) * 17) % 28);
    ctx.strokeStyle = x % 52 < 26 ? '#C98A28' : '#E2A93B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 12);
    ctx.quadraticCurveTo(x + sway * 0.5, GROUND_Y - h * 0.5, x + sway, GROUND_Y - h);
    ctx.stroke();
    ctx.fillStyle = '#F7DA78';
    ctx.beginPath();
    ctx.ellipse(x + sway, GROUND_Y - h - 5, 3.5, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrchardMidground(ctx, offset, time) {
  const span = 820;
  const startIdx = Math.floor(offset / span) - 1;
  for (let idx = startIdx; idx <= startIdx + 3; idx++) {
    const bx = idx * span - offset;
    drawPainterlyTree(ctx, bx + 110, 514, 1.24, '#5E1A1E', '#A42E26', '#EC7D32');
    drawCoveredBridge(ctx, bx + 350, 524, time);
    drawPainterlyTree(ctx, bx + 620, 512, 1.18, '#7A3519', '#CC6224', '#F6B442');
    drawHangingOrchardLantern(ctx, bx + 490, 415, time);
  }
}

function drawPainterlyBarn(ctx, x, groundY, time, tex) {
  ctx.save();
  ctx.translate(x, groundY);

  // Shaded cylindrical stone/wood silo
  const siloG = ctx.createLinearGradient(116, 0, 166, 0);
  siloG.addColorStop(0, '#B89E7E');
  siloG.addColorStop(0.55, '#EFE0C4');
  siloG.addColorStop(1, '#FFF3D8');
  ctx.fillStyle = siloG;
  ctx.fillRect(118, -152, 48, 152);
  ctx.fillStyle = '#73291E';
  ctx.beginPath();
  ctx.arc(142, -152, 24, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Gambrel barn silhouette with warm sunlit gradient & vertical plank texture
  const wallG = ctx.createLinearGradient(-84, -165, 128, 0);
  wallG.addColorStop(0, '#85221A');
  wallG.addColorStop(0.65, '#B23326');
  wallG.addColorStop(1, '#C9442E');
  ctx.fillStyle = wallG;
  ctx.beginPath();
  ctx.moveTo(-84, 0);
  ctx.lineTo(-84, -96);
  ctx.lineTo(-60, -146);
  ctx.lineTo(22, -172);
  ctx.lineTo(104, -146);
  ctx.lineTo(128, -96);
  ctx.lineTo(128, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle weathered wood plank overlay
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = tex.woodPattern;
  ctx.fillRect(-84, -172, 220, 172);
  ctx.restore();

  // Roof eaves shadow & sunlit cream fascia trim
  ctx.strokeStyle = '#531510';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-90, -93);
  ctx.lineTo(-60, -146);
  ctx.lineTo(22, -172);
  ctx.lineTo(104, -146);
  ctx.lineTo(134, -93);
  ctx.stroke();

  ctx.strokeStyle = '#F7E7C8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-90, -96);
  ctx.lineTo(-60, -149);
  ctx.lineTo(22, -175);
  ctx.lineTo(104, -149);
  ctx.lineTo(134, -96);
  ctx.stroke();

  // Recessed double barn doors with X-bracing
  ctx.fillStyle = '#6A1B14';
  ctx.fillRect(-20, -72, 86, 72);
  ctx.strokeStyle = '#F5E4C3';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(-20, -72, 86, 72);
  ctx.beginPath();
  ctx.moveTo(23, -72);
  ctx.lineTo(23, 0);
  ctx.moveTo(-20, -72);
  ctx.lineTo(23, 0);
  ctx.moveTo(23, -72);
  ctx.lineTo(-20, 0);
  ctx.moveTo(23, -72);
  ctx.lineTo(66, 0);
  ctx.moveTo(66, -72);
  ctx.lineTo(23, 0);
  ctx.stroke();

  // Warm glowing hayloft + hanging barn lantern bloom!
  ctx.fillStyle = '#FFE392';
  ctx.fillRect(6, -132, 34, 30);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lanternPulse = 0.55 + Math.sin(time * 6) * 0.1;
  const lg = ctx.createRadialGradient(23, -84, 3, 23, -84, 46);
  lg.addColorStop(0, `rgba(255, 224, 130, ${lanternPulse})`);
  lg.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(23, -84, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawCottage(ctx, x, groundY, time, isNight) {
  ctx.save();
  ctx.translate(x, groundY);
  // Brick chimney + curling chimney smoke
  ctx.fillStyle = isNight ? '#5C2C26' : '#963D2A';
  ctx.fillRect(42, -124, 18, 52);
  ctx.fillStyle = isNight ? 'rgba(210, 215, 240, 0.25)' : 'rgba(255, 244, 218, 0.45)';
  for (let s = 0; s < 3; s++) {
    const sy = -132 - ((time * 22 + s * 22) % 62);
    ctx.beginPath();
    ctx.arc(52 + Math.sin(time * 2 + s) * 8, sy, 8 + s * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = isNight ? '#44354F' : '#ECD6B2';
  ctx.fillRect(-44, -76, 116, 76);
  ctx.fillStyle = isNight ? '#2B1F38' : '#6D3A24';
  ctx.beginPath();
  ctx.moveTo(-56, -74);
  ctx.lineTo(14, -118);
  ctx.lineTo(84, -74);
  ctx.closePath();
  ctx.fill();

  // Warm hearthlit cottage windows
  ctx.fillStyle = '#FFB648';
  ctx.fillRect(-24, -56, 28, 28);
  ctx.fillRect(24, -56, 28, 28);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const wg = ctx.createRadialGradient(14, -42, 8, 14, -42, 68);
  wg.addColorStop(0, 'rgba(255, 196, 86, 0.42)');
  wg.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(14, -42, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawWindmill(ctx, x, groundY, time) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#5F3822';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-9, -155);
  ctx.lineTo(9, -155);
  ctx.lineTo(24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.translate(0, -152);
  ctx.rotate(time * 1.1);
  ctx.fillStyle = '#E6C282';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI * 0.5);
    ctx.fillRect(-4, 0, 8, 62);
    ctx.fillStyle = 'rgba(244, 214, 152, 0.65)';
    ctx.fillRect(4, 12, 16, 44);
    ctx.fillStyle = '#E6C282';
  }
  ctx.restore();
}

function drawScarecrowSil(ctx, x, groundY, time) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.rotate(Math.sin(time * 2.2) * 0.04);
  ctx.fillStyle = '#5B331C';
  ctx.fillRect(-4, -98, 8, 98);
  ctx.fillRect(-40, -72, 80, 8);
  ctx.fillStyle = '#A83224';
  ctx.fillRect(-18, -78, 36, 40);
  ctx.fillStyle = '#E87320';
  ctx.beginPath();
  ctx.arc(0, -96, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#432515';
  ctx.beginPath();
  ctx.moveTo(-22, -106);
  ctx.lineTo(22, -106);
  ctx.lineTo(4, -134);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCoveredBridge(ctx, x, groundY, time) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#7C2B22';
  ctx.fillRect(-95, -94, 190, 94);
  ctx.fillStyle = '#47251A';
  ctx.beginPath();
  ctx.moveTo(-110, -90);
  ctx.lineTo(0, -132);
  ctx.lineTo(110, -90);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFB752';
  for (let i = -54; i <= 54; i += 54) {
    ctx.fillRect(i - 12, -62, 24, 24);
  }
  drawHangingOrchardLantern(ctx, 0, -82, time);
  ctx.restore();
}

function drawHangingOrchardLantern(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3A2319';
  ctx.fillRect(-6, -12, 12, 18);
  ctx.fillStyle = '#FFE38A';
  ctx.fillRect(-4, -8, 8, 11);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, -2, 2, 0, -2, 54 + Math.sin(time * 8) * 6);
  glow.addColorStop(0, 'rgba(255, 224, 125, 0.72)');
  glow.addColorStop(1, 'rgba(255, 140, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -2, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPainterlyFence(ctx, offset, tex) {
  const postGap = 158;
  const start = -(offset % postGap);
  ctx.save();
  // Soft ground shadow strip under fence
  ctx.fillStyle = 'rgba(38, 18, 8, 0.22)';
  ctx.fillRect(0, GROUND_Y - 12, CANVAS_WIDTH, 14);

  // Horizontal weathered rails
  ctx.fillStyle = tex.woodPattern;
  ctx.fillRect(0, GROUND_Y - 58, CANVAS_WIDTH, 10);
  ctx.fillRect(0, GROUND_Y - 30, CANVAS_WIDTH, 10);
  ctx.fillStyle = 'rgba(255, 232, 175, 0.24)';
  ctx.fillRect(0, GROUND_Y - 58, CANVAS_WIDTH, 3);
  ctx.fillRect(0, GROUND_Y - 30, CANVAS_WIDTH, 3);

  for (let x = start; x < CANVAS_WIDTH + postGap; x += postGap) {
    ctx.fillStyle = '#6B3E20';
    ctx.fillRect(x, GROUND_Y - 78, 15, 78);
    ctx.fillStyle = '#9D6237';
    ctx.fillRect(x + 9, GROUND_Y - 78, 6, 78);
  }
  ctx.restore();
}

function drawPainterlyRoad(ctx, scroll, biome) {
  const isOrchard = biome === 'orchard';
  const isCorn = biome === 'cornfield';

  // Lush shaded autumn meadow verge
  const verge = ctx.createLinearGradient(0, GROUND_Y - 10, 0, GROUND_Y + 20);
  verge.addColorStop(0, isOrchard ? '#6B5A2C' : isCorn ? '#968736' : '#859843');
  verge.addColorStop(1, isOrchard ? '#493B1E' : isCorn ? '#675B24' : '#58692B');
  ctx.fillStyle = verge;
  ctx.fillRect(0, GROUND_Y - 8, CANVAS_WIDTH, 24);

  // Sun-warmed dirt track with wagon wheel ruts & textured depth
  const dirt = ctx.createLinearGradient(0, GROUND_Y + 12, 0, CANVAS_HEIGHT);
  dirt.addColorStop(0, isOrchard ? '#8D5834' : '#AF7745');
  dirt.addColorStop(0.45, isOrchard ? '#704224' : '#8D5A31');
  dirt.addColorStop(1, '#4A2B16');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y + 12, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

  // Subtle wagon wheel tracks running continuously down the lane
  ctx.fillStyle = 'rgba(54, 26, 12, 0.22)';
  ctx.fillRect(0, GROUND_Y + 34, CANVAS_WIDTH, 11);
  ctx.fillRect(0, GROUND_Y + 72, CANVAS_WIDTH, 13);

  // Crisp natural horizon grass blades & fallen crimson/gold leaves
  const step = 88;
  const start = -(scroll % step);
  for (let x = start; x < CANVAS_WIDTH + step; x += step) {
    ctx.fillStyle = isOrchard ? '#5B4D25' : '#657A2F';
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 4);
    ctx.lineTo(x + 5, GROUND_Y - 15);
    ctx.lineTo(x + 11, GROUND_Y + 4);
    ctx.lineTo(x + 17, GROUND_Y - 12);
    ctx.lineTo(x + 23, GROUND_Y + 4);
    ctx.lineTo(x + 28, GROUND_Y - 9);
    ctx.lineTo(x + 33, GROUND_Y + 4);
    ctx.fill();

    // Scattered warm fallen autumn leaves along track
    ctx.fillStyle = x % 176 < 88 ? '#D45724' : '#EFA634';
    ctx.beginPath();
    ctx.ellipse(x + 54, GROUND_Y + 54, 8, 3.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws Stage 4: Dramatic Firelit Farmhouse Hearth Kitchen Gauntlet!
 * Features brick chimney masonry, glowing twilight autumn windows, gleaming hanging
 * copper pots, perspective terracotta floor tiles, and rich additive firelight bloom!
 */
function drawKitchenBackdrop(ctx, world, tex) {
  const scroll = world.scrollOffset;
  const t = world.time;

  // 1. Warm atmospheric hearth-lit plaster walls
  const wall = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  wall.addColorStop(0, '#3C1D13');
  wall.addColorStop(0.32, '#6E3822');
  wall.addColorStop(0.75, '#A86138');
  wall.addColorStop(1, '#CC834B');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

  // Overhead heavy weathered oak timber rafters
  ctx.fillStyle = tex.woodPattern;
  ctx.fillRect(0, 68, CANVAS_WIDTH, 34);
  ctx.fillStyle = 'rgba(20, 8, 4, 0.45)';
  ctx.fillRect(0, 96, CANVAS_WIDTH, 10);

  // Repeating kitchen architectural bays
  const baySpan = 640;
  const startBay = Math.floor((scroll * 0.42) / baySpan) - 1;
  for (let b = startBay; b <= startBay + 3; b++) {
    const bx = b * baySpan - scroll * 0.42;

    // Vertical oak post
    ctx.fillStyle = '#4B2514';
    ctx.fillRect(bx, 100, 26, GROUND_Y - 100);
    ctx.fillStyle = 'rgba(255, 198, 128, 0.14)';
    ctx.fillRect(bx + 20, 100, 6, GROUND_Y - 100);

    // Arched Twilight Farmhouse Window looking out onto Thanksgiving Eve dusk!
    drawKitchenWindow(ctx, bx + 125, 160);

    // Brick chimney breast & warm recessed hearth fire
    drawBackgroundHearth(ctx, bx + 410, GROUND_Y - 140, t, tex);

    // Rustic oak spice shelf with ceramic gravy boat & copper kettle
    ctx.fillStyle = '#5B311B';
    ctx.fillRect(bx + 225, 246, 118, 13);
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k === 1 ? '#B83928' : '#F2E2C4';
      ctx.beginPath();
      ctx.arc(bx + 248 + k * 36, 232, 13, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Soft warm gingham kitchen wainscoting (keeps foreground characters razor sharp!)
  const tileW = 48;
  const startTile = -((scroll * 0.6) % (tileW * 2));
  for (let row = 0; row < 3; row++) {
    const y = GROUND_Y - 134 + row * 45;
    for (let x = startTile - tileW * 2; x < CANVAS_WIDTH + tileW * 2; x += tileW) {
      const idx = Math.round((x - startTile) / tileW) + row;
      ctx.fillStyle = idx % 2 === 0 ? '#DFC297' : '#BC6146';
      ctx.fillRect(x, y, tileW, 45);
    }
  }
  ctx.fillStyle = '#562D18';
  ctx.fillRect(0, GROUND_Y - 144, CANVAS_WIDTH, 13);

  // Gleaming hanging copper skillets & stockpots with metallic specular highlights
  drawHangingCopperRack(ctx, scroll * 0.55, t);

  // Perspective-lit terracotta quarry tile kitchen floor
  drawKitchenFloor(ctx, scroll, t);
}

function drawKitchenWindow(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createLinearGradient(0, 0, 0, 118);
  g.addColorStop(0, '#272E54');
  g.addColorStop(0.55, '#7E4652');
  g.addColorStop(1, '#EE9C52');
  ctx.fillStyle = g;
  ctx.fillRect(-52, 0, 104, 118);

  // Glowing crescent moon outside window
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.arc(24, 28, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#383457';
  ctx.beginPath();
  ctx.arc(29, 25, 9, 0, Math.PI * 2);
  ctx.fill();

  // Warm wooden mullions & gingham curtain valance
  ctx.strokeStyle = '#4B2614';
  ctx.lineWidth = 7;
  ctx.strokeRect(-52, 0, 104, 118);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 118);
  ctx.moveTo(-52, 58);
  ctx.lineTo(52, 58);
  ctx.stroke();

  ctx.fillStyle = '#A83224';
  ctx.fillRect(-58, -8, 116, 20);
  ctx.restore();
}

function drawBackgroundHearth(ctx, x, baseY, time, tex) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = tex.brickPattern;
  ctx.fillRect(-84, -340, 168, 340);
  ctx.fillStyle = 'rgba(36, 12, 6, 0.34)';
  ctx.fillRect(-84, -340, 168, 340);

  // Heavy oak hearth mantel
  ctx.fillStyle = '#492413';
  ctx.fillRect(-98, -148, 196, 20);

  // Dark arched firebox + lively hearth embers
  ctx.fillStyle = '#220E08';
  ctx.beginPath();
  ctx.arc(0, -64, 48, Math.PI, 0);
  ctx.lineTo(48, 0);
  ctx.lineTo(-48, 0);
  ctx.closePath();
  ctx.fill();

  const flick = Math.sin(time * 13) * 6;
  ctx.fillStyle = PALETTE.ovenGlowHot;
  ctx.beginPath();
  ctx.moveTo(-34, -2);
  ctx.quadraticCurveTo(-18, -70 + flick, -4, -34);
  ctx.quadraticCurveTo(10, -82 - flick, 26, -32);
  ctx.quadraticCurveTo(36, -60 + flick, 36, -2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ovenGlowCore;
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.quadraticCurveTo(0, -52 - flick, 18, -2);
  ctx.closePath();
  ctx.fill();

  // Warm additive hearth firelight bloom!
  ctx.globalCompositeOperation = 'lighter';
  const bloom = ctx.createRadialGradient(0, -40, 10, 0, -40, 150);
  bloom.addColorStop(0, 'rgba(255, 168, 52, 0.38)');
  bloom.addColorStop(1, 'rgba(255, 92, 20, 0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(0, -40, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHangingCopperRack(ctx, offset, time) {
  const span = 340;
  const start = -(offset % span);
  ctx.save();
  ctx.fillStyle = '#2A201D';
  ctx.fillRect(0, 118, CANVAS_WIDTH, 7);

  for (let x = start; x < CANVAS_WIDTH + span; x += span) {
    const sway = Math.sin(time * 2.2 + x * 0.01) * 0.05;
    // Copper skillet with metallic sheen
    ctx.save();
    ctx.translate(x + 70, 124);
    ctx.rotate(sway);
    ctx.fillStyle = '#6A3A21';
    ctx.fillRect(-3.5, 0, 7, 34);
    const sg = ctx.createRadialGradient(-7, 48, 3, 0, 56, 26);
    sg.addColorStop(0, '#FBD19E');
    sg.addColorStop(0.45, '#CF713D');
    sg.addColorStop(1, '#753318');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 56, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Copper stockpot
    ctx.save();
    ctx.translate(x + 205, 124);
    ctx.rotate(-sway * 0.8);
    ctx.strokeStyle = '#38251C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 22);
    ctx.stroke();
    const pg = ctx.createLinearGradient(-20, 0, 20, 0);
    pg.addColorStop(0, '#783619');
    pg.addColorStop(0.38, '#F6C288');
    pg.addColorStop(1, '#8A401E');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.roundRect(-20, 22, 40, 38, 4);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawKitchenFloor(ctx, scroll, time) {
  const tileW = 88;
  const start = -(scroll % (tileW * 2));
  for (let row = 0; row < 3; row++) {
    const y = GROUND_Y + row * 44;
    for (let x = start - tileW * 2; x < CANVAS_WIDTH + tileW * 2; x += tileW) {
      const idx = Math.round((x - start) / tileW) + row;
      ctx.fillStyle = idx % 2 === 0 ? '#C98A57' : '#9E6137';
      ctx.fillRect(x, y, tileW, 44);
      ctx.strokeStyle = 'rgba(46, 20, 10, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, tileW, 44);
    }
  }
  // Warm flickering specular hearth reflection across floor tiles
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ref = ctx.createRadialGradient(940, GROUND_Y + 18, 20, 940, GROUND_Y + 30, 440);
  ref.addColorStop(0, `rgba(255, 178, 66, ${0.26 + Math.sin(time * 10) * 0.05})`);
  ref.addColorStop(1, 'rgba(255, 110, 30, 0)');
  ctx.fillStyle = ref;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
  ctx.restore();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
  ctx.stroke();
}

/**
 * Magical Thanksgiving Eve Twilight Sanctuary Meadow for the ESCAPED Victory Screen!
 */
function drawTwilightSanctuary(ctx, world, tex) {
  const t = world.time;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.twilightTop);
  sky.addColorStop(0.45, PALETTE.twilightMid);
  sky.addColorStop(0.82, '#B65F43');
  sky.addColorStop(1, '#F6BE6A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

  // Twinkling evening stars & glowing golden harvest crescent moon
  ctx.fillStyle = '#FFF6D4';
  for (let i = 0; i < 28; i++) {
    const sx = (i * 173 + 41) % CANVAS_WIDTH;
    const sy = 26 + ((i * 79) % 210);
    const r = 1.2 + (i % 3) * 0.7;
    ctx.globalAlpha = 0.45 + Math.sin(t * 2.5 + i) * 0.35;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Radiant golden crescent harvest moon (true geometric crescent — transparent sky inside curve!)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const mg = ctx.createRadialGradient(1042, 130, 14, 1042, 130, 145);
  mg.addColorStop(0, 'rgba(255, 242, 185, 0.62)');
  mg.addColorStop(0.5, 'rgba(255, 210, 125, 0.18)');
  mg.addColorStop(1, 'rgba(255, 195, 105, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(1042, 130, 145, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(1042, 130);
  ctx.rotate(-0.32);
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0.48, Math.PI * 2 - 0.48, false);
  ctx.quadraticCurveTo(-8, 0, Math.cos(-0.48) * 32, Math.sin(-0.48) * 32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawMountainRidge(ctx, 210, 410, 52, '#3D314F', '#5A3A4B');
  drawMountainRidge(ctx, 460, 476, 30, '#3D4433', '#2B3224');

  drawPainterlyTree(ctx, 96, 514, 1.15, '#4A1D24', '#8B332A', '#E68A3E');
  drawCottage(ctx, 1135, 516, t, true);
  drawPainterlyTree(ctx, 985, 512, 1.1, '#4C2122', '#953A2B', '#E99442');

  drawPainterlyFence(ctx, 140, tex);
  drawPainterlyRoad(ctx, 140, 'orchard');
}

export function drawFreedomGate(ctx, x, time, isTwilight = false) {
  ctx.save();
  ctx.translate(x, GROUND_Y);

  // Radiant golden sanctuary aura
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, -140, 20, 0, -140, 225);
  glow.addColorStop(0, isTwilight ? 'rgba(255, 226, 130, 0.72)' : 'rgba(255, 245, 175, 0.8)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-230, -370, 460, 370);
  ctx.restore();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;

  // Carved oak sanctuary gate posts
  ctx.fillStyle = '#6B3B1E';
  ctx.fillRect(-74, -252, 26, 252);
  ctx.fillRect(48, -252, 26, 252);
  ctx.strokeRect(-74, -252, 26, 252);
  ctx.strokeRect(48, -252, 26, 252);

  // Warm lanterns mounted on posts
  drawHangingOrchardLantern(ctx, -61, -254, time);
  drawHangingOrchardLantern(ctx, 61, -254, time);

  // Arched wooden sanctuary sign
  ctx.fillStyle = PALETTE.parchment;
  ctx.beginPath();
  ctx.roundRect(-110, -304, 220, 62, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.safeGreen;
  ctx.font = '900 21px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM GATE', 0, -276);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '800 12px "Trebuchet MS", sans-serif';
  ctx.fillText('WILD TURKEY SANCTUARY', 0, -254);

  const wave = Math.sin(time * 7) * 5;
  const cols = [PALETTE.harvestGold, PALETTE.barnRed, PALETTE.safeGreen, PALETTE.ciderAmber];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.moveTo(-48 + i * 24, -240);
    ctx.lineTo(-36 + i * 24, -216 + (i % 2 ? wave : -wave));
    ctx.lineTo(-24 + i * 24, -240);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
