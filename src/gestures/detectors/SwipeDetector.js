/**
 * SwipeDetector — Detects fast horizontal or vertical palm movement.
 *
 * Tracks the wrist landmark across frames, computes velocity, and fires
 * a swipe event when the velocity exceeds the configured threshold.
 * A cooldown prevents rapid re-triggering.
 *
 * Emits: "gesture:swipe" { hand, direction, velocity }
 */
import { GestureConfig } from '../GestureConfig.js';
import bus from '../../core/EventBus.js';

const WRIST = 0;
const SWIPE_COOLDOWN = 500; // ms

class SwipeDetector {
  constructor() {
    /**
     * Per-hand tracking state.
     * @type {Map<string, { prevPos: {x:number,y:number}|null, prevTime: number, cooldownUntil: number }>}
     */
    this.state = new Map();
  }

  /**
   * @param {string} handedness
   * @returns {{ prevPos: {x:number,y:number}|null, prevTime: number, cooldownUntil: number }}
   */
  _getState(handedness) {
    if (!this.state.has(handedness)) {
      this.state.set(handedness, {
        prevPos: null,
        prevTime: 0,
        cooldownUntil: 0,
      });
    }
    return this.state.get(handedness);
  }

  /**
   * Evaluate swipe gesture for one hand.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @param {string} handedness
   */
  detect(landmarks, handedness) {
    const now = performance.now();
    const s = this._getState(handedness);
    const wrist = landmarks[WRIST];
    const currentPos = { x: wrist.x, y: wrist.y };

    if (s.prevPos === null) {
      s.prevPos = currentPos;
      s.prevTime = now;
      return;
    }

    const dt = (now - s.prevTime) / 1000; // seconds
    if (dt <= 0) {
      s.prevPos = currentPos;
      s.prevTime = now;
      return;
    }

    const vx = (currentPos.x - s.prevPos.x) / dt;
    const vy = (currentPos.y - s.prevPos.y) / dt;
    const speed = Math.sqrt(vx * vx + vy * vy);

    // Update tracking state for the next frame
    s.prevPos = currentPos;
    s.prevTime = now;

    // Still in cooldown period
    if (now < s.cooldownUntil) {
      return;
    }

    if (speed > GestureConfig.SWIPE_MIN_VELOCITY) {
      let direction;
      if (Math.abs(vx) > Math.abs(vy)) {
        direction = vx > 0 ? 'right' : 'left';
      } else {
        direction = vy > 0 ? 'down' : 'up';
      }

      s.cooldownUntil = now + SWIPE_COOLDOWN;

      bus.emit('gesture:swipe', {
        hand: handedness,
        direction,
        velocity: { x: vx, y: vy, magnitude: speed },
      });
    }
  }

  /**
   * Reset per-hand state.
   * @param {string} handedness
   */
  reset(handedness) {
    this.state.delete(handedness);
  }
}

export { SwipeDetector };
