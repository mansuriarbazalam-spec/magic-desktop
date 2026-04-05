import bus from './EventBus.js';
import cameraManager from '../camera/CameraManager.js';
import handTracker from '../tracking/HandTracker.js';
import handVisualizer from '../tracking/HandVisualizer.js';
import { GestureEngine } from '../gestures/GestureEngine.js';
import { CursorManager } from '../cursor/CursorManager.js';
import { InteractionManager } from '../interaction/InteractionManager.js';
import { DesktopManager } from '../desktop/DesktopManager.js';
import fileSystem from '../filesystem/FileSystem.js';
import { WindowManager } from '../windows/WindowManager.js';
import { KeyboardManager } from '../keyboard/KeyboardManager.js';
import { Taskbar } from '../ui/Taskbar.js';
import { ContextMenu } from '../ui/ContextMenu.js';
import { StartMenu } from '../ui/StartMenu.js';
import { HUD } from '../ui/HUD.js';
import StorageManager from '../persistence/StorageManager.js';
import SettingsManager from '../persistence/SettingsManager.js';
import StateSerializer from '../persistence/StateSerializer.js';
import { AppRegistry } from '../windows/apps/AppRegistry.js';

export class App {
  async init() {
    bus.emit('hud:message', { text: 'Initializing Magic Desktop...', type: 'info' });

    // Phase 1: Persistence (needed by everything)
    await StorageManager.init();
    await SettingsManager.init();
    await fileSystem.init();

    // Phase 2: UI Layer (can render before camera is ready)
    const hud = new HUD();
    hud.init();

    const desktopManager = new DesktopManager();
    await desktopManager.init();

    const windowManager = new WindowManager();
    windowManager.init();

    const taskbar = new Taskbar();
    taskbar.init();

    const contextMenu = new ContextMenu();
    contextMenu.init();

    const startMenu = new StartMenu();
    startMenu.init();

    const keyboard = new KeyboardManager();
    keyboard.init();

    // Phase 3: App registry (maps appType → app class)
    const appRegistry = new AppRegistry(windowManager);
    appRegistry.init();

    // Phase 4: Camera + Tracking (these are singletons, already instantiated)

    // Phase 5: Gesture + Cursor + Interaction
    const gestureEngine = new GestureEngine();
    gestureEngine.init();

    const cursorManager = new CursorManager();
    cursorManager.init();

    const interactionManager = new InteractionManager();
    interactionManager.init();

    // Phase 6: State restore
    await StateSerializer.init();
    bus.emit('state:load');

    // Phase 7: Start camera (last — everything must be ready to receive events)
    await cameraManager.init();
    await handTracker.init();
    handVisualizer.init();

    // Wire context menu actions to actual operations
    this.wireContextMenuActions(desktopManager, fileSystem);

    bus.emit('hud:message', { text: 'Magic Desktop ready! Show your hand to the camera.', type: 'info', duration: 5000 });
  }

  wireContextMenuActions(desktopManager, fs) {
    bus.on('contextmenu:action', async ({ action, targetId, path }) => {
      switch (action) {
        case 'new-folder': {
          const name = 'New Folder';
          let finalPath = `/Desktop/${name}`;
          let counter = 1;
          while (await fs.exists(finalPath)) {
            finalPath = `/Desktop/${name} ${counter++}`;
          }
          await fs.createFolder(finalPath);
          break;
        }
        case 'new-file': {
          const name = 'New File.txt';
          let finalPath = `/Desktop/${name}`;
          let counter = 1;
          while (await fs.exists(finalPath)) {
            finalPath = `/Desktop/New File ${counter++}.txt`;
          }
          await fs.createFile(finalPath, '');
          break;
        }
        case 'open': {
          if (targetId) {
            const icon = document.querySelector(`[data-icon-id="${targetId}"]`);
            if (icon) bus.emit('desktop:open', { iconId: targetId, path: icon.dataset.path });
          }
          break;
        }
        case 'rename': {
          if (targetId) {
            const iconEl = document.querySelector(`[data-icon-id="${targetId}"]`);
            // Trigger inline rename on the icon
            if (iconEl) {
              const label = iconEl.querySelector('.icon-label');
              if (label) {
                const input = document.createElement('input');
                input.className = 'icon-label-input';
                input.value = label.textContent;
                label.replaceWith(input);
                input.focus();
                input.select();
                const finish = async () => {
                  const newName = input.value.trim();
                  if (newName && newName !== label.textContent) {
                    const oldPath = iconEl.dataset.path;
                    const parts = oldPath.split('/');
                    parts[parts.length - 1] = newName;
                    const newPath = parts.join('/');
                    bus.emit('fs:rename', { oldPath, newPath });
                  }
                  const newLabel = document.createElement('span');
                  newLabel.className = 'icon-label';
                  newLabel.textContent = input.value.trim() || label.textContent;
                  input.replaceWith(newLabel);
                };
                input.addEventListener('blur', finish);
                input.addEventListener('keydown', (e) => {
                  if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
                  if (e.key === 'Escape') { input.value = label.textContent; input.blur(); }
                });
              }
            }
          }
          break;
        }
        case 'delete': {
          if (targetId) {
            const icon = document.querySelector(`[data-icon-id="${targetId}"]`);
            if (icon) bus.emit('fs:delete', { path: icon.dataset.path });
          }
          break;
        }
        case 'refresh':
          bus.emit('desktop:refresh');
          break;
        case 'change-wallpaper': {
          const wallpapers = [
            'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
            'linear-gradient(135deg, #1a2a6c 0%, #b21f1f 50%, #fdbb2d 100%)',
            'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
            'linear-gradient(135deg, #141e30 0%, #243b55 100%)',
            'linear-gradient(135deg, #000428 0%, #004e92 100%)',
          ];
          const current = SettingsManager.get('wallpaper');
          const idx = wallpapers.indexOf(current);
          const next = wallpapers[(idx + 1) % wallpapers.length];
          await SettingsManager.set('wallpaper', next);
          break;
        }
      }
    });

    // Wire desktop:open to open correct app
    bus.on('desktop:open', async ({ iconId, path }) => {
      if (!path) return;
      const node = await fs.read(path);
      if (!node) return;
      if (node.type === 'folder') {
        bus.emit('window:open', { appType: 'file-explorer', filePath: path });
      } else {
        const { getFileType } = await import('../filesystem/FileTypes.js');
        const fileType = getFileType(node.name);
        bus.emit('window:open', { appType: fileType.app, filePath: path });
      }
    });

    // Wire startmenu:launch
    bus.on('startmenu:launch', ({ appType }) => {
      bus.emit('window:open', { appType });
    });
  }
}
