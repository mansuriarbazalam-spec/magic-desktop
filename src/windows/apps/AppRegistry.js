import bus from '../../core/EventBus.js';
import { FileExplorer } from './FileExplorer.js';
import { TextEditor } from './TextEditor.js';
import { ImageViewer } from './ImageViewer.js';
import { Terminal } from './Terminal.js';

export class AppRegistry {
  constructor(windowManager) {
    this.windowManager = windowManager;
    this.apps = new Map();

    // Register built-in apps
    this.register('file-explorer', FileExplorer, 'File Explorer');
    this.register('text-editor', TextEditor, 'Text Editor');
    this.register('image-viewer', ImageViewer, 'Image Viewer');
    this.register('terminal', Terminal, 'Terminal');
  }

  register(appType, AppClass, defaultTitle) {
    this.apps.set(appType, { AppClass, defaultTitle });
  }

  init() {
    bus.on('window:opened', ({ windowId, appType }) => {
      this.mountApp(windowId, appType);
    });
  }

  async mountApp(windowId, appType) {
    const entry = this.apps.get(appType);
    if (!entry) return;

    const win = this.windowManager.getWindowById(windowId);
    if (!win) return;

    const contentEl = win.getContentElement();
    const filePath = win.filePath;

    win.setTitle(entry.defaultTitle + (filePath ? ` - ${filePath}` : ''));

    const app = new entry.AppClass(contentEl, filePath);
    await app.init();

    // Store app reference for cleanup
    win.app = app;
  }
}
