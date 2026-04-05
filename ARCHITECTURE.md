# Magic Desktop - Architecture, Build Plan & Progress Tracker

> **Last updated**: 2026-04-06
> **Status**: PIVOT — Rewriting from virtual desktop to real OS control via Electron
> **Project file location**: `ARCHITECTURE.md` in project root

---

## Context

Magic Desktop uses a webcam to track hand gestures and translates them into **real operating system input** — moving the actual mouse cursor, clicking real files, dragging real windows, and typing real keystrokes via a virtual keyboard overlay. It runs as an Electron app with a transparent always-on-top overlay for visual feedback (hand skeleton, cursor indicator, virtual keyboard, HUD).

**This is NOT a virtual desktop simulation.** It controls your actual Windows/macOS/Linux desktop.

**Key difference from v1:** v1 built a fake OS in the browser (virtual filesystem, virtual windows). v2 uses Electron + nut-js to drive the real OS. The gesture detection pipeline (camera → MediaPipe → smoothing → gesture detectors) carries over unchanged.

---

## Progress Tracker

### Batch 1: Restructure + Electron Shell (2 parallel agents)

#### Agent A — Electron Shell + System Control
- [ ] `electron/main.js` — Main process, transparent overlay window
- [ ] `electron/preload.js` — contextBridge IPC exposure
- [ ] `electron/systemControl.js` — nut-js wrapper (mouse, keyboard, scroll)
- [ ] Update `package.json` — Add electron, nut-js, vitest, electron-builder
- [ ] Update `index.html` — Overlay-only layout
- [ ] Update `styles/main.css` — Transparent overlay styles

#### Agent B — Interaction Layer Rewrite
- [ ] `src/core/App.js` — Rewrite for Electron renderer
- [ ] `src/cursor/CursorManager.js` — Rewrite: IPC to real cursor
- [ ] `src/overlay/OverlayManager.js` — Overlay visibility/state
- [ ] `src/keyboard/KeyboardManager.js` — Modify: real keystrokes via IPC
- [ ] Update `src/core/CoordinateMapper.js` — Map to full screen resolution
- [ ] Delete virtual desktop files

### Batch 2: Tests (1 agent, depends on Batch 1)

#### Agent C — Comprehensive Test Suite
- [ ] `tests/EventBus.test.js`
- [ ] `tests/SmoothingFilter.test.js`
- [ ] `tests/CoordinateMapper.test.js`
- [ ] `tests/GestureDetectors.test.js`
- [ ] `tests/CursorManager.test.js`
- [ ] `tests/KeyboardManager.test.js`
- [ ] All tests pass via `npx vitest run`

### Batch 3: Verification
- [ ] `npm install` succeeds
- [ ] `npm run dev` starts Electron overlay
- [ ] `npm test` — all tests pass
- [ ] Hand tracking works through overlay
- [ ] Real cursor moves with hand
- [ ] Commit and push

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| App shell | Electron | Access to OS-level APIs (mouse, keyboard, transparent overlay) |
| Build tool | Vite | Fast HMR for renderer process |
| Hand tracking | MediaPipe Hands (`@mediapipe/tasks-vision`) | Browser-native, runs in Electron's Chromium |
| System control | `@nut-tree/nut-js` | Cross-platform mouse/keyboard automation |
| Smoothing | One Euro Filter | Same proven filter from v1 |
| Testing | Vitest | Fast, Vite-native test runner |
| Styling | Vanilla CSS | Lightweight overlay UI |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      ELECTRON MAIN PROCESS                       │
│                                                                   │
│  ┌─────────────────┐    ┌──────────────────────────────┐        │
│  │ BrowserWindow    │    │ systemControl.js              │        │
│  │ (transparent,    │    │ ┌────────────┐               │        │
│  │  always-on-top,  │    │ │ @nut-tree/ │               │        │
│  │  click-through)  │    │ │ nut-js     │               │        │
│  └────────┬─────────┘    │ │            │               │        │
│           │               │ │ mouse.move │               │        │
│           │ IPC           │ │ mouse.click│               │        │
│           │               │ │ keyboard   │               │        │
│           ▼               │ │ .type()    │               │        │
│  ┌─────────────────┐    │ └────────────┘               │        │
│  │ preload.js       │    └──────────────────────────────┘        │
│  │ (contextBridge)  │                                             │
│  └────────┬─────────┘                                             │
└───────────┼───────────────────────────────────────────────────────┘
            │ IPC (invoke/handle)
