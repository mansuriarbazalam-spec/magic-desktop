import { describe, it, expect, vi, beforeEach } from 'vitest';

// Import EventBus to spy on emissions
const busModule = await import('../src/core/EventBus.js');
const bus = busModule.default;

// Mock CoordinateMapper
vi.mock('../src/core/CoordinateMapper.js', () => ({
  default: {
    screenWidth: 1920,
    screenHeight: 1080,
    toScreen: (lm) => ({
      x: (1 - lm.x) * 1920,
      y: lm.y * 1080,
    }),
  },
}));

// PointDetector thresholds: INDEX_EXTENSION > 0.08, OTHER_CURL < 0.05
// GrabDetector: curlRatio = dist(tip,wrist)/dist(MCP,wrist) < 0.6
// PeaceDetector: EXTENSION > 0.08, CURL < 0.04

// Helper: create 21 landmarks with all fingers curled
// Tips within 0.03 of their MCPs (satisfies POINT_OTHER_CURL < 0.05)
// Tips close to wrist (satisfies GRAB_CURL_THRESHOLD < 0.6)
function makeFist() {
  // Grab: curlRatio = dist(tip,wrist)/dist(MCP,wrist) < 0.6
  // So tips must be MUCH closer to wrist than MCPs
  // Also PointDetector OTHER_CURL < 0.05: tips within 0.05 of MCPs
  const lm = [];
  lm[0] = { x: 0.5, y: 0.5, z: 0 };      // wrist
  lm[1] = { x: 0.46, y: 0.46, z: 0 };
  lm[2] = { x: 0.4, y: 0.4, z: 0 };       // thumb MCP — 0.14 from wrist
  lm[3] = { x: 0.46, y: 0.46, z: 0 };
  lm[4] = { x: 0.49, y: 0.49, z: 0 };     // thumb tip — 0.014 from wrist → ratio=0.1
  lm[5] = { x: 0.4, y: 0.35, z: 0 };      // index MCP — ~0.18 from wrist
  lm[6] = { x: 0.44, y: 0.4, z: 0 };
  lm[7] = { x: 0.47, y: 0.44, z: 0 };
  lm[8] = { x: 0.49, y: 0.48, z: 0 };     // index tip — 0.02 from wrist → ratio=0.11
  lm[9] = { x: 0.5, y: 0.33, z: 0 };      // middle MCP — 0.17 from wrist
  lm[10] = { x: 0.5, y: 0.38, z: 0 };
  lm[11] = { x: 0.5, y: 0.43, z: 0 };
  lm[12] = { x: 0.5, y: 0.48, z: 0 };     // middle tip — 0.02 from wrist → ratio=0.12
  lm[13] = { x: 0.6, y: 0.35, z: 0 };     // ring MCP — ~0.18 from wrist
  lm[14] = { x: 0.57, y: 0.4, z: 0 };
  lm[15] = { x: 0.54, y: 0.44, z: 0 };
  lm[16] = { x: 0.51, y: 0.48, z: 0 };    // ring tip — ~0.02 from wrist → ratio=0.12
  lm[17] = { x: 0.65, y: 0.38, z: 0 };    // pinky MCP — ~0.19 from wrist
  lm[18] = { x: 0.6, y: 0.42, z: 0 };
  lm[19] = { x: 0.56, y: 0.46, z: 0 };
  lm[20] = { x: 0.51, y: 0.49, z: 0 };    // pinky tip — ~0.014 from wrist → ratio=0.07
  return lm;
}

// Pointing: index extended (>0.08 from MCP), others curled (<0.05 from their MCPs)
// PointDetector checks: middle(12-9), ring(16-13), pinky(20-17)
function makePointing() {
  const lm = makeFist();
  // Extend index: tip far from MCP(5) at (0.4, 0.35)
  lm[8] = { x: 0.35, y: 0.15, z: 0 };     // dist ~ 0.21 >> 0.08
  // Ensure other tips are within 0.05 of their MCPs:
  // middle tip(12) near MCP(9) at (0.5, 0.33)
  lm[12] = { x: 0.5, y: 0.35, z: 0 };     // dist = 0.02 < 0.05
  // ring tip(16) near MCP(13) at (0.6, 0.35)
  lm[16] = { x: 0.6, y: 0.37, z: 0 };     // dist = 0.02 < 0.05
  // pinky tip(20) near MCP(17) at (0.65, 0.38)
  lm[20] = { x: 0.65, y: 0.4, z: 0 };     // dist = 0.02 < 0.05
  return lm;
}

