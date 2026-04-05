/**
 * HandVisualizer — Debug overlay that draws hand skeletons on
 * #hand-debug-canvas. Hidden by default; toggled via "debug:toggle".
 *
 * Subscribes to "hand:update" and renders 21 landmark dots plus
 * bone connections per hand, color-coded by finger.
 */

import bus from '../core/EventBus.js';
import coordinateMapper from '../core/CoordinateMapper.js';
import {
  HAND_CONNECTIONS,
  FINGER_COLORS,
  LANDMARK_RADIUS,
  CONNECTION_WIDTH,
} from '../utils/Constants.js';

/**
 * Map a connection to its finger color based on which landmark indices
 * it involves. Returns the appropriate color string.
 * @param {number[]} connection - [startIdx, endIdx]
 * @returns {string} CSS color
 */
function getConnectionColor(connection) {
  const [a, b] = connection;
  const max = Math.max(a, b);

  // Thumb: landmarks 1-4
  if (max >= 1 && max <= 4 && a <= 4) return FINGER_COLORS.thumb;
  // Index: landmarks 5-8
  if (max >= 5 && max <= 8 && a <= 8) return FINGER_COLORS.index;
  // Middle: landmarks 9-12
  if (max >= 9 && max <= 12 && a <= 12) return FINGER_COLORS.middle;
  // Ring: landmarks 13-16
  if (max >= 13 && max <= 16 && a <= 16) return FINGER_COLORS.ring;
  // Pinky: landmarks 17-20
  if (max >= 17 && max <= 20 && a <= 20) return FINGER_COLORS.pinky;

  // Palm connections (wrist to finger base, or cross-palm)
  return '#aaaaaa';
}

/**
 * Determine the dot color for a given landmark index.
 * @param {number} index - Landmark index (0-20)
 * @returns {string} CSS color
 */
function getLandmarkColor(index) {
  if (index === 0) return '#ffffff'; // wrist
  if (index <= 4) return FINGER_COLORS.thumb;
  if (index <= 8) return FINGER_COLORS.index;
  if (index <= 12) return FINGER_COLORS.middle;
  if (index <= 16) return FINGER_COLORS.ring;
  if (index <= 20) return FINGER_COLORS.pinky;
  return '#aaaaaa';
}

class HandVisualizer {
  constructor() {
    /** @type {HTMLCanvasElement|null} */
    this.canvas = null;
    /** @type {CanvasRenderingContext2D|null} */
    this.ctx = null;
    /** @type {boolean} */
    this.visible = false;

    this._init();
  }

  /**
   * Set up the canvas reference and event listeners.
   * @private
   */
  _init() {
    // Defer DOM access until the document is ready
    const setup = () => {
      this.canvas = document.getElementById('hand-debug-canvas');
      if (this.canvas) {
        this.ctx = this.canvas.getContext('2d');
        this._resizeCanvas();
        window.addEventListener('resize', () => this._resizeCanvas());
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', setup);
    } else {
      setup();
    }

    // Subscribe to hand tracking data
    bus.on('hand:update', (data) => this._onHandUpdate(data));

    // Toggle visibility
    bus.on('debug:toggle', () => this._toggle());
  }

  /**
   * Keep the canvas dimensions in sync with the viewport.
   * @private
   */
  _resizeCanvas() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  /**
   * Toggle the debug overlay on/off.
   * @private
   */
  _toggle() {
    this.visible = !this.visible;
    if (this.canvas) {
      this.canvas.style.display = this.visible ? 'block' : 'none';
    }
    // Clear when hiding
    if (!this.visible && this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  /**
   * Handle incoming hand data and redraw the skeleton overlay.
   * @param {{ hands: Array<{ landmarks: Array<{x:number,y:number,z:number}>, handedness: string }> }} data
   * @private
   */
  _onHandUpdate(data) {
    if (!this.visible || !this.ctx || !this.canvas) return;

    // Clear previous frame
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (const hand of data.hands) {
      this._drawHand(hand.landmarks);
    }
  }

  /**
   * Draw a single hand's skeleton (connections then dots on top).
   * @param {{ x: number, y: number, z: number }[]} landmarks - 21 landmarks in normalized coords
   * @private
   */
  _drawHand(landmarks) {
    // Convert all landmarks to screen coordinates once
    const screenPoints = landmarks.map(lm => coordinateMapper.toScreen(lm));

    // Draw bone connections first (under the dots)
    for (const connection of HAND_CONNECTIONS) {
      const [startIdx, endIdx] = connection;
      const start = screenPoints[startIdx];
      const end = screenPoints[endIdx];

      this.ctx.beginPath();
      this.ctx.moveTo(start.x, start.y);
      this.ctx.lineTo(end.x, end.y);
      this.ctx.strokeStyle = getConnectionColor(connection);
      this.ctx.lineWidth = CONNECTION_WIDTH;
      this.ctx.stroke();
    }

    // Draw landmark dots on top
    for (let i = 0; i < screenPoints.length; i++) {
      const pt = screenPoints[i];
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, LANDMARK_RADIUS, 0, Math.PI * 2);
      this.ctx.fillStyle = getLandmarkColor(i);
      this.ctx.fill();
    }
  }
}

export default new HandVisualizer();
