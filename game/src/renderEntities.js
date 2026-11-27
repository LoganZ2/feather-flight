/**
 * Cel-shaded, rim-lit storybook character & hazard renderer:
 * Barnaby 2.0 (9-feather iridescent plumage + fluttering checkered escape napkin),
 * Farmer Jed 2.0 (sculpted cartoon anatomy + chef toque in Kitchen) + Barn Dog Biscuit,
 * textured 450°F Brick Roasting Oven with additive firelight bloom, gleaming carving knives,
 * wind updrafts, overhead slide beams, smashable crates, and atmospheric particles.
 */

import { CANVAS_WIDTH, GROUND_Y, PALETTE } from './config.js';
import { getTextures } from './textures.js';

export function renderEntities(ctx, world) {
  const { hazards, farmer, turkey, particles, time } = world;
  const tex = getTextures(ctx);

  // 1. Wind updrafts & background roasting ovens
  for (const updraft of hazards.updrafts) drawUpdraft(ctx, updraft, time);
  for (const oven of hazards.ovens) drawRoastingOven(ctx, oven, time, tex);
  for (const slick of hazards.slicks) if (!slick.harmful) drawSlick(ctx, slick, time);

  // 2. Farmer Jed's dynamic sightline cone
  drawFarmerSightCone(ctx, farmer, time);

  // 3. Collectibles
  for (const pickup of hazards.pickups) if (!pickup.collected) drawPickup(ctx, pickup, time);

  // 4. Cover props & Barnaby (depth-sorted cleanly when hiding)
  if (turkey.hiddenInCover) {
    drawTurkey(ctx, turkey, time, 1.18);
    for (const cover of hazards.covers) drawCoverProp(ctx, cover, cover === turkey.coverProp, false, tex);
    drawHiddenBadge(ctx, turkey, time);
  } else {
    for (const cover of hazards.covers) {
      const hint =
        cover.x > turkey.x - 20 && cover.x < turkey.x + 280
          ? cover.smashable
            ? 'DASH SMASH!'
            : world.stage?.key === 'farmyard'
              ? 'HIDE [S]'
              : ''
          : '';
      drawCoverProp(ctx, cover, false, hint, tex);
    }
    drawTurkey(ctx, turkey, time, 1.18);
  }

  // 5. Overhead slide beams & rolling obstacles
  for (const ov of hazards.overheads) drawOverhead(ctx, ov, time);
  for (const slick of hazards.slicks) if (slick.harmful) drawRollingObstacle(ctx, slick);

  // 6. Barn Dog Biscuit (outdoor stages) + Farmer Jed 2.0
  if (farmer.hasHound) drawBarnDog(ctx, farmer.houndX, GROUND_Y, farmer.houndPhase, farmer.state === 'STARTLED', 1.05);
  drawFarmerJed(ctx, farmer, time, 1.14);

  // 7. Oven heat blasts & gleaming carving knives
  for (const blast of hazards.blasts) drawOvenBlast(ctx, blast, time);
  for (const knife of hazards.knives) drawCarvingKnife(ctx, knife, time);

  // 8. Shockwave rings, particles & comic callouts
  renderParticlesAndCallouts(ctx, particles);
}

/**
 * Barnaby 2.0: Expressive cel-shaded heritage turkey with 9-feather layered iridescent tail fan,
 * fluttering checkered Thanksgiving escape napkin, spread flutter-glide wings, and panicked eyes!
 */
