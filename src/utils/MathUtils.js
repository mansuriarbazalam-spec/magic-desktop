/**
 * MathUtils — Vector math helpers used across tracking and gesture modules.
 */

/**
 * Euclidean distance between two 3D points.
 * @param {{ x: number, y: number, z: number }} a
 * @param {{ x: number, y: number, z: number }} b
 * @returns {number}
 */
export function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z || 0) - (b.z || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * 2D Euclidean distance (x and y only).
 * @param {{ x: number, y: number }} a
 * @param {{ x: number, y: number }} b
 * @returns {number}
 */
export function distance2D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Linear interpolation between two values.
 * @param {number} a - Start value
 * @param {number} b - End value
 * @param {number} t - Interpolation factor (0-1)
 * @returns {number}
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Clamp a value between min and max.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Magnitude (length) of a vector.
 * @param {{ x: number, y: number, z?: number }} v
 * @returns {number}
 */
export function magnitude(v) {
  const z = v.z || 0;
  return Math.sqrt(v.x * v.x + v.y * v.y + z * z);
}

/**
 * Return a unit vector in the same direction.
 * @param {{ x: number, y: number, z?: number }} v
 * @returns {{ x: number, y: number, z: number }}
 */
export function normalize(v) {
  const mag = magnitude(v);
  if (mag === 0) return { x: 0, y: 0, z: 0 };
  return {
    x: v.x / mag,
    y: v.y / mag,
    z: (v.z || 0) / mag,
  };
}

/**
 * Angle in radians between two 2D points (measured from a to b).
 * @param {{ x: number, y: number }} a
 * @param {{ x: number, y: number }} b
 * @returns {number} Angle in radians
 */
export function angle2D(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/**
 * Midpoint between two points.
 * @param {{ x: number, y: number, z?: number }} a
 * @param {{ x: number, y: number, z?: number }} b
 * @returns {{ x: number, y: number, z: number }}
 */
export function midpoint(a, b) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: ((a.z || 0) + (b.z || 0)) / 2,
  };
}
