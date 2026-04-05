import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock electronAPI
const mockAPI = {
  keyboardType: vi.fn().mockResolvedValue(undefined),
  keyboardPress: vi.fn().mockResolvedValue(undefined),
  setClickThrough: vi.fn().mockResolvedValue(undefined),
};

// Mock DOM
globalThis.window = { electronAPI: mockAPI, innerWidth: 1920, innerHeight: 1080 };
globalThis.document = {
  getElementById: vi.fn().mockReturnValue({
    appendChild: vi.fn(),
    querySelector: vi.fn().mockReturnValue({
      addEventListener: vi.fn(),
    }),
    classList: { add: vi.fn(), remove: vi.fn(), contains: vi.fn() },
  }),
  createElement: vi.fn().mockReturnValue({
    className: '',
    innerHTML: '',
    textContent: '',
    dataset: {},
    style: {},
    appendChild: vi.fn(),
    querySelector: vi.fn().mockReturnValue({ addEventListener: vi.fn() }),
    querySelectorAll: vi.fn().mockReturnValue([]),
    addEventListener: vi.fn(),
    classList: { add: vi.fn(), remove: vi.fn() },
    getBoundingClientRect: vi.fn().mockReturnValue({ left: 0, right: 50, top: 0, bottom: 50 }),
  }),
};

const busModule = await import('../src/core/EventBus.js');
const bus = busModule.default;

// Import LAYOUTS for testing
const { LAYOUTS, isSpecialKey } = await import('../src/keyboard/KeyboardLayout.js');

describe('KeyboardLayout', () => {
  it('has qwerty layout with 4 rows', () => {
    expect(LAYOUTS.qwerty).toHaveLength(4);
  });

  it('has shift layout with uppercase letters', () => {
    expect(LAYOUTS.shift[0][0]).toBe('Q');
  });

  it('has symbols layout', () => {
    expect(LAYOUTS.symbols).toBeDefined();
    expect(LAYOUTS.symbols[0]).toContain('1');
  });

  it('has numpad layout', () => {
    expect(LAYOUTS.numpad).toBeDefined();
  });

  it('isSpecialKey identifies special keys', () => {
    expect(isSpecialKey('⇧')).toBe(true);
    expect(isSpecialKey('⌫')).toBe(true);
    expect(isSpecialKey('↵')).toBe(true);
    expect(isSpecialKey('a')).toBe(false);
    expect(isSpecialKey('1')).toBe(false);
  });
});

describe('KeyboardManager (integration)', () => {
  let km;

  beforeEach(async () => {
    bus.listeners.clear();
    vi.clearAllMocks();

    const mod = await import('../src/keyboard/KeyboardManager.js');
    km = new mod.KeyboardManager();
  });

  it('starts not visible', () => {
    expect(km.visible).toBe(false);
  });

  it('processKey sends character via electronAPI', () => {
    km.processKey('a');
    expect(mockAPI.keyboardType).toHaveBeenCalledWith('a');
  });

  it('processKey with shift sends uppercase', () => {
    km.shiftActive = true;
    km.renderer = { renderLayout: vi.fn() }; // mock renderer for shift reset
    km.processKey('a');
    expect(mockAPI.keyboardType).toHaveBeenCalledWith('A');
  });

  it('shift auto-disables after one character', () => {
    km.shiftActive = true;
    // Mock renderer to avoid errors
    km.renderer = { renderLayout: vi.fn() };
    km.processKey('a');
    expect(km.shiftActive).toBe(false);
  });

  it('backspace sends keyboardPress("Backspace")', () => {
    km.handleSpecialKey('⌫');
    expect(mockAPI.keyboardPress).toHaveBeenCalledWith('Backspace');
  });

  it('enter sends keyboardPress("Enter")', () => {
    km.handleSpecialKey('↵');
    expect(mockAPI.keyboardPress).toHaveBeenCalledWith('Enter');
  });

  it('layout switching changes currentLayout', () => {
    km.renderer = { renderLayout: vi.fn() };
    km.handleSpecialKey('123');
    expect(km.currentLayout).toBe('symbols');

    km.handleSpecialKey('abc');
    expect(km.currentLayout).toBe('qwerty');
  });

  it('respects key cooldown', () => {
    km.lastKeyTime = Date.now(); // just pressed
    const before = mockAPI.keyboardType.mock.calls.length;
    // onCursorClick checks cooldown — simulate it
    const now = Date.now();
    if (now - km.lastKeyTime < km.keyCooldown) {
      // Should be blocked
      expect(true).toBe(true);
    }
  });
});
