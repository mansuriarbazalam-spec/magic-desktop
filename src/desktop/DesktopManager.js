/**
 * DesktopManager — Orchestrates the desktop surface.
 *
 * Creates the icon container, initialises the Wallpaper, loads icons
 * from the virtual file system, and wires up EventBus listeners so the
 * desktop stays in sync with file-system changes.
 */

import { Wallpaper } from './Wallpaper.js';
import { IconManager } from './IconManager.js';
import fileSystem from '../filesystem/FileSystem.js';
import bus from '../core/EventBus.js';

export class DesktopManager {
  constructor() {
    /** @type {HTMLElement} */
    this.container = document.getElementById('desktop-layer');

    /** @type {Wallpaper} */
    this.wallpaper = new Wallpaper(this.container);

    /** Container that holds all desktop icons */
    this.iconContainer = document.createElement('div');
    this.iconContainer.id = 'desktop-icons';
    this.container.appendChild(this.iconContainer);

    /** @type {IconManager} */
    this.iconManager = new IconManager(this.iconContainer);
  }

  /**
   * Initialise the desktop: apply wallpaper, load icons, and start
   * listening for changes.
   */
  async init() {
    this.wallpaper.init();
    await this.loadDesktopIcons();

    // Refresh icons whenever the file system changes
    bus.on('fs:changed', () => this.loadDesktopIcons());
    bus.on('desktop:refresh', () => this.loadDesktopIcons());

    // Selection events from other modules (e.g. gesture / cursor layer)
    bus.on('desktop:select', ({ iconId }) => this.iconManager.select(iconId));
    bus.on('desktop:deselect', () => this.iconManager.deselectAll());
  }

  /**
   * Fetch the contents of /Desktop and reconcile the icon grid.
   */
  async loadDesktopIcons() {
    const files = await fileSystem.list('/Desktop');
    await this.iconManager.refresh(files);
  }

  /**
   * Public accessor for the underlying IconManager.
   * @returns {IconManager}
   */
  getIconManager() {
    return this.iconManager;
  }
}
