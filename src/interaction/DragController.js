import bus from '../core/EventBus.js';

export class DragController {
  constructor() {
    this.dragType = null;      // 'icon' | 'window-move' | 'window-resize'
    this.dragTarget = null;    // DOM element being dragged
    this.dragWindowId = null;
    this.resizeDirection = '';
    this.startX = 0;
    this.startY = 0;
    this.origX = 0;
    this.origY = 0;
    this.origW = 0;
    this.origH = 0;
  }

  handleDragStart({ x, y, target }) {
    if (!target) return;

    this.startX = x;
    this.startY = y;

    // Check what we're dragging
    const icon = target.closest('.desktop-icon');
    if (icon) {
      this.dragType = 'icon';
      this.dragTarget = icon;
      icon.classList.add('dragging');
      this.origX = parseInt(icon.style.left) || 0;
      this.origY = parseInt(icon.style.top) || 0;
      return;
    }

    const resizeHandle = target.closest('.window-resize-handle');
    if (resizeHandle) {
      const windowEl = resizeHandle.closest('.window');
      this.dragType = 'window-resize';
      this.dragTarget = windowEl;
      this.dragWindowId = windowEl.dataset.windowId;
      this.resizeDirection = Array.from(resizeHandle.classList).find(c => c.startsWith('resize-'))?.replace('resize-', '') || '';
      this.origX = parseInt(windowEl.style.left) || 0;
      this.origY = parseInt(windowEl.style.top) || 0;
      this.origW = parseInt(windowEl.style.width) || 600;
      this.origH = parseInt(windowEl.style.height) || 400;
      return;
    }

    const titlebar = target.closest('.window-titlebar');
    if (titlebar) {
      const windowEl = titlebar.closest('.window');
      this.dragType = 'window-move';
      this.dragTarget = windowEl;
      this.dragWindowId = windowEl.dataset.windowId;
      this.origX = parseInt(windowEl.style.left) || 0;
      this.origY = parseInt(windowEl.style.top) || 0;
      bus.emit('window:focus', { windowId: this.dragWindowId });
      return;
    }
  }

  handleDragMove({ x, y, deltaX, deltaY }) {
    if (!this.dragType) return;

    const dx = x - this.startX;
    const dy = y - this.startY;

    switch (this.dragType) {
      case 'icon':
        if (this.dragTarget) {
          this.dragTarget.style.left = `${this.origX + dx}px`;
          this.dragTarget.style.top = `${this.origY + dy}px`;
        }
        break;

      case 'window-move':
        bus.emit('window:move', {
          windowId: this.dragWindowId,
          x: this.origX + dx,
          y: this.origY + dy,
        });
        break;

      case 'window-resize':
        this.handleResize(dx, dy);
        break;
    }
  }

  handleDragEnd({ x, y, target }) {
    if (this.dragType === 'icon' && this.dragTarget) {
      this.dragTarget.classList.remove('dragging');

      // Check if dropped on folder
      const dropTarget = target?.closest('.desktop-icon');
      if (dropTarget && dropTarget !== this.dragTarget && dropTarget.dataset.path?.endsWith('/')) {
        bus.emit('fs:move', {
          sourcePath: this.dragTarget.dataset.path,
          destPath: dropTarget.dataset.path + this.dragTarget.dataset.path.split('/').pop(),
        });
      }
      // Otherwise snap to grid
      // The IconManager listens for position changes
    }

    this.dragType = null;
    this.dragTarget = null;
    this.dragWindowId = null;
  }

  handleResize(dx, dy) {
    let newX = this.origX;
    let newY = this.origY;
    let newW = this.origW;
    let newH = this.origH;

    const dir = this.resizeDirection;
    if (dir.includes('e')) newW = Math.max(300, this.origW + dx);
    if (dir.includes('w')) { newW = Math.max(300, this.origW - dx); newX = this.origX + dx; }
    if (dir.includes('s')) newH = Math.max(200, this.origH + dy);
    if (dir.includes('n')) { newH = Math.max(200, this.origH - dy); newY = this.origY + dy; }

    bus.emit('window:move', { windowId: this.dragWindowId, x: newX, y: newY });
    bus.emit('window:resize', { windowId: this.dragWindowId, width: newW, height: newH });
  }
}
