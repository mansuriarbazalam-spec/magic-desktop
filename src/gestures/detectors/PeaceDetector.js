/**
 * PeaceDetector — Detects the V / peace sign (index and middle fingers
 * extended, thumb / ring / pinky curled). Used for double-click.
 *
 * Emits: "gesture:peace" { hand, position, screenPosition, state }
 */
import { distance } from '../../utils/MathUtils.js';
import { GestureConfig } from '../GestureConfig.js';
import bus from '../../core/EventBus.js';
import CoordinateMapper from '../../core/CoordinateMapper.js';

// Landmark indices
const THUMB_TIP = 4;
const THUMB_MCP = 2;
const INDEX_TIP = 8;
const INDEX_MCP = 5;
const MIDDLE_TIP = 12;
const MIDDLE_MCP = 9;
const RING_TIP = 16;
const RING_MCP = 13;
const PINKY_TIP = 20;
const PINKY_MCP = 17;

class PeaceDetector {
  constructor() {
    /** @type {Map<string, boolean>} Per-hand active state */
    this.active = new Map();
  }

  /**
   * Evaluate peace gesture for one hand.
   * @param {Array<{x:number,y:number,z:number}>} landmarks
   * @param {string} handedness
   */
  detect(landmarks, handedness) {
    const indexExtended =
      distance(landmarks[INDEX_TIP], landmarks[INDEX_MCP]) >
      GestureConfig.PEACE_EXTENSION_THRESHOLD;

    const middleExtended =
      distance(landmarks[MIDDLE_TIP], landmarks[MIDDLE_MCP]) >
      GestureConfig.PEACE_EXTENSION_THRESHOLD;

    const ringCurled =
      distance(landmarks[RING_TIP], landmarks[RING_MCP]) <
      GestureConfig.PEACE_CURL_THRESHOLD;

    const pinkyCurled =
      distance(landmarks[PINKY_TIP], landmarks[PINKY_MCP]) <
      GestureConfig.PEACE_CURL_THRESHOLD;

    const thumbCurled =
      distance(landmarks[THUMB_TIP], landmarks[THUMB_MCP]) <
      GestureConfig.PEACE_CURL_THRESHOLD;

    const isPeace =
      indexExtended && middleExtended && ringCurled && pinkyCurled && thumbCurled;

    const wasActive = this.active.get(handedness) || false;

    if (isPeace) {
      // Use midpoint between index and middle tips as the gesture position
      const position = {
        x: (landmarks[INDEX_TIP].x + landmarks[MIDDLE_TIP].x) / 2,
        y: (landmarks[INDEX_TIP].y + landmarks[MIDDLE_TIP].y) / 2,
      };
      const screenPosition = CoordinateMapper.toScreen(position);

      if (!wasActive) {
        this.active.set(handedness, true);
        bus.emit('gesture:peace', {
          hand: handedness,
          position,
          screenPosition,
          state: 'start',
        });
      } else {
        bus.emit('gesture:peace', {
          hand: handedness,
          position,
          screenPosition,
          state: 'hold',
        });
      }
    } else if (wasActive) {
      this.active.set(handedness, false);
      bus.emit('gesture:peace', {
        hand: handedness,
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

export { PeaceDetector };
