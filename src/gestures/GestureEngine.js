/**
 * GestureEngine — Orchestrates all gesture detectors each frame.
 *
 * Listens to "hand:update" events on the EventBus, iterates over every
 * detected hand, and runs each detector. When a hand is lost the engine
 * resets per-hand state in every detector.
 */
import bus from '../core/EventBus.js';
import { PointDetector } from './detectors/PointDetector.js';
import { PinchDetector } from './detectors/PinchDetector.js';
import { GrabDetector } from './detectors/GrabDetector.js';
import { ScrollDetector } from './detectors/ScrollDetector.js';
import { SwipeDetector } from './detectors/SwipeDetector.js';
import { PeaceDetector } from './detectors/PeaceDetector.js';

class GestureEngine {
  constructor() {
    /** @type {Array<{detect: Function, reset: Function}>} */
    this.detectors = [
      new PointDetector(),
      new PinchDetector(),
      new GrabDetector(),
      new ScrollDetector(),
      new SwipeDetector(),
      new PeaceDetector(),
    ];
  }

  /**
   * Wire up EventBus listeners. Call once at application startup.
   */
  init() {
    bus.on('hand:update', (data) => this.update(data));
    bus.on('hand:lost', (data) => this.reset(data.handedness));
  }

  /**
   * Run every detector against every tracked hand.
   * @param {{ hands: Array<{ landmarks: Array, handedness: string }> }} param0
   */
  update({ hands }) {
    for (const hand of hands) {
      for (const detector of this.detectors) {
        detector.detect(hand.landmarks, hand.handedness);
      }
    }
  }

  /**
   * Reset per-hand state in all detectors (e.g. when tracking is lost).
   * @param {string} handedness - "Left" or "Right"
   */
  reset(handedness) {
    for (const detector of this.detectors) {
      detector.reset(handedness);
    }
  }
}

export { GestureEngine };
