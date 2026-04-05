/**
 * ContextMenu — Right-click context menu for the desktop and icons.
 * Renders into #context-menu-container. Auto-hides on outside click or selection.
 */
import bus from '../core/EventBus.js';

export class ContextMenu {
  constructor() {
    this.container = document.getElementById('context-menu-container');
    this.element = null;
    this.visible = false;
    this._onOutsideClick = this._onOutsideClick.bind(this);
  }

  /** Register EventBus listeners and global click handler. */
  init() {
    bus.on('desktop:contextmenu', (data) => this.show(data));
    // Click anywhere outside the menu hides it
    document.addEventListener('mousedown', this._onOutsideClick);
  }

  /**
   * Show the context menu at the given position.
   * @param {{ x: number, y: number, iconId?: string }} data
   */
  show({ x, y, iconId }) {
    this.hide();

    const items = iconId
      ? this.getIconMenuItems(iconId)
      : this.getDesktopMenuItems();

    this.element = this.createMenu(items, x, y);
    this.container.appendChild(this.element);
    this.visible = true;
  }

  /** Hide and remove the context menu from the DOM. */
  hide() {
    if (this.element) {
      this.element.remove();
      this.element = null;
    }
    this.visible = false;
  }

  /**
   * Menu items for right-clicking the desktop background.
   * @returns {Array}
   */
  getDesktopMenuItems() {
    return [
      { label: 'New Folder', action: 'new-folder' },
      { label: 'New Text File', action: 'new-file' },
      { type: 'separator' },
      { label: 'Refresh Desktop', action: 'refresh' },
      { label: 'Change Wallpaper', action: 'change-wallpaper' },
    ];
  }

  /**
   * Menu items for right-clicking an icon.
   * @param {string} iconId
   * @returns {Array}
   */
  getIconMenuItems(iconId) {
    return [
      { label: 'Open', action: 'open', targetId: iconId },
      { type: 'separator' },
      { label: 'Rename', action: 'rename', targetId: iconId },
      { label: 'Delete', action: 'delete', targetId: iconId },
    ];
  }

  /**
   * Build the context menu DOM, positioned at (x, y), with click handlers.
   * @param {Array} items
   * @param {number} x
   * @param {number} y
   * @returns {HTMLElement}
   */
  createMenu(items, x, y) {
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;

    items.forEach((item) => {
      if (item.type === 'separator') {
        const sep = document.createElement('div');
        sep.className = 'context-menu-separator';
        menu.appendChild(sep);
      } else {
        const row = document.createElement('div');
        row.className = 'context-menu-item';
        row.textContent = item.label;

        row.addEventListener('click', (e) => {
          e.stopPropagation();
          bus.emit('contextmenu:action', {
            action: item.action,
            targetId: item.targetId || null,
          });
          this.hide();
        });

        menu.appendChild(row);
      }
    });

    // Adjust position so the menu doesn't overflow the viewport
    requestAnimationFrame(() => {
      const rect = menu.getBoundingClientRect();
      if (rect.right > window.innerWidth) {
        menu.style.left = `${window.innerWidth - rect.width - 4}px`;
      }
      if (rect.bottom > window.innerHeight) {
        menu.style.top = `${window.innerHeight - rect.height - 4}px`;
      }
    });

    return menu;
  }

  /**
   * Handle clicks outside the menu to hide it.
   * @param {MouseEvent} e
   * @private
   */
  _onOutsideClick(e) {
    if (!this.visible || !this.element) return;
    if (!this.element.contains(e.target)) {
      this.hide();
    }
  }
}
