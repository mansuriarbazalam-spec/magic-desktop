/**
 * Icon — Represents a single desktop icon (file or folder).
 *
 * Renders an absolutely-positioned element containing an SVG icon and a
 * text label. Supports selection, dragging state, and inline renaming.
 */

import { getFileType, getIconSVG } from '../filesystem/FileTypes.js';
import bus from '../core/EventBus.js';

export class Icon {
  /**
   * @param {Object} opts
   * @param {string} opts.id        - Unique icon identifier
   * @param {import('../filesystem/FileNode.js').FileNode} opts.fileNode
   * @param {number} opts.x         - Left position in pixels
   * @param {number} opts.y         - Top position in pixels
   */
  constructor({ id, fileNode, x, y }) {
    this.id = id;
    this.fileNode = fileNode;
    this.x = x;
    this.y = y;
    this.selected = false;
    this.dragging = false;

    /** @type {HTMLElement} */
    this.element = this.createElement();
  }

  /**
   * Build the DOM element for this icon.
   * @returns {HTMLElement}
   */
  createElement() {
    const el = document.createElement('div');
    el.className = 'desktop-icon';
    el.dataset.iconId = this.id;
    el.dataset.path = this.fileNode.path;

    // Resolve icon type: folders get the "folder" icon, files use extension mapping
    const iconType =
      this.fileNode.type === 'folder'
        ? 'folder'
        : getFileType(this.fileNode.name).icon;

    el.innerHTML = `
      <div class="icon-image">${getIconSVG(iconType)}</div>
      <span class="icon-label">${this._escapeHTML(this.fileNode.name)}</span>
    `;

    this.setPosition(this.x, this.y);
    return el;
  }

  /**
   * Move the icon to an absolute pixel position.
   * @param {number} x
   * @param {number} y
   */
  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.element.style.left = `${x}px`;
    this.element.style.top = `${y}px`;
  }

  /**
   * Toggle the visual selected state.
   * @param {boolean} selected
   */
  setSelected(selected) {
    this.selected = selected;
    this.element.classList.toggle('selected', selected);
  }

  /**
   * Toggle the visual dragging state.
   * @param {boolean} dragging
   */
  setDragging(dragging) {
    this.dragging = dragging;
    this.element.classList.toggle('dragging', dragging);
  }

  /**
   * Enter inline-rename mode: replace the label span with an input field.
   * When the user presses Enter or the input loses focus, emit a rename
   * event via EventBus and restore the span.
   */
  startRename() {
    const label = this.element.querySelector('.icon-label');
    if (!label) return;

    const currentName = this.fileNode.name;
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'icon-label-input';
    input.value = currentName;

    // Select the filename portion (without extension for files)
    const dotIndex = currentName.lastIndexOf('.');
    const selectEnd =
      this.fileNode.type === 'file' && dotIndex > 0
        ? dotIndex
        : currentName.length;

    // Replace the span with the input
    label.replaceWith(input);
    input.focus();
    input.setSelectionRange(0, selectEnd);

    /** Commit the rename and restore the span. */
    const commit = () => {
      // Guard against double-commit
      if (!input.parentNode) return;

      const newName = input.value.trim();
      const span = document.createElement('span');
      span.className = 'icon-label';
      span.textContent = newName || currentName;
      input.replaceWith(span);

      if (newName && newName !== currentName) {
        // Derive the new path from the old one
        const oldPath = this.fileNode.path;
        const parentPath = oldPath
          .replace(/\/$/, '')
          .split('/')
          .slice(0, -1)
          .join('/');
        const suffix = this.fileNode.type === 'folder' ? '/' : '';
        const newPath = parentPath + '/' + newName + suffix;

        this.fileNode.name = newName;
        this.fileNode.path = newPath;
        this.element.dataset.path = newPath;

        bus.emit('fs:rename', { oldPath, newPath });
      }
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        input.blur();
      }
      if (e.key === 'Escape') {
        // Cancel: restore original name
        input.value = currentName;
        input.blur();
      }
    });

    input.addEventListener('blur', commit, { once: true });
  }

  /**
   * Remove the DOM element and clean up.
   */
  destroy() {
    this.element.remove();
  }

  /* ---- helpers ---- */

  /**
   * Basic HTML-escape for user-supplied text.
   * @param {string} str
   * @returns {string}
   * @private
   */
  _escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}
