/**
 * StorageManager — IndexedDB wrapper for all persistent data
 */
import { openDB } from 'idb';

class StorageManager {
  constructor() {
    this.dbState = null; // for desktop state (icon positions, settings)
  }

  async init() {
    this.dbState = await openDB('magic-desktop-state', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
        if (!db.objectStoreNames.contains('desktop')) {
          db.createObjectStore('desktop');
        }
      },
    });
  }

  /**
   * Get a value from a store
   * @param {string} storeName
   * @param {string} key
   * @returns {Promise<any>}
   */
  async get(storeName, key) {
    return this.dbState.get(storeName, key);
  }

  /**
   * Put a value into a store
   * @param {string} storeName
   * @param {string} key
   * @param {any} value
   */
  async put(storeName, key, value) {
    return this.dbState.put(storeName, value, key);
  }

  /**
   * Delete a key from a store
   * @param {string} storeName
   * @param {string} key
   */
  async delete(storeName, key) {
    return this.dbState.delete(storeName, key);
  }

  /**
   * Get all entries from a store
   * @param {string} storeName
   * @returns {Promise<any[]>}
   */
  async getAll(storeName) {
    return this.dbState.getAll(storeName);
  }

  /**
   * Get all keys from a store
   * @param {string} storeName
   * @returns {Promise<string[]>}
   */
  async getAllKeys(storeName) {
    return this.dbState.getAllKeys(storeName);
  }

  /**
   * Clear all entries in a store
   * @param {string} storeName
   */
  async clear(storeName) {
    return this.dbState.clear(storeName);
  }
}

export default new StorageManager();
