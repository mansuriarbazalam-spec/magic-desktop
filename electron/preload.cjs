const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  mouseMove:        (x, y)     => ipcRenderer.invoke('mouse:move', { x, y }),
  mouseClick:       (button)   => ipcRenderer.invoke('mouse:click', { button: button || 'left' }),
  mouseDoubleClick: ()         => ipcRenderer.invoke('mouse:doubleclick'),
  mouseDown:        (button)   => ipcRenderer.invoke('mouse:down', { button: button || 'left' }),
  mouseUp:          (button)   => ipcRenderer.invoke('mouse:up', { button: button || 'left' }),
  mouseScroll:      (dir, amt) => ipcRenderer.invoke('mouse:scroll', { direction: dir, amount: amt || 3 }),
  keyboardType:     (text)     => ipcRenderer.invoke('keyboard:type', { text }),
  keyboardPress:    (key)      => ipcRenderer.invoke('keyboard:press', { key }),
  keyboardHotkey:   (keys)     => ipcRenderer.invoke('keyboard:hotkey', { keys }),
  getScreenSize:    ()         => ipcRenderer.invoke('screen:getSize'),
  setClickThrough:  (enabled)  => ipcRenderer.invoke('overlay:setClickThrough', { enabled }),
});