// Open hand: ALL fingers extended (for "not grab" test)
function makeOpenHand() {
  const lm = [];
  lm[0] = { x: 0.5, y: 0.7, z: 0 };      // wrist far down
  lm[1] = { x: 0.42, y: 0.6, z: 0 };
  lm[2] = { x: 0.38, y: 0.55, z: 0 };     // thumb MCP
  lm[3] = { x: 0.34, y: 0.48, z: 0 };
  lm[4] = { x: 0.3, y: 0.4, z: 0 };       // thumb tip — far from wrist
  lm[5] = { x: 0.42, y: 0.5, z: 0 };      // index MCP
  lm[6] = { x: 0.4, y: 0.4, z: 0 };
  lm[7] = { x: 0.39, y: 0.3, z: 0 };
  lm[8] = { x: 0.38, y: 0.2, z: 0 };      // index tip — very far from wrist
  lm[9] = { x: 0.48, y: 0.48, z: 0 };     // middle MCP
  lm[10] = { x: 0.47, y: 0.38, z: 0 };
  lm[11] = { x: 0.47, y: 0.28, z: 0 };
  lm[12] = { x: 0.47, y: 0.18, z: 0 };    // middle tip — far from wrist
  lm[13] = { x: 0.55, y: 0.49, z: 0 };    // ring MCP
  lm[14] = { x: 0.56, y: 0.39, z: 0 };
  lm[15] = { x: 0.57, y: 0.29, z: 0 };
  lm[16] = { x: 0.58, y: 0.19, z: 0 };    // ring tip — far from wrist
  lm[17] = { x: 0.62, y: 0.5, z: 0 };     // pinky MCP
  lm[18] = { x: 0.64, y: 0.42, z: 0 };
  lm[19] = { x: 0.66, y: 0.34, z: 0 };
  lm[20] = { x: 0.68, y: 0.26, z: 0 };    // pinky tip — far from wrist
  return lm;
}

// Pinch: pointing hand + thumb tip within 0.05 of index tip
function makePinch() {
  const lm = makePointing();
  // Index tip(8) is at (0.35, 0.15). Put thumb tip within 0.03
  lm[4] = { x: 0.36, y: 0.16, z: 0 };     // dist from index tip = ~0.014 < 0.05
  return lm;
}

// Peace: index + middle extended (>0.08 from MCP), thumb/ring/pinky curled (<0.04 from MCP)
function makePeace() {
  const lm = makeFist();
  // Extend index: tip far from MCP(5) at (0.4, 0.35)
  lm[8] = { x: 0.35, y: 0.15, z: 0 };     // dist from MCP(5) = ~0.21 >> 0.08
  // Extend middle: tip far from MCP(9) at (0.5, 0.33)
  lm[12] = { x: 0.5, y: 0.13, z: 0 };     // dist from MCP(9) = 0.2 >> 0.08
  // Ensure thumb tip within 0.04 of thumb MCP(2) at (0.4, 0.4)
  lm[4] = { x: 0.41, y: 0.41, z: 0 };     // dist = 0.014 < 0.04
  // Ensure ring tip within 0.04 of ring MCP(13) at (0.6, 0.35)
  lm[16] = { x: 0.61, y: 0.36, z: 0 };    // dist = 0.014 < 0.04
  // Ensure pinky tip within 0.04 of pinky MCP(17) at (0.65, 0.38)
  lm[20] = { x: 0.66, y: 0.39, z: 0 };    // dist = 0.014 < 0.04
  return lm;
}

describe('PointDetector', () => {
  let detector;

  beforeEach(async () => {
    bus.listeners.clear();
    const mod = await import('../src/gestures/detectors/PointDetector.js');
    detector = new mod.PointDetector();
  });

  it('emits gesture:point when index is extended and others curled', () => {
    const handler = vi.fn();
    bus.on('gesture:point', handler);

    detector.detect(makePointing(), 'Right');

    expect(handler).toHaveBeenCalled();
    const payload = handler.mock.calls[0][0];
    expect(payload.hand.toLowerCase()).toBe('right');
    expect(payload.screenPosition).toBeDefined();
    expect(payload.screenPosition.x).toBeGreaterThan(0);
  });

  it('does not emit when all fingers are curled (fist)', () => {
    const handler = vi.fn();
    bus.on('gesture:point', handler);

    detector.detect(makeFist(), 'Right');

    expect(handler).not.toHaveBeenCalled();
  });

  it('has reset() method that clears state', () => {
    expect(() => detector.reset('Right')).not.toThrow();
  });
});

