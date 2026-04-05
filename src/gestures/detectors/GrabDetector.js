/**
 * GrabDetector — Detects a full fist (all fingers curled toward the palm).
 *
 * Curl is measured per finger as the ratio of tip-to-wrist distance over
 * MCP-to-wrist distance. When enough fingers are curled the gesture fires.
 *
 * Emits: "gesture:grab" { hand, position, screenPosition, state }
 */
import { distance } from '../../utils/MathUtils.js';
import { GestureConfig } from '../GestureConfig.js';
import bus from '../../core/EventBus.js';
import CoordinateMapper from '../../core/CoordinateMapper.js';

const WRIST = 0;
const FINGER_TIPS = [4, 8, 12, 16, 20];
const FINGER_MCPS = [2, 5, 9, 13, 17];

class GrabDetector {
  constructor() {
    /** @type {Map<string, boolean>} Per-hand active state */
    this.active = new Map();
  }

  /**
   * Compute the palm center as the average of the wrist and all finger MCPs.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @returns {{x:number, y:number}}
   */
  _palmCenter(landmarks) {
    const indices = [WRIST, ...FINGER_MCPS];
    let sx = 0;
    let sy = 0;
    for (const i of indices) {
      sx += landmarks[i].x;
      sy += landmarks[i].y;
    }
    return { x: sx / indices.length, y: sy / indices.length };
  }

  /**
   * Evaluate grab gesture for one hand.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @param {string} handedness
   */
  detect(landmarks, handedness) {
    const wrist = landmarks[WRIST];
    let curledCount = 0;

    for (let i = 0; i < FINGER_TIPS.length; i++) {
      const tipDist = distance(landmarks[FINGER_TIPS[i]], wrist);
      const mcpDist = distance(landmarks[FINGER_MCPS[i]], wrist);

      // Avoid division by zero
      const curlRatio = mcpDist > 0 ? tipDist / mcpDist : 1;

      if (curlRatio < GestureConfig.GRAB_CURL_THRESHOLD) {
        curledCount++;
      }
    }

    const isGrab = curledCount >= GestureConfig.GRAB_MIN_FINGERS;
    const wasActive = this.active.get(handedness) || false;

    const position = this._palmCenter(landmarks);
    const screenPosition = CoordinateMapper.toScreen(position);

    if (isGrab && !wasActive) {
      this.active.set(handedness, true);
      bus.emit('gesture:grab', {
        hand: handedness,
        position,
        screenPosition,
        state: 'start',
      });
    } else if (isGrab && wasActive) {
      bus.emit('gesture:grab', {
        hand: handedness,
        position,
        screenPosition,
        state: 'hold',
      });
    } else if (!isGrab && wasActive) {
      this.active.set(handedness, false);
      bus.emit('gesture:grab', {
        hand: handedness,
        position,
        screenPosition,
        state: 'end',
      });
    }
  }

  /**
   * Reset per-hand state.
   * @param {string} handedness
   */
  reset(handedness) {
    this.active.delete(handedness);
  }
}

export { GrabDetector };
