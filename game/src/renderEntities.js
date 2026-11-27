/**
 * Hand-inked procedural Canvas 2D entity & particle renderer:
 * Barnaby the heritage turkey, Farmer Jed with sightline cone & AI status bubbles,
 * 450°F brick roasting ovens, gleaming carving knives, cover props, and pickups.
 */

import { CANVAS_WIDTH, GROUND_Y, PALETTE } from './config.js';

/**
 * Renders all gameplay world entities in painter's depth order.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./world.js').World} world
 */
export function renderEntities(ctx, world) {
  const { hazards, farmer, turkey, particles, time } = world;

  // 1. Background roasting ovens & ground slicks
  for (const oven of hazards.ovens) {
    drawRoastingOven(ctx, oven, time);
  }
  for (const slick of hazards.slicks) {
    if (!slick.harmful) drawSlick(ctx, slick, time);
  }

  // 2. Farmer Jed's sightline / search cone (under characters so silhouettes stay razor sharp)
  drawFarmerSightCone(ctx, farmer, time);

  // 3. Collectibles
  for (const pickup of hazards.pickups) {
    if (!pickup.collected) drawPickup(ctx, pickup, time);
  }

  // 4. Turkey behind cover when hiding, or in front otherwise
  if (turkey.hiddenInCover) {
    drawTurkey(ctx, turkey, time);
    for (const cover of hazards.covers) {
      drawCoverProp(ctx, cover, cover === turkey.coverProp, false);
    }
    drawHiddenBadge(ctx, turkey, time);
  } else {
    for (const cover of hazards.covers) {
      const showHint =
        world.stage?.key === 'barnyard' &&
        cover.x > turkey.x - 30 &&
        cover.x < turkey.x + 260;
      drawCoverProp(ctx, cover, false, showHint);
    }
    drawTurkey(ctx, turkey, time);
  }

  // 5. Rolling obstacles (barrels, rolling pins)
  for (const slick of hazards.slicks) {
    if (slick.harmful) drawRollingObstacle(ctx, slick);
  }

  // 6. Farmer Jed (chasing, searching, or lunging)
  drawFarmerJed(ctx, farmer, time);

  // 7. Oven fireballs & heat blasts
  for (const blast of hazards.blasts) {
    drawOvenBlast(ctx, blast, time);
  }

  // 8. Gleaming carving knives & warning telegraphs
  for (const knife of hazards.knives) {
    drawCarvingKnife(ctx, knife, time);
  }

  // 9. Particles & floating comic callout banners
  renderParticlesAndCallouts(ctx, particles);
}

/**
 * Draws Barnaby the Plucky Turkey with fanned scalloped autumn plumage,
 * articulated wings, crimson wattle & snood, expressive eyes, and running legs.
 */
