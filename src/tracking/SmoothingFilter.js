/**
 * SmoothingFilter — One Euro Filter for low-latency signal smoothing.
 *
 * Smooth when the hand is still, responsive when it moves fast.
 * Based on the 1-Euro Filter paper by Casiez, Roussel & Vogel (2012).
 *
 * Also exports LandmarkSmoother which manages 63 filter instances
 * (21 landmarks x 3 axes) for a single hand.
 */

/**
 * Simple low-pass filter used internally by OneEuroFilter.
 */
class LowPassFilter {
  constructor() {
    /** @type {number|null} */
    this.previousValue = null;
  }

  /**
   * Apply low-pass filtering.
   * @param {number} value - Raw input
   * @param {number} alpha - Smoothing coefficient (0-1, lower = smoother)
   * @returns {number} Filtered value
   */
  filter(value, alpha) {
    if (this.previousValue === null) {
      this.previousValue = value;
      return value;
    }
    const result = alpha * value + (1 - alpha) * this.previousValue;
    this.previousValue = result;
    return result;
  }

  reset() {
    this.previousValue = null;
  }
}

/**
 * One Euro Filter — adaptive low-pass filter that trades off jitter
 * reduction against lag based on signal speed.
 */
export class OneEuroFilter {
  /**
   * @param {number} [minCutoff=1.0] - Minimum cutoff frequency (Hz). Lower = smoother when still.
   * @param {number} [beta=0.007] - Speed coefficient. Higher = less lag when moving fast.
   * @param {number} [dCutoff=1.0] - Cutoff frequency for the derivative filter.
   */
  constructor(minCutoff = 1.0, beta = 0.007, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;

    this._xFilter = new LowPassFilter();
    this._dxFilter = new LowPassFilter();
    this._lastTimestamp = null;
  }

  /**
   * Compute the smoothing factor alpha from cutoff frequency and sample rate.
   * @param {number} rate - Sample rate (Hz)
   * @param {number} cutoff - Cutoff frequency (Hz)
   * @returns {number} Alpha coefficient (0-1)
   * @private
   */
  _alpha(rate, cutoff) {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    const te = 1.0 / rate;
    return 1.0 / (1.0 + tau / te);
  }

  /**
   * Filter a single scalar value.
   * @param {number} x - Raw input value
   * @param {number} timestamp - Timestamp in seconds
   * @returns {number} Smoothed value
   */
  filter(x, timestamp) {
    if (this._lastTimestamp === null) {
      this._lastTimestamp = timestamp;
      this._xFilter.filter(x, 1.0);
      this._dxFilter.filter(0, 1.0);
      return x;
    }

    const dt = timestamp - this._lastTimestamp;
    this._lastTimestamp = timestamp;

    // Guard against zero or negative dt
    const rate = dt > 0 ? 1.0 / dt : 60;

    // Estimate derivative (speed)
    const dx = (x - (this._xFilter.previousValue ?? x)) * rate;
    const edx = this._dxFilter.filter(dx, this._alpha(rate, this.dCutoff));

    // Adaptive cutoff based on speed
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);

    return this._xFilter.filter(x, this._alpha(rate, cutoff));
  }

  /** Reset filter state (e.g., when a hand reappears after being lost). */
  reset() {
    this._xFilter.reset();
    this._dxFilter.reset();
    this._lastTimestamp = null;
  }
}

/**
 * LandmarkSmoother — Manages 63 OneEuroFilter instances (21 landmarks x 3 axes)
 * to smooth all landmarks of a single tracked hand.
 */
export class LandmarkSmoother {
  /**
   * @param {number} [minCutoff=1.0]
   * @param {number} [beta=0.007]
   * @param {number} [dCutoff=1.0]
   */
  constructor(minCutoff = 1.0, beta = 0.007, dCutoff = 1.0) {
    /** @type {OneEuroFilter[]} 21 landmarks x 3 axes = 63 filters */
    this.filters = [];
    for (let i = 0; i < 21 * 3; i++) {
      this.filters.push(new OneEuroFilter(minCutoff, beta, dCutoff));
    }
  }

  /**
   * Smooth an array of 21 hand landmarks.
   * @param {{ x: number, y: number, z: number }[]} landmarks - Raw landmarks from MediaPipe
   * @param {number} timestamp - Timestamp in seconds
   * @returns {{ x: number, y: number, z: number }[]} Smoothed landmarks
   */
  smooth(landmarks, timestamp) {
    return landmarks.map((lm, i) => ({
      x: this.filters[i * 3].filter(lm.x, timestamp),
      y: this.filters[i * 3 + 1].filter(lm.y, timestamp),
      z: this.filters[i * 3 + 2].filter(lm.z, timestamp),
    }));
  }

  /** Reset all filters (call when the hand is lost and reappears). */
  reset() {
    this.filters.forEach(f => f.reset());
  }
}