┌───────────┼───────────────────────────────────────────────────────┐
│           ▼                ELECTRON RENDERER                       │
│                                                                    │
│  Camera Frame                                                      │
│    → MediaPipe HandLandmarker                                      │
│      → One Euro Smoothing Filter                                   │
│        → EventBus "hand:update"                                    │
│          → GestureEngine (6 detectors)                             │
│            → EventBus "gesture:*"                                  │
│              → CursorManager                                       │
│                → IPC "mouse:move" / "mouse:click" / "mouse:drag"  │
│                  → Main Process → nut-js → REAL OS CURSOR          │
│                                                                    │
│  Transparent Overlay renders:                                      │
│    • Hand skeleton debug (optional)                                │
│    • Cursor position indicator                                     │
│    • Virtual keyboard (when active)                                │
│    • HUD status messages                                           │
└────────────────────────────────────────────────────────────────────┘
```

**Key architectural decisions:**
1. **Electron main process** owns all OS interaction (mouse, keyboard) via nut-js
2. **Renderer process** runs camera + MediaPipe + gesture detection (needs Chromium)
3. **IPC bridge** connects renderer gestures → main process OS actions
4. **Transparent overlay** is always-on-top, click-through (real mouse passes through)
5. **Virtual keyboard** toggles click-through OFF when active so user can see keys
6. **No virtual desktop** — gestures drive the REAL desktop directly

---

## IPC Contracts

These are the exact IPC channel names and payloads exchanged between renderer and main process.

```javascript
// ═══════════════════════════════════════════════════
// RENDERER → MAIN (via window.electronAPI.invoke)
// ═══════════════════════════════════════════════════

"mouse:move"      → { x: number, y: number }
// Move real system cursor to absolute screen position

"mouse:click"     → { button: "left" | "right" | "middle" }
// Click at current cursor position

"mouse:doubleclick" → {}
// Double-click at current cursor position

"mouse:down"      → { button: "left" | "right" }
// Press and hold mouse button (drag start)

"mouse:up"        → { button: "left" | "right" }
// Release mouse button (drag end)

"mouse:scroll"    → { direction: "up" | "down", amount: number }
// Scroll wheel at current position

"keyboard:type"   → { text: string }
// Type a string of characters

"keyboard:press"  → { key: string }
// Press a single key (e.g., "Enter", "Backspace", "Tab")

"keyboard:hotkey" → { keys: string[] }
// Press a key combination (e.g., ["control", "c"])

"screen:getSize"  → {}  // returns { width: number, height: number }
// Get screen resolution for coordinate mapping

"overlay:setClickThrough" → { enabled: boolean }
// Toggle click-through on the overlay (disabled when keyboard is active)

// ═══════════════════════════════════════════════════
// MAIN → RENDERER (via webContents.send)
// ═══════════════════════════════════════════════════

"screen:resized"  → { width: number, height: number }
// Sent when screen resolution changes
```

---

## Event Contracts (Renderer-side EventBus)

Same gesture events as v1. These stay within the renderer process.

```javascript
// Camera & Tracking (unchanged from v1)
"camera:ready"    → { video: HTMLVideoElement }
"hand:update"     → { hands: [{ landmarks: [{x,y,z}...21], handedness }] }
"hand:lost"       → { handedness: "Left" | "Right" }

// Gestures (unchanged from v1)
"gesture:point"   → { hand, position: {x,y}, screenPosition: {x,y} }
"gesture:pinch"   → { hand, position, screenPosition, state: "start"|"hold"|"end" }
"gesture:grab"    → { hand, position, screenPosition, state: "start"|"hold"|"end" }
"gesture:scroll"  → { hand, direction: "up"|"down", delta, velocity }
"gesture:swipe"   → { hand, direction: "left"|"right"|"up"|"down", velocity }
"gesture:peace"   → { hand, position, screenPosition, state: "start"|"end" }

