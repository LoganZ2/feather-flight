/**
 * Feather Flight V2 — Main browser entry point.
 * Wires 1280×720 canvas rendering, fixed-timestep loop, 4-biome stage jump buttons,
 * atmospheric post-pass grain, procedural audio unlock, and ?shot= showcase hooks.
 */

import { CANVAS_HEIGHT, CANVAS_WIDTH, FIXED_DT, MAX_FRAME_DT } from './config.js';
import { AudioEngine } from './audio.js';
import { InputController } from './input.js';
import { pointInRect } from './random.js';
import { GAME_MODES, World } from './world.js';
import { renderAtmosphereFinish, renderSceneBackground } from './renderScene.js';
import { renderEntities } from './renderEntities.js';
import { renderUI } from './renderUI.js';
import { applyShotState } from './shots.js';

function bootGame() {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') || '42', 10) || 42;
  const shotName = params.get('shot');

  const audio = new AudioEngine();
  const input = new InputController(canvas);
  const world = new World(audio, seed);

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const isStaticShot = applyShotState(world, shotName);
  let activeButtons = [];

  function handleButtonAction(buttonId) {
    audio.unlock();
    if (buttonId === 'play') world.startGame(0);
    else if (buttonId.startsWith('stage_')) world.startGame(Number(buttonId.slice(6)) || 0);
    else if (buttonId === 'pause' || buttonId === 'resume') world.togglePause();
    else if (buttonId === 'mute') audio.toggleMute();
    else if (buttonId === 'restart') world.startGame(0);
    else if (buttonId === 'endless') world.startEndless();
    else if (buttonId === 'title') {
      world.resetRunState(false, 0, false);
      world.mode = GAME_MODES.TITLE;
    }
  }

  function renderFrame() {
    ctx.save();
    if (world.shakeTimer > 0 && world.mode === GAME_MODES.PLAYING) {
      const mag = world.shakeMag * (world.shakeTimer / 0.32);
      ctx.translate(
        (Math.sin(world.time * 95) * 0.7 + Math.cos(world.time * 130) * 0.3) * mag,
        Math.cos(world.time * 110) * 0.7 * mag
      );
    }

    renderSceneBackground(ctx, world);
    if (world.mode === GAME_MODES.PLAYING || world.mode === GAME_MODES.PAUSED) {
      renderEntities(ctx, world);
    }
    ctx.restore();

    renderAtmosphereFinish(ctx, world);
    activeButtons = renderUI(ctx, world, input.pointer);
  }

  window.__FEATHER_FLIGHT__ = {
    getState: () => ({
      mode: world.mode,
      stage: world.stage.key,
      score: Math.floor(world.score),
      distance: Math.floor(world.distance),
      lives: world.turkey.lives,
      stamina: Math.round(world.turkey.stamina),
      farmerState: world.farmer.state,
      hiddenInCover: world.turkey.hiddenInCover,
      closeCalls: world.closeCalls,
      cornCollected: world.cornCollected,
      gobbleReady: world.turkey.gobbleCooldown <= 0,
    }),
    setShot: (name) => {
      applyShotState(world, name);
      renderFrame();
    },
  };

  if (isStaticShot) {
    renderFrame();
    canvas.addEventListener('mousedown', (e) => {
      const pt = input.projectEvent(e);
      for (const btn of activeButtons) {
        if (pointInRect(pt.x, pt.y, btn.rect)) {
          world.isShowcaseShot = false;
          handleButtonAction(btn.id);
          startLiveLoop();
          return;
        }
      }
    });
    return;
  }

  let loopStarted = false;
  let lastTimestamp = 0;
  let accumulator = 0;

  function tick(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const delta = Math.min(MAX_FRAME_DT, Math.max(0, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;
    accumulator += delta;

    if (input.pointer.clicked) {
      let consumed = false;
      for (const btn of activeButtons) {
        if (pointInRect(input.pointer.clickX, input.pointer.clickY, btn.rect)) {
          handleButtonAction(btn.id);
          consumed = true;
          break;
        }
      }
      if (consumed) input.pointer.clicked = false;
      else audio.unlock();
    }

    while (accumulator >= FIXED_DT) {
      world.update(FIXED_DT, input);
      input.endFrame();
      accumulator -= FIXED_DT;
    }

    renderFrame();
    window.requestAnimationFrame(tick);
  }

  function startLiveLoop() {
    if (loopStarted) return;
    loopStarted = true;
    lastTimestamp = 0;
    window.requestAnimationFrame(tick);
  }

  startLiveLoop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootGame, { once: true });
} else {
  bootGame();
}
