/**
 * EventBus — Simple pub/sub singleton for inter-module communication.
 * All modules communicate through this shared bus using named events.
 *
 * Event naming convention: "module:action" (e.g., "camera:ready", "hand:update")
 */
class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
  }

  /**
   * Subscribe to an event.
   * @param {string} event - Event name (e.g., "hand:update")
   * @param {Function} callback - Handler function receiving event data
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  /**
   * Unsubscribe from an event.
   * @param {string} event - Event name
   * @param {Function} callback - The original handler to remove
   */
  off(event, callback) {
    this.listeners.get(event)?.delete(callback);
  }

  /**
   * Emit an event to all registered listeners.
   * @param {string} event - Event name
   * @param {*} data - Payload to pass to listeners
   */
  emit(event, data) {
    this.listeners.get(event)?.forEach(cb => cb(data));
  }
}

export default new EventBus();