// Cursor (NEW — maps to real OS cursor)
"cursor:moved"    → { x, y }           // after IPC mouse:move completes
"cursor:clicked"  → { x, y, button }   // after IPC mouse:click completes
"cursor:dragstart"→ { x, y }
"cursor:dragend"  → { x, y }

// Keyboard (modified — sends real keystrokes)
"keyboard:show"   → {}
"keyboard:hide"   → {}
"keyboard:typed"  → { key: string }     // after IPC keyboard:type completes

// HUD
"hud:message"     → { text, type: "info"|"warning"|"error", duration? }

// Overlay
"overlay:keyboard:visible" → { visible: boolean }
```

---

## File Structure

```
magic-desktop/
├── electron/
│   ├── main.js                          # Electron main process + window creation
│   ├── preload.js                       # contextBridge: expose IPC to renderer
│   └── systemControl.js                 # nut-js wrapper: mouse, keyboard, screen
├── src/
│   ├── main.js                          # Renderer entry: imports App, calls init()
│   ├── core/
│   │   ├── EventBus.js                  # Pub/sub singleton (UNCHANGED)
│   │   ├── App.js                       # Orchestrator (REWRITTEN for Electron)
│   │   └── CoordinateMapper.js          # MediaPipe → screen coords (MODIFIED)
│   ├── camera/
│   │   └── CameraManager.js             # Webcam access (UNCHANGED)
│   ├── tracking/
│   │   ├── HandTracker.js               # MediaPipe wrapper (UNCHANGED)
│   │   ├── SmoothingFilter.js           # One Euro Filter (UNCHANGED)
│   │   └── HandVisualizer.js            # Debug skeleton overlay (UNCHANGED)
│   ├── gestures/
│   │   ├── GestureEngine.js             # Runs 6 detectors (UNCHANGED)
│   │   ├── GestureConfig.js             # Tuning constants (UNCHANGED)
│   │   └── detectors/
│   │       ├── PointDetector.js          # (UNCHANGED)
│   │       ├── PinchDetector.js          # (UNCHANGED)
│   │       ├── GrabDetector.js           # (UNCHANGED)
│   │       ├── ScrollDetector.js         # (UNCHANGED)
│   │       ├── SwipeDetector.js          # (UNCHANGED)
│   │       └── PeaceDetector.js          # (UNCHANGED)
│   ├── cursor/
│   │   ├── CursorManager.js             # State machine → IPC mouse control (REWRITTEN)
│   │   └── CursorRenderer.js            # Visual indicator on overlay (UNCHANGED)
│   ├── keyboard/
│   │   ├── KeyboardManager.js           # Virtual keyboard → IPC real keystrokes (MODIFIED)
│   │   ├── KeyboardLayout.js            # Key layouts (UNCHANGED)
│   │   └── KeyRenderer.js               # Key rendering (UNCHANGED)
│   ├── overlay/
│   │   └── OverlayManager.js            # Controls overlay state (NEW)
│   ├── ui/
│   │   └── HUD.js                       # Status messages (UNCHANGED)
│   └── utils/
│       ├── Constants.js                  # Config values (UNCHANGED)
│       └── MathUtils.js                 # Math helpers (UNCHANGED)
├── tests/
│   ├── EventBus.test.js
│   ├── SmoothingFilter.test.js
│   ├── CoordinateMapper.test.js
│   ├── GestureDetectors.test.js
│   ├── CursorManager.test.js
│   └── KeyboardManager.test.js
├── styles/
│   ├── main.css                          # Global + overlay styles (MODIFIED)
│   ├── cursor.css                        # Cursor indicator (UNCHANGED)
│   └── keyboard.css                      # Virtual keyboard (UNCHANGED)
├── index.html                            # Overlay-only layout (MODIFIED)
├── package.json                          # Electron + nut-js + vitest
├── vite.config.js                        # Vite config for Electron renderer
├── ARCHITECTURE.md                       # This file
└── CLAUDE.md                             # Project context
```

**Files removed from v1:** All of `src/desktop/`, `src/filesystem/`, `src/windows/`, `src/interaction/`, `src/persistence/`, `src/ui/Taskbar.js`, `src/ui/ContextMenu.js`, `src/ui/StartMenu.js`, `src/utils/DOMUtils.js`, `styles/desktop.css`, `styles/window.css`, `styles/taskbar.css`

---

## Detailed Module Specifications

### 1. Electron: main.js (`electron/main.js`)

Creates a fullscreen transparent overlay window and wires IPC handlers.

```javascript
const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { SystemControl } = require('./systemControl');

