/**
 * WindowManager — Manages the lifecycle, z-ordering, and focus of all open windows.
 * Listens for EventBus events and delegates to individual Window instances.
 */
import bus from '../core/EventBus.js';
import { Window } from './Window.js';

export class WindowManager {
  constructor() {
    this.container = document.getElementById('window-layer');
    /** @type {Map<string, Window>} windowId to Window instance */
    this.windows = new Map();
    this.zCounter = 100;
    this.activeWindowId = null;
  }

  /** Register all EventBus listeners. */
  init() {
    bus.on('window:open', (data) => this.open(data));
    bus.on('window:close', ({ windowId }) => this.close(windowId));
    bus.on('window:minimize', ({ windowId }) => this.minimize(windowId));
    bus.on('window:maximize', ({ windowId }) => this.maximize(windowId));
    bus.on('window:focus', ({ windowId }) => this.focus(windowId));
    bus.on('window:move', ({ windowId, x, y }) => this.move(windowId, x, y));
    bus.on('window:resize', ({ windowId, width, height }) => this.resize(windowId, width, height));
  }

  /**
   * Generate a unique window ID.
   * @returns {string}
   */
  _generateId() {
    return 'win_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Open a new window.
   * @param {Object} data
   * @param {string} data.appType - Application type
   * @param {string} [data.filePath] - Optional file path
   * @param {{ x: number, y: number }} [data.position] - Optional initial position
   */
  open({ appType, filePath, position }) {
    const id = this._generateId();

    // Default size
    const width = 600;
    const height = 400;

    // Position: use provided position, or center with a small random offset
    let x, y;
    if (position) {
      x = position.x;
      y = position.y;
    } else {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const offsetX = Math.round((Math.random() - 0.5) * 80);
      const offsetY = Math.round((Math.random() - 0.5) * 60);
      x = Math.max(0, Math.round((vw - width) / 2) + offsetX);
      y = Math.max(0, Math.round((vh - height) / 2) + offsetY);
    }

    this.zCounter++;

    const win = new Window({
      id,
      appType,
      filePath,
      x,
      y,
      width,
      height,
      zIndex: this.zCounter,
    });

    this.windows.set(id, win);
    this.container.appendChild(win.element);
    this.focus(id);

    bus.emit('window:opened', { windowId: id, appType, filePath });
    return win;
  }

  /**
   * Close and destroy a window.
   * @param {string} windowId
   */
  close(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    const appType = win.appType;
    win.destroy();
    this.windows.delete(windowId);

    // If the closed window was active, focus the next topmost window
    if (this.activeWindowId === windowId) {
      this.activeWindowId = null;
      this._focusTopWindow();
    }

    bus.emit('window:closed', { windowId, appType });
  }

  /**
   * Minimize a window (hide from view, keep in map).
   * @param {string} windowId
   */
  minimize(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    win.minimized = true;
    if (win.element) {
      win.element.style.display = 'none';
    }

    // If this was the active window, focus next
    if (this.activeWindowId === windowId) {
      this.activeWindowId = null;
      this._focusTopWindow();
    }

    bus.emit('window:minimized', { windowId });
  }

  /**
   * Toggle maximize/restore for a window.
   * @param {string} windowId
   */
  maximize(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    if (win.maximized) {
      // Restore to previous bounds
      if (win.prevBounds) {
        win.setPosition(win.prevBounds.x, win.prevBounds.y);
        win.setSize(win.prevBounds.width, win.prevBounds.height);
      }
      win.maximized = false;
      if (win.element) {
        win.element.classList.remove('maximized');
      }
    } else {
      // Store current bounds, then maximize
      win.prevBounds = {
        x: win.x,
        y: win.y,
        width: win.width,
        height: win.height,
      };
      win.maximized = true;
      if (win.element) {
        win.element.classList.add('maximized');
        // Position and size are handled by CSS .maximized class
        // but also update the internal state
        win.x = 0;
        win.y = 0;
        win.width = window.innerWidth;
        win.height = window.innerHeight - 48; // leave room for taskbar
      }
    }

    this.focus(windowId);
    bus.emit('window:maximized', { windowId, maximized: win.maximized });
  }

  /**
   * Bring a window to the foreground and mark it focused.
   * @param {string} windowId
   */
  focus(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    // If minimized, restore it
    if (win.minimized) {
      win.minimized = false;
      if (win.element) {
        win.element.style.display = '';
      }
    }

    // Remove focused class from all windows
    for (const [, w] of this.windows) {
      w.setFocused(false);
    }

    // Set this window on top
    this.zCounter++;
    win.setZIndex(this.zCounter);
    win.setFocused(true);
    this.activeWindowId = windowId;
  }

  /**
   * Move a window to a new position.
   * @param {string} windowId
   * @param {number} x
   * @param {number} y
   */
  move(windowId, x, y) {
    const win = this.windows.get(windowId);
    if (!win) return;
    win.setPosition(x, y);
  }

  /**
   * Resize a window.
   * @param {string} windowId
   * @param {number} width
   * @param {number} height
   */
  resize(windowId, width, height) {
    const win = this.windows.get(windowId);
    if (!win) return;
    win.setSize(width, height);
  }

  /**
   * Get the currently active/focused window.
   * @returns {Window|null}
   */
  getActiveWindow() {
    if (!this.activeWindowId) return null;
    return this.windows.get(this.activeWindowId) || null;
  }

  /**
   * Get a window by its ID.
   * @param {string} id
   * @returns {Window|null}
   */
  getWindowById(id) {
    return this.windows.get(id) || null;
  }

  /**
   * Focus the topmost non-minimized window (by z-index).
   * Called after closing or minimizing the active window.
   * @private
   */
  _focusTopWindow() {
    let topWin = null;
    let topZ = -1;

    for (const [, win] of this.windows) {
      if (!win.minimized && win.zIndex > topZ) {
        topZ = win.zIndex;
        topWin = win;
      }
    }

    if (topWin) {
      this.focus(topWin.id);
    }
  }
}
