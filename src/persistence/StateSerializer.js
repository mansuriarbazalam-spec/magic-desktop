/**
 * StateSerializer — Serialize/deserialize desktop state for save/restore
 */
import bus from '../core/EventBus.js';
import StorageManager from './StorageManager.js';

const STATE_KEY = 'desktopState';
const STATE_VERSION = 1;

class StateSerializer {
  constructor() {}

  async init() {
    bus.on('state:save', () => this.save());
    bus.on('state:load', () => this.load());

    // Auto-save every 30 seconds
    setInterval(() => this.save(), 30000);
  }

  /**
   * Save current desktop state to IndexedDB
   */
  async save() {
    const state = {
      version: STATE_VERSION,
      timestamp: Date.now(),
      desktop: this.captureDesktopState(),
    };

    await StorageManager.put('desktop', STATE_KEY, state);
  }

  /**
   * Load desktop state from IndexedDB
   */
  async load() {
    const state = await StorageManager.get('desktop', STATE_KEY);
    if (!state || state.version !== STATE_VERSION) return null;

    bus.emit('state:loaded', state);
    return state;
  }

  /**
   * Capture current icon positions from the DOM
   */
  captureDesktopState() {
    const icons = [];
    document.querySelectorAll('.desktop-icon').forEach(el => {
      icons.push({
        id: el.dataset.iconId,
        path: el.dataset.path,
        x: parseInt(el.style.left) || 0,
        y: parseInt(el.style.top) || 0,
      });
    });

    return { icons };
  }
}

export default new StateSerializer();