let mainWindow;
let systemControl;

app.whenReady().then(() => {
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
    focusable: false,           // don't steal focus from other apps
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Click-through by default (real mouse passes through overlay)
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  // Load renderer
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  systemControl = new SystemControl();

  // Wire IPC handlers
  ipcMain.handle('mouse:move', (_, data) => systemControl.mouseMove(data.x, data.y));
  ipcMain.handle('mouse:click', (_, data) => systemControl.mouseClick(data.button));
  ipcMain.handle('mouse:doubleclick', () => systemControl.mouseDoubleClick());
  ipcMain.handle('mouse:down', (_, data) => systemControl.mouseDown(data.button));
  ipcMain.handle('mouse:up', (_, data) => systemControl.mouseUp(data.button));
  ipcMain.handle('mouse:scroll', (_, data) => systemControl.mouseScroll(data.direction, data.amount));
  ipcMain.handle('keyboard:type', (_, data) => systemControl.keyboardType(data.text));
  ipcMain.handle('keyboard:press', (_, data) => systemControl.keyboardPress(data.key));
  ipcMain.handle('keyboard:hotkey', (_, data) => systemControl.keyboardHotkey(data.keys));
  ipcMain.handle('screen:getSize', () => {
    const { width, height } = screen.getPrimaryDisplay().bounds;
    return { width, height };
  });
  ipcMain.handle('overlay:setClickThrough', (_, data) => {
    mainWindow.setIgnoreMouseEvents(data.enabled, { forward: true });
  });
});

app.on('window-all-closed', () => app.quit());
```

### 2. Electron: preload.js (`electron/preload.js`)

Exposes IPC channels to the renderer via contextBridge.

```javascript
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  mouseMove:        (x, y)     => ipcRenderer.invoke('mouse:move', { x, y }),
  mouseClick:       (button)   => ipcRenderer.invoke('mouse:click', { button: button || 'left' }),
  mouseDoubleClick: ()         => ipcRenderer.invoke('mouse:doubleclick'),
  mouseDown:        (button)   => ipcRenderer.invoke('mouse:down', { button: button || 'left' }),
  mouseUp:          (button)   => ipcRenderer.invoke('mouse:up', { button: button || 'left' }),
  mouseScroll:      (dir, amt) => ipcRenderer.invoke('mouse:scroll', { direction: dir, amount: amt }),
  keyboardType:     (text)     => ipcRenderer.invoke('keyboard:type', { text }),
  keyboardPress:    (key)      => ipcRenderer.invoke('keyboard:press', { key }),
  keyboardHotkey:   (keys)     => ipcRenderer.invoke('keyboard:hotkey', { keys }),
  getScreenSize:    ()         => ipcRenderer.invoke('screen:getSize'),
  setClickThrough:  (enabled)  => ipcRenderer.invoke('overlay:setClickThrough', { enabled }),
});
```

### 3. Electron: systemControl.js (`electron/systemControl.js`)

Wraps nut-js for all OS-level input.

```javascript
const { mouse, keyboard, Button, Key, Point } = require('@nut-tree-js/nut-js');

// Disable nut-js auto-highlighting and set speed to instant
mouse.config.autoDelayMs = 0;
mouse.config.mouseSpeed = 10000; // pixels/sec — effectively instant

class SystemControl {
  async mouseMove(x, y) {
    await mouse.setPosition(new Point(Math.round(x), Math.round(y)));
  }

  async mouseClick(button = 'left') {
    const btn = button === 'right' ? Button.RIGHT : Button.LEFT;
    await mouse.click(btn);
  }

  async mouseDoubleClick() {
    await mouse.doubleClick(Button.LEFT);
  }

  async mouseDown(button = 'left') {
    const btn = button === 'right' ? Button.RIGHT : Button.LEFT;
    await mouse.pressButton(btn);
  }

