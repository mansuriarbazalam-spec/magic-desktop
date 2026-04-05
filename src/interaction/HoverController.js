import bus from '../core/EventBus.js';

export class HoverController {
  constructor() {
    this.lastTarget = null;
    this.hoverTimeout = null;
  }

  handleMove({ x, y, target }) {
    if (target !== this.lastTarget) {
      // Leave old target
      if (this.lastTarget) {
        this.lastTarget.classList?.remove('cursor-hover');
        clearTimeout(this.hoverTimeout);
      }

      // Enter new target
      if (target) {
        const interactive = target.closest('.desktop-icon, .key, .taskbar-app, .start-menu-app, .context-menu-item, .btn-minimize, .btn-maximize, .btn-close, [data-interactive]');
        if (interactive) {
          interactive.classList.add('cursor-hover');
        }
      }

      this.lastTarget = target;
    }
  }
}