export function drawTurkey(ctx, turkey, time, scale = 1.18, overrideX = null, overrideY = null) {
  const x = overrideX !== null ? overrideX : turkey.x;
  const y = overrideY !== null ? overrideY : turkey.y;

  if (overrideY === null) {
    const h = Math.max(0, GROUND_Y - y);
    const s = Math.max(0.32, 1 - h / 340);
    ctx.save();
    ctx.fillStyle = 'rgba(38, 18, 8, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 4, 38 * scale * s, 9.5 * scale * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (turkey.invulnTimer > 0 && !turkey.isDashing && Math.floor(time * 18) % 2 === 0 && overrideX === null) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const duck = turkey.ducking;
  const dashing = turkey.isDashing;
  const gliding = turkey.gliding;
  const airborne = !turkey.grounded;
  const bob = turkey.grounded && !duck ? Math.abs(Math.sin(turkey.runPhase)) * 5 : 0;
  const lean = dashing ? 0.28 : duck ? 0.2 : gliding ? -0.14 : airborne ? -0.08 : 0.1;

  // Dramatic golden wind-stream arcs during Feather-Burst Dash or Flutter-Glide
  if (dashing || gliding) {
    ctx.save();
    ctx.strokeStyle = dashing ? PALETTE.harvestGold : 'rgba(255, 245, 210, 0.8)';
    ctx.lineWidth = dashing ? 4.2 : 2.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.85 - i * 0.22;
      ctx.beginPath();
      ctx.moveTo(-46 - i * 24, -48 + i * 16);
      ctx.lineTo(-92 - i * 28, -48 + i * 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Animated articulated orange turkey legs
  const legA = Math.sin(turkey.runPhase) * (airborne ? 0.42 : 0.78);
  const legLen = duck ? 11 : 21;
  for (const [ox, ang] of [[-7, legA], [8, -legA]]) {
    ctx.save();
    ctx.translate(ox, -legLen);
    ctx.rotate(ang);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, legLen);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.beakGold;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = PALETTE.beakGold;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(5, legLen, 9.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(0, (duck ? -22 : -36) - bob);
  ctx.rotate(lean);
  if (duck) ctx.scale(1.16, 0.7);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;

  // 1. Lush 9-feather layered iridescent autumn tail fan!
  const spread = dashing || gliding ? 1.24 : airborne ? 1.12 : 1.0;
  const featherCount = 9;
  for (let i = 0; i < featherCount; i++) {
    const frac = i / (featherCount - 1);
    const angle = (-2.44 + frac * 1.62) * spread - 0.14;
    const len = 46 + Math.sin(frac * Math.PI) * 12;
    ctx.save();
    ctx.translate(-17, -2);
    ctx.rotate(angle);

    // Rich shaded mahogany-copper plume
    ctx.fillStyle = i % 2 === 0 ? PALETTE.plumageDeep : PALETTE.plumageMid;
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.54, 9.2, len * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iridescent copper-amber band
    ctx.fillStyle = i % 3 === 0 ? '#D46224' : PALETTE.plumageGold;
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.82, 7.0, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine cream scalloped edge & central quill shaft
    ctx.fillStyle = PALETTE.plumageCream;
    ctx.beginPath();
    ctx.arc(0, -len * 0.96, 5.4, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 18, 8, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -len * 0.9);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Cel-shaded heritage turkey torso with warm sunlit rim-light
  const bodyGrad = ctx.createRadialGradient(8, -10, 4, 2, 4, 34);
  bodyGrad.addColorStop(0, turkey.hitFlash > 0 ? '#FFF0C8' : '#C86D30');
  bodyGrad.addColorStop(0.55, turkey.hitFlash > 0 ? '#FFE2A8' : PALETTE.plumageMid);
  bodyGrad.addColorStop(1, PALETTE.plumageDeep);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(2, 4, 29, 23, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Scalloped warm breast plumage highlights
  ctx.fillStyle = 'rgba(250, 232, 192, 0.42)';
  ctx.beginPath();
  ctx.arc(16, 4, 8, -0.8, 1.4);
  ctx.arc(11, 12, 8, -0.8, 1.4);
  ctx.fill();

  // Fluttering red-and-cream checkered Thanksgiving Escape Napkin tied around Barnaby's neck!!
  const wave = Math.sin(turkey.scarfWave || time * 12) * 5;
  ctx.save();
  ctx.fillStyle = PALETTE.barnRed;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(14, -14);
  ctx.quadraticCurveTo(-4, -18 + wave * 0.5, -24, -10 + wave);
  ctx.lineTo(-18, 1 + wave * 0.7);
  ctx.quadraticCurveTo(0, -4, 16, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Checkered white napkin squares
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(-14, -11 + wave * 0.65, 6, 5);
  ctx.fillRect(-3, -12 + wave * 0.35, 6, 5);
  ctx.restore();

  // 3. Articulated flapping wing with spread primary feathers during Glide/Dash
  const flap = Math.sin(turkey.wingPhase) * (gliding || dashing ? 1.05 : airborne ? 0.85 : 0.24);
  ctx.save();
  ctx.translate(1, -1);
  ctx.rotate(-0.35 + flap);
  ctx.fillStyle = PALETTE.plumageDeep;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(-4, 4, gliding || dashing ? 23 : 19, 11.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.plumageCream;
  ctx.beginPath();
  ctx.ellipse(-14, 6, 6.5, 3.2, -0.2, 0, Math.PI * 2);
  ctx.ellipse(-4, 8, 6.5, 3.2, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Sculpted neck, head, bouncing crimson snood & wattle, expressive eyes!
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.fillStyle = '#9D4F25';
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.quadraticCurveTo(29, -18, 27, -33);
  ctx.quadraticCurveTo(16, -35, 10, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const headG = ctx.createRadialGradient(22, -39, 2, 24, -35, 15);
  headG.addColorStop(0, '#D47B44');
  headG.addColorStop(1, '#8D431E');
  ctx.fillStyle = headG;
  ctx.beginPath();
  ctx.arc(24, -35, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const wattleSway = Math.sin(time * 15) * 2.8;
  ctx.fillStyle = PALETTE.wattleRed;
  ctx.beginPath();
  ctx.moveTo(28, -24);
  ctx.quadraticCurveTo(37 + wattleSway, -12, 27 + wattleSway, -7);
  ctx.quadraticCurveTo(20, -15, 24, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const openMouth = turkey.gobbleTimer > 0 || dashing;
  ctx.fillStyle = PALETTE.beakGold;
  ctx.beginPath();
  ctx.moveTo(35, -38);
  ctx.lineTo(52, -33.5);
  ctx.lineTo(35, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (openMouth) {
    ctx.beginPath();
    ctx.moveTo(35, -30);
    ctx.lineTo(47, -23.5);
    ctx.lineTo(33, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Crimson snood draping over beak
  ctx.fillStyle = PALETTE.wattleRed;
  ctx.beginPath();
  ctx.moveTo(33, -44);
  ctx.quadraticCurveTo(43, -42 + wattleSway * 0.4, 40, -31);
  ctx.quadraticCurveTo(33, -34, 31, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wide expressive storybook eye + panicked sweat drop when Farmer Jed closes in
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(26, -38, 6.5, 7.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const pupilX = turkey.lookBack > 0.52 ? 23.2 : 28.4;
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(pupilX, -38, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(pupilX + 1.2, -39.8, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (dashing) {
    ctx.moveTo(19, -46);
    ctx.lineTo(32, -43);
  } else {
    ctx.moveTo(19, -44);
    ctx.lineTo(32, -47);
  }
  ctx.stroke();

  if (turkey.lookBack > 0.6 && !dashing) {
    ctx.fillStyle = '#8FE4FF';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(12, -52);
    ctx.quadraticCurveTo(16, -44, 12, -42);
    ctx.quadraticCurveTo(8, -44, 12, -52);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws Barn Dog "Biscuit" — Farmer Jed's eager spotted farm hound bounding after Barnaby!
 */
export function drawBarnDog(ctx, x, y, phase, startled = false, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bound = Math.abs(Math.sin(phase)) * 10;
  ctx.fillStyle = 'rgba(38, 18, 8, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -18 - bound);
  ctx.rotate(startled ? -0.22 : Math.sin(phase) * 0.14);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;

  // Running legs
  const leg = Math.sin(phase) * 0.7;
  for (const [lx, a] of [[-16, leg], [-8, -leg], [12, -leg], [18, leg]]) {
    ctx.save();
    ctx.translate(lx, 6);
    ctx.rotate(a);
    ctx.fillStyle = '#C68542';
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Wagging tail
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.quadraticCurveTo(-34, -14 + Math.sin(phase * 2) * 5, -30, -22);
  ctx.stroke();
  ctx.strokeStyle = '#C68542';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Body + chocolate farm hound spots
  ctx.fillStyle = '#DDA058';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -2, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6D3C1D';
  ctx.beginPath();
  ctx.ellipse(-6, -6, 9, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Red barn collar
  ctx.fillStyle = PALETTE.barnRed;
  ctx.fillRect(14, -10, 6, 15);
  ctx.strokeRect(14, -10, 6, 15);

  // Expressive snout & floppy ear
  ctx.fillStyle = '#DDA058';
  ctx.beginPath();
  ctx.ellipse(25, -10, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6D3C1D';
  ctx.beginPath();
  ctx.ellipse(16, -8, 6, 11, 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(37, -11, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(27, -14, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(28, -14, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHiddenBadge(ctx, turkey, time) {
  const pulse = 1 + Math.sin(time * 9) * 0.06;
  ctx.save();
  ctx.translate(turkey.x, turkey.y - 96);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.stealthTeal;
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-54, -18, 108, 30, 15);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HIDDEN!', 0, 2);
  ctx.restore();
}

function drawFarmerSightCone(ctx, farmer, time) {
  if (farmer.state === 'STUNNED' || farmer.state === 'STARTLED') return;
  const originX = farmer.x + 28;
  const originY = farmer.y - 96;
  const range = farmer.sightRange;
  const spread = farmer.state === 'SEARCH' ? 0.28 : 0.2;
  const isChasing = farmer.state === 'CHASE' || farmer.state === 'LUNGE';

  ctx.save();
  const grad = ctx.createRadialGradient(originX, originY, 16, originX, originY, range);
  if (isChasing) {
    const pulse = 0.24 + Math.sin(time * 12) * 0.05;
    grad.addColorStop(0, `rgba(232, 62, 34, ${pulse + 0.1})`);
    grad.addColorStop(0.65, `rgba(245, 130, 38, ${pulse * 0.45})`);
    grad.addColorStop(1, 'rgba(245, 130, 38, 0)');
  } else {
    grad.addColorStop(0, 'rgba(255, 224, 128, 0.3)');
    grad.addColorStop(1, 'rgba(255, 210, 95, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.arc(originX, originY, range, farmer.sightAngle - spread, farmer.sightAngle + spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Farmer Jed 2.0: Sculpted cartoon anatomy, shaded denim overalls, plaid flannel,
 * woven straw hat (or tall Chef's Toque & splattered apron in Stage 4 Kitchen!),
 * comic speech shout bubble, and dramatic turkey net / giant carving fork!
 */
export function drawFarmerJed(ctx, farmer, time, scale = 1.14, overrideX = null, overrideY = null) {
  const x = overrideX !== null ? overrideX : farmer.x;
  const y = overrideY !== null ? overrideY : farmer.y;

  ctx.save();
  ctx.fillStyle = 'rgba(38, 18, 8, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 42 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const lunging = farmer.lungeActive > 0;
  const winding = farmer.lungeWindup > 0;
  const stunned = farmer.state === 'STUNNED' || farmer.state === 'STARTLED';
  const searching = farmer.state === 'SEARCH' || farmer.state === 'PATROL';
  const stride = Math.sin(farmer.stridePhase);
  const bob = Math.abs(stride) * 5.5;
  const tilt = stunned ? -0.2 : lunging ? 0.32 : winding ? -0.1 : searching ? 0.02 : 0.16;

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;

  // Dynamic bent legs & chunky muddy farm boots
  for (const [legSign, col] of [[-1, PALETTE.denimDark], [1, PALETTE.denim]]) {
    ctx.save();
    ctx.translate(legSign * 8, -38);
    ctx.rotate(stride * 0.68 * legSign);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(-9, 0, 18, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4B2816';
    ctx.beginPath();
    ctx.roundRect(-10, 22, 28, 15, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#754426';
    ctx.fillRect(-6, 25, 16, 4);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(0, -35 - bob);
  ctx.rotate(tilt);

  // Sculpted pear-shaped farm torso in red-plaid flannel
  ctx.fillStyle = PALETTE.flannelRed;
  ctx.beginPath();
  ctx.ellipse(0, -28, 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 18, 10, 0.35)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-22, -38);
  ctx.lineTo(22, -38);
  ctx.moveTo(-23, -22);
  ctx.lineTo(23, -22);
  ctx.moveTo(-6, -55);
  ctx.lineTo(-6, -2);
  ctx.moveTo(10, -55);
  ctx.lineTo(10, -2);
  ctx.stroke();

  // Shaded indigo overalls + brass buttons
  const ovG = ctx.createLinearGradient(-24, -30, 24, 6);
  ovG.addColorStop(0, PALETTE.denimDark);
  ovG.addColorStop(0.6, PALETTE.denim);
  ovG.addColorStop(1, '#4C74A3');
  ctx.fillStyle = ovG;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-24, -28, 48, 34, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-15, -52, 9, 26);
  ctx.fillRect(8, -52, 9, 26);
  ctx.strokeRect(-15, -52, 9, 26);
  ctx.strokeRect(8, -52, 9, 26);
  ctx.fillStyle = PALETTE.harvestGold;
  ctx.beginPath();
  ctx.arc(-10.5, -26, 3.3, 0, Math.PI * 2);
  ctx.arc(12.5, -26, 3.3, 0, Math.PI * 2);
  ctx.fill();

  // Stage 4 Kitchen Chef's Apron
  if (farmer.isKitchenChef) {
    ctx.fillStyle = '#FBF4E6';
    ctx.beginPath();
    ctx.roundRect(-18, -42, 38, 48, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9D5324';
    ctx.beginPath();
    ctx.arc(6, -14, 5, 0, Math.PI * 2);
    ctx.arc(-5, -22, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted rosy head with bulb nose, glaring eyes & thick handlebar mustache
  const faceG = ctx.createRadialGradient(8, -78, 3, 4, -74, 22);
  faceG.addColorStop(0, '#FFD4B4');
  faceG.addColorStop(1, '#E59B72');
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.arc(4, -74, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E48268';
  ctx.beginPath();
  ctx.arc(19, -71, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(13, -78, 4.6, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(14.8, -78, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6D3216';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  if (searching || stunned) {
    ctx.moveTo(6, -86);
    ctx.lineTo(19, -89);
  } else {
    ctx.moveTo(6, -86);
    ctx.lineTo(21, -80);
  }
  ctx.stroke();

  // Handlebar auburn mustache
  ctx.fillStyle = '#753718';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(1, -63);
  ctx.quadraticCurveTo(14, -70, 28, -62);
  ctx.quadraticCurveTo(16, -54, 1, -63);
  ctx.fill();
  ctx.stroke();

  // Woven Straw Farmer Hat OR Tall Puffy Chef's Toque (Stage 4 Kitchen!)
  const hatY = -91 - farmer.hatLift * 24;
  ctx.save();
  ctx.translate(2, hatY);
  ctx.rotate(-0.08 - farmer.hatLift * 0.25);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  if (farmer.isKitchenChef) {
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(-11, -18, 12, 0, Math.PI * 2);
    ctx.arc(0, -24, 14, 0, Math.PI * 2);
    ctx.arc(11, -18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-16, -14, 32, 16);
    ctx.strokeRect(-16, -14, 32, 16);
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(-16, -4, 32, 6);
  } else {
    ctx.fillStyle = PALETTE.strawHat;
    ctx.beginPath();
    ctx.ellipse(0, 2, 36, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-19, -19, 38, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(-19, -5, 38, 7);
    ctx.strokeRect(-19, -5, 38, 7);
  }
  ctx.restore();

  // Outstretched arm wielding Brass Catching Net or Giant Carving Fork!
  const armAngle = lunging ? -0.05 : winding ? -0.75 : searching ? -0.45 : -0.25 + Math.sin(farmer.stridePhase) * 0.22;
  ctx.save();
  ctx.translate(10, -40);
  ctx.rotate(armAngle);
  ctx.fillStyle = PALETTE.flannelRed;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(0, -7, 30, 15, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F3BA92';
  ctx.beginPath();
  ctx.arc(32, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (farmer.isKitchenChef) {
    ctx.fillStyle = '#5C331C';
    ctx.fillRect(28, -4, 30, 8);
    ctx.strokeRect(28, -4, 30, 8);
    ctx.fillStyle = PALETTE.steelLight;
    ctx.fillRect(58, -2.5, 24, 5);
    ctx.strokeRect(58, -2.5, 24, 5);
    ctx.beginPath();
    ctx.moveTo(82, -2);
    ctx.lineTo(108, -10);
    ctx.moveTo(82, 2);
    ctx.lineTo(108, 10);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.steelLight;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#754422';
    ctx.fillRect(24, -4, 54, 7);
    ctx.strokeRect(24, -4, 54, 7);
    ctx.fillStyle = 'rgba(248, 236, 206, 0.8)';
    ctx.beginPath();
    ctx.moveTo(76, -19);
    ctx.quadraticCurveTo(112, -8, 105, 17);
    ctx.quadraticCurveTo(86, 27, 76, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.harvestGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(76, 0, 6, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore(); // end torso

  if (overrideX === null) drawFarmerStateBubble(ctx, farmer, time);
  ctx.restore();
}

function drawFarmerStateBubble(ctx, farmer, time) {
  const chefOffset = farmer.isKitchenChef ? 18 : 0;
  const y = -156 - chefOffset - farmer.hatLift * 18;
  ctx.save();
  ctx.translate(6, y);

  if (farmer.state === 'STUNNED' || farmer.state === 'STARTLED') {
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      drawStar(ctx, Math.cos(a) * 26, Math.sin(a) * 8, 7, PALETTE.harvestGold);
    }
    ctx.restore();
    return;
  }

  let text = '! SPOTTED';
  let bg = PALETTE.dangerRed;
  if (farmer.shoutTimer > 0 && farmer.shoutText) {
    text = farmer.shoutText;
    bg = farmer.state === 'LUNGE' ? '#FF3A1B' : PALETTE.dangerRed;
  } else if (farmer.state === 'SEARCH' || farmer.state === 'PATROL') {
    text = '? SEARCHING';
    bg = PALETTE.harvestGold;
  } else if (farmer.state === 'LUNGE') {
    text = '!! LUNGING';
    bg = '#FF3A1B';
  }

  const w = Math.max(104, text.length * 9.5 + 24);
  const pulse = 1 + Math.sin(time * 12) * 0.05;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = bg;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -22, w, 28, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = bg === PALETTE.harvestGold ? PALETTE.ink : '#FFFFFF';
  ctx.font = '900 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 0, -3);
  ctx.restore();
}

/**
 * Showpiece 450°F Brick & Cast-Iron Roasting Oven with procedural brick texture,
 * roaring layered flames, brass thermometer dial, and glowing additive firelight bloom!
 */
export function drawRoastingOven(ctx, oven, time, tex = null) {
  const isBrick = oven.kind === 'brick_oven';
  const w = oven.w;
  const h = oven.h;

  ctx.save();
  ctx.translate(oven.x, oven.y);

  // Additive radiant oven glow illuminating the room!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowR = isBrick ? 215 : 140;
  const aura = ctx.createRadialGradient(0, -h * 0.34, 16, 0, -h * 0.34, glowR);
  aura.addColorStop(0, 'rgba(255, 195, 78, 0.55)');
  aura.addColorStop(0.45, 'rgba(240, 82, 24, 0.25)');
  aura.addColorStop(1, 'rgba(240, 62, 18, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(-glowR, -h - 60, glowR * 2, h + 90);
  ctx.restore();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;

  // Smoke chimney
  ctx.fillStyle = isBrick ? PALETTE.ovenBrickDark : '#3B3432';
  ctx.fillRect(-22, -h - 48, 44, 56);
  ctx.strokeRect(-22, -h - 48, 44, 56);
  ctx.fillRect(-30, -h - 56, 60, 12);
  ctx.strokeRect(-30, -h - 56, 60, 12);

  // Arched brick oven body
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.5, -h * 0.65);
  ctx.quadraticCurveTo(-w * 0.5, -h, 0, -h);
  ctx.quadraticCurveTo(w * 0.5, -h, w * 0.5, -h * 0.65);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.fillStyle = isBrick && tex ? tex.brickPattern : (isBrick ? PALETTE.ovenBrick : '#4C4340');
  ctx.fill();
  // Warm side shading
  const shade = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
  shade.addColorStop(0, 'rgba(255, 196, 120, 0.14)');
  shade.addColorStop(0.65, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(24, 8, 4, 0.36)');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.stroke();

  // Heavy cast-iron firebox arch
  const archW = w * 0.36;
  const archH = h * 0.48;
  ctx.fillStyle = '#24110B';
  ctx.beginPath();
  ctx.moveTo(-archW, -12);
  ctx.lineTo(-archW, -archH * 0.65);
  ctx.arc(0, -archH * 0.65, archW, Math.PI, 0);
  ctx.lineTo(archW, -12);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#382924';
  ctx.stroke();

  // Animated roaring oven flames
  const f1 = Math.sin(time * 15 + oven.flamePhase) * 9;
  const f2 = Math.cos(time * 18 + oven.flamePhase) * 7;
  ctx.fillStyle = PALETTE.ovenGlowHot;
  ctx.beginPath();
  ctx.moveTo(-archW + 6, -14);
  ctx.quadraticCurveTo(-archW * 0.55, -archH - 18 + f1, -8, -archH * 0.55);
  ctx.quadraticCurveTo(6, -archH - 26 - f2, 22, -archH * 0.52);
  ctx.quadraticCurveTo(archW * 0.68, -archH - 12 + f1, archW - 6, -14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ovenGlowMid;
  ctx.beginPath();
  ctx.moveTo(-archW * 0.72, -14);
  ctx.quadraticCurveTo(-12, -archH * 0.94 - f1 * 0.6, 4, -archH * 0.45);
  ctx.quadraticCurveTo(18, -archH * 0.9 + f2 * 0.6, archW * 0.72, -14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ovenGlowCore;
  ctx.beginPath();
  ctx.moveTo(-archW * 0.42, -14);
  ctx.quadraticCurveTo(0, -archH * 0.68 - f2 * 0.5, archW * 0.42, -14);
  ctx.closePath();
  ctx.fill();

  // Cast-iron oven door shelf
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.fillStyle = '#4B3E3A';
  ctx.fillRect(-archW - 18, -16, archW * 2 + 24, 14);
  ctx.strokeRect(-archW - 18, -16, archW * 2 + 24, 14);

  // Brass thermometer badge reading "450°F ROAST"
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-64, -h + 15, 128, 32, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.dangerRed;
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${oven.tempF}°F ROAST`, 0, -h + 36);

  // Shimmering wavy heat-wave arcs
  ctx.strokeStyle = 'rgba(255, 228, 138, 0.75)';
  ctx.lineWidth = 2.6;
  for (let i = -1; i <= 1; i++) {
    const hx = i * 28 - 8;
    ctx.beginPath();
    for (let s = 0; s <= 4; s++) {
      const sy = -archH - 12 - s * 11;
      const sx = hx + Math.sin(time * 9 + s * 1.4 + i) * 5;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawOvenBlast(ctx, blast, time) {
  ctx.save();
  ctx.translate(blast.x, blast.y);
  const pulse = 1 + Math.sin(time * 20 + blast.age * 10) * 0.12;
  ctx.scale(pulse, pulse);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, blast.r * 2.2);
  g.addColorStop(0, 'rgba(255, 200, 80, 0.65)');
  g.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, blast.r * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 110, 26, 0.65)';
  ctx.beginPath();
  ctx.moveTo(0, -blast.r * 0.85);
  ctx.lineTo(blast.r * 2.6, 0);
  ctx.lineTo(0, blast.r * 0.85);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ovenGlowHot;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, blast.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.ovenGlowMid;
  ctx.beginPath();
  ctx.arc(-3, 0, blast.r * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenGlowCore;
  ctx.beginPath();
  ctx.arc(-6, -2, blast.r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCarvingKnife(ctx, knife, time) {
  if (knife.telegraph > 0) {
    ctx.save();
    const alpha = 0.55 + Math.sin(time * 24) * 0.3;
    ctx.strokeStyle = `rgba(229, 57, 40, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH - 48, knife.y);
    ctx.lineTo(CANVAS_WIDTH - 360, knife.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.dangerRed;
    ctx.strokeStyle = PALETTE.parchment;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH - 44, knife.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', CANVAS_WIDTH - 44, knife.y + 8);
    ctx.restore();
    return;
  }

  if (knife.kind === 'chopper') {
    ctx.save();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(knife.x, knife.pivotY);
    ctx.lineTo(knife.tipX, knife.tipY);
    ctx.stroke();
    ctx.fillStyle = PALETTE.harvestGold;
    ctx.beginPath();
    ctx.arc(knife.x, knife.pivotY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.translate(knife.tipX, knife.tipY);
    ctx.rotate(-knife.angle);
    drawCleaverBlade(ctx);
    ctx.restore();
    return;
  }

  // Crisp metallic air-slice streaks
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 232, 0.78)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(knife.x + 42, knife.y - 7);
  ctx.lineTo(knife.x + 120, knife.y - 7);
  ctx.moveTo(knife.x + 48, knife.y + 7);
  ctx.lineTo(knife.x + 102, knife.y + 7);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.angle);
  ctx.scale(1.2, 1.2);
  if (knife.kind === 'arc_cleaver') drawCleaverBlade(ctx);
  else drawCarvingBlade(ctx, time);
  ctx.restore();
}

export function drawCarvingBlade(ctx, time = 0) {
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;

  const bladeG = ctx.createLinearGradient(-48, -14, 16, 10);
  bladeG.addColorStop(0, '#FFFFFF');
  bladeG.addColorStop(0.5, '#DCE5EF');
  bladeG.addColorStop(1, '#8C9BAE');
  ctx.fillStyle = bladeG;
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.quadraticCurveTo(-24, -14, 16, -11);
  ctx.lineTo(16, 8);
  ctx.quadraticCurveTo(-18, 12, -48, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.harvestGold;
  ctx.fillRect(14, -11, 7, 20);
  ctx.strokeRect(14, -11, 7, 20);

  ctx.fillStyle = '#532914';
  ctx.beginPath();
  ctx.roundRect(21, -8, 30, 15, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.harvestGold;
  ctx.beginPath();
  ctx.arc(30, 0, 2.3, 0, Math.PI * 2);
  ctx.arc(41, 0, 2.3, 0, Math.PI * 2);
  ctx.fill();

  const glint = 0.78 + Math.sin(time * 14) * 0.22;
  ctx.save();
  ctx.globalAlpha = glint;
  drawStar(ctx, -20, -4, 8, '#FFFFFF');
  ctx.restore();
}

function drawCleaverBlade(ctx) {
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  const g = ctx.createLinearGradient(0, -16, 0, 14);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.65, '#C8D3E0');
  g.addColorStop(1, '#7D8DA0');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-34, -16, 48, 30, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-22, -7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#582C16';
  ctx.beginPath();
  ctx.roundRect(14, -12, 26, 14, 4);
  ctx.fill();
  ctx.stroke();
}

function drawUpdraft(ctx, u, time) {
  ctx.save();
  // Soft tapered elliptical wind-plume glow (zero hard rectangle edges!)
  const midY = (GROUND_Y + u.topY) * 0.52;
  const g = ctx.createRadialGradient(u.x, midY, 12, u.x, midY, 130);
  g.addColorStop(0, u.kind === 'steam_vent' ? 'rgba(255, 246, 224, 0.24)' : 'rgba(255, 244, 190, 0.22)');
  g.addColorStop(1, 'rgba(255, 242, 185, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(u.x, midY, u.w * 0.65, (GROUND_Y - u.topY) * 0.54, 0, 0, Math.PI * 2);
  ctx.fill();

  // Graceful rising golden wind ribbons
  ctx.strokeStyle = 'rgba(255, 250, 224, 0.78)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const offset = ((time * 180 + (i + 1) * 78) % 230);
    const baseY = GROUND_Y - 12 - offset;
    ctx.globalAlpha = Math.sin((offset / 230) * Math.PI) * 0.85;
    ctx.beginPath();
    ctx.moveTo(u.x + i * 26, baseY);
    ctx.bezierCurveTo(
      u.x + i * 26 + 18, baseY - 20,
      u.x + i * 26 - 16, baseY - 42,
      u.x + i * 26 + 6, baseY - 64
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawOverhead(ctx, ov, time) {
  ctx.save();
  ctx.translate(ov.x, ov.y);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  if (ov.kind === 'clothesline') {
    ctx.strokeStyle = '#6E4A2B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-ov.w * 0.55, 0);
    ctx.quadraticCurveTo(0, 12, ov.w * 0.55, 0);
    ctx.stroke();
    // Fluttering farmhouse laundry sheets!
    const sway = Math.sin(time * 6) * 5;
    const cols = ['#F7E9CE', '#C84430', '#E8B84E'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i];
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-48 + i * 38, 6);
      ctx.lineTo(-48 + i * 38 + sway, 40);
      ctx.lineTo(-18 + i * 38 + sway, 40);
      ctx.lineTo(-18 + i * 38, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#63341B';
    ctx.fillRect(-ov.w * 0.5, 0, ov.w, 34);
    ctx.strokeRect(-ov.w * 0.5, 0, ov.w, 34);
    ctx.fillStyle = PALETTE.harvestGold;
    ctx.font = '900 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLIDE [S]', 0, 21);
  }
  ctx.restore();
}

export function drawCoverProp(ctx, cover, isActiveCover, hintText = '', tex = null) {
  ctx.save();
  ctx.translate(cover.x, cover.y);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;

  if (hintText && !isActiveCover) {
    ctx.save();
    ctx.fillStyle = cover.smashable ? 'rgba(218, 98, 28, 0.94)' : 'rgba(40, 125, 114, 0.94)';
    ctx.strokeStyle = PALETTE.parchment;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-50, -cover.h - 28, 100, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hintText, 0, -cover.h - 13);
    ctx.restore();
  }

  if (isActiveCover) {
    ctx.save();
    ctx.strokeStyle = PALETTE.stealthTeal;
    ctx.lineWidth = 4.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(-cover.w * 0.54, -cover.h - 6, cover.w * 1.08, cover.h + 10);
    ctx.restore();
  }

  if (cover.kind === 'haybale') {
    const g = ctx.createLinearGradient(0, -cover.h, 0, 0);
    g.addColorStop(0, '#F5C954');
    g.addColorStop(1, '#C58A25');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-cover.w * 0.5, -cover.h, cover.w, cover.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9E6919';
    ctx.lineWidth = 2;
    for (let i = -38; i <= 38; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, -cover.h + 8);
      ctx.lineTo(i + 7, -10);
      ctx.stroke();
    }
    ctx.strokeStyle = '#633718';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -cover.h);
    ctx.lineTo(-24, 0);
    ctx.moveTo(24, -cover.h);
    ctx.lineTo(24, 0);
    ctx.stroke();
  } else if (cover.kind === 'pumpkin_stack') {
    drawPumpkin(ctx, -24, -22, 30, 23, '#DE631D');
    drawPumpkin(ctx, 22, -22, 30, 23, '#E87E24');
    drawPumpkin(ctx, 0, -50, 28, 22, '#F49328');
  } else if (cover.kind === 'cider_crate') {
    ctx.fillStyle = tex ? tex.woodPattern : '#9B5F2E';
    ctx.fillRect(-cover.w * 0.5, -cover.h, cover.w, cover.h);
    ctx.strokeRect(-cover.w * 0.5, -cover.h, cover.w, cover.h);
    ctx.beginPath();
    ctx.moveTo(-cover.w * 0.5, -cover.h);
    ctx.lineTo(cover.w * 0.5, 0);
    ctx.moveTo(cover.w * 0.5, -cover.h);
    ctx.lineTo(-cover.w * 0.5, 0);
    ctx.stroke();
  } else {
    // Oak Kitchen Butcher Block
    ctx.fillStyle = tex ? tex.woodPattern : '#B67742';
    ctx.fillRect(-cover.w * 0.5, -cover.h + 16, cover.w, cover.h - 16);
    ctx.strokeRect(-cover.w * 0.5, -cover.h + 16, cover.w, cover.h - 16);
    ctx.fillStyle = '#E8BE84';
    ctx.beginPath();
    ctx.roundRect(-cover.w * 0.54, -cover.h, cover.w * 1.08, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(-20, -cover.h + 20, 32, 36);
    ctx.strokeRect(-20, -cover.h + 20, 32, 36);
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillRect(-16, -cover.h + 30, 24, 6);
    ctx.fillRect(-16, -cover.h + 42, 24, 6);
  }
  ctx.restore();
}

function drawPumpkin(ctx, x, y, rx, ry, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 23, 16, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.55, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#4B7232';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-4, -ry - 9, 8, 12, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSlick(ctx, slick, time) {
  ctx.save();
  ctx.translate(slick.x, GROUND_Y + 2);
  const isGravy = slick.kind === 'gravy_slick';
  ctx.fillStyle = isGravy ? '#8A4F22' : '#5E4229';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, slick.w * 0.52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isGravy ? '#DFA25E' : '#8A6748';
  ctx.beginPath();
  ctx.ellipse(-16 + Math.sin(time * 4) * 3, -2, slick.w * 0.22, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRollingObstacle(ctx, obs) {
  ctx.save();
  ctx.translate(obs.x, GROUND_Y - obs.h * 0.5);
  ctx.rotate(obs.rot);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  if (obs.kind === 'rolling_pumpkin') {
    drawPumpkin(ctx, 0, 0, obs.w * 0.48, obs.h * 0.46, '#E87320');
  } else if (obs.kind === 'cider_barrel') {
    ctx.fillStyle = '#8F5127';
    ctx.beginPath();
    ctx.arc(0, 0, obs.w * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#3C3633';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, obs.w * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#DFAD70';
    ctx.beginPath();
    ctx.arc(0, 0, obs.h * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.barnRed;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPickup(ctx, p, time) {
  const bob = Math.sin(p.bobPhase + time * 2) * 6;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
  glow.addColorStop(0, 'rgba(255, 234, 130, 0.72)');
  glow.addColorStop(1, 'rgba(255, 210, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;
  if (p.kind === 'corn') {
    ctx.rotate(-0.35);
    ctx.fillStyle = PALETTE.harvestGold;
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.safeGreen;
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.quadraticCurveTo(-8, 17, 0, 19);
    ctx.quadraticCurveTo(8, 17, 11, 2);
    ctx.quadraticCurveTo(0, 11, -11, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'cranberry') {
    ctx.fillStyle = PALETTE.safeGreen;
    ctx.beginPath();
    ctx.ellipse(4, -13, 9, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const [bx, by] of [[-7, 3], [7, 3], [0, -6]]) {
      ctx.fillStyle = PALETTE.mapleCrimson;
      ctx.beginPath();
      ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD4CE';
      ctx.beginPath();
      ctx.arc(bx - 2.5, by - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.rotate(0.35);
    ctx.fillStyle = PALETTE.harvestGold;
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF7D4';
    ctx.beginPath();
    ctx.arc(0, -14, 6, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();
}

function renderParticlesAndCallouts(ctx, particles) {
  // Expanding sonic / dash shockwave rings
  for (const r of particles.rings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.82;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of particles.particles) {
    const alpha = Math.min(1, p.life / (p.maxLife * 0.45));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);

    if (p.kind === 'feather') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'chunk') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.8);
      ctx.strokeRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.8);
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.72, 0);
      ctx.lineTo(0, p.size * 0.85);
      ctx.lineTo(-p.size * 0.72, 0);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (1.2 - alpha * 0.3), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ember') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      drawStar(ctx, 0, 0, p.size, p.color);
    }
    ctx.restore();
  }

  for (const c of particles.callouts) {
    const alpha = Math.min(1, c.life / 0.35);
    const pop = c.life > c.maxLife - 0.12 ? 1.18 : 1.0;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale * pop, c.scale * pop);
    ctx.font = '900 23px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6.5;
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);
    ctx.restore();
  }
}

export function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.4;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
