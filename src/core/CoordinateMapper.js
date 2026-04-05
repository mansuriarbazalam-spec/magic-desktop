/**
 * CoordinateMapper — Transforms MediaPipe normalized coordinates (0-1)
 * to screen pixel coordinates for DOM-based rendering.
 *
 * MediaPipe delivers landmarks in a 0-1 normalized space.
 * This mapper converts them to viewport pixels with selfie-mode mirroring.
 *
 * Exported as a singleton.
 */

class CoordinateMapper {
  constructor() {
    /** @type {number} */
    this.viewportWidth = window.innerWidth;
    /** @type {number} */
    this.viewportHeight = window.innerHeight;

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  /**
   * Handle window resize to keep viewport dimensions current.
   * @private
   */
  _onResize() {
    this.viewportWidth = window.innerWidth;
    this.viewportHeight = window.innerHeight;
  }

  /**
   * Convert a MediaPipe normalized landmark to screen pixel coordinates.
   * X is mirrored for selfie/mirror mode so the user's left maps to screen-left.
   *
   * @param {{ x: number, y: number, z?: number }} landmark - Normalized landmark (0-1)
   * @returns {{ x: number, y: number }} Pixel position in the viewport
   */
  toScreen(landmark) {
    return {
      x: (1 - landmark.x) * this.viewportWidth,
      y: landmark.y * this.viewportHeight,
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
