/**
 * PointDetector — Detects the pointing gesture (index finger extended,
 * all other fingers curled). This is the primary cursor-driving gesture
 * and fires every frame when active.
 *
 * Emits: "gesture:point" { hand, position, screenPosition }
 */
import { distance } from '../../utils/MathUtils.js';
import { GestureConfig } from '../GestureConfig.js';
import bus from '../../core/EventBus.js';
import CoordinateMapper from '../../core/CoordinateMapper.js';

// MediaPipe landmark indices
const INDEX_TIP = 8;
const INDEX_MCP = 5;
const MIDDLE_TIP = 12;
const MIDDLE_MCP = 9;
const RING_TIP = 16;
const RING_MCP = 13;
const PINKY_TIP = 20;
const PINKY_MCP = 17;

class PointDetector {
  constructor() {
    /** @type {Map<string, boolean>} Per-hand active state */
    this.active = new Map();
  }

  /**
   * Evaluate the pointing gesture for one hand.
   * @param {Array<{x:number,y:number,z:number}>} landmarks - 21 hand landmarks
   * @param {string} handedness - "Left" or "Right"
   */
  detect(landmarks, handedness) {
    const indexExtended =
      distance(landmarks[INDEX_TIP], landmarks[INDEX_MCP]) >
      GestureConfig.POINT_INDEX_EXTENSION;

    const middleCurled =
      distance(landmarks[MIDDLE_TIP], landmarks[MIDDLE_MCP]) <
      GestureConfig.POINT_OTHER_CURL;
    const ringCurled =
      distance(landmarks[RING_TIP], landmarks[RING_MCP]) <
      GestureConfig.POINT_OTHER_CURL;
    const pinkyCurled =
      distance(landmarks[PINKY_TIP], landmarks[PINKY_MCP]) <
      GestureConfig.POINT_OTHER_CURL;

    const isPointing = indexExtended && middleCurled && ringCurled && pinkyCurled;

    if (isPointing) {
      const tip = landmarks[INDEX_TIP];
      const position = { x: tip.x, y: tip.y };
      const screenPosition = CoordinateMapper.toScreen(tip);

      this.active.set(handedness, true);

      bus.emit('gesture:point', {
        hand: handedness,
        position,
        screenPosition,
      });
    } else if (this.active.get(handedness)) {
      this.active.set(handedness, false);
    }
  }

  /**
   * Reset per-hand state when tracking is lost.
   * @param {string} handedness
   */
  reset(handedness) {
    this.active.delete(handedness);
  }
}

export { PointDetector };