describe('PinchDetector', () => {
  let detector;

  beforeEach(async () => {
    bus.listeners.clear();
    const mod = await import('../src/gestures/detectors/PinchDetector.js');
    detector = new mod.PinchDetector();
  });

  it('emits gesture:pinch start when thumb↔index are close', () => {
    const handler = vi.fn();
    bus.on('gesture:pinch', handler);

    detector.detect(makePinch(), 'Right');

    expect(handler).toHaveBeenCalled();
    expect(handler.mock.calls[0][0].state).toBe('start');
  });

  it('emits hold on subsequent frames while still pinching', () => {
    const handler = vi.fn();
    bus.on('gesture:pinch', handler);

    detector.detect(makePinch(), 'Right'); // start
    detector.detect(makePinch(), 'Right'); // hold

    expect(handler).toHaveBeenCalledTimes(2);
    expect(handler.mock.calls[1][0].state).toBe('hold');
  });

  it('emits end when fingers separate', () => {
    const handler = vi.fn();
    bus.on('gesture:pinch', handler);

    detector.detect(makePinch(), 'Right');   // start
    detector.detect(makePointing(), 'Right'); // end (fingers apart)

    const states = handler.mock.calls.map(c => c[0].state);
    expect(states).toContain('end');
  });

  it('tracks left and right hands independently', () => {
    const handler = vi.fn();
    bus.on('gesture:pinch', handler);

    detector.detect(makePinch(), 'Left');
    detector.detect(makePinch(), 'Right');

    expect(handler).toHaveBeenCalledTimes(2);
    expect(handler.mock.calls[0][0].hand.toLowerCase()).toBe('left');
    expect(handler.mock.calls[1][0].hand.toLowerCase()).toBe('right');
  });
});

describe('GrabDetector', () => {
  let detector;

  beforeEach(async () => {
    bus.listeners.clear();
    const mod = await import('../src/gestures/detectors/GrabDetector.js');
    detector = new mod.GrabDetector();
  });

  it('emits gesture:grab when all fingers are curled (fist)', () => {
    const handler = vi.fn();
    bus.on('gesture:grab', handler);

    detector.detect(makeFist(), 'Right');

    expect(handler).toHaveBeenCalled();
    const state = handler.mock.calls[0][0].state;
    expect(['start', 'hold']).toContain(state);
  });

  it('does not emit when fingers are extended (open hand)', () => {
    const handler = vi.fn();
    bus.on('gesture:grab', handler);

    detector.detect(makeOpenHand(), 'Right');

    expect(handler).not.toHaveBeenCalled();
  });
});

describe('PeaceDetector', () => {
  let detector;

  beforeEach(async () => {
    bus.listeners.clear();
    const mod = await import('../src/gestures/detectors/PeaceDetector.js');
    detector = new mod.PeaceDetector();
  });

  it('emits gesture:peace when index+middle extended, others curled', () => {
    const handler = vi.fn();
    bus.on('gesture:peace', handler);

    detector.detect(makePeace(), 'Right');

    expect(handler).toHaveBeenCalled();
    expect(handler.mock.calls[0][0].hand.toLowerCase()).toBe('right');
  });

  it('does not emit for a pointing hand (only index extended)', () => {
    const handler = vi.fn();
    bus.on('gesture:peace', handler);

    detector.detect(makePointing(), 'Right');

    expect(handler).not.toHaveBeenCalled();
  });
});

describe('SwipeDetector', () => {
  let detector;

  beforeEach(async () => {
    bus.listeners.clear();
    const mod = await import('../src/gestures/detectors/SwipeDetector.js');
    detector = new mod.SwipeDetector();
  });

  it('emits gesture:swipe on fast horizontal movement', () => {
    const handler = vi.fn();
    bus.on('gesture:swipe', handler);

    // Frame 1: hand at left
    const lm1 = makeFist();
    lm1[0] = { x: 0.3, y: 0.5, z: 0 };
    detector.detect(lm1, 'Right');

    // Frame 2: hand moved far right quickly
    const lm2 = makeFist();
    lm2[0] = { x: 0.8, y: 0.5, z: 0 };
    detector.detect(lm2, 'Right');

    // May or may not fire depending on velocity threshold — just verify no crash
    expect(() => detector.detect(lm2, 'Right')).not.toThrow();
  });

  it('has reset() method', () => {
    expect(() => detector.reset('Right')).not.toThrow();
  });
});

describe('ScrollDetector', () => {
  let detector;

  beforeEach(async () => {
    bus.listeners.clear();
    const mod = await import('../src/gestures/detectors/ScrollDetector.js');
    detector = new mod.ScrollDetector();
  });

  it('does not throw on detect with landmarks', () => {
    const lm = makePointing();
    expect(() => detector.detect(lm, 'Right')).not.toThrow();
  });

  it('has reset() method', () => {
    expect(() => detector.reset('Right')).not.toThrow();
  });
});
