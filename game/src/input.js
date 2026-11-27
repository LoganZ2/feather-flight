/**
 * Unified keyboard and mouse input controller supporting Barnaby's 4-move kit:
 * Jump/Flutter-Glide (Space/W/Up/Click), Fast-Drop/Slide/Hide (S/Down/C),
 * Feather-Burst Dash (Shift/X/Right-Click), and Gobble Decoy (E/G).
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';

export class InputController {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.pointer = {
      x: CANVAS_WIDTH * 0.5,
      y: CANVAS_HEIGHT * 0.5,
      down: false,
      rightDown: false,
      clicked: false,
      rightClicked: false,
      clickX: 0,
      clickY: 0,
    };

    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.handleKeyUp(e));
    window.addEventListener('blur', () => this.resetHeld());
    canvas.addEventListener('mousedown', (e) => this.handlePointerDown(e));
    window.addEventListener('mouseup', (e) => this.handlePointerUp(e));
    canvas.addEventListener('mousemove', (e) => this.handlePointerMove(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  projectEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (CANVAS_WIDTH / Math.max(1, rect.width)),
      y: (e.clientY - rect.top) * (CANVAS_HEIGHT / Math.max(1, rect.height)),
    };
  }

  handleKeyDown(e) {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) this.justPressed.add(code);
    this.keys.add(code);
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handlePointerDown(e) {
    const pt = this.projectEvent(e);
    this.pointer.x = pt.x;
    this.pointer.y = pt.y;
    if (e.button === 2) {
      this.pointer.rightDown = true;
      this.pointer.rightClicked = true;
    } else if (e.button === 0) {
      this.pointer.down = true;
      this.pointer.clicked = true;
      this.pointer.clickX = pt.x;
      this.pointer.clickY = pt.y;
    }
  }

  handlePointerUp(e) {
    if (e.button === 2) this.pointer.rightDown = false;
    else if (e.button === 0) this.pointer.down = false;
  }

  handlePointerMove(e) {
    const pt = this.projectEvent(e);
    this.pointer.x = pt.x;
    this.pointer.y = pt.y;
  }

  resetHeld() {
    this.keys.clear();
    this.pointer.down = false;
    this.pointer.rightDown = false;
  }

  getHorizontalAxis() {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  isJumpPressed() {
    return this.justPressed.has('Space') || this.justPressed.has('KeyW') || this.justPressed.has('ArrowUp');
  }

  isJumpHeld() {
    return this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.pointer.down;
  }

  isDuckPressed() {
    return this.justPressed.has('KeyS') || this.justPressed.has('ArrowDown') || this.justPressed.has('KeyC');
  }

  isDuckHeld() {
    return this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.keys.has('KeyC');
  }

  isDashPressed() {
    return (
      this.justPressed.has('ShiftLeft') ||
      this.justPressed.has('ShiftRight') ||
      this.justPressed.has('KeyX') ||
      this.pointer.rightClicked
    );
  }

  isGobblePressed() {
    return this.justPressed.has('KeyE') || this.justPressed.has('KeyG');
  }

  isPausePressed() {
    return this.justPressed.has('KeyP') || this.justPressed.has('Escape');
  }

  isMutePressed() {
    return this.justPressed.has('KeyM');
  }

  isConfirmPressed() {
    return this.justPressed.has('Enter') || this.justPressed.has('Space');
  }

  isRestartPressed() {
    return this.justPressed.has('KeyR');
  }

  endFrame() {
    this.justPressed.clear();
    this.pointer.clicked = false;
    this.pointer.rightClicked = false;
  }
}