  async mouseUp(button = 'left') {
    const btn = button === 'right' ? Button.RIGHT : Button.LEFT;
    await mouse.releaseButton(btn);
  }

  async mouseScroll(direction, amount = 3) {
    if (direction === 'down') await mouse.scrollDown(amount);
    else await mouse.scrollUp(amount);
  }

  async keyboardType(text) {
    await keyboard.type(text);
  }

  async keyboardPress(key) {
    const nutKey = this._mapKey(key);
    if (nutKey) await keyboard.pressKey(nutKey);
    if (nutKey) await keyboard.releaseKey(nutKey);
  }

  async keyboardHotkey(keys) {
    const mapped = keys.map(k => this._mapKey(k)).filter(Boolean);
    if (mapped.length > 0) {
      for (const k of mapped) await keyboard.pressKey(k);
      for (const k of mapped.reverse()) await keyboard.releaseKey(k);
    }
  }

  _mapKey(key) {
    const map = {
      'Enter': Key.Enter, 'Backspace': Key.Backspace, 'Tab': Key.Tab,
      'Escape': Key.Escape, 'Space': Key.Space, 'Delete': Key.Delete,
      'ArrowUp': Key.Up, 'ArrowDown': Key.Down,
      'ArrowLeft': Key.Left, 'ArrowRight': Key.Right,
      'control': Key.LeftControl, 'shift': Key.LeftShift,
      'alt': Key.LeftAlt, 'meta': Key.LeftSuper,
    };
    return map[key] || null;
  }
}

module.exports = { SystemControl };
```

### 4. CoordinateMapper (`src/core/CoordinateMapper.js`) — MODIFIED

Now maps to full screen resolution (not just viewport), since we control the real cursor.

```javascript
class CoordinateMapper {
  constructor() {
    this.screenWidth = 1920;
    this.screenHeight = 1080;
  }

  async init() {
    if (window.electronAPI) {
      const size = await window.electronAPI.getScreenSize();
      this.screenWidth = size.width;
      this.screenHeight = size.height;
    }
  }

  toScreen(landmark) {
    return {
      x: (1 - landmark.x) * this.screenWidth,   // mirror for selfie mode
      y: landmark.y * this.screenHeight,
    };
  }

  toDepth(landmark) {
    return -landmark.z;
  }
}

export default new CoordinateMapper();
```

### 5. CursorManager (`src/cursor/CursorManager.js`) — REWRITTEN

State machine that sends IPC commands to move the REAL cursor.

```javascript
// State machine: IDLE → POINTING → CLICKING → DRAGGING
// gesture:point  → IPC mouse:move (real cursor follows hand)
// gesture:pinch start → IPC mouse:click or start drag timer
// gesture:pinch hold > 300ms → IPC mouse:down (drag)
// gesture:pinch end while dragging → IPC mouse:up
// gesture:peace → IPC mouse:doubleclick
// gesture:scroll → IPC mouse:scroll
```

### 6. KeyboardManager (`src/keyboard/KeyboardManager.js`) — MODIFIED

When a key is pressed on the virtual keyboard, instead of emitting DOM events, it sends real keystrokes via IPC:

```javascript
processKey(key) {
  if (isSpecialKey(key)) {
    this.handleSpecialKey(key);
  } else {
    // Send REAL keystroke to OS
    window.electronAPI.keyboardType(this.shiftActive ? key.toUpperCase() : key);
    bus.emit('keyboard:typed', { key });
    if (this.shiftActive) { this.shiftActive = false; /* re-render */ }
  }
}

handleSpecialKey(key) {
  switch (key) {
    case '⌫': window.electronAPI.keyboardPress('Backspace'); break;
    case '↵': window.electronAPI.keyboardPress('Enter'); break;
    case '⇧': this.shiftActive = !this.shiftActive; break;
    // ... layout switches stay local
  }
}
```

### 7. OverlayManager (`src/overlay/OverlayManager.js`) — NEW

Controls overlay state (keyboard visibility toggles click-through).

```javascript
class OverlayManager {
  init() {
    bus.on('keyboard:show', () => this.onKeyboardShow());
    bus.on('keyboard:hide', () => this.onKeyboardHide());
  }

