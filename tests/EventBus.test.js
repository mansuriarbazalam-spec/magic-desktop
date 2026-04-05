import { describe, it, expect, vi } from 'vitest';

// Import the singleton — reset between tests by clearing listeners
const busModule = await import('../src/core/EventBus.js');
const bus = busModule.default;

describe('EventBus', () => {
  beforeEach(() => {
    // Clear all listeners between tests
    bus.listeners.clear();
  });

  it('delivers data to listeners on emit', () => {
    const handler = vi.fn();
    bus.on('test:event', handler);
    bus.emit('test:event', { value: 42 });
    expect(handler).toHaveBeenCalledWith({ value: 42 });
  });

  it('supports multiple listeners on the same event', () => {
    const h1 = vi.fn();
    const h2 = vi.fn();
    bus.on('multi', h1);
    bus.on('multi', h2);
    bus.emit('multi', 'data');
    expect(h1).toHaveBeenCalledWith('data');
    expect(h2).toHaveBeenCalledWith('data');
  });

  it('off() removes a specific listener', () => {
    const handler = vi.fn();
    bus.on('rm', handler);
    bus.off('rm', handler);
    bus.emit('rm', 'data');
    expect(handler).not.toHaveBeenCalled();
  });

  it('on() returns an unsubscribe function', () => {
    const handler = vi.fn();
    const unsub = bus.on('unsub', handler);
    unsub();
    bus.emit('unsub', 'data');
    expect(handler).not.toHaveBeenCalled();
  });

  it('emitting an unknown event does not throw', () => {
    expect(() => bus.emit('nonexistent', {})).not.toThrow();
  });

  it('does not deliver to listeners of other events', () => {
    const handler = vi.fn();
    bus.on('eventA', handler);
    bus.emit('eventB', 'data');
    expect(handler).not.toHaveBeenCalled();
  });
});
