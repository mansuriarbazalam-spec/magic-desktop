/**
 * SettingsManager — User preferences with defaults
 */
import bus from '../core/EventBus.js';
import StorageManager from './StorageManager.js';

const DEFAULTS = {
  wallpaper: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
  cursorSize: 24,
  cursorColor: '#ffffff',
  showHandSkeleton: false,
  smoothingBeta: 0.007,
  clickCooldown: 200,
  doubleClickWindow: 400,
  theme: 'dark',
};

class SettingsManager {
  constructor() {
    this.settings = { ...DEFAULTS };
  }

  async init() {
    // Load saved settings from IndexedDB
    for (const key of Object.keys(DEFAULTS)) {
      const saved = await StorageManager.get('settings', key);
      if (saved !== undefined) {
        this.settings[key] = saved;
      }
    }
  }

  /**
   * Get a setting value
   * @param {string} key
   * @returns {any}
   */
  get(key) {
    return this.settings[key] ?? DEFAULTS[key];
  }

  /**
   * Set a setting value and persist it
   * @param {string} key
   * @param {any} value
   */
  async set(key, value) {
    this.settings[key] = value;
    await StorageManager.put('settings', key, value);
    bus.emit('settings:changed', { key, value });
  }

  /**
   * Reset a setting to default
   * @param {string} key
   */
  async reset(key) {
    await this.set(key, DEFAULTS[key]);
  }

  /**
   * Reset all settings to defaults
   */
  async resetAll() {
    for (const key of Object.keys(DEFAULTS)) {
      await this.reset(key);
    }
  }

  /**
   * Get all current settings
   * @returns {object}
   */
  getAll() {
    return { ...this.settings };
  }
}

export default new SettingsManager();
