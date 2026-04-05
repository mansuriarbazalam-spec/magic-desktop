/**
 * HandTracker — Wraps MediaPipe HandLandmarker to detect and track
 * hands in each video frame.
 *
 * Listens for "camera:ready", then runs a requestAnimationFrame loop
 * that emits smoothed "hand:update" events (and "hand:lost" when a
 * hand disappears between frames).
 */

import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import bus from '../core/EventBus.js';
import { LandmarkSmoother } from './SmoothingFilter.js';

/** CDN paths for MediaPipe WASM runtime and model. */
const WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const MODEL_PATH = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

class HandTracker {
  constructor() {
    /** @type {HandLandmarker|null} */
    this.handLandmarker = null;
    /** @type {HTMLVideoElement|null} */
    this.video = null;
    /** @type {number} */
    this.animationFrameId = 0;
    /** @type {boolean} */
    this.running = false;

    /**
     * One LandmarkSmoother per hand slot (up to 2 hands).
     * @type {LandmarkSmoother[]}
     */
    this.smoothers = [new LandmarkSmoother(), new LandmarkSmoother()];

    /**
     * Track handedness from previous frame to detect hand loss.
     * @type {string[]}
     */
    this._previousHandedness = [];

    // Bind to camera-ready event
    bus.on('camera:ready', ({ video }) => this._onCameraReady(video));
  }

  /**
   * Initialize the MediaPipe HandLandmarker model.
   * @returns {Promise<void>}
   */
  async init() {
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);

    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MODEL_PATH,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  }

  /**
   * Called when the camera is ready. Initializes the model (if not yet
   * initialized) and starts the detection loop.
   * @param {HTMLVideoElement} video
   * @private
   */
  async _onCameraReady(video) {
    this.video = video;

    if (!this.handLandmarker) {
      try {
        await this.init();
      } catch (err) {
        bus.emit('hud:message', {
          type: 'error',
          text: 'Failed to load hand tracking model: ' + (err.message || err),
        });
        return;
      }
    }

    this.start();
  }

  /**
   * Begin the requestAnimationFrame detection loop.
   */
  start() {
    if (this.running) return;
    this.running = true;
    this._detect();
  }

  /**
   * Stop the detection loop.
   */
  stop() {
    this.running = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = 0;
    }
  }

  /**
   * Core detection loop. Runs once per animation frame.
   * @private
   */
  _detect() {
    if (!this.running || !this.video || !this.handLandmarker) return;

    // Only process when the video has a new frame
    if (this.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      const timestamp = performance.now();
      const results = this.handLandmarker.detectForVideo(this.video, timestamp);

      this._processResults(results, timestamp);
    }

    this.animationFrameId = requestAnimationFrame(() => this._detect());
  }

  /**
   * Process detection results: smooth landmarks, detect hand loss, emit events.
   * @param {Object} results - MediaPipe detection results
   * @param {number} timestamp - Current frame timestamp (ms)
   * @private
   */
  _processResults(results, timestamp) {
    const timestampSec = timestamp / 1000;
    const currentHandedness = [];
    const hands = [];

    if (results.landmarks && results.landmarks.length > 0) {
      for (let i = 0; i < results.landmarks.length; i++) {
        const rawLandmarks = results.landmarks[i];
        const handedness =
          results.handednesses[i]?.[0]?.categoryName || 'Unknown';

        currentHandedness.push(handedness);

        // Pick the smoother slot for this hand index
        const smoothed = this.smoothers[i].smooth(rawLandmarks, timestampSec);

        hands.push({
          landmarks: smoothed,
          handedness,
        });
      }
    }

    // Detect hand loss: any handedness present last frame but missing now
    for (const prevHand of this._previousHandedness) {
      if (!currentHandedness.includes(prevHand)) {
        // Reset the smoother for the lost hand slot
        const lostIndex = this._previousHandedness.indexOf(prevHand);
        if (lostIndex < this.smoothers.length) {
          this.smoothers[lostIndex].reset();
        }
        bus.emit('hand:lost', { handedness: prevHand });
      }
    }

    // Always emit hand:update (even with empty hands array so consumers
    // know tracking is active but no hands are visible)
    bus.emit('hand:update', { hands });

    this._previousHandedness = currentHandedness;
  }
}

export default new HandTracker();
