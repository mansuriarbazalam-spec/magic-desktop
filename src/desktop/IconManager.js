/**
 * IconManager — Manages the collection of desktop icons.
 *
 * Handles layout on a virtual grid, selection state, adding / removing
 * icons, and refreshing the entire icon set from a list of FileNodes.
 */

import { Icon } from './Icon.js';
import bus from '../core/EventBus.js';

export class IconManager {
  /**
   * @param {HTMLElement} container - The #desktop-icons element
   */
  constructor(container) {
    /** @type {HTMLElement} */
    this.container = container;

    /** @type {Map<string, Icon>} Icon ID to Icon instance */
    this.icons = new Map();

    /** @type {Set<string>} Currently selected icon IDs */
    this.selected = new Set();

    /** Size of one grid cell in pixels */
    this.gridSize = 90;

    /** Padding from edges of the container */
    this.gridPadding = 20;
  }

  /* ------------------------------------------------------------------ */
  /*  Adding / removing                                                  */
  /* ------------------------------------------------------------------ */

  /**
   * Add an icon for a FileNode and place it at the next available grid
   * position. Returns the created Icon instance.
   *
   * @param {import('../filesystem/FileNode.js').FileNode} fileNode
   * @returns {Icon}
   */
  addIcon(fileNode) {
    const id = fileNode.path;
    if (this.icons.has(id)) return this.icons.get(id);

    const { x, y } = this.nextGridPosition();
    const icon = new Icon({ id, fileNode, x, y });

    this.icons.set(id, icon);
    this.container.appendChild(icon.element);
    return icon;
  }

  /**
   * Remove an icon by its ID and destroy its DOM element.
   * @param {string} iconId
   */
  removeIcon(iconId) {
    const icon = this.icons.get(iconId);
    if (!icon) return;

    icon.destroy();
    this.icons.delete(iconId);
    this.selected.delete(iconId);
  }

  /* ------------------------------------------------------------------ */
  /*  Selection                                                          */
  /* ------------------------------------------------------------------ */

  /**
   * Select a single icon. Unless `multiSelect` is true, all other icons
   * are deselected first.
   *
   * @param {string} iconId
   * @param {boolean} [multiSelect=false]
   */
  select(iconId, multiSelect = false) {
    if (!multiSelect) {
      this.deselectAll();
    }

    const icon = this.icons.get(iconId);
    if (!icon) return;

    icon.setSelected(true);
    this.selected.add(iconId);
  }

  /**
   * Deselect every icon.
   */
  deselectAll() {
    for (const id of this.selected) {
      const icon = this.icons.get(id);
      if (icon) icon.setSelected(false);
    }
    this.selected.clear();
  }

  /* ------------------------------------------------------------------ */
  /*  Hit-testing & lookup                                               */
  /* ------------------------------------------------------------------ */

  /**
   * Return the icon whose bounding box contains the given viewport-
   * relative coordinates, or null if none match.
   *
   * @param {number} x - Viewport X
   * @param {number} y - Viewport Y
   * @returns {Icon|null}
   */
  getIconAt(x, y) {
    for (const icon of this.icons.values()) {
      const rect = icon.element.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return icon;
      }
    }
    return null;
  }

  /**
   * Return the Icon instance associated with the given DOM element
   * (or the nearest ancestor that has a data-icon-id attribute).
   *
   * @param {HTMLElement} element
   * @returns {Icon|null}
   */
  getIconByElement(element) {
    const el = element.closest('.desktop-icon');
    if (!el) return null;
    return this.icons.get(el.dataset.iconId) || null;
  }

  /* ------------------------------------------------------------------ */
  /*  Grid helpers                                                       */
  /* ------------------------------------------------------------------ */

  /**
   * Snap arbitrary pixel coordinates to the nearest grid cell origin.
   *
   * @param {number} x
   * @param {number} y
   * @returns {{x: number, y: number}}
   */
  snapToGrid(x, y) {
    const col = Math.round((x - this.gridPadding) / this.gridSize);
    const row = Math.round((y - this.gridPadding) / this.gridSize);
    return {
      x: Math.max(0, col) * this.gridSize + this.gridPadding,
      y: Math.max(0, row) * this.gridSize + this.gridPadding,
    };
  }

  /**
   * Find the next unoccupied grid position by scanning left-to-right,
   * top-to-bottom.
   *
   * @returns {{x: number, y: number}}
   */
  nextGridPosition() {
    const occupied = new Set();
    for (const icon of this.icons.values()) {
      occupied.add(`${icon.x},${icon.y}`);
    }

    const cols = Math.max(
      1,
      Math.floor((this.container.clientWidth - this.gridPadding) / this.gridSize)
    );

    // Scan a generous number of rows
    const maxRows = 100;
    for (let row = 0; row < maxRows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * this.gridSize + this.gridPadding;
        const y = row * this.gridSize + this.gridPadding;
        if (!occupied.has(`${x},${y}`)) {
          return { x, y };
        }
      }
    }

    // Fallback — just place past the last row
    return {
      x: this.gridPadding,
      y: maxRows * this.gridSize + this.gridPadding,
    };
  }

  /* ------------------------------------------------------------------ */
  /*  Bulk refresh                                                       */
  /* ------------------------------------------------------------------ */

  /**
   * Reconcile the displayed icons with a fresh list of FileNodes.
   * Icons for deleted nodes are removed, new nodes get icons added,
   * and existing icons are left in place.
   *
   * @param {import('../filesystem/FileNode.js').FileNode[]} fileNodes
   */
  async refresh(fileNodes) {
    const incomingPaths = new Set(fileNodes.map((n) => n.path));

    // Remove icons that no longer exist in the file list
    for (const [id] of this.icons) {
      if (!incomingPaths.has(id)) {
        this.removeIcon(id);
      }
    }

    // Add new icons for nodes that don't have one yet
    for (const node of fileNodes) {
      if (!this.icons.has(node.path)) {
        this.addIcon(node);
      }
    }
  }
}
