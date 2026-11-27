/**
 * Procedural offscreen canvas texture generator for painterly storybook surfaces:
 * autumn paper grain, barn wood planks, terracotta kitchen tiles, and warm brick masonry.
 */

let cachedTextures = null;

function createOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Lazily generates deterministic procedural CanvasPatterns once per browser session.
 * @param {CanvasRenderingContext2D} ctx
 */
export function getTextures(ctx) {
  if (cachedTextures) return cachedTextures;

  // 1. Subtle warm paper/canvas grain overlay for storybook illustration warmth
  const grainCanvas = createOffscreen(128, 128);
  const gctx = grainCanvas.getContext('2d');
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = rand();
      gctx.fillStyle = v > 0.5 ? 'rgba(255, 244, 214, 0.015)' : 'rgba(54, 24, 12, 0.014)';
      gctx.fillRect(x, y, 2, 2);
    }
  }

  // 2. Hand-painted weathered oak wood grain
  const woodCanvas = createOffscreen(96, 48);
  const wctx = woodCanvas.getContext('2d');
  wctx.fillStyle = '#8F562D';
  wctx.fillRect(0, 0, 96, 48);
  for (let i = 0; i < 10; i++) {
    wctx.strokeStyle = i % 2 === 0 ? 'rgba(48, 22, 10, 0.22)' : 'rgba(242, 198, 134, 0.14)';
    wctx.lineWidth = 1.5 + (i % 3);
    wctx.beginPath();
    wctx.moveTo(0, i * 5 + 2);
    wctx.bezierCurveTo(32, i * 5 - 1, 64, i * 5 + 5, 96, i * 5 + 2);
    wctx.stroke();
  }

  // 3. Warm rustic kitchen brick pattern
  const brickCanvas = createOffscreen(80, 44);
  const bctx = brickCanvas.getContext('2d');
  bctx.fillStyle = '#6E2B1C';
  bctx.fillRect(0, 0, 80, 44);
  const bricks = [
    [2, 2, 36, 18, '#9D4029'],
    [42, 2, 36, 18, '#8E3522'],
    [-18, 24, 36, 18, '#8B3420'],
    [22, 24, 36, 18, '#A6462E'],
    [62, 24, 36, 18, '#933924'],
  ];
  for (const [bx, by, bw, bh, col] of bricks) {
    bctx.fillStyle = col;
    bctx.fillRect(bx, by, bw, bh);
    bctx.fillStyle = 'rgba(255, 214, 158, 0.12)';
    bctx.fillRect(bx, by, bw, 3);
  }

  cachedTextures = {
    grainPattern: ctx.createPattern(grainCanvas, 'repeat'),
    woodPattern: ctx.createPattern(woodCanvas, 'repeat'),
    brickPattern: ctx.createPattern(brickCanvas, 'repeat'),
  };
  return cachedTextures;
}
