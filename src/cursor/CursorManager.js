import bus from '../core/EventBus.js';
import { CursorRenderer } from './CursorRenderer.js';
import { GestureConfig } from '../gestures/GestureConfig.js';
import CoordinateMapper from '../core/CoordinateMapper.js';

const STATES = {
  IDLE: 'idle',
  POINTING: 'pointing',
  CLICKING: 'clicking',
  DRAGGING: 'dragging',
};

export class CursorManager {
  constructor() {
    this.state = STATES.IDLE;
    this.renderer = new CursorRenderer();
    this.x = 0;
    this.y = 0;
    this.pinchStartTime = 0;
    this.isDragging = false;
    this.lastClickTime = 0;
  }

  init() {
    bus.on('gesture:point', (data) => this.onPoint(data));
    bus.on('gesture:pinch', (data) => this.onPinch(data));
    bus.on('gesture:grab', (data) => this.onGrab(data));
    bus.on('gesture:peace', (data) => this.onPeace(data));
    bus.on('gesture:scroll', (data) => this.onScroll(data));
    bus.on('hand:lost', () => this.onHandLost());
  }

  onPoint({ screenPosition }) {
    // Lerp cursor position for smoothness
    const t = 1 - GestureConfig.CURSOR_SMOOTHING;
    this.x += (screenPosition.x - this.x) * t;
    this.y += (screenPosition.y - this.y) * t;

    // Move REAL cursor via IPC
    window.electronAPI?.mouseMove(this.x, this.y);

    // Update visual indicator on overlay
    // Convert screen coords back to viewport for overlay rendering
    const vx = (this.x / CoordinateMapper.screenWidth) * window.innerWidth;
    const vy = (this.y / CoordinateMapper.screenHeight) * window.innerHeight;
    this.renderer.update(vx, vy, this.state);

    if (this.state === STATES.IDLE) this.state = STATES.POINTING;
  }

  onPinch({ state }) {
    if (state === 'start') {
      this.pinchStartTime = Date.now();
      this.state = STATES.CLICKING;
    } else if (state === 'hold') {
      if (!this.isDragging && Date.now() - this.pinchStartTime > GestureConfig.PINCH_HOLD_TIME) {
        this.isDragging = true;
        this.state = STATES.DRAGGING;
        window.electronAPI?.mouseDown('left');
        bus.emit('cursor:dragstart', { x: this.x, y: this.y });
      }
    } else if (state === 'end') {
      if (this.isDragging) {
        window.electronAPI?.mouseUp('left');
        bus.emit('cursor:dragend', { x: this.x, y: this.y });
        this.isDragging = false;
      } else {
        // It was a click
        const now = Date.now();
        if (now - this.lastClickTime > GestureConfig.CLICK_COOLDOWN) {
          window.electronAPI?.mouseClick('left');
          bus.emit('cursor:clicked', { x: this.x, y: this.y, button: 'left' });
          this.lastClickTime = now;
        }
      }
      this.state = STATES.POINTING;
    }
  }

  onGrab({ state }) {
    if ((state === 'start') && !this.isDragging) {
      this.isDragging = true;
      this.state = STATES.DRAGGING;
      window.electronAPI?.mouseDown('left');
    } else if (state === 'end' && this.isDragging) {
      window.electronAPI?.mouseUp('left');
      this.isDragging = false;
      this.state = STATES.POINTING;
    }
  }

  onPeace({ state }) {
    if (state === 'start') {
      window.electronAPI?.mouseDoubleClick();
      bus.emit('cursor:clicked', { x: this.x, y: this.y, button: 'double' });
    }
  }

  onScroll({ direction, delta }) {
    const amount = Math.max(1, Math.round(Math.abs(delta) * 5));
    window.electronAPI?.mouseScroll(direction, amount);
  }

  onHandLost() {
    if (this.isDragging) {
      window.electronAPI?.mouseUp('left');
      this.isDragging = false;
    }
    this.state = STATES.IDLE;
    this.renderer.update(this.x, this.y, 'idle');
  }
}
