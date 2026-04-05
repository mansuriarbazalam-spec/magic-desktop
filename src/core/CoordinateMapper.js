/**
 * CoordinateMapper — Transforms MediaPipe normalized coordinates (0-1)
 * to screen pixel coordinates.
 *
 * MediaPipe delivers landmarks in a 0-1 normalized space.
 * This mapper converts them to full-screen pixels (real OS resolution)
 * with selfie-mode mirroring.
 *
 * In Electron, screen size comes from the main process via IPC.
 * Falls back to window.innerWidth/Height when not running in Electron.
 *
 * Exported as a singleton.
 */

class CoordinateMapper {
  constructor() {
    const w = typeof window !== 'undefined' ? window : { innerWidth: 1920, innerHeight: 1080 };
    /** @type {number} Real screen width in pixels */
    this.screenWidth = w.innerWidth || 1920;
    /** @type {number} Real screen height in pixels */
    this.screenHeight = w.innerHeight || 1080;

    // Keep viewport dimensions for legacy compat
    /** @type {number} */
    this.viewportWidth = this.screenWidth;
    /** @type {number} */
    this.viewportHeight = this.screenHeight;

    if (typeof window !== 'undefined') {
      this._onResize = this._onResize.bind(this);
      window.addEventListener('resize', this._onResize);
    }
  }

  /**
   * Initialize screen dimensions from Electron IPC or fall back to viewport.
   * Must be called before any toScreen() calls for accurate mapping.
   */
  async init() {
    if (typeof window === 'undefined') return;
    const size = await window.electronAPI?.getScreenSize();
    if (size) {
      this.screenWidth = size.width;
      this.screenHeight = size.height;
    } else {
      this.screenWidth = window.innerWidth || 1920;
      this.screenHeight = window.innerHeight || 1080;
    }
  }

  /**
   * Handle window resize to keep viewport dimensions current.
   * Screen size (OS resolution) does not change on window resize.
   * @private
   */
  _onResize() {
    this.viewportWidth = window.innerWidth;
    this.viewportHeight = window.innerHeight;
  }

  /**
   * Convert a MediaPipe normalized landmark to screen pixel coordinates.
   * Maps to the full OS screen resolution, not just the viewport.
   * X is mirrored for selfie/mirror mode so the user's left maps to screen-left.
   *
   * @param {{ x: number, y: number, z?: number }} landmark - Normalized landmark (0-1)
   * @returns {{ x: number, y: number }} Pixel position on the real screen
   */
  toScreen(landmark) {
    return {
      x: (1 - landmark.x) * this.screenWidth,
      y: landmark.y * this.screenHeight,
    };
  }

  /**
   * Extract a normalized depth value from a landmark.
   * MediaPipe z values are negative when closer to the camera, so we negate
   * to produce a value where larger positive = closer.
   *
   * @param {{ x: number, y: number, z: number }} landmark
   * @returns {number} Normalized depth (larger positive = closer to camera)
   */
  toDepth(landmark) {
    return -landmark.z;
  }
}

export default new CoordinateMapper();
