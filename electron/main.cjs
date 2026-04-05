const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { SystemControl } = require('./systemControl.cjs');

let mainWindow;
let systemControl;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().bounds;

  mainWindow = new BrowserWindow({
    width, height,
    x: 0, y: 0,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Click-through by default
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  // Load renderer from Vite dev server or built files
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  systemControl = new SystemControl();

  // Mouse IPC handlers
  ipcMain.handle('mouse:move', (_, { x, y }) => systemControl.mouseMove(x, y));
  ipcMain.handle('mouse:click', (_, { button }) => systemControl.mouseClick(button));
  ipcMain.handle('mouse:doubleclick', () => systemControl.mouseDoubleClick());
  ipcMain.handle('mouse:down', (_, { button }) => systemControl.mouseDown(button));
  ipcMain.handle('mouse:up', (_, { button }) => systemControl.mouseUp(button));
  ipcMain.handle('mouse:scroll', (_, { direction, amount }) => systemControl.mouseScroll(direction, amount));

  // Keyboard IPC handlers
  ipcMain.handle('keyboard:type', (_, { text }) => systemControl.keyboardType(text));
  ipcMain.handle('keyboard:press', (_, { key }) => systemControl.keyboardPress(key));
  ipcMain.handle('keyboard:hotkey', (_, { keys }) => systemControl.keyboardHotkey(keys));

  // Screen info
  ipcMain.handle('screen:getSize', () => {
    const { width, height } = screen.getPrimaryDisplay().bounds;
    return { width, height };
  });

  // Overlay control
  ipcMain.handle('overlay:setClickThrough', (_, { enabled }) => {
    if (mainWindow) {
      mainWindow.setIgnoreMouseEvents(enabled, { forward: true });
    }
  });
});

app.on('window-all-closed', () => app.quit());
