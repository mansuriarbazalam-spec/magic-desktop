/**
 * ScrollDetector — Detects open-palm push/pull along the z-axis (depth).
 *
 * The user holds an open hand (at least 4 fingers extended) and moves it
 * toward or away from the camera. The z-delta of the palm center drives
 * scroll events.
 *
 * Emits: "gesture:scroll" { hand, direction, delta, position, screenPosition }
 */
import { distance } from '../../utils/MathUtils.js';
import { GestureConfig } from '../GestureConfig.js';
import bus from '../../core/EventBus.js';
import CoordinateMapper from '../../core/CoordinateMapper.js';

const WRIST = 0;
const FINGER_TIPS = [8, 12, 16, 20];  // index, middle, ring, pinky
const FINGER_MCPS = [5, 9, 13, 17];
const PALM_INDICES = [0, 5, 9, 13, 17]; // wrist + MCPs

class ScrollDetector {
  constructor() {
    /**
     * Per-hand previous palm z value.
     * @type {Map<string, number|null>}
     */
    this.prevPalmZ = new Map();
  }

  /**
   * Count how many of the four non-thumb fingers are extended.
   * A finger is extended when its tip is farther from the wrist than its MCP.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @returns {number}
   */
  _countExtendedFingers(landmarks) {
    const wrist = landmarks[WRIST];
    let count = 0;
    for (let i = 0; i < FINGER_TIPS.length; i++) {
      const tipDist = distance(landmarks[FINGER_TIPS[i]], wrist);
      const mcpDist = distance(landmarks[FINGER_MCPS[i]], wrist);
      if (tipDist > mcpDist) {
        count++;
      }
    }
    return count;
  }

  /**
   * Compute palm center from wrist and MCP landmarks.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @returns {{x:number, y:number, z:number}}
   */
  _palmCenter(landmarks) {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (const i of PALM_INDICES) {
      sx += landmarks[i].x;
      sy += landmarks[i].y;
      sz += (landmarks[i].z || 0);
    }
    const n = PALM_INDICES.length;
    return { x: sx / n, y: sy / n, z: sz / n };
  }

  /**
   * Evaluate scroll gesture for one hand.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @param {string} handedness
   */
  detect(landmarks, handedness) {
    const extendedCount = this._countExtendedFingers(landmarks);

    // Need an open palm (at least 4 fingers extended)
    if (extendedCount < 4) {
      this.prevPalmZ.set(handedness, null);
      return;
    }

    const palm = this._palmCenter(landmarks);
    const prevZ = this.prevPalmZ.get(handedness);

    // Store current z for the next frame
    this.prevPalmZ.set(handedness, palm.z);

    // First frame for this hand — nothing to compare yet
    if (prevZ === null || prevZ === undefined) {
      return;
    }

    const zDelta = palm.z - prevZ;

    if (Math.abs(zDelta) > GestureConfig.SCROLL_DEADZONE) {
      const position = { x: palm.x, y: palm.y };
      const screenPosition = CoordinateMapper.toScreen(position);
      const direction = zDelta > 0 ? 'down' : 'up';

      bus.emit('gesture:scroll', {
        hand: handedness,
        direction,
        delta: zDelta * GestureConfig.SCROLL_SPEED_FACTOR,
        position,
        screenPosition,
      });
    }
  }

  /**
   * Reset per-hand state.
   * @param {string} handedness
   */
  reset(handedness) {
    this.prevPalmZ.delete(handedness);
  }
}

export { ScrollDetector };
