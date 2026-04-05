import { describe, it, expect } from 'vitest';
import { OneEuroFilter, LandmarkSmoother } from '../src/tracking/SmoothingFilter.js';

describe('OneEuroFilter', () => {
  it('returns input unchanged on first call', () => {
    const filter = new OneEuroFilter();
    const result = filter.filter(5.0, 0);
    expect(result).toBe(5.0);
  });

  it('smooths subsequent values toward target', () => {
    const filter = new OneEuroFilter(1.0, 0.007, 1.0);
    filter.filter(0, 0);
    const result = filter.filter(10, 0.016); // jump to 10
    // Should be between 0 and 10 (smoothed, not instant)
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThan(10);
  });

  it('converges to target over multiple frames', () => {
    const filter = new OneEuroFilter(1.0, 0.007, 1.0);
    filter.filter(0, 0);
    let value;
    for (let i = 1; i <= 60; i++) {
      value = filter.filter(10, i * 0.016);
    }
    // After 60 frames (~1 second), should be close to 10
    expect(value).toBeGreaterThan(9);
  });

  it('responds faster to fast movement (higher beta)', () => {
    const slowFilter = new OneEuroFilter(1.0, 0.0, 1.0);   // beta=0, no speed adaptation
    const fastFilter = new OneEuroFilter(1.0, 0.5, 1.0);   // beta=0.5, adapts to speed

    slowFilter.filter(0, 0);
    fastFilter.filter(0, 0);

    const slowResult = slowFilter.filter(100, 0.016);
    const fastResult = fastFilter.filter(100, 0.016);

    // Fast filter should track the jump more closely
    expect(fastResult).toBeGreaterThan(slowResult);
  });
});

describe('LandmarkSmoother', () => {
  it('smooths 21 landmarks with x, y, z', () => {
    const smoother = new LandmarkSmoother();

    // Create fake landmarks (21 points)
    const landmarks = Array.from({ length: 21 }, (_, i) => ({
      x: i * 0.05,
      y: i * 0.05,
      z: -i * 0.01,
    }));

    // First call returns close to input
    const result = smoother.smooth(landmarks, 0);
    expect(result).toHaveLength(21);
    expect(result[0].x).toBeCloseTo(0, 1);
    expect(result[10].x).toBeCloseTo(0.5, 1);
  });

  it('reset() clears state so next call acts as first', () => {
    const smoother = new LandmarkSmoother();
    const landmarks = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));

    smoother.smooth(landmarks, 0);
    smoother.smooth(landmarks, 0.016);
    smoother.reset();

    // After reset, should act like first call
    const newLandmarks = Array.from({ length: 21 }, () => ({ x: 0.9, y: 0.9, z: 0 }));
    const result = smoother.smooth(newLandmarks, 0.032);
    expect(result[0].x).toBeCloseTo(0.9, 1); // first call = unfiltered
  });
});