export function drawTurkey(ctx, turkey, time, scale = 1, overrideX = null, overrideY = null) {
  const x = overrideX !== null ? overrideX : turkey.x;
  const y = overrideY !== null ? overrideY : turkey.y;

  // Ground contact shadow
  if (overrideY === null) {
    const heightAboveGround = Math.max(0, GROUND_Y - y);
    const shadowScale = Math.max(0.35, 1 - heightAboveGround / 320);
    ctx.save();
    ctx.fillStyle = 'rgba(42, 23, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 4, 34 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Invulnerability blink after hit
  if (turkey.invulnTimer > 0 && !turkey.isDashing && Math.floor(time * 18) % 2 === 0 && overrideX === null) {
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const duck = turkey.ducking;
  const dashing = turkey.isDashing;
  const airborne = !turkey.grounded;
  const bob = turkey.grounded && !duck ? Math.abs(Math.sin(turkey.runPhase)) * 5 : 0;
  const lean = dashing ? 0.24 : duck ? 0.16 : airborne ? -0.08 : 0.1;

  // Flap-Dash golden wind-whoosh speed arcs behind Barnaby
  if (dashing) {
    ctx.save();
    ctx.strokeStyle = PALETTE.harvestGold;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.85 - i * 0.22;
      ctx.beginPath();
      ctx.moveTo(-42 - i * 24, -48 + i * 16);
      ctx.lineTo(-82 - i * 28, -48 + i * 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Running orange legs & splayed feet
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  const legA = Math.sin(turkey.runPhase) * (airborne ? 0.35 : 0.72);
  const legB = -legA;
  const legLen = duck ? 12 : 20;
  for (const [offsetX, angle] of [[-7, legA], [8, legB]]) {
    ctx.save();
    ctx.translate(offsetX, -legLen);
    ctx.rotate(angle);
    ctx.strokeStyle = PALETTE.beakGold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, legLen);
    ctx.stroke();
    // Three cartoon toes
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-2, legLen);
    ctx.moveTo(2, 0);
    ctx.lineTo(2, legLen);
    ctx.stroke();
    ctx.fillStyle = PALETTE.beakGold;
    ctx.beginPath();
    ctx.ellipse(5, legLen, 9, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Body container with sprint lean & squash-stretch
  ctx.translate(0, (duck ? -22 : -34) - bob);
  ctx.rotate(lean);
  if (duck) {
    ctx.scale(1.12, 0.74);
  }

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;

  // 1. Iconic 7-feather scalloped autumn tail fan!
  const spread = dashing || airborne ? 1.18 : 1.0;
  const featherCount = 7;
  for (let i = 0; i < featherCount; i++) {
    const frac = i / (featherCount - 1);
    const angle = (-2.38 + frac * 1.48) * spread - 0.15;
    const len = 44 + Math.sin(frac * Math.PI) * 10;
    ctx.save();
    ctx.translate(-16, -2);
    ctx.rotate(angle);

    // Outer bronze feather blade
    ctx.fillStyle = i % 2 === 0 ? PALETTE.plumageDark : PALETTE.plumageMid;
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.55, 9.5, len * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ochre-gold band near tip
    ctx.fillStyle = i % 2 === 0 ? PALETTE.ciderAmber : PALETTE.harvestGold;
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.84, 7.2, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream scalloped feather tip
    ctx.fillStyle = PALETTE.plumageCream;
    ctx.beginPath();
    ctx.arc(0, -len * 0.96, 5.6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2. Plump russet heritage turkey body
  ctx.fillStyle = turkey.hitFlash > 0 ? '#FFE5B4' : PALETTE.plumageMid;
  ctx.beginPath();
  ctx.ellipse(2, 4, 28, 22, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm cream scalloped breast plumage
  ctx.fillStyle = PALETTE.plumageWarm;
  ctx.beginPath();
  ctx.ellipse(12, 6, 17, 15, 0.12, -1.2, 1.45);
  ctx.fill();

  // Golden sunlight rim highlight along back
  ctx.strokeStyle = 'rgba(255, 232, 165, 0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 2, 22, -2.5, -0.8);
  ctx.stroke();

  // 3. Articulated flapping wing
  const flap = Math.sin(turkey.wingPhase) * (airborne || dashing ? 0.92 : 0.24);
  ctx.save();
  ctx.translate(1, 0);
  ctx.rotate(-0.32 + flap);
  ctx.fillStyle = PALETTE.plumageDark;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-4, 4, 19, 11, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Wing feather stripes
  ctx.fillStyle = PALETTE.plumageCream;
  ctx.beginPath();
  ctx.ellipse(-12, 6, 6, 3.2, -0.2, 0, Math.PI * 2);
  ctx.ellipse(-3, 8, 6, 3.2, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Curved neck & expressive head
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.fillStyle = '#9C5229';
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.quadraticCurveTo(28, -18, 26, -32);
  ctx.quadraticCurveTo(16, -34, 10, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head orb
  ctx.fillStyle = '#B86234';
  ctx.beginPath();
  ctx.arc(24, -34, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Iconic crimson wattle hanging beneath chin
  const wattleSway = Math.sin(time * 14) * 2.5;
  ctx.fillStyle = PALETTE.wattleRed;
  ctx.beginPath();
  ctx.moveTo(28, -24);
  ctx.quadraticCurveTo(36 + wattleSway, -13, 27 + wattleSway, -8);
  ctx.quadraticCurveTo(20, -15, 24, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive golden beak (opens when gobbling or dashing!)
  const openMouth = turkey.gobbleTimer > 0 || dashing;
  ctx.fillStyle = PALETTE.beakGold;
  ctx.beginPath();
  ctx.moveTo(35, -37);
  ctx.lineTo(50, -33);
  ctx.lineTo(35, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (openMouth) {
    ctx.beginPath();
    ctx.moveTo(35, -30);
    ctx.lineTo(46, -24);
    ctx.lineTo(33, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Crimson snood draping comedically over upper beak
  ctx.fillStyle = PALETTE.wattleRed;
  ctx.beginPath();
  ctx.moveTo(33, -43);
  ctx.quadraticCurveTo(42, -41 + wattleSway * 0.4, 39, -31);
  ctx.quadraticCurveTo(33, -34, 31, -41);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Big expressive cartoon eye (glances back in alarm when Farmer Jed closes in!)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(26, -37, 6.2, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const pupilX = turkey.lookBack > 0.55 ? 23.4 : 28.1;
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(pupilX, -37, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(pupilX + 1.2, -38.6, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Fierce or panicked expressive eyebrow
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (dashing) {
    ctx.moveTo(20, -45);
    ctx.lineTo(32, -42);
  } else {
    ctx.moveTo(20, -43);
    ctx.lineTo(31, -46);
  }
  ctx.stroke();

  ctx.restore();
}

function drawHiddenBadge(ctx, turkey, time) {
  const pulse = 1 + Math.sin(time * 9) * 0.06;
  ctx.save();
  ctx.translate(turkey.x, turkey.y - 84);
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

/**
 * Draws Farmer Jed's dynamic line-of-sight cone so his PATROL / SEARCH / CHASE AI reads instantly.
 */
function drawFarmerSightCone(ctx, farmer, time) {
  if (farmer.state === 'STUNNED') return;
  const originX = farmer.x + 26;
  const originY = farmer.y - 88;
  const range = farmer.sightRange;
  const spread = farmer.state === 'SEARCH' ? 0.28 : 0.2;
  const isChasing = farmer.state === 'CHASE' || farmer.state === 'LUNGE';

  ctx.save();
  const grad = ctx.createRadialGradient(originX, originY, 16, originX, originY, range);
  if (isChasing) {
    const pulse = 0.24 + Math.sin(time * 12) * 0.05;
    grad.addColorStop(0, `rgba(232, 62, 34, ${pulse + 0.1})`);
    grad.addColorStop(0.65, `rgba(245, 130, 38, ${pulse * 0.5})`);
    grad.addColorStop(1, 'rgba(245, 130, 38, 0)');
  } else {
    grad.addColorStop(0, 'rgba(255, 224, 128, 0.3)');
    grad.addColorStop(0.7, 'rgba(255, 210, 95, 0.12)');
    grad.addColorStop(1, 'rgba(255, 210, 95, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.arc(originX, originY, range, farmer.sightAngle - spread, farmer.sightAngle + spread);
  ctx.closePath();
  ctx.fill();

  // Crisp subtle edge beams
  ctx.strokeStyle = isChasing ? 'rgba(229, 57, 40, 0.34)' : 'rgba(244, 185, 59, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.lineTo(
    originX + Math.cos(farmer.sightAngle - spread) * range * 0.88,
    originY + Math.sin(farmer.sightAngle - spread) * range * 0.88
  );
  ctx.moveTo(originX, originY);
  ctx.lineTo(
    originX + Math.cos(farmer.sightAngle + spread) * range * 0.88,
    originY + Math.sin(farmer.sightAngle + spread) * range * 0.88
  );
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws Farmer Jed: denim overalls, plaid flannel, kitchen chef apron in Stage 3,
 * woven straw hat, bushy auburn mustache, brass net / carving fork, and AI badge!
 */
export function drawFarmerJed(ctx, farmer, time, scale = 1, overrideX = null, overrideY = null) {
  const x = overrideX !== null ? overrideX : farmer.x;
  const y = overrideY !== null ? overrideY : farmer.y;

  // Ground shadow
  ctx.save();
  ctx.fillStyle = 'rgba(42, 23, 16, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 40 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const lunging = farmer.lungeActive > 0;
  const winding = farmer.lungeWindup > 0;
  const stunned = farmer.state === 'STUNNED';
  const searching = farmer.state === 'SEARCH' || farmer.state === 'PATROL';
  const stride = Math.sin(farmer.stridePhase);
  const bob = Math.abs(stride) * 5;
  const tilt = stunned ? -0.18 : lunging ? 0.32 : winding ? -0.1 : searching ? 0.02 : 0.14;

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;

  // Heavy boots & denim legs
  for (const [legSign, col] of [[-1, PALETTE.denimDark], [1, PALETTE.denim]]) {
    ctx.save();
    ctx.translate(legSign * 8, -36);
    ctx.rotate(stride * 0.62 * legSign);
    ctx.fillStyle = col;
    ctx.fillRect(-9, 0, 18, 28);
    ctx.strokeRect(-9, 0, 18, 28);
    // Muddy farm boot
    ctx.fillStyle = '#4B2A18';
    ctx.beginPath();
    ctx.roundRect(-10, 22, 27, 15, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Torso group
  ctx.save();
  ctx.translate(0, -34 - bob);
  ctx.rotate(tilt);

  // Plaid flannel torso
  ctx.fillStyle = PALETTE.flannelRed;
  ctx.beginPath();
  ctx.roundRect(-24, -56, 48, 58, 12);
  ctx.fill();
  ctx.stroke();
  // Flannel plaid cross-stripes
  ctx.strokeStyle = 'rgba(42, 23, 16, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, -38);
  ctx.lineTo(22, -38);
  ctx.moveTo(-22, -20);
  ctx.lineTo(22, -20);
  ctx.moveTo(-6, -54);
  ctx.lineTo(-6, -2);
  ctx.moveTo(10, -54);
  ctx.lineTo(10, -2);
  ctx.stroke();

  // Indigo denim overalls + brass buttons
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.fillStyle = PALETTE.denim;
  ctx.beginPath();
  ctx.roundRect(-22, -30, 44, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-15, -52, 9, 26);
  ctx.fillRect(8, -52, 9, 26);
  ctx.strokeRect(-15, -52, 9, 26);
  ctx.strokeRect(8, -52, 9, 26);
  ctx.fillStyle = PALETTE.harvestGold;
  ctx.beginPath();
  ctx.arc(-10.5, -28, 3.2, 0, Math.PI * 2);
  ctx.arc(12.5, -28, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Stage 3 Kitchen Chef Apron overlay!
  if (farmer.isKitchenChef) {
    ctx.fillStyle = '#FAF2E4';
    ctx.beginPath();
    ctx.roundRect(-17, -42, 36, 46, 5);
    ctx.fill();
    ctx.stroke();
    // Gravy splash accent on apron
    ctx.fillStyle = '#A65D2E';
    ctx.beginPath();
    ctx.arc(6, -14, 5, 0, Math.PI * 2);
    ctx.arc(-4, -22, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head & expressive grumpy face
  ctx.fillStyle = '#F3BA92';
  ctx.beginPath();
  ctx.arc(4, -72, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheek & nose
  ctx.fillStyle = '#E58A6E';
  ctx.beginPath();
  ctx.arc(18, -70, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Angry eyes & furrowed auburn eyebrows
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(13, -76, 4.2, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(14.5, -76, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Bushy eyebrows
  ctx.strokeStyle = '#75391B';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  if (searching) {
    ctx.moveTo(6, -84);
    ctx.lineTo(18, -86);
  } else {
    ctx.moveTo(6, -84);
    ctx.lineTo(20, -79);
  }
  ctx.stroke();

  // Big auburn walrus mustache
  ctx.fillStyle = '#7C3E1E';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(14, -62, 13, 6.5, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Iconic woven straw farmer hat (pops upward on surprise/lunge!)
  const hatY = -88 - farmer.hatLift * 24;
  ctx.save();
  ctx.translate(2, hatY);
  ctx.rotate(-0.08 - farmer.hatLift * 0.25);
  ctx.fillStyle = PALETTE.strawHat;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  // Wide hat brim
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Hat crown
  ctx.beginPath();
  ctx.roundRect(-18, -18, 36, 21, 8);
  ctx.fill();
  ctx.stroke();
  // Barn-red ribbon band
  ctx.fillStyle = PALETTE.barnRed;
  ctx.fillRect(-18, -5, 36, 7);
  ctx.strokeRect(-18, -5, 36, 7);
  ctx.restore();

  // Outstretched arm wielding Brass Catching Net (Farm/Orchard) or Giant Carving Fork (Kitchen)
  const armAngle = lunging
    ? -0.05
    : winding
      ? -0.75
      : searching
        ? -0.45
        : -0.25 + Math.sin(farmer.stridePhase) * 0.22;
  ctx.save();
  ctx.translate(10, -40);
  ctx.rotate(armAngle);
  // Sleeve
  ctx.fillStyle = PALETTE.flannelRed;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(0, -7, 30, 15, 6);
  ctx.fill();
  ctx.stroke();
  // Hand
  ctx.fillStyle = '#F3BA92';
  ctx.beginPath();
  ctx.arc(32, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (farmer.isKitchenChef) {
    // Giant gleaming 2-prong roasting fork!
    ctx.fillStyle = '#5C331C';
    ctx.fillRect(28, -4, 30, 8);
    ctx.strokeRect(28, -4, 30, 8);
    ctx.fillStyle = PALETTE.steelLight;
    ctx.fillRect(58, -2.5, 24, 5);
    ctx.strokeRect(58, -2.5, 24, 5);
    ctx.beginPath();
    ctx.moveTo(82, -2);
    ctx.lineTo(106, -10);
    ctx.moveTo(82, 2);
    ctx.lineTo(106, 10);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.steelLight;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else {
    // Wooden pole + brass-rimmed turkey catching net!
    ctx.fillStyle = '#754422';
    ctx.fillRect(24, -4, 52, 7);
    ctx.strokeRect(24, -4, 52, 7);
    // Mesh net sack
    ctx.fillStyle = 'rgba(245, 232, 200, 0.78)';
    ctx.beginPath();
    ctx.moveTo(74, -18);
    ctx.quadraticCurveTo(108, -8, 102, 16);
    ctx.quadraticCurveTo(84, 26, 74, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brass hoop rim
    ctx.strokeStyle = PALETTE.harvestGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(74, 0, 6, 19, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore(); // end torso

  // Comic AI state indicator bubble above Farmer Jed's hat
  if (overrideX === null) {
    drawFarmerStateBubble(ctx, farmer, time);
  }

  ctx.restore();
}

function drawFarmerStateBubble(ctx, farmer, time) {
  const y = -146 - farmer.hatLift * 18;
  ctx.save();
  ctx.translate(4, y);

  if (farmer.state === 'STUNNED') {
    // Dizzy circling stars
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      drawStar(ctx, Math.cos(a) * 24, Math.sin(a) * 8, 7, PALETTE.harvestGold);
    }
    ctx.restore();
    return;
  }

  let label = '!';
  let bg = PALETTE.dangerRed;
  let sub = 'SPOTTED';
  if (farmer.state === 'SEARCH' || farmer.state === 'PATROL') {
    label = '?';
    bg = PALETTE.harvestGold;
    sub = 'SEARCHING';
  } else if (farmer.state === 'LUNGE') {
    label = '!!';
    bg = '#FF3D1F';
    sub = 'LUNGING';
  }

  const pulse = 1 + Math.sin(time * 12) * 0.06;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = bg;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-48, -22, 96, 28, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = bg === PALETTE.harvestGold ? PALETTE.ink : '#FFFFFF';
  ctx.font = '900 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label} ${sub}`, 0, -3);
  ctx.restore();
}

/**
 * Draws the centerpiece 450°F Brick Roasting Oven (Stage 3) or Cast-Iron Field Roaster (Stage 2)
 * with open iron door, roasting rack, blazing multi-layer flames, heat waves, and temperature dial!
 */
export function drawRoastingOven(ctx, oven, time) {
  const isBrick = oven.kind === 'brick_oven';
  const w = oven.w;
  const h = oven.h;

  ctx.save();
  ctx.translate(oven.x, oven.y);

  // Radiant fire glow aura around oven
  const glowR = isBrick ? 175 : 120;
  const aura = ctx.createRadialGradient(0, -h * 0.36, 14, 0, -h * 0.36, glowR);
  aura.addColorStop(0, 'rgba(255, 175, 50, 0.52)');
  aura.addColorStop(0.55, 'rgba(232, 68, 22, 0.22)');
  aura.addColorStop(1, 'rgba(232, 68, 22, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(-glowR, -h - 40, glowR * 2, h + 60);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;

  // Smoke chimney pipe rising from oven top
  ctx.fillStyle = isBrick ? PALETTE.ovenBrickDark : '#3B3533';
  ctx.fillRect(-20, -h - 48, 40, 56);
  ctx.strokeRect(-20, -h - 48, 40, 56);
  ctx.fillRect(-28, -h - 56, 56, 12);
  ctx.strokeRect(-28, -h - 56, 56, 12);

  // Main arched brick masonry or iron roaster dome
  ctx.fillStyle = isBrick ? PALETTE.ovenBrick : '#4C4340';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.5, -h * 0.65);
  ctx.quadraticCurveTo(-w * 0.5, -h, 0, -h);
  ctx.quadraticCurveTo(w * 0.5, -h, w * 0.5, -h * 0.65);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brick texture courses on brick oven
  if (isBrick) {
    ctx.fillStyle = PALETTE.ovenBrickDark;
    for (let r = 0; r < 5; r++) {
      const ry = -h * 0.85 + r * 26;
      const shift = (r % 2) * 18;
      for (let bx = -w * 0.4 + shift; bx < w * 0.32; bx += 38) {
        if (Math.abs(bx) < w * 0.26 && ry > -h * 0.58) continue;
        ctx.fillRect(bx, ry, 26, 12);
      }
    }
  }

  // Heavy cast-iron firebox arch frame
  const archW = w * 0.36;
  const archH = h * 0.48;
  ctx.fillStyle = '#2A1812';
  ctx.beginPath();
  ctx.moveTo(-archW, -12);
  ctx.lineTo(-archW, -archH * 0.65);
  ctx.arc(0, -archH * 0.65, archW, Math.PI, 0);
  ctx.lineTo(archW, -12);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#3B2C28';
  ctx.stroke();

  // Animated roaring oven flames inside the open firebox
  const f1 = Math.sin(time * 15 + oven.flamePhase) * 9;
  const f2 = Math.cos(time * 18 + oven.flamePhase) * 7;

  ctx.fillStyle = PALETTE.ovenGlowHot;
  ctx.beginPath();
  ctx.moveTo(-archW + 6, -14);
  ctx.quadraticCurveTo(-archW * 0.55, -archH - 16 + f1, -8, -archH * 0.55);
  ctx.quadraticCurveTo(6, -archH - 24 - f2, 22, -archH * 0.52);
  ctx.quadraticCurveTo(archW * 0.68, -archH - 10 + f1, archW - 6, -14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ovenGlowMid;
  ctx.beginPath();
  ctx.moveTo(-archW * 0.72, -14);
  ctx.quadraticCurveTo(-12, -archH * 0.92 - f1 * 0.6, 4, -archH * 0.45);
  ctx.quadraticCurveTo(18, -archH * 0.88 + f2 * 0.6, archW * 0.72, -14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.ovenGlowCore;
  ctx.beginPath();
  ctx.moveTo(-archW * 0.42, -14);
  ctx.quadraticCurveTo(0, -archH * 0.66 - f2 * 0.5, archW * 0.42, -14);
  ctx.closePath();
  ctx.fill();

  // Iron grate rack + protruding open oven door shelf on the left
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.fillStyle = '#4B3E3A';
  ctx.fillRect(-archW - 18, -16, archW * 2 + 24, 14);
  ctx.strokeRect(-archW - 18, -16, archW * 2 + 24, 14);

  // Brass thermometer badge reading "450°F ROAST" with generous inner padding
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-62, -h + 15, 124, 32, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.dangerRed;
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${oven.tempF}°F ROAST`, 0, -h + 36);

  // Shimmering wavy heat-wave lines rising above mouth
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.72)';
  ctx.lineWidth = 2.6;
  for (let i = -1; i <= 1; i++) {
    const hx = i * 26 - 10;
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

/**
 * Draws an oven heat-blast fireball flying out of the roasting oven.
 */
function drawOvenBlast(ctx, blast, time) {
  ctx.save();
  ctx.translate(blast.x, blast.y);
  const pulse = 1 + Math.sin(time * 20 + blast.age * 10) * 0.12;
  ctx.scale(pulse, pulse);

  // Fiery comet tail
  ctx.fillStyle = 'rgba(255, 110, 26, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, -blast.r * 0.85);
  ctx.lineTo(blast.r * 2.5, 0);
  ctx.lineTo(0, blast.r * 0.85);
  ctx.closePath();
  ctx.fill();

  // Outer hot flame sphere
  ctx.fillStyle = PALETTE.ovenGlowHot;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, blast.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner bright amber & white-gold core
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

/**
 * Draws gleaming steel carving knives, spinning butcher cleavers, overhead pendulum choppers,
 * and fair dashed red warning trajectories before fast knives enter!
 */
export function drawCarvingKnife(ctx, knife, time) {
  // Warning trajectory telegraph before fast knife launches from screen right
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

    // Pulsing danger badge at screen edge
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

  // Pendulum hanging kitchen chopper
  if (knife.kind === 'chopper') {
    ctx.save();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(knife.x, knife.pivotY);
    ctx.lineTo(knife.tipX, knife.tipY);
    ctx.stroke();
    // Brass ceiling mount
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

  // Motion whoosh streaks behind flying knife
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.72)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(knife.x + 42, knife.y - 7);
  ctx.lineTo(knife.x + 114, knife.y - 7);
  ctx.moveTo(knife.x + 48, knife.y + 7);
  ctx.lineTo(knife.x + 98, knife.y + 7);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.angle);
  ctx.scale(1.16, 1.16);
  if (knife.kind === 'arc_cleaver') {
    drawCleaverBlade(ctx);
  } else {
    drawCarvingBlade(ctx, time);
  }
  ctx.restore();
}

export function drawCarvingBlade(ctx, time = 0) {
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;

  // Curved gleaming steel carving blade pointing LEFT
  ctx.fillStyle = PALETTE.steelLight;
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.quadraticCurveTo(-24, -14, 16, -11);
  ctx.lineTo(16, 8);
  ctx.quadraticCurveTo(-18, 12, -46, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Metallic lower bevel shading
  ctx.fillStyle = PALETTE.steelMid;
  ctx.beginPath();
  ctx.moveTo(-40, 1);
  ctx.lineTo(15, 1);
  ctx.lineTo(15, 7);
  ctx.quadraticCurveTo(-18, 10, -40, 1);
  ctx.closePath();
  ctx.fill();

  // Brass bolster collar
  ctx.fillStyle = PALETTE.harvestGold;
  ctx.fillRect(14, -11, 7, 20);
  ctx.strokeRect(14, -11, 7, 20);

  // Riveted walnut handle
  ctx.fillStyle = '#572E18';
  ctx.beginPath();
  ctx.roundRect(21, -8, 30, 15, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.harvestGold;
  ctx.beginPath();
  ctx.arc(30, 0, 2.3, 0, Math.PI * 2);
  ctx.arc(41, 0, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Crisp metallic specular glint star
  const glint = 0.75 + Math.sin(time * 14) * 0.25;
  ctx.save();
  ctx.globalAlpha = glint;
  drawStar(ctx, -20, -4, 7, '#FFFFFF');
  ctx.restore();
}

function drawCleaverBlade(ctx) {
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.8;
  // Wide rectangular steel butcher cleaver
  ctx.fillStyle = PALETTE.steelLight;
  ctx.beginPath();
  ctx.roundRect(-34, -16, 48, 30, 4);
  ctx.fill();
  ctx.stroke();
  // Razor edge bevel
  ctx.fillStyle = PALETTE.steelMid;
  ctx.fillRect(-32, 4, 44, 8);
  // Hanging hole
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-22, -7, 4, 0, Math.PI * 2);
  ctx.fill();
  // Walnut handle
  ctx.fillStyle = '#5C311B';
  ctx.beginPath();
  ctx.roundRect(14, -12, 26, 14, 4);
  ctx.fill();
  ctx.stroke();
}

/**
 * Draws interactive cover props (Hay Bales, Pumpkin Stacks, Kitchen Butcher Blocks)
 * that Barnaby can either jump onto OR duck behind to break Farmer Jed's sightline!
 */
export function drawCoverProp(ctx, cover, isActiveCover, showHint = false) {
  ctx.save();
  ctx.translate(cover.x, cover.y);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;

  if (showHint && !isActiveCover) {
    ctx.save();
    ctx.fillStyle = 'rgba(46, 125, 111, 0.92)';
    ctx.strokeStyle = PALETTE.parchment;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-42, -cover.h - 28, 84, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE [S]', 0, -cover.h - 13);
    ctx.restore();
  }

  // Subtle green-gold stealth highlight outline when Barnaby hides behind this prop
  if (isActiveCover) {
    ctx.save();
    ctx.strokeStyle = PALETTE.stealthTeal;
    ctx.lineWidth = 5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(-cover.w * 0.54, -cover.h - 6, cover.w * 1.08, cover.h + 10);
    ctx.restore();
  }

  if (cover.kind === 'haybale') {
    ctx.fillStyle = '#E5B443';
    ctx.beginPath();
    ctx.roundRect(-cover.w * 0.5, -cover.h, cover.w, cover.h, 8);
    ctx.fill();
    ctx.stroke();

    // Straw texture lines
    ctx.strokeStyle = '#B88424';
    ctx.lineWidth = 2;
    for (let i = -36; i <= 36; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, -cover.h + 8);
      ctx.lineTo(i + 7, -10);
      ctx.stroke();
    }
    // Twine bindings
    ctx.strokeStyle = '#6B3E1D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -cover.h);
    ctx.lineTo(-24, 0);
    ctx.moveTo(24, -cover.h);
    ctx.lineTo(24, 0);
    ctx.stroke();
  } else if (cover.kind === 'pumpkin_stack') {
    // Two plump bottom pumpkins + prize pumpkin perched on top
    drawPumpkin(ctx, -24, -22, 30, 23, '#DE631D');
    drawPumpkin(ctx, 22, -22, 30, 23, '#E87E24');
    drawPumpkin(ctx, 0, -50, 28, 22, '#F08C28');
  } else {
    // Kitchen Oak Butcher Block Island
    ctx.fillStyle = '#B67742';
    ctx.fillRect(-cover.w * 0.5, -cover.h + 16, cover.w, cover.h - 16);
    ctx.strokeRect(-cover.w * 0.5, -cover.h + 16, cover.w, cover.h - 16);
    // Thick end-grain oak top slab
    ctx.fillStyle = '#E2B47A';
    ctx.beginPath();
    ctx.roundRect(-cover.w * 0.54, -cover.h, cover.w * 1.08, 20, 4);
    ctx.fill();
    ctx.stroke();
    // Hanging red-cream gingham dish towel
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
  ctx.lineWidth = 2.6;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Rib creases
  ctx.strokeStyle = 'rgba(42, 23, 16, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.55, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Curly green stem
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
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, slick.w * 0.52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Glossy sheen highlight
  ctx.fillStyle = isGravy ? '#D99B58' : '#8A6748';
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

  if (obs.kind === 'cider_barrel') {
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
    ctx.beginPath();
    ctx.moveTo(-obs.w * 0.45, 0);
    ctx.lineTo(obs.w * 0.45, 0);
    ctx.stroke();
  } else {
    // Rolling wooden kitchen pin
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

  // Soft warm glow behind pickup
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
  glow.addColorStop(0, 'rgba(255, 232, 130, 0.72)');
  glow.addColorStop(1, 'rgba(255, 210, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.4;

  if (p.kind === 'corn') {
    ctx.rotate(-0.35);
    // Golden harvest corn cob
    ctx.fillStyle = PALETTE.harvestGold;
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Kernel cross-hatch
    ctx.strokeStyle = '#B87B16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(6, -8);
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.moveTo(-5, 8);
    ctx.lineTo(5, 8);
    ctx.stroke();
    // Green husks wrapping base
    ctx.fillStyle = PALETTE.safeGreen;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.quadraticCurveTo(-8, 17, 0, 19);
    ctx.quadraticCurveTo(8, 17, 11, 2);
    ctx.quadraticCurveTo(0, 11, -11, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'cranberry') {
    // Cluster of 3 glossy ruby cranberries + sage leaf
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
    // Golden Tail Feather (+1 Life)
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
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 20);
    ctx.stroke();
  }

  ctx.restore();
}

function renderParticlesAndCallouts(ctx, particles) {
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
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.7, 0);
      ctx.lineTo(0, p.size * 0.85);
      ctx.lineTo(-p.size * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (1.2 - alpha * 0.3), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ember') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      drawStar(ctx, 0, 0, p.size, p.color);
    }
    ctx.restore();
  }

  // Bold comic floating callout banners (e.g. "CLOSE CALL! +150")
  for (const c of particles.callouts) {
    const alpha = Math.min(1, c.life / 0.35);
    const pop = c.life > c.maxLife - 0.12 ? 1.18 : 1.0;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale * pop, c.scale * pop);
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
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
