/**
 * Taskbar — Bottom bar with start button, running app icons, and a clock.
 * Renders into #taskbar-container. Reacts to window open/close/minimize events.
 */
import bus from '../core/EventBus.js';

/**
 * Return a small inline SVG icon for each known app type (for taskbar display).
 * @param {string} appType
 * @returns {string} SVG markup
 */
function getTaskbarIcon(appType) {
  switch (appType) {
    case 'file-explorer':
      return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#4fc3f7" stroke-width="2">
        <path d="M3 7V5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>
      </svg>`;
    case 'text-editor':
      return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#81c784" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/>
        <path d="M14 2v6h6"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>
      </svg>`;
    case 'image-viewer':
      return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#ce93d8" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>
      </svg>`;
    case 'terminal':
      return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#ffb74d" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <polyline points="7 8 11 12 7 16"/><line x1="13" y1="16" x2="17" y2="16"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 24 24" width="24" height="24">
        <circle cx="12" cy="12" r="8" fill="#607d8b"/>
      </svg>`;
  }
}

export class Taskbar {
  constructor() {
    this.container = document.getElementById('taskbar-container');
    this.appsContainer = null;
    this.clockElement = null;
    this.clockInterval = null;
    /** @type {Map<string, { element: HTMLElement, appType: string }>} */
    this.appEntries = new Map();
  }

  /** Build DOM and wire up events. */
  init() {
    this.render();
    this._startClock();

    bus.on('window:opened', (data) => this._onWindowOpened(data));
    bus.on('window:closed', (data) => this._onWindowClosed(data));
    bus.on('window:minimized', (data) => this._onWindowMinimized(data));
    bus.on('window:focus', (data) => this._onWindowFocused(data));
    bus.on('window:maximized', (data) => this._onWindowFocused(data));
  }

  /** Render the taskbar into its container. */
  render() {
    this.container.innerHTML = '';

    const bar = document.createElement('div');
    bar.className = 'taskbar';

    // Start button
    const startBtn = document.createElement('button');
    startBtn.className = 'taskbar-start';
    startBtn.title = 'Start Menu';
    startBtn.textContent = '\u229E'; // ⊞
    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      bus.emit('startmenu:toggle');
    });

    // Apps area
    const apps = document.createElement('div');
    apps.className = 'taskbar-apps';

    // Tray with clock
    const tray = document.createElement('div');
    tray.className = 'taskbar-tray';

    const clock = document.createElement('span');
    clock.className = 'taskbar-clock';

    tray.appendChild(clock);
    bar.appendChild(startBtn);
    bar.appendChild(apps);
    bar.appendChild(tray);
    this.container.appendChild(bar);

    this.appsContainer = apps;
    this.clockElement = clock;
  }

  /** Start the clock, updating every minute. */
  _startClock() {
    this._updateClock();
    this.clockInterval = setInterval(() => this._updateClock(), 60000);
  }

  /** Update the clock display to current HH:MM. */
  _updateClock() {
    if (!this.clockElement) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    this.clockElement.textContent = `${hh}:${mm}`;
  }

  /**
   * Handle a window being opened: add an icon to the taskbar.
   * @param {{ windowId: string, appType: string }} data
   */
  _onWindowOpened({ windowId, appType }) {
    const btn = document.createElement('div');
    btn.className = 'taskbar-app active';
    btn.dataset.windowId = windowId;
    btn.title = appType;
    btn.innerHTML = getTaskbarIcon(appType);

    btn.addEventListener('click', () => {
      bus.emit('window:focus', { windowId });
    });

    this.appsContainer.appendChild(btn);
    this.appEntries.set(windowId, { element: btn, appType });

    // Mark this one active, remove active from others
    this._setActive(windowId);
  }

  /**
   * Handle a window being closed: remove its icon from taskbar.
   * @param {{ windowId: string }} data
   */
  _onWindowClosed({ windowId }) {
    const entry = this.appEntries.get(windowId);
    if (entry) {
      entry.element.remove();
      this.appEntries.delete(windowId);
    }
  }

  /**
   * Handle a window being minimized: dim its taskbar icon.
   * @param {{ windowId: string }} data
   */
  _onWindowMinimized({ windowId }) {
    const entry = this.appEntries.get(windowId);
    if (entry) {
      entry.element.classList.add('minimized');
      entry.element.classList.remove('active');
    }
  }

  /**
   * Handle a window getting focus: highlight its icon, un-highlight others.
   * @param {{ windowId: string }} data
   */
  _onWindowFocused({ windowId }) {
    this._setActive(windowId);
  }

  /**
   * Set the active icon in the taskbar (remove active/minimized from others).
   * @param {string} windowId
   * @private
   */
  _setActive(windowId) {
    for (const [id, entry] of this.appEntries) {
      if (id === windowId) {
        entry.element.classList.add('active');
        entry.element.classList.remove('minimized');
      } else {
        entry.element.classList.remove('active');
      }
    }
  }
}