  onKeyboardShow() {
    window.electronAPI?.setClickThrough(false); // disable click-through
    bus.emit('overlay:keyboard:visible', { visible: true });
  }

  onKeyboardHide() {
    window.electronAPI?.setClickThrough(true); // re-enable click-through
    bus.emit('overlay:keyboard:visible', { visible: false });
  }
}
```

---

## Test Cases (Vitest)

### T1: EventBus
```
- on/emit delivers data to listeners
- off removes a specific listener
- unsubscribe function returned by on() works
- multiple listeners on same event all receive data
- emitting unknown event does not throw
```

### T2: SmoothingFilter (OneEuroFilter)
```
- first call returns input unchanged
- subsequent calls smooth toward target
- fast movement → less smoothing (responsive)
- slow movement → more smoothing (stable)
- LandmarkSmoother smooths 21 landmarks × 3 axes
```

### T3: CoordinateMapper
```
- toScreen mirrors x (1 - landmark.x)
- toScreen maps to screen dimensions
- toDepth negates z
- init() fetches screen size from electronAPI
```

### T4: Gesture Detectors (all 6)
```
- PointDetector: index extended + others curled → emits gesture:point
- PointDetector: all curled → no emission
- PinchDetector: thumb↔index close → emits start, hold, end
- PinchDetector: hysteresis — release threshold > start threshold
- GrabDetector: all fingers curled → emits gesture:grab
- ScrollDetector: open palm + z-delta → emits gesture:scroll
- SwipeDetector: fast palm movement → emits gesture:swipe with direction
- PeaceDetector: index+middle extended, rest curled → emits gesture:peace
- Each detector tracks per-hand state independently
- reset() clears state for a hand
```

### T5: CursorManager
```
- IDLE → POINTING on gesture:point
- calls electronAPI.mouseMove with mapped coordinates
- pinch start → calls electronAPI.mouseClick
- pinch held > 300ms → calls electronAPI.mouseDown (drag)
- pinch end while dragging → calls electronAPI.mouseUp
- peace gesture → calls electronAPI.mouseDoubleClick
- hand:lost → returns to IDLE, releases any drag
- respects click cooldown
```

### T6: KeyboardManager
```
- show() makes keyboard visible
- hide() makes keyboard hidden
- character key press → calls electronAPI.keyboardType
- backspace → calls electronAPI.keyboardPress('Backspace')
- enter → calls electronAPI.keyboardPress('Enter')
- shift toggles uppercase for next char then disables
- layout switching (123 → symbols, abc → qwerty)
- key cooldown prevents rapid-fire
```

---

## Dependencies

```json
{
  "name": "magic-desktop",
  "version": "2.0.0",
  "private": true,
  "type": "module",
  "main": "electron/main.js",
  "scripts": {
    "dev": "vite",
    "dev:electron": "electron .",
    "build": "vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@mediapipe/tasks-vision": "^0.10.18",
    "@nut-tree-js/nut-js": "^4.2.0"
  },
  "devDependencies": {
    "electron": "^33.0.0",
    "vite": "^6.0.0",
    "vitest": "^3.0.0"
  }
}
```

---

## Notes & Decisions Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-04-06 | Pivot from virtual desktop to Electron + real OS control | User wants to control actual desktop, not simulate a fake OS |
| 2026-04-06 | Electron for app shell | Only way to access OS-level mouse/keyboard APIs from web tech |
| 2026-04-06 | nut-js for system control | Cross-platform mouse/keyboard automation, well-maintained |
| 2026-04-06 | Transparent click-through overlay | Overlay shows visual feedback without blocking real desktop interaction |
| 2026-04-06 | Toggle click-through for keyboard | Virtual keyboard needs to be "visible" to gesture system but not block real mouse |
| 2026-04-06 | Keep entire gesture pipeline from v1 | Camera→MediaPipe→smoothing→detectors is proven and doesn't change |
| 2026-04-06 | Vitest for testing | Vite-native, fast, good mocking support for IPC |
| 2026-04-06 | No virtual filesystem | Real OS files accessed directly — no IndexedDB needed |
| 2026-04-05 | Event Bus architecture | Proven pattern from v1 and magic-hands — keeps modules decoupled |
