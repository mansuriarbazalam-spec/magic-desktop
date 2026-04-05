import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock electronAPI
const mockAPI = {
  mouseMove: vi.fn().mockResolvedValue(undefined),
  mouseClick: vi.fn().mockResolvedValue(undefined),
  mouseDoubleClick: vi.fn().mockResolvedValue(undefined),
  mouseDown: vi.fn().mockResolvedValue(undefined),
  mouseUp: vi.fn().mockResolvedValue(undefined),
  mouseScroll: vi.fn().mockResolvedValue(undefined),
};

globalThis.window = { electronAPI: mockAPI, innerWidth: 1920, innerHeight: 1080 };

// Mock CoordinateMapper
vi.mock('../src/core/CoordinateMapper.js', () => ({
  default: {
    screenWidth: 1920,
    screenHeight: 1080,
    toScreen: (lm) => ({ x: (1 - lm.x) * 1920, y: lm.y * 1080 }),
  },
}));

// Mock CursorRenderer
vi.mock('../src/cursor/CursorRenderer.js', () => ({
  CursorRenderer: class {
    update() {}
    show() {}
    hide() {}
  },
}));

const busModule = await import('../src/core/EventBus.js');
const bus = busModule.default;

// Import CursorManager AFTER mocks are set up
const { CursorManager } = await import('../src/cursor/CursorManager.js');

describe('CursorManager', () => {
  let cm;

  beforeEach(() => {
    bus.listeners.clear();
    vi.clearAllMocks();
    cm = new CursorManager();
    cm.init();
  });

  it('starts in IDLE state', () => {
    expect(cm.state).toBe('idle');
  });

  it('transitions to POINTING on gesture:point and calls mouseMove', () => {
    bus.emit('gesture:point', {
      hand: 'right',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
    });

    expect(cm.state).toBe('pointing');
    expect(mockAPI.mouseMove).toHaveBeenCalled();
  });

  it('calls mouseClick on pinch start→end (quick pinch)', () => {
    // Point first to set position
    bus.emit('gesture:point', {
      hand: 'right',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
    });

    bus.emit('gesture:pinch', {
      hand: 'right',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
      state: 'start',
    });

    expect(cm.state).toBe('clicking');

    bus.emit('gesture:pinch', {
      hand: 'right',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
      state: 'end',
    });

    expect(mockAPI.mouseClick).toHaveBeenCalledWith('left');
    expect(cm.state).toBe('pointing');
  });

  it('calls mouseDown for drag when pinch held > threshold', () => {
    bus.emit('gesture:pinch', {
      hand: 'right',
      state: 'start',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
    });

    // Simulate time passing
    cm.pinchStartTime = Date.now() - 500; // 500ms ago

    bus.emit('gesture:pinch', {
      hand: 'right',
      state: 'hold',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
    });

    expect(cm.isDragging).toBe(true);
    expect(mockAPI.mouseDown).toHaveBeenCalledWith('left');
  });

  it('calls mouseUp when drag ends', () => {
    // Start drag
    cm.isDragging = true;
    cm.state = 'dragging';

    bus.emit('gesture:pinch', {
      hand: 'right',
      state: 'end',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
    });

    expect(mockAPI.mouseUp).toHaveBeenCalledWith('left');
    expect(cm.isDragging).toBe(false);
  });

  it('calls mouseDoubleClick on peace gesture', () => {
    bus.emit('gesture:peace', {
      hand: 'right',
      state: 'start',
      position: { x: 0.5, y: 0.5 },
      screenPosition: { x: 960, y: 540 },
    });

    expect(mockAPI.mouseDoubleClick).toHaveBeenCalled();
  });

  it('calls mouseScroll on scroll gesture', () => {
    bus.emit('gesture:scroll', {
      hand: 'right',
      direction: 'down',
      delta: 0.5,
      velocity: 1,
    });

    expect(mockAPI.mouseScroll).toHaveBeenCalled();
  });

  it('releases drag and resets to IDLE on hand:lost', () => {
    cm.isDragging = true;
    cm.state = 'dragging';

    bus.emit('hand:lost', { handedness: 'Right' });

    expect(mockAPI.mouseUp).toHaveBeenCalledWith('left');
    expect(cm.isDragging).toBe(false);
    expect(cm.state).toBe('idle');
  });

  it('respects click cooldown', () => {
    cm.lastClickTime = Date.now(); // just clicked

    bus.emit('gesture:pinch', { hand: 'right', state: 'start', position: { x: 0.5, y: 0.5 }, screenPosition: { x: 960, y: 540 } });
    bus.emit('gesture:pinch', { hand: 'right', state: 'end', position: { x: 0.5, y: 0.5 }, screenPosition: { x: 960, y: 540 } });

    // Should NOT click because cooldown hasn't expired
    expect(mockAPI.mouseClick).not.toHaveBeenCalled();
  });
});
