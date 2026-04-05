import bus from '../core/EventBus.js';

export class ClickController {
  handleClick({ x, y, target }) {
    if (!target) {
      bus.emit('desktop:deselect');
      return;
    }

    const icon = target.closest('.desktop-icon');
    if (icon) {
      bus.emit('desktop:select', { iconId: icon.dataset.iconId });
      return;
    }

    const key = target.closest('.key');
    if (key) {
      bus.emit('keyboard:key', { key: key.dataset.key, type: key.dataset.key.length === 1 ? 'char' : 'special' });
      return;
    }

    const taskbarApp = target.closest('.taskbar-app');
    if (taskbarApp) {
      bus.emit('taskbar:click', { appType: taskbarApp.dataset.app, windowId: taskbarApp.dataset.windowId });
      return;
    }

    const taskbarStart = target.closest('.taskbar-start');
    if (taskbarStart) {
      bus.emit('startmenu:toggle');
      return;
    }

    const startMenuApp = target.closest('.start-menu-app');
    if (startMenuApp) {
      bus.emit('startmenu:launch', { appType: startMenuApp.dataset.app });
      return;
    }

    const contextMenuItem = target.closest('.context-menu-item');
    if (contextMenuItem) {
      bus.emit('contextmenu:action', {
        action: contextMenuItem.dataset.action,
        targetId: contextMenuItem.dataset.targetId,
        path: contextMenuItem.dataset.path,
      });
      return;
    }

    const windowEl = target.closest('.window');
    if (windowEl) {
      bus.emit('window:focus', { windowId: windowEl.dataset.windowId });

      // Check if clicking a window button
      const btnClose = target.closest('.btn-close');
      if (btnClose) { bus.emit('window:close', { windowId: windowEl.dataset.windowId }); return; }
      const btnMin = target.closest('.btn-minimize');
      if (btnMin) { bus.emit('window:minimize', { windowId: windowEl.dataset.windowId }); return; }
      const btnMax = target.closest('.btn-maximize');
      if (btnMax) { bus.emit('window:maximize', { windowId: windowEl.dataset.windowId }); return; }
      return;
    }

    // Click on desktop background
    const desktop = target.closest('#desktop-layer');
    if (desktop) {
      bus.emit('desktop:deselect');
      return;
    }
  }

  handleDoubleClick({ x, y, target }) {
    const icon = target?.closest('.desktop-icon');
    if (icon) {
      bus.emit('desktop:open', { iconId: icon.dataset.iconId, path: icon.dataset.path });
      return;
    }

    const titlebar = target?.closest('.window-titlebar');
    if (titlebar) {
      const windowEl = titlebar.closest('.window');
      if (windowEl) {
        bus.emit('window:maximize', { windowId: windowEl.dataset.windowId });
      }
    }
  }
}
