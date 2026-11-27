/**
 * Unified keyboard and mouse input controller with buffered jump/dash triggers
 * and canvas-space pointer projection.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';

export class InputController {
  /**
   * @param {HTMLCanvasElement} canvas
   */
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

    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onKeyUp = (e) => this.handleKeyUp(e);
    this._onPointerDown = (e) => this.handlePointerDown(e);
    this._onPointerUp = (e) => this.handlePointerUp(e);
    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onContextMenu = (e) => e.preventDefault();
    this._onBlur = () => this.resetHeld();

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousedown', this._onPointerDown);
    window.addEventListener('mouseup', this._onPointerUp);
    canvas.addEventListener('mousemove', this._onPointerMove);
    canvas.addEventListener('contextmenu', this._onContextMenu);
  }

  projectEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / Math.max(1, rect.width);
    const scaleY = CANVAS_HEIGHT / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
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
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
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
    if (e.button === 2) {
      this.pointer.rightDown = false;
    } else if (e.button === 0) {
      this.pointer.down = false;
    }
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

  /** Horizontal movement intent in [-1, 1]. */
  getHorizontalAxis() {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  isJumpPressed() {
    return (
      this.justPressed.has('Space') ||
      this.justPressed.has('KeyW') ||
      this.justPressed.has('ArrowUp')
    );
  }

  isJumpHeld() {
    return (
      this.keys.has('Space') ||
      this.keys.has('KeyW') ||
      this.keys.has('ArrowUp') ||
      this.pointer.down
    );
  }

  isDuckHeld() {
    return (
      this.keys.has('KeyS') ||
      this.keys.has('ArrowDown') ||
      this.keys.has('KeyC')
    );
  }

  isDashPressed() {
    return (
      this.justPressed.has('ShiftLeft') ||
      this.justPressed.has('ShiftRight') ||
      this.justPressed.has('KeyE') ||
      this.justPressed.has('KeyX') ||
      this.pointer.rightClicked
    );
  }

  isPausePressed() {
    return this.justPressed.has('KeyP') || this.justPressed.has('Escape');
  }

  isMutePressed() {
    return this.justPressed.has('KeyM');
  }

  isConfirmPressed() {
    return (
      this.justPressed.has('Enter') ||
      this.justPressed.has('Space')
    );
  }

  isRestartPressed() {
    return this.justPressed.has('KeyR');
  }

  /** Clears single-frame edge triggers after a fixed simulation tick. */
  endFrame() {
    this.justPressed.clear();
    this.pointer.clicked = false;
    this.pointer.rightClicked = false;
  }
}
