/**
 * PinchDetector — Detects a thumb-tip to index-tip pinch.
 *
 * State machine per hand: idle -> start -> hold -> end
 *
 * Emits: "gesture:pinch" { hand, position, screenPosition, state, duration }
 */
import { distance } from '../../utils/MathUtils.js';
import { GestureConfig } from '../GestureConfig.js';
import bus from '../../core/EventBus.js';
import CoordinateMapper from '../../core/CoordinateMapper.js';

const THUMB_TIP = 4;
const INDEX_TIP = 8;

class PinchDetector {
  constructor() {
    /**
     * Per-hand state: { active: boolean, startTime: number }
     * @type {Map<string, { active: boolean, startTime: number }>}
     */
    this.state = new Map();
  }

  /**
   * @param {string} handedness
   * @returns {{ active: boolean, startTime: number }}
   */
  _getState(handedness) {
    if (!this.state.has(handedness)) {
      this.state.set(handedness, { active: false, startTime: 0 });
    }
    return this.state.get(handedness);
  }

  /**
   * Evaluate pinch gesture for one hand.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @param {string} handedness
   */
  detect(landmarks, handedness) {
    const thumbTip = landmarks[THUMB_TIP];
    const indexTip = landmarks[INDEX_TIP];
    const dist = distance(thumbTip, indexTip);

    const s = this._getState(handedness);

    // Midpoint between thumb and index serves as the pinch position
    const position = {
      x: (thumbTip.x + indexTip.x) / 2,
      y: (thumbTip.y + indexTip.y) / 2,
    };
    const screenPosition = CoordinateMapper.toScreen(position);

    if (!s.active && dist < GestureConfig.PINCH_THRESHOLD) {
      // Transition: idle -> start
      s.active = true;
      s.startTime = performance.now();

      bus.emit('gesture:pinch', {
        hand: handedness,
        position,
        screenPosition,
        state: 'start',
        duration: 0,
      });
    } else if (s.active && dist < GestureConfig.PINCH_RELEASE) {
      // Transition: start/hold -> hold
      const duration = performance.now() - s.startTime;

      bus.emit('gesture:pinch', {
        hand: handedness,
        position,
        screenPosition,
        state: 'hold',
        duration,
      });
    } else if (s.active && dist >= GestureConfig.PINCH_RELEASE) {
      // Transition: active -> end
      const duration = performance.now() - s.startTime;
      s.active = false;

      bus.emit('gesture:pinch', {
        hand: handedness,
        position,
        screenPosition,
        state: 'end',
        duration,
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

export { PinchDetector };
