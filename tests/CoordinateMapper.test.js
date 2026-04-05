import { describe, it, expect, vi, beforeEach } from 'vitest';

// We need to re-import the module fresh for each test
let CoordinateMapper;

beforeEach(async () => {
  // Reset module by re-importing
  const mod = await import('../src/core/CoordinateMapper.js');
  CoordinateMapper = mod.default;
});

describe('CoordinateMapper', () => {
  it('mirrors x-axis for selfie mode', () => {
    // With default or set dimensions
    CoordinateMapper.screenWidth = 1920;
    CoordinateMapper.screenHeight = 1080;

    const result = CoordinateMapper.toScreen({ x: 0, y: 0.5, z: 0 });
    // x=0 (left of camera) → right of screen (1920)
    expect(result.x).toBeCloseTo(1920, 0);
  });

  it('maps y directly (top=0, bottom=height)', () => {
    CoordinateMapper.screenWidth = 1920;
    CoordinateMapper.screenHeight = 1080;

    const result = CoordinateMapper.toScreen({ x: 0.5, y: 0, z: 0 });
    expect(result.y).toBeCloseTo(0, 0);

    const bottom = CoordinateMapper.toScreen({ x: 0.5, y: 1, z: 0 });
    expect(bottom.y).toBeCloseTo(1080, 0);
  });

  it('maps center landmark to screen center', () => {
    CoordinateMapper.screenWidth = 1920;
    CoordinateMapper.screenHeight = 1080;

    const result = CoordinateMapper.toScreen({ x: 0.5, y: 0.5, z: 0 });
    expect(result.x).toBeCloseTo(960, 0);
    expect(result.y).toBeCloseTo(540, 0);
  });

  it('toDepth negates z', () => {
    expect(CoordinateMapper.toDepth({ x: 0, y: 0, z: -0.5 })).toBeCloseTo(0.5);
    expect(CoordinateMapper.toDepth({ x: 0, y: 0, z: 0.3 })).toBeCloseTo(-0.3);
  });

  it('init() fetches screen size from electronAPI if available', async () => {
    // Mock electronAPI
    globalThis.window = {
      electronAPI: {
        getScreenSize: vi.fn().mockResolvedValue({ width: 2560, height: 1440 }),
      },
      innerWidth: 800,
      innerHeight: 600,
    };

    await CoordinateMapper.init();
    expect(CoordinateMapper.screenWidth).toBe(2560);
    expect(CoordinateMapper.screenHeight).toBe(1440);

    // Clean up
    delete globalThis.window;
  });

  it('init() falls back to innerWidth/Height without electronAPI', async () => {
    globalThis.window = {
      innerWidth: 1366,
      innerHeight: 768,
    };

    await CoordinateMapper.init();
    expect(CoordinateMapper.screenWidth).toBe(1366);
    expect(CoordinateMapper.screenHeight).toBe(768);

    delete globalThis.window;
  });
});
