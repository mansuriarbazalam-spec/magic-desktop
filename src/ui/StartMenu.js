/**
 * StartMenu — App launcher that slides up from the bottom-left.
 * Renders into #start-menu-container. Toggled via "startmenu:toggle" event.
 */
import bus from '../core/EventBus.js';

/**
 * Return an inline SVG icon for the given app type.
 * Self-contained to avoid cross-agent import dependencies.
 * @param {string} type
 * @returns {string} SVG markup
 */
function getAppIcon(type) {
  switch (type) {
    case 'file-explorer':
      return `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#4fc3f7" stroke-width="2">
        <path d="M4 10V7a2 2 0 0 1 2-2h6l2 2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10z"/>
      </svg>`;
    case 'text-editor':
      return `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#81c784" stroke-width="2">
        <path d="M18 3H8a2 2 0 0 0-2 2v22a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V11l-8-8z"/>
        <path d="M18 3v8h8"/>
        <line x1="10" y1="17" x2="22" y2="17"/>
        <line x1="10" y1="22" x2="18" y2="22"/>
      </svg>`;
    case 'image-viewer':
      return `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#ce93d8" stroke-width="2">
        <rect x="4" y="4" width="24" height="24" rx="2"/>
        <circle cx="11" cy="11" r="2"/>
        <path d="M28 20l-7-7-13 15"/>
      </svg>`;
    case 'terminal':
      return `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#ffb74d" stroke-width="2">
        <rect x="4" y="4" width="24" height="24" rx="2"/>
        <polyline points="10 11 15 16 10 21"/>
        <line x1="17" y1="21" x2="22" y2="21"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 32 32" width="32" height="32">
        <circle cx="16" cy="16" r="10" fill="#607d8b"/>
      </svg>`;
  }
}

export class StartMenu {
  constructor() {
    this.container = document.getElementById('start-menu-container');
    this.visible = false;
    this.menuElement = null;
    this.apps = [
      { type: 'file-explorer', name: 'File Explorer', icon: 'app-explorer' },
      { type: 'text-editor', name: 'Text Editor', icon: 'app-editor' },
      { type: 'image-viewer', name: 'Image Viewer', icon: 'app-viewer' },
      { type: 'terminal', name: 'Terminal', icon: 'app-terminal' },
    ];
    this._onOutsideClick = this._onOutsideClick.bind(this);
  }

  /** Render the menu and wire events. */
  init() {
    this.render();
    bus.on('startmenu:toggle', () => this.toggle());
    document.addEventListener('mousedown', this._onOutsideClick);
  }

  /** Build the start menu DOM. */
  render() {
    this.container.innerHTML = '';

    const menu = document.createElement('div');
    menu.className = 'start-menu';

    // Header
    const header = document.createElement('div');
    header.className = 'start-menu-header';
    header.textContent = 'Magic Desktop';
    menu.appendChild(header);

    // App list
    const appList = document.createElement('div');
    appList.className = 'start-menu-apps';

    this.apps.forEach((app) => {
      const appEl = document.createElement('div');
      appEl.className = 'start-menu-app';
      appEl.dataset.app = app.type;

      const iconEl = document.createElement('div');
      iconEl.className = 'start-menu-app-icon';
      iconEl.innerHTML = getAppIcon(app.type);

      const label = document.createElement('span');
      label.textContent = app.name;

      appEl.appendChild(iconEl);
      appEl.appendChild(label);

      appEl.addEventListener('click', (e) => {
        e.stopPropagation();
        bus.emit('startmenu:launch', { appType: app.type });
        this.hide();
      });

      appList.appendChild(appEl);
    });

    menu.appendChild(appList);
    this.container.appendChild(menu);
    this.menuElement = menu;
  }

  /** Toggle visibility of the start menu. */
  toggle() {
    if (this.visible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /** Show the start menu with animation. */
  show() {
    if (!this.menuElement) return;
    this.menuElement.classList.add('visible');
    this.visible = true;
  }

  /** Hide the start menu. */
  hide() {
    if (!this.menuElement) return;
    this.menuElement.classList.remove('visible');
    this.visible = false;
  }

  /**
   * Hide menu when clicking outside of it (and not on the start button).
   * @param {MouseEvent} e
   * @private
   */
  _onOutsideClick(e) {
    if (!this.visible || !this.menuElement) return;
    // Don't hide if the click is on the start button (that triggers toggle)
    if (e.target.closest('.taskbar-start')) return;
    if (!this.menuElement.contains(e.target)) {
      this.hide();
    }
  }
}
