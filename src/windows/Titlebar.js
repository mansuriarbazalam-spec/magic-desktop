/**
 * Titlebar — Helper class that manages titlebar button events for a window.
 * Wires minimize, maximize, and close clicks to EventBus events.
 */
import bus from '../core/EventBus.js';

export class Titlebar {
  /**
   * @param {string} windowId - The owning window's unique ID
   * @param {HTMLElement} titlebarElement - The .window-titlebar DOM element
   */
  constructor(windowId, titlebarElement) {
    this.windowId = windowId;
    this.element = titlebarElement;
    this.bindEvents();
  }

  /** Wire titlebar button clicks to EventBus emissions. */
  bindEvents() {
    this.element.querySelector('.btn-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      bus.emit('window:close', { windowId: this.windowId });
    });

    this.element.querySelector('.btn-minimize')?.addEventListener('click', (e) => {
      e.stopPropagation();
      bus.emit('window:minimize', { windowId: this.windowId });
    });

    this.element.querySelector('.btn-maximize')?.addEventListener('click', (e) => {
      e.stopPropagation();
      bus.emit('window:maximize', { windowId: this.windowId });
    });
  }

  /**
   * Update the displayed title text.
   * @param {string} title
   */
  setTitle(title) {
    const el = this.element.querySelector('.window-title');
    if (el) el.textContent = title;
  }
}
