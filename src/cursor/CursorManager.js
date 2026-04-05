import bus from '../core/EventBus.js';
import { CursorRenderer } from './CursorRenderer.js';
import { GestureConfig } from '../gestures/GestureConfig.js';

const STATES = {
  IDLE: 'idle',
  POINTING: 'pointing',
  HOVERING: 'hovering',
  CLICKING: 'clicking',
  DRAGGING: 'dragging',
};

export class CursorManager {
  constructor() {
    this.state = STATES.IDLE;
    this.renderer = new CursorRenderer();
    this.x = 0;
    this.y = 0;
    this.target = null;           // DOM element under cursor
    this.pinchStartTime = 0;
    this.pinchStartPos = null;
    this.lastClickTime = 0;
    this.lastClickTarget = null;
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
  }

  init() {
    bus.on('gesture:point', (data) => this.onPoint(data));
    bus.on('gesture:pinch', (data) => this.onPinch(data));
    bus.on('gesture:grab', (data) => this.onGrab(data));
    bus.on('gesture:peace', (data) => this.onPeace(data));
    bus.on('hand:lost', () => this.onHandLost());
  }

  onPoint({ screenPosition }) {
    // Lerp cursor position for smoothness
    const t = 1 - GestureConfig.CURSOR_SMOOTHING;
    this.x += (screenPosition.x - this.x) * t;
    this.y += (screenPosition.y - this.y) * t;

    // Hit test DOM
    this.renderer.update(this.x, this.y, this.state);
    // Temporarily hide cursor element to avoid self-hit
    this.renderer.el.style.display = 'none';
    const target = document.elementFromPoint(this.x, this.y);
    this.renderer.el.style.display = '';

    // Check if target changed (hover enter/leave)
    if (target !== this.target) {
      this.target = target;
      bus.emit('cursor:move', { x: this.x, y: this.y, target });
    }

    // Update state
    if (this.state === STATES.IDLE) {
      this.setState(STATES.POINTING);
    }
    if (this.state === STATES.POINTING && this.isInteractive(target)) {
      this.setState(STATES.HOVERING);
    } else if (this.state === STATES.HOVERING && !this.isInteractive(target)) {
      this.setState(STATES.POINTING);
    }

    // Emit move always
    bus.emit('cursor:move', { x: this.x, y: this.y, target });

    // Handle drag updates
    if (this.state === STATES.DRAGGING) {
      bus.emit('cursor:dragmove', {
        x: this.x, y: this.y,
        deltaX: this.x - this.dragStartX,
        deltaY: this.y - this.dragStartY,
      });
    }
  }

  onPinch({ state, screenPosition }) {
    if (state === 'start') {
      this.pinchStartTime = Date.now();
      this.pinchStartPos = { x: this.x, y: this.y };
      this.setState(STATES.CLICKING);
    } else if (state === 'hold') {
      // Check for drag: pinch held > threshold while moving
      if (!this.isDragging && Date.now() - this.pinchStartTime > GestureConfig.PINCH_HOLD_TIME) {
        this.isDragging = true;
        this.dragStartX = this.x;
        this.dragStartY = this.y;
        this.setState(STATES.DRAGGING);
        bus.emit('cursor:dragstart', { x: this.x, y: this.y, target: this.target });
      }
    } else if (state === 'end') {
      if (this.isDragging) {
        bus.emit('cursor:dragend', { x: this.x, y: this.y, target: this.target });
        this.isDragging = false;
      } else {
        // It was a click
        this.handleClick();
      }
      this.setState(STATES.POINTING);
    }
  }

  onGrab({ state, screenPosition }) {
    if (state === 'start' || state === 'hold') {
      if (!this.isDragging) {
        this.isDragging = true;
        this.dragStartX = this.x;
        this.dragStartY = this.y;
        this.setState(STATES.DRAGGING);
        bus.emit('cursor:dragstart', { x: this.x, y: this.y, target: this.target });
      }
    } else if (state === 'end') {
      if (this.isDragging) {
        bus.emit('cursor:dragend', { x: this.x, y: this.y, target: this.target });
        this.isDragging = false;
      }
      this.setState(STATES.POINTING);
    }
  }

  onPeace({ state }) {
    if (state === 'start') {
      // Peace = double click
      bus.emit('cursor:doubleclick', { x: this.x, y: this.y, target: this.target });
    }
  }

  handleClick() {
    const now = Date.now();
    if (now - this.lastClickTime < GestureConfig.CLICK_COOLDOWN) return;

    // Check for double-click
    if (now - this.lastClickTime < GestureConfig.DOUBLE_CLICK_WINDOW && this.target === this.lastClickTarget) {
      bus.emit('cursor:doubleclick', { x: this.x, y: this.y, target: this.target });
    } else {
      bus.emit('cursor:click', { x: this.x, y: this.y, target: this.target, button: 'left' });
    }

    this.lastClickTime = now;
    this.lastClickTarget = this.target;
  }

  onHandLost() {
    this.setState(STATES.IDLE);
    if (this.isDragging) {
      bus.emit('cursor:dragend', { x: this.x, y: this.y, target: this.target });
      this.isDragging = false;
    }
  }

  setState(newState) {
    this.state = newState;
    this.renderer.update(this.x, this.y, newState);
  }

  isInteractive(el) {
    if (!el) return false;
    return !!(
      el.closest('.desktop-icon') ||
      el.closest('.window') ||
      el.closest('.taskbar') ||
      el.closest('.start-menu') ||
      el.closest('.context-menu') ||
      el.closest('.key') ||
      el.closest('button') ||
      el.closest('a') ||
      el.closest('input') ||
      el.closest('[data-interactive]')
    );
  }
}
