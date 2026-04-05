/**
 * Window — Represents a single application window on the desktop.
 * Builds the full DOM structure including titlebar, content area, and resize handles.
 */
import bus from '../core/EventBus.js';
import { Titlebar } from './Titlebar.js';

export class Window {
  /**
   * @param {Object} opts
   * @param {string} opts.id - Unique window ID
   * @param {string} opts.appType - Application type (e.g. 'file-explorer')
   * @param {string} [opts.filePath] - Optional file path this window is associated with
   * @param {number} opts.x - Initial left position
   * @param {number} opts.y - Initial top position
   * @param {number} opts.width - Initial width
   * @param {number} opts.height - Initial height
   * @param {number} opts.zIndex - Initial z-index
   */
  constructor({ id, appType, filePath, x, y, width, height, zIndex }) {
    this.id = id;
    this.appType = appType;
    this.filePath = filePath || null;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.zIndex = zIndex;
    this.minimized = false;
    this.maximized = false;
    this.prevBounds = null; // Stored before maximize for restore

    this.element = null;
    this.titlebar = null;
    this.contentElement = null;

    this.createElement();
  }

  /** Build the full window DOM tree. */
  createElement() {
    const el = document.createElement('div');
    el.className = 'window';
    el.dataset.windowId = this.id;
    el.style.left = `${this.x}px`;
    el.style.top = `${this.y}px`;
    el.style.width = `${this.width}px`;
    el.style.height = `${this.height}px`;
    el.style.zIndex = this.zIndex;

    // Titlebar
    const titlebar = document.createElement('div');
    titlebar.className = 'window-titlebar';

    const title = document.createElement('span');
    title.className = 'window-title';
    title.textContent = this._defaultTitle();

    const controls = document.createElement('div');
    controls.className = 'window-controls';

    const btnMin = document.createElement('button');
    btnMin.className = 'btn-minimize';
    btnMin.title = 'Minimize';
    btnMin.textContent = '\u2500'; // ─

    const btnMax = document.createElement('button');
    btnMax.className = 'btn-maximize';
    btnMax.title = 'Maximize';
    btnMax.textContent = '\u25A1'; // □

    const btnClose = document.createElement('button');
    btnClose.className = 'btn-close';
    btnClose.title = 'Close';
    btnClose.textContent = '\u2715'; // ✕

    controls.appendChild(btnMin);
    controls.appendChild(btnMax);
    controls.appendChild(btnClose);
    titlebar.appendChild(title);
    titlebar.appendChild(controls);

    // Content area
    const content = document.createElement('div');
    content.className = 'window-content';

    // Resize handles — all 8 directions
    const directions = ['se', 'sw', 'ne', 'nw', 'e', 'w', 'n', 's'];
    const handles = directions.map((dir) => {
      const handle = document.createElement('div');
      handle.className = `window-resize-handle resize-${dir}`;
      return handle;
    });

    // Assemble
    el.appendChild(titlebar);
    el.appendChild(content);
    handles.forEach((h) => el.appendChild(h));

    // Focus on mousedown anywhere in window
    el.addEventListener('mousedown', () => {
      bus.emit('window:focus', { windowId: this.id });
    });

    this.element = el;
    this.contentElement = content;
    this.titlebar = new Titlebar(this.id, titlebar);
  }

  /** Derive a default window title from appType. */
  _defaultTitle() {
    const names = {
      'file-explorer': 'File Explorer',
      'text-editor': 'Text Editor',
      'image-viewer': 'Image Viewer',
      'terminal': 'Terminal',
    };
    return names[this.appType] || this.appType || 'Window';
  }

  /**
   * Update the window position.
   * @param {number} x
   * @param {number} y
   */
  setPosition(x, y) {
    this.x = x;
    this.y = y;
    if (this.element) {
      this.element.style.left = `${x}px`;
      this.element.style.top = `${y}px`;
    }
  }

  /**
   * Update the window size.
   * @param {number} w
   * @param {number} h
   */
  setSize(w, h) {
    this.width = w;
    this.height = h;
    if (this.element) {
      this.element.style.width = `${w}px`;
      this.element.style.height = `${h}px`;
    }
  }

  /**
   * Update the title text.
   * @param {string} title
   */
  setTitle(title) {
    if (this.titlebar) this.titlebar.setTitle(title);
  }

  /**
   * Returns the .window-content div for apps to render into.
   * @returns {HTMLElement}
   */
  getContentElement() {
    return this.contentElement;
  }

  /**
   * Toggle the "focused" CSS class.
   * @param {boolean} focused
   */
  setFocused(focused) {
    if (!this.element) return;
    if (focused) {
      this.element.classList.add('focused');
    } else {
      this.element.classList.remove('focused');
    }
  }

  /**
   * Set the z-index of this window.
   * @param {number} z
   */
  setZIndex(z) {
    this.zIndex = z;
    if (this.element) {
      this.element.style.zIndex = z;
    }
  }

  /** Remove the window element from the DOM and clean up. */
  destroy() {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    this.contentElement = null;
    this.titlebar = null;
  }
}
