# Magic Desktop - Architecture, Build Plan & Progress Tracker

> **Last updated**: 2026-04-05
> **Status**: ARCHITECTURE COMPLETE — Ready for parallel build
> **Project file location**: `ARCHITECTURE.md` in project root

---

## Context

Building a gesture-driven virtual desktop environment where a webcam tracks the user's hand movements and translates them into mouse-like desktop interactions. The user's hand becomes the input device — pointing moves a cursor, pinching clicks, grabbing drags files and windows. The desktop supports opening files, moving files/folders, resizing and managing windows, and a virtual on-screen keyboard for typing — all controlled entirely through hand gestures. No physical mouse or keyboard needed.

This project shares the camera → MediaPipe → smoothing input pipeline with **magic-hands**, but diverges at the interaction layer: instead of manipulating 3D holographic objects, it drives a full 2D desktop environment rendered in the DOM.

---

## Progress Tracker

### Batch 1: Foundation (4 parallel agents — no dependencies)

#### Agent A — Foundation + Camera + Tracking
- [ ] `package.json`
- [ ] `vite.config.js`
- [ ] `index.html`
- [ ] `src/main.js`
- [ ] `src/core/EventBus.js`
- [ ] `src/core/CoordinateMapper.js`
- [ ] `src/camera/CameraManager.js`
- [ ] `src/tracking/HandTracker.js`
- [ ] `src/tracking/SmoothingFilter.js`
- [ ] `src/tracking/HandVisualizer.js`
- [ ] `src/utils/Constants.js`
- [ ] `src/utils/MathUtils.js`
- [ ] `styles/main.css`

#### Agent B — Gesture Recognition System
- [ ] `src/gestures/GestureEngine.js`
- [ ] `src/gestures/GestureConfig.js`
- [ ] `src/gestures/detectors/PointDetector.js`
- [ ] `src/gestures/detectors/PinchDetector.js`
- [ ] `src/gestures/detectors/GrabDetector.js`
- [ ] `src/gestures/detectors/ScrollDetector.js`
- [ ] `src/gestures/detectors/SwipeDetector.js`
- [ ] `src/gestures/detectors/PeaceDetector.js`

#### Agent C — Desktop Environment + File System
- [ ] `src/desktop/DesktopManager.js`
- [ ] `src/desktop/IconManager.js`
- [ ] `src/desktop/Icon.js`
- [ ] `src/desktop/Wallpaper.js`
- [ ] `src/filesystem/FileSystem.js`
- [ ] `src/filesystem/FileNode.js`
- [ ] `src/filesystem/FileTypes.js`
- [ ] `styles/desktop.css`
- [ ] `assets/icons/` (SVG icon set)
- [ ] `assets/wallpapers/` (default wallpaper)

#### Agent D — Window Manager + UI Components
- [ ] `src/windows/WindowManager.js`
- [ ] `src/windows/Window.js`
- [ ] `src/windows/Titlebar.js`
- [ ] `src/ui/Taskbar.js`
- [ ] `src/ui/ContextMenu.js`
- [ ] `src/ui/StartMenu.js`
- [ ] `src/ui/HUD.js`
- [ ] `styles/window.css`
- [ ] `styles/taskbar.css`

### Batch 2: Interaction + Keyboard (depends on Batch 1)

#### Agent E — Cursor System + Interaction Controllers
- [ ] `src/cursor/CursorManager.js`
- [ ] `src/cursor/CursorRenderer.js`
- [ ] `src/interaction/InteractionManager.js`
- [ ] `src/interaction/ClickController.js`
- [ ] `src/interaction/DragController.js`
- [ ] `src/interaction/ScrollController.js`
- [ ] `src/interaction/HoverController.js`
- [ ] `styles/cursor.css`

#### Agent F — Virtual Keyboard
- [ ] `src/keyboard/KeyboardManager.js`
- [ ] `src/keyboard/KeyboardLayout.js`
- [ ] `src/keyboard/KeyRenderer.js`
- [ ] `styles/keyboard.css`

### Batch 3: Integration + Apps (depends on Batch 2)

#### Agent G — App Orchestrator + Built-in Apps
- [ ] `src/core/App.js`
- [ ] `src/windows/apps/FileExplorer.js`
- [ ] `src/windows/apps/TextEditor.js`
- [ ] `src/windows/apps/ImageViewer.js`
- [ ] `src/windows/apps/Terminal.js`
- [ ] `src/persistence/SettingsManager.js`
- [ ] `src/persistence/StorageManager.js`
- [ ] `src/persistence/StateSerializer.js`
- [ ] `src/utils/DOMUtils.js`
- [ ] Update `src/main.js` with final wiring

### Batch 4: Verification & Testing
- [ ] `npm install` succeeds
- [ ] `npm run dev` starts without errors
- [ ] `vite build` compiles successfully
- [ ] All test cases pass (see Test Cases section below)
- [ ] Integration issues fixed

### Post-Build Polish
- [ ] Performance optimization (if needed)
- [ ] Accessibility pass
- [ ] Mobile/tablet responsiveness
- [ ] Edge case handling

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Build tool | Vite | Fast HMR, ESM-native, zero config — same as magic-hands |
| Hand tracking | MediaPipe Hands (`@mediapipe/tasks-vision`) | Browser-native, 21 landmarks/hand, proven in magic-hands |
| Rendering | DOM + CSS | Desktop is 2D — DOM gives native text, accessibility, and styling; no WebGL needed |
| Styling | Vanilla CSS | Lightweight, no framework overhead for overlay UI |
| File system | IndexedDB (via `idb` wrapper) | Persistent virtual file system that survives page reloads, larger than localStorage |
| Smoothing | One Euro Filter | Gold standard for real-time signal noise reduction — same as magic-hands |
| Icons | SVG inline | Crisp at any size, easy to color-theme |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         BROWSER VIEWPORT                        │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Camera Feed (hidden or minimized preview)    z-index:1 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Desktop Layer (icons, wallpaper)             z-index:2 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Window Layer (file explorer, text editor, etc)z-index:3│    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Virtual Keyboard (when active)               z-index:4 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  UI Overlay (taskbar, context menu, HUD)      z-index:5 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Cursor Layer (virtual hand cursor)           z-index:6 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Hand Debug Overlay (optional skeleton)       z-index:7 │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘

Data Flow Pipeline:
Camera Frame
  → MediaPipe HandLandmarker
    → 21 raw landmarks per hand (x, y, z normalized)
      → One Euro Smoothing Filter (reduce jitter)
        → EventBus "hand:update"
          → GestureEngine (6 detectors: point, pinch, grab, scroll, swipe, peace)
            → EventBus "gesture:*" events
              → CursorManager (updates virtual cursor position + state)
                → InteractionManager
                  → ClickController / DragController / ScrollController / HoverController
                    → Desktop / WindowManager / Keyboard actions
                      → DOM updates rendered by browser
```

**Key architectural pattern: Event Bus** — Same as magic-hands. All modules communicate via a central pub/sub EventBus. This fully decouples modules, enabling:
1. Parallel development (modules only depend on event contracts, not each other)
2. Easy testing (mock events in, assert events out)
3. Clean separation of concerns

**Key difference from magic-hands:** The rendering target is the DOM, not Three.js. This means:
- No WebGL, no shaders, no 3D scene
- Interaction targets are HTML elements, hit-tested via `document.elementFromPoint()`
- The cursor is a CSS-styled `<div>` positioned absolutely
- Windows, icons, menus are all standard DOM elements with CSS transitions

---

## Event Contracts

These are the **exact** event names and payload shapes every module must use. This is the contract that enables parallel development.

```javascript
// ═══════════════════════════════════════════════════
// CAMERA EVENTS
// ═══════════════════════════════════════════════════
"camera:ready"   → { video: HTMLVideoElement }
// Emitted by: CameraManager
// Consumed by: HandTracker, HandVisualizer

// ═══════════════════════════════════════════════════
// HAND TRACKING EVENTS
// ═══════════════════════════════════════════════════
"hand:update"    → {
  hands: [{
    landmarks: [{x, y, z}, ...21 items],  // smoothed, normalized 0-1
    handedness: "Left" | "Right"
  }]
}
// Emitted by: HandTracker (every frame hands are detected)
// Consumed by: GestureEngine, HandVisualizer

"hand:lost"      → { handedness: "Left" | "Right" }
// Emitted by: HandTracker (when a previously tracked hand disappears)
// Consumed by: GestureEngine, CursorManager, InteractionManager

// ═══════════════════════════════════════════════════
// GESTURE EVENTS
// ═══════════════════════════════════════════════════
"gesture:point"  → {
  hand: "left" | "right",
  position: {x, y},       // normalized 0-1 (index fingertip)
  screenPosition: {x, y}  // pixel coords on viewport
}
// Emitted by: GestureEngine (PointDetector) — every frame while pointing
// Consumed by: CursorManager

"gesture:pinch"  → {
  hand: "left" | "right",
  position: {x, y},       // normalized pinch midpoint
  screenPosition: {x, y}, // pixel coords
  state: "start" | "hold" | "end"
}
// Emitted by: GestureEngine (PinchDetector)
// Consumed by: CursorManager, InteractionManager (ClickController, DragController)

"gesture:grab"   → {
  hand: "left" | "right",
  position: {x, y},
  screenPosition: {x, y},
  state: "start" | "hold" | "end"
}
// Emitted by: GestureEngine (GrabDetector) — full fist detection
// Consumed by: InteractionManager (DragController — for moving windows/files)

"gesture:scroll" → {
  hand: "left" | "right",
  direction: "up" | "down",
  delta: number,           // scroll amount (positive = down)
  velocity: number         // speed of scroll motion
}
// Emitted by: GestureEngine (ScrollDetector) — open palm push/pull
// Consumed by: InteractionManager (ScrollController)

"gesture:swipe"  → {
  hand: "left" | "right",
  direction: "left" | "right" | "up" | "down",
  velocity: number
}
// Emitted by: GestureEngine (SwipeDetector)
// Consumed by: InteractionManager (dismiss windows, navigate back)

"gesture:peace"  → {
  hand: "left" | "right",
  position: {x, y},
  screenPosition: {x, y},
  state: "start" | "end"
}
// Emitted by: GestureEngine (PeaceDetector) — V sign (index + middle extended)
// Consumed by: InteractionManager (double-click trigger)

// ═══════════════════════════════════════════════════
// CURSOR EVENTS
// ═══════════════════════════════════════════════════
"cursor:move"    → {
  x: number, y: number,   // pixel position on screen
  target: Element | null   // DOM element under cursor
}
// Emitted by: CursorManager (every frame)
// Consumed by: InteractionManager, HoverController

"cursor:click"   → {
  x: number, y: number,
  target: Element | null,
  button: "left" | "right"
}
// Emitted by: CursorManager (on pinch = left click, peace = double click)
// Consumed by: InteractionManager → ClickController

"cursor:doubleclick" → {
  x: number, y: number,
  target: Element | null
}
// Emitted by: CursorManager (on peace gesture or rapid double-pinch)
// Consumed by: InteractionManager → ClickController (opens files/folders)

"cursor:dragstart" → {
  x: number, y: number,
  target: Element | null
}
// Emitted by: CursorManager (pinch held > 300ms while moving)
// Consumed by: InteractionManager → DragController

"cursor:dragmove" → {
  x: number, y: number,
  deltaX: number, deltaY: number
}
// Emitted by: CursorManager (during active drag)
// Consumed by: DragController

"cursor:dragend" → {
  x: number, y: number,
  target: Element | null   // drop target
}
// Emitted by: CursorManager (pinch released during drag)
// Consumed by: DragController

// ═══════════════════════════════════════════════════
// DESKTOP EVENTS
// ═══════════════════════════════════════════════════
"desktop:select"    → { iconId: string }
// Emitted by: ClickController (single click on icon)
// Consumed by: IconManager (highlights icon)

"desktop:open"      → { iconId: string, fileNode: FileNode }
// Emitted by: ClickController (double-click on icon)
// Consumed by: DesktopManager → WindowManager (opens appropriate app)

"desktop:deselect"  → {}
// Emitted by: ClickController (click on empty desktop)
// Consumed by: IconManager (clears all selection)

"desktop:contextmenu" → { x: number, y: number, iconId: string | null }
// Emitted by: InteractionManager (right-click gesture on desktop)
// Consumed by: ContextMenu

"desktop:refresh"   → {}
// Emitted by: ContextMenu action, FileSystem changes
// Consumed by: DesktopManager (re-reads filesystem, refreshes icons)

// ═══════════════════════════════════════════════════
// FILE SYSTEM EVENTS
// ═══════════════════════════════════════════════════
"fs:create"      → { path: string, type: "file" | "folder", content?: any }
// Emitted by: ContextMenu (new file/folder), TextEditor (save)
// Consumed by: FileSystem

"fs:delete"      → { path: string }
// Emitted by: ContextMenu (delete action)
// Consumed by: FileSystem → DesktopManager (refresh icons)

"fs:rename"      → { oldPath: string, newPath: string }
// Emitted by: IconManager (inline rename)
// Consumed by: FileSystem → DesktopManager

"fs:move"        → { sourcePath: string, destPath: string }
// Emitted by: DragController (drop file on folder)
// Consumed by: FileSystem → DesktopManager

"fs:read"        → { path: string }
// Emitted by: Window apps (when opening a file)
// Consumed by: FileSystem

"fs:changed"     → { path: string, type: "create" | "delete" | "rename" | "move" }
// Emitted by: FileSystem (after any mutation)
// Consumed by: DesktopManager, FileExplorer (refresh views)

// ═══════════════════════════════════════════════════
// WINDOW EVENTS
// ═══════════════════════════════════════════════════
"window:open"    → { appType: string, filePath?: string, position?: {x, y} }
// Emitted by: DesktopManager (double-click file), StartMenu, Taskbar
// Consumed by: WindowManager

"window:close"   → { windowId: string }
// Emitted by: Titlebar close button
// Consumed by: WindowManager

"window:minimize" → { windowId: string }
// Emitted by: Titlebar minimize button
// Consumed by: WindowManager → Taskbar

"window:maximize" → { windowId: string }
// Emitted by: Titlebar maximize button, double-click titlebar
// Consumed by: WindowManager

"window:focus"   → { windowId: string }
// Emitted by: ClickController (click on window), Taskbar (click on app)
// Consumed by: WindowManager (brings to front, updates z-index)

"window:move"    → { windowId: string, x: number, y: number }
// Emitted by: DragController (dragging titlebar)
// Consumed by: WindowManager

"window:resize"  → { windowId: string, width: number, height: number }
// Emitted by: DragController (dragging window edges)
// Consumed by: WindowManager

"window:opened"  → { windowId: string, appType: string }
// Emitted by: WindowManager (after window is created)
// Consumed by: Taskbar (adds app to taskbar)

"window:closed"  → { windowId: string }
// Emitted by: WindowManager (after window is destroyed)
// Consumed by: Taskbar (removes from taskbar)

// ═══════════════════════════════════════════════════
// KEYBOARD EVENTS
// ═══════════════════════════════════════════════════
"keyboard:show"  → { target: Element, type: "full" | "numpad" }
// Emitted by: InteractionManager (when text input is focused)
// Consumed by: KeyboardManager

"keyboard:hide"  → {}
// Emitted by: InteractionManager (focus leaves text input), KeyboardManager (dismiss gesture)
// Consumed by: KeyboardManager

"keyboard:key"   → { key: string, type: "char" | "special" }
// Emitted by: KeyboardManager (when user pinches a key)
// Consumed by: Active text input / TextEditor

"keyboard:submit" → { value: string }
// Emitted by: KeyboardManager (Enter key pressed)
// Consumed by: Active input target

// ═══════════════════════════════════════════════════
// UI EVENTS
// ═══════════════════════════════════════════════════
"taskbar:click"  → { appType: string, windowId?: string }
// Emitted by: Taskbar (click on pinned or open app)
// Consumed by: WindowManager

"startmenu:toggle" → {}
// Emitted by: Taskbar (click start button), GestureEngine (circle gesture)
// Consumed by: StartMenu

"startmenu:launch" → { appType: string }
// Emitted by: StartMenu (click on app entry)
// Consumed by: WindowManager

"contextmenu:action" → { action: string, targetId?: string, path?: string }
// Emitted by: ContextMenu (user selects an option)
// Consumed by: DesktopManager, FileSystem, WindowManager (depends on action)

"hud:message"    → { text: string, type: "info" | "warning" | "error", duration?: number }
// Emitted by: Any module needing to show a status message
// Consumed by: HUD

// ═══════════════════════════════════════════════════
// PERSISTENCE EVENTS
// ═══════════════════════════════════════════════════
"state:save"     → {}
// Emitted by: Periodic auto-save, manual trigger
// Consumed by: StateSerializer → StorageManager

"state:load"     → {}
// Emitted by: App.js on startup
// Consumed by: StateSerializer → DesktopManager, WindowManager, SettingsManager

"settings:changed" → { key: string, value: any }
// Emitted by: SettingsManager
// Consumed by: Wallpaper, Cursor, any module with configurable behavior
```

---

## File Structure

```
magic-desktop/
├── index.html                                # Entry point — layered DOM containers
├── package.json                              # Dependencies & scripts
├── vite.config.js                            # Dev server config
├── ARCHITECTURE.md                           # This file
├── src/
│   ├── main.js                               # Bootstrap — imports App, calls init()
│   ├── core/
│   │   ├── EventBus.js                       # Pub/sub singleton (same pattern as magic-hands)
│   │   ├── App.js                            # Main orchestrator — inits all modules
│   │   └── CoordinateMapper.js               # MediaPipe normalized → screen pixel coords
│   ├── camera/
│   │   └── CameraManager.js                  # getUserMedia, video element, mirror
│   ├── tracking/
│   │   ├── HandTracker.js                    # MediaPipe HandLandmarker wrapper
│   │   ├── HandVisualizer.js                 # Debug: draw hand skeleton on canvas
│   │   └── SmoothingFilter.js                # One Euro Filter implementation
│   ├── gestures/
│   │   ├── GestureEngine.js                  # Runs all detectors, manages priority
│   │   ├── GestureConfig.js                  # Thresholds & tuning constants
│   │   └── detectors/
│   │       ├── PointDetector.js              # Index extended → cursor movement
│   │       ├── PinchDetector.js              # Thumb + index tip → click / drag
│   │       ├── GrabDetector.js               # Full fist → grab and drag windows/files
│   │       ├── ScrollDetector.js             # Open palm push/pull → scroll content
│   │       ├── SwipeDetector.js              # Palm velocity → dismiss / navigate
│   │       └── PeaceDetector.js              # V sign (index + middle) → double-click
│   ├── cursor/
│   │   ├── CursorManager.js                  # Cursor state machine (idle/hover/click/drag)
│   │   └── CursorRenderer.js                 # Renders cursor DOM element + animations
│   ├── desktop/
│   │   ├── DesktopManager.js                 # Desktop surface — icon layout, wallpaper
│   │   ├── IconManager.js                    # Icon CRUD, selection state, grid snapping
│   │   ├── Icon.js                           # Single icon component (render, label, state)
│   │   └── Wallpaper.js                      # Background image/color manager
│   ├── filesystem/
│   │   ├── FileSystem.js                     # Virtual FS — CRUD ops backed by IndexedDB
│   │   ├── FileNode.js                       # File/folder data model (path, type, content, meta)
│   │   └── FileTypes.js                      # Extension → icon/app mapping registry
│   ├── windows/
│   │   ├── WindowManager.js                  # Window lifecycle, z-order, focus, tiling
│   │   ├── Window.js                         # Window component (frame, content area, resize handles)
│   │   ├── Titlebar.js                       # Window titlebar (title, minimize/maximize/close)
│   │   └── apps/
│   │       ├── FileExplorer.js               # Browse folders, grid/list view, breadcrumb nav
│   │       ├── TextEditor.js                 # Plain text editing with virtual keyboard input
│   │       ├── ImageViewer.js                # Display images with zoom/pan
│   │       └── Terminal.js                   # Simple command-line interface
│   ├── keyboard/
│   │   ├── KeyboardManager.js                # Show/hide keyboard, route key events
│   │   ├── KeyboardLayout.js                 # Key positions, layouts (QWERTY, numpad, symbols)
│   │   └── KeyRenderer.js                    # Render keys, highlight on hover, press animation
│   ├── interaction/
│   │   ├── InteractionManager.js             # Routes cursor/gesture events → correct target
│   │   ├── ClickController.js                # Single click, double click, right click logic
│   │   ├── DragController.js                 # Drag start/move/end for icons, windows, resize
│   │   ├── ScrollController.js               # Scroll content areas (file explorer, text editor)
│   │   └── HoverController.js                # Hover detection, tooltip timing, highlight state
│   ├── ui/
│   │   ├── Taskbar.js                        # Bottom bar — start button, open apps, clock
│   │   ├── ContextMenu.js                    # Right-click menu (new file, rename, delete, etc.)
│   │   ├── StartMenu.js                      # App launcher grid
│   │   └── HUD.js                            # Status overlay — gesture hints, hand tracking status
│   ├── persistence/
│   │   ├── SettingsManager.js                # User preferences (wallpaper, cursor style, etc.)
│   │   ├── StorageManager.js                 # IndexedDB wrapper for all persistent data
│   │   └── StateSerializer.js                # Desktop state ↔ JSON (icon positions, open windows)
│   └── utils/
│       ├── Constants.js                      # App-wide config values
│       ├── MathUtils.js                      # Vector math, distance, angle helpers
│       └── DOMUtils.js                       # DOM helpers (createElement, addClass, etc.)
├── styles/
│   ├── main.css                              # Global reset, z-index layers, variables
│   ├── desktop.css                           # Desktop surface, icons, wallpaper
│   ├── window.css                            # Window frame, titlebar, resize handles
│   ├── keyboard.css                          # Virtual keyboard layout and key styles
│   ├── taskbar.css                           # Bottom taskbar, start menu
│   └── cursor.css                            # Virtual cursor styles and animations
└── assets/
    ├── icons/                                # SVG icons for file types, apps, UI
    │   ├── file-text.svg
    │   ├── file-image.svg
    │   ├── folder.svg
    │   ├── folder-open.svg
    │   ├── app-explorer.svg
    │   ├── app-editor.svg
    │   ├── app-viewer.svg
    │   ├── app-terminal.svg
    │   └── app-settings.svg
    └── wallpapers/
        └── default.jpg                       # Default desktop wallpaper
```

---

## Detailed Module Specifications

### 1. Core: EventBus (`src/core/EventBus.js`)

Identical pattern to magic-hands. Simple pub/sub singleton for all inter-module communication.

```javascript
class EventBus {
  constructor() { this.listeners = new Map(); }

  on(event, callback) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback); // return unsubscribe function
  }

  off(event, callback) {
    this.listeners.get(event)?.delete(callback);
  }

  emit(event, data) {
    this.listeners.get(event)?.forEach(cb => cb(data));
  }
}

export default new EventBus(); // singleton
```

### 2. Core: CoordinateMapper (`src/core/CoordinateMapper.js`)

Transforms MediaPipe normalized coordinates to screen pixel coordinates. Unlike magic-hands (which maps to Three.js world space), we map directly to viewport pixels since our rendering target is the DOM.

```javascript
class CoordinateMapper {
  constructor() {
    this.viewportWidth = window.innerWidth;
    this.viewportHeight = window.innerHeight;
    window.addEventListener('resize', () => this.updateViewport());
  }

  updateViewport() {
    this.viewportWidth = window.innerWidth;
    this.viewportHeight = window.innerHeight;
  }

  // MediaPipe normalized (0-1) → screen pixels
  // Note: MediaPipe x is mirrored (0 = left of camera = right of screen in selfie mode)
  toScreen(landmark) {
    return {
      x: (1 - landmark.x) * this.viewportWidth,   // mirror for selfie mode
      y: landmark.y * this.viewportHeight
    };
  }

  // Get depth as a normalized value (closer = larger positive number)
  toDepth(landmark) {
    return -landmark.z;  // MediaPipe z: negative = closer to camera
  }
}

export default new CoordinateMapper();
```

### 3. Camera: CameraManager (`src/camera/CameraManager.js`)

**Responsibilities:**
- Request webcam via `navigator.mediaDevices.getUserMedia`
- Constraints: `{ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } }`
- Create `<video>` element with `autoplay`, `playsinline`, `muted`
- Insert into `#camera-container` (hidden or small preview in corner)
- Emit `"camera:ready"` with the video element
- Handle errors: permission denied, no camera → show message via `"hud:message"`

**Note:** Unlike magic-hands where the camera feed is the background, here the camera is hidden or shown as a small PiP preview. The main background is the desktop wallpaper.

### 4. Tracking: HandTracker (`src/tracking/HandTracker.js`)

Same as magic-hands. Wraps MediaPipe HandLandmarker.

```javascript
// Initialization
const vision = await FilesetResolver.forVisionTasks(
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
);
const handLandmarker = await HandLandmarker.createFromOptions(vision, {
  baseOptions: {
    modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
  },
  runningMode: "VIDEO",
  numHands: 2,
  minHandDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});
```

- On each animation frame: `handLandmarker.detectForVideo(video, timestamp)`
- Apply SmoothingFilter to each landmark
- Emit `"hand:update"` with smoothed landmarks
- Track previously seen hands — emit `"hand:lost"` when one disappears

### 5. Tracking: SmoothingFilter (`src/tracking/SmoothingFilter.js`)

One Euro Filter — identical to magic-hands implementation.

**Parameters:** `minCutoff = 1.0`, `beta = 0.007`, `dCutoff = 1.0`
- Smooth when hand is still (low cutoff → heavy smoothing)
- Responsive when hand moves fast (high cutoff → light smoothing)
- One filter instance per landmark axis (x, y, z) per hand — 63 filters per hand

### 6. Tracking: HandVisualizer (`src/tracking/HandVisualizer.js`)

Debug overlay drawing hand skeleton on a transparent canvas. Toggleable via HUD or keyboard shortcut. Draws:
- 21 landmark dots per hand
- Bone connections between landmarks
- Color-coded by finger (thumb=red, index=green, middle=blue, ring=yellow, pinky=purple)

### 7. Gestures: GestureEngine (`src/gestures/GestureEngine.js`)

Runs all 6 detectors per frame, manages priority and conflict resolution.

```javascript
class GestureEngine {
  constructor() {
    this.detectors = [
      new PointDetector(),    // always runs — drives cursor
      new PinchDetector(),    // click/drag (gates drag start)
      new GrabDetector(),     // window/file grab-move
      new ScrollDetector(),   // content scrolling
      new SwipeDetector(),    // dismiss/navigate
      new PeaceDetector(),    // double-click
    ];
  }

  // Called every frame with smoothed hand data
  update(hands) {
    for (const hand of hands) {
      for (const detector of this.detectors) {
        detector.detect(hand);
      }
    }
  }
}
```

**Priority rules:**
1. `PointDetector` always runs — cursor must always track
2. `PinchDetector` overrides `PointDetector` behavior (cursor becomes "clicking")
3. `GrabDetector` overrides `PinchDetector` when full fist is detected
4. `SwipeDetector` only fires when hand is open and moving fast
5. `ScrollDetector` requires open palm, stationary wrist, fingers push/pull
6. `PeaceDetector` only when exactly 2 fingers extended (index + middle)

### 8. Gestures: GestureConfig (`src/gestures/GestureConfig.js`)

All tuning constants in one place for easy adjustment.

```javascript
export const GestureConfig = {
  // Pinch detection
  PINCH_THRESHOLD: 0.05,         // normalized distance for pinch start
  PINCH_RELEASE: 0.07,           // hysteresis — release threshold slightly larger
  PINCH_HOLD_TIME: 300,          // ms before pinch-hold → drag start

  // Grab detection
  GRAB_CURL_THRESHOLD: 0.6,     // finger curl ratio for fist detection
  GRAB_MIN_FINGERS: 4,          // min curled fingers to count as grab

  // Scroll detection
  SCROLL_PALM_ANGLE_MIN: 60,    // degrees — palm must face camera
  SCROLL_SPEED_FACTOR: 2.0,     // multiplier for scroll delta
  SCROLL_DEADZONE: 0.02,        // ignore tiny movements

  // Swipe detection
  SWIPE_MIN_VELOCITY: 0.15,     // normalized units/frame
  SWIPE_MIN_DISTANCE: 0.1,      // min travel distance

  // Peace detection
  PEACE_EXTENSION_THRESHOLD: 0.08,  // min distance from MCP for "extended"
  PEACE_CURL_THRESHOLD: 0.04,      // max distance from MCP for "curled"

  // Point detection
  POINT_INDEX_EXTENSION: 0.08,  // index must extend this far
  POINT_OTHER_CURL: 0.05,       // other fingers must curl within this

  // Cursor
  CURSOR_SMOOTHING: 0.3,        // extra lerp on cursor position (0=none, 1=frozen)
  CLICK_COOLDOWN: 200,          // ms between registered clicks
  DOUBLE_CLICK_WINDOW: 400,     // ms window for double-click detection
};
```

### 9. Gesture Detector: PointDetector (`src/gestures/detectors/PointDetector.js`)

Detects pointing gesture — index finger extended, others curled.

**Algorithm:**
```
For each hand:
  indexTip = landmarks[8]
  indexMCP = landmarks[5]
  indexExtension = distance(indexTip, indexMCP)

  otherFingers = [12, 16, 20]  // middle tip, ring tip, pinky tip
  otherMCPs =   [9, 13, 17]
  allOthersCurled = all otherFingers are close to their MCPs

  if indexExtension > THRESHOLD and allOthersCurled:
    emit "gesture:point" with indexTip position
```

### 10. Gesture Detector: PinchDetector (`src/gestures/detectors/PinchDetector.js`)

Detects thumb tip ↔ index tip proximity. Same algorithm as magic-hands.

**Algorithm:**
```
thumbTip = landmarks[4]
indexTip = landmarks[8]
distance = euclidean(thumbTip, indexTip)

if distance < PINCH_THRESHOLD and state != "active":
  state = "active"
  startTime = now()
  emit "gesture:pinch" { state: "start" }

if state == "active" and distance < PINCH_RELEASE:
  emit "gesture:pinch" { state: "hold" }

if state == "active" and distance >= PINCH_RELEASE:
  state = "idle"
  emit "gesture:pinch" { state: "end" }
```

### 11. Gesture Detector: GrabDetector (`src/gestures/detectors/GrabDetector.js`)

Detects full fist — all fingers curled toward palm.

**Algorithm:**
```
fingerTips = [4, 8, 12, 16, 20]   // thumb, index, middle, ring, pinky
fingerMCPs = [2, 5, 9, 13, 17]

curledCount = 0
for i in 0..4:
  curlRatio = distance(fingerTips[i], wrist) / distance(fingerMCPs[i], wrist)
  if curlRatio < GRAB_CURL_THRESHOLD:
    curledCount++

if curledCount >= GRAB_MIN_FINGERS:
  emit "gesture:grab" { state: "start" | "hold" }
else if wasGrabbing:
  emit "gesture:grab" { state: "end" }
```

### 12. Gesture Detector: ScrollDetector (`src/gestures/detectors/ScrollDetector.js`)

Detects open palm pushing/pulling toward/away from camera. Uses z-axis (depth) movement.

**Algorithm:**
```
palmCenter = average(landmarks[0], landmarks[5], landmarks[9], landmarks[13], landmarks[17])
palmNormal = cross(landmarks[5] - landmarks[0], landmarks[17] - landmarks[0])

// Check palm is roughly facing camera
if angle(palmNormal, cameraForward) < SCROLL_PALM_ANGLE_MIN: return

// Track z-axis (depth) movement of palm center
zDelta = palmCenter.z - prevPalmZ
if abs(zDelta) > SCROLL_DEADZONE:
  emit "gesture:scroll" { direction: zDelta > 0 ? "down" : "up", delta: zDelta }

prevPalmZ = palmCenter.z
```

### 13. Gesture Detector: SwipeDetector (`src/gestures/detectors/SwipeDetector.js`)

Detects fast palm movement in a direction.

**Algorithm:**
```
palmCenter = landmarks[0]  // wrist
velocity = (palmCenter - prevPalmCenter) / dt

if magnitude(velocity) > SWIPE_MIN_VELOCITY:
  direction = dominantAxis(velocity)  // "left" | "right" | "up" | "down"
  emit "gesture:swipe" { direction, velocity: magnitude(velocity) }

prevPalmCenter = palmCenter
```

### 14. Gesture Detector: PeaceDetector (`src/gestures/detectors/PeaceDetector.js`)

Detects V sign — index and middle fingers extended, others curled. Used for double-click.

**Algorithm:**
```
indexExtended = distance(landmarks[8], landmarks[5]) > PEACE_EXTENSION_THRESHOLD
middleExtended = distance(landmarks[12], landmarks[9]) > PEACE_EXTENSION_THRESHOLD
ringCurled = distance(landmarks[16], landmarks[13]) < PEACE_CURL_THRESHOLD
pinkyCurled = distance(landmarks[20], landmarks[17]) < PEACE_CURL_THRESHOLD
thumbCurled = distance(landmarks[4], landmarks[2]) < PEACE_CURL_THRESHOLD

if indexExtended and middleExtended and ringCurled and pinkyCurled and thumbCurled:
  emit "gesture:peace" { state: "start" }
else if wasPeace:
  emit "gesture:peace" { state: "end" }
```

### 15. Cursor: CursorManager (`src/cursor/CursorManager.js`)

The central cursor state machine. Translates gesture events into cursor behavior.

**State machine:**
```
States: IDLE → POINTING → HOVERING → CLICKING → DRAGGING

Transitions:
  IDLE → POINTING:     hand detected, point gesture active
  POINTING → HOVERING: cursor enters an interactive element
  HOVERING → CLICKING: pinch detected on interactive element
  CLICKING → DRAGGING: pinch held > PINCH_HOLD_TIME while moving
  DRAGGING → POINTING: pinch released
  any → IDLE:          hand lost
```

**Responsibilities:**
- Track cursor position (smoothed via lerp)
- Hit-test DOM with `document.elementFromPoint(x, y)`
- Manage click vs drag distinction (pinch duration)
- Detect double-click (two pinches within DOUBLE_CLICK_WINDOW)
- Emit cursor events based on state transitions

### 16. Cursor: CursorRenderer (`src/cursor/CursorRenderer.js`)

Renders the virtual cursor as an absolutely-positioned DOM element.

**Visual states:**
- **Pointer** (default): Standard arrow/hand cursor icon
- **Hover**: Cursor changes to pointer hand, subtle glow
- **Click**: Brief shrink animation
- **Drag**: Cursor shows grabbing hand icon
- **Loading**: Spinning indicator when camera initializing

```javascript
class CursorRenderer {
  constructor() {
    this.el = document.createElement('div');
    this.el.id = 'virtual-cursor';
    this.el.classList.add('cursor');
    document.getElementById('cursor-layer').appendChild(this.el);
  }

  update(x, y, state) {
    this.el.style.transform = `translate(${x}px, ${y}px)`;
    this.el.dataset.state = state; // CSS uses [data-state="..."] selectors
  }
}
```

### 17. Desktop: DesktopManager (`src/desktop/DesktopManager.js`)

Manages the desktop surface — the main area where icons sit on a wallpaper background.

**Responsibilities:**
- Initialize desktop by reading root files/folders from FileSystem
- Create Icon instances for each file/folder on desktop
- Handle desktop-level click events (deselect all, context menu)
- Respond to `"fs:changed"` events by refreshing icon layout
- Manage grid-snapping for icon positioning

### 18. Desktop: IconManager (`src/desktop/IconManager.js`)

Manages the collection of icons on the desktop.

**Responsibilities:**
- Icon CRUD (add, remove, update icons)
- Selection state (single select, multi-select with ctrl-equivalent gesture)
- Grid layout — snap icons to a grid with configurable cell size
- Icon drag — reposition icons on desktop
- Inline rename — show text input on icon label when triggered

```javascript
class IconManager {
  constructor() {
    this.icons = new Map();      // iconId → Icon instance
    this.selected = new Set();   // selected icon IDs
    this.gridSize = 90;          // pixels per grid cell
    this.gridPadding = 20;       // padding from edges
  }

  // Snap position to nearest grid cell
  snapToGrid(x, y) {
    return {
      x: Math.round((x - this.gridPadding) / this.gridSize) * this.gridSize + this.gridPadding,
      y: Math.round((y - this.gridPadding) / this.gridSize) * this.gridSize + this.gridPadding,
    };
  }
}
```

### 19. Desktop: Icon (`src/desktop/Icon.js`)

Single icon component — renders a file/folder icon with label.

**DOM structure:**
```html
<div class="desktop-icon" data-icon-id="..." data-path="...">
  <div class="icon-image"><!-- SVG icon --></div>
  <span class="icon-label">filename.txt</span>
</div>
```

**States:** default, selected (highlighted), renaming (label becomes input), dragging (semi-transparent)

### 20. Desktop: Wallpaper (`src/desktop/Wallpaper.js`)

Manages desktop background. Reads wallpaper setting from SettingsManager.

Supports:
- Image URL (stretched, centered, or tiled)
- Solid color fallback
- CSS gradient as alternative

### 21. FileSystem: FileSystem (`src/filesystem/FileSystem.js`)

Virtual file system backed by IndexedDB. Provides a hierarchical file/folder structure.

```javascript
class FileSystem {
  constructor() {
    this.db = null;  // IndexedDB instance
  }

  async init() {
    // Open/create IndexedDB database "magic-desktop-fs"
    // Object store: "files" with keyPath "path"
    // If fresh install, seed with default files:
    //   /Desktop/Welcome.txt
    //   /Desktop/Photos/ (folder)
    //   /Desktop/Photos/sample.jpg
    //   /Documents/ (folder)
    //   /Downloads/ (folder)
  }

  async createFile(path, content = '', meta = {}) { /* ... */ }
  async createFolder(path) { /* ... */ }
  async read(path) { /* returns FileNode */ }
  async write(path, content) { /* ... */ }
  async delete(path) { /* recursive for folders */ }
  async rename(oldPath, newPath) { /* ... */ }
  async move(sourcePath, destPath) { /* ... */ }
  async list(folderPath) { /* returns FileNode[] children */ }
  async exists(path) { /* ... */ }
}
```

### 22. FileSystem: FileNode (`src/filesystem/FileNode.js`)

Data model for a single file or folder.

```javascript
class FileNode {
  constructor({ path, name, type, content, size, createdAt, modifiedAt, icon }) {
    this.path = path;           // "/Desktop/hello.txt"
    this.name = name;           // "hello.txt"
    this.type = type;           // "file" | "folder"
    this.content = content;     // string (text files), Blob (binary), null (folders)
    this.size = size;           // bytes
    this.createdAt = createdAt;
    this.modifiedAt = modifiedAt;
    this.icon = icon;           // SVG icon identifier (auto-resolved from extension)
  }
}
```

### 23. FileSystem: FileTypes (`src/filesystem/FileTypes.js`)

Maps file extensions to icon names and default app types.

```javascript
export const FileTypes = {
  '.txt':  { icon: 'file-text',  app: 'text-editor' },
  '.md':   { icon: 'file-text',  app: 'text-editor' },
  '.jpg':  { icon: 'file-image', app: 'image-viewer' },
  '.jpeg': { icon: 'file-image', app: 'image-viewer' },
  '.png':  { icon: 'file-image', app: 'image-viewer' },
  '.gif':  { icon: 'file-image', app: 'image-viewer' },
  '.json': { icon: 'file-text',  app: 'text-editor' },
  // default
  '*':     { icon: 'file-generic', app: 'text-editor' },
};

export function getFileType(filename) {
  const ext = '.' + filename.split('.').pop().toLowerCase();
  return FileTypes[ext] || FileTypes['*'];
}
```

### 24. Windows: WindowManager (`src/windows/WindowManager.js`)

Manages all open windows — lifecycle, z-ordering, focus, tiling.

```javascript
class WindowManager {
  constructor() {
    this.windows = new Map();   // windowId → Window instance
    this.zCounter = 100;        // increments for each focus
    this.activeWindowId = null;  // currently focused window
  }

  open(appType, filePath, position) {
    const id = generateId();
    const win = new Window({ id, appType, filePath, position });
    this.windows.set(id, win);
    this.focus(id);
    bus.emit('window:opened', { windowId: id, appType });
    return win;
  }

  close(windowId) { /* remove from DOM, Map, emit window:closed */ }
  minimize(windowId) { /* hide window, keep in Map */ }
  maximize(windowId) { /* toggle fullscreen */ }
  focus(windowId) { /* bring to front, update z-index */ }
  move(windowId, x, y) { /* update position */ }
  resize(windowId, w, h) { /* update dimensions */ }
}
```

### 25. Windows: Window (`src/windows/Window.js`)

A single window component — frame, content area, resize handles.

**DOM structure:**
```html
<div class="window" data-window-id="..." style="left: Xpx; top: Ypx; width: Wpx; height: Hpx; z-index: Z;">
  <div class="window-titlebar">
    <span class="window-title">File Explorer - /Desktop</span>
    <div class="window-controls">
      <button class="btn-minimize">─</button>
      <button class="btn-maximize">□</button>
      <button class="btn-close">✕</button>
    </div>
  </div>
  <div class="window-content">
    <!-- App-specific content rendered here -->
  </div>
  <div class="window-resize-handle resize-se"></div>
  <div class="window-resize-handle resize-sw"></div>
  <div class="window-resize-handle resize-ne"></div>
  <div class="window-resize-handle resize-nw"></div>
  <div class="window-resize-handle resize-e"></div>
  <div class="window-resize-handle resize-w"></div>
  <div class="window-resize-handle resize-n"></div>
  <div class="window-resize-handle resize-s"></div>
</div>
```

**Default dimensions:** 600×400px, centered on screen with small random offset to prevent stacking.

### 26. Windows: Titlebar (`src/windows/Titlebar.js`)

Window titlebar with title text and control buttons.

**Behavior:**
- Dragging the titlebar → moves the window (via `"window:move"`)
- Double-clicking titlebar → toggles maximize
- Close button → emits `"window:close"`
- Minimize button → emits `"window:minimize"`
- Maximize button → emits `"window:maximize"`

### 27. Apps: FileExplorer (`src/windows/apps/FileExplorer.js`)

Browse the virtual file system.

**Features:**
- Breadcrumb navigation bar showing current path
- Grid view (icons) and list view (rows) toggle
- Navigate into folders on double-click
- Back button / breadcrumb click to go up
- Shows file name, size, modified date in list view
- Context menu integration (right-click on file/empty space)

```javascript
class FileExplorer {
  constructor(windowElement, initialPath = '/Desktop') {
    this.path = initialPath;
    this.view = 'grid'; // 'grid' | 'list'
    this.container = windowElement.querySelector('.window-content');
  }

  async navigate(path) {
    this.path = path;
    const files = await fileSystem.list(path);
    this.render(files);
  }

  render(files) {
    // Render breadcrumb
    // Render file grid or list
    // Each item is clickable (select) and double-clickable (open)
  }
}
```

### 28. Apps: TextEditor (`src/windows/apps/TextEditor.js`)

Simple plain-text editor.

**Features:**
- Text area for editing content
- Triggers virtual keyboard when area is focused
- Receives key events from `"keyboard:key"`
- Save file via Ctrl-S gesture or menu
- Line numbers (optional)
- Basic cursor positioning (tap to place cursor)

### 29. Apps: ImageViewer (`src/windows/apps/ImageViewer.js`)

Display images stored in the virtual file system.

**Features:**
- Render image centered in window
- Zoom in/out via scroll gesture
- Pan via grab-drag gesture
- Fit-to-window button
- Shows filename and dimensions in status bar

### 30. Apps: Terminal (`src/windows/apps/Terminal.js`)

Simple command-line interface.

**Supported commands:**
```
ls [path]           — list directory contents
cd [path]           — change directory
mkdir [name]        — create folder
touch [name]        — create empty file
rm [path]           — delete file/folder
cat [path]          — print file content
echo [text] > [path] — write text to file
clear               — clear terminal
help                — show available commands
```

Triggers virtual keyboard automatically when terminal window is focused.

### 31. Keyboard: KeyboardManager (`src/keyboard/KeyboardManager.js`)

Orchestrates the virtual keyboard — show/hide, layout switching, key event routing.

**Behavior:**
- Listens for `"keyboard:show"` events (triggered when a text input gains focus)
- Renders keyboard at bottom of screen (z-index above windows)
- Routes cursor hover/click events to individual keys
- Emits `"keyboard:key"` on successful key press
- Supports layout switching: QWERTY → symbols → numpad
- Dismiss on `"keyboard:hide"` or swipe-down gesture

### 32. Keyboard: KeyboardLayout (`src/keyboard/KeyboardLayout.js`)

Defines key positions and characters for each layout.

```javascript
export const LAYOUTS = {
  qwerty: [
    ['q','w','e','r','t','y','u','i','o','p'],
    ['a','s','d','f','g','h','j','k','l'],
    ['⇧','z','x','c','v','b','n','m','⌫'],
    ['123','🌐',' ','↵'],
  ],
  symbols: [
    ['1','2','3','4','5','6','7','8','9','0'],
    ['-','/',':',';','(',')','$','&','@','"'],
    ['#+=','.',',','?','!','\'','⌫'],
    ['abc','🌐',' ','↵'],
  ],
  numpad: [
    ['7','8','9'],
    ['4','5','6'],
    ['1','2','3'],
    ['.','0','⌫'],
  ],
};
```

### 33. Keyboard: KeyRenderer (`src/keyboard/KeyRenderer.js`)

Renders individual keys and handles their visual states.

**DOM structure per key:**
```html
<div class="key" data-key="a" data-width="1">
  <span class="key-label">A</span>
</div>
```

**States:** default, hover (cursor over key → highlight), pressed (pinch on key → shrink + color change), held (for shift, etc.)

**Key press detection:**
- Cursor moves over key → `hover` state (visual feedback)
- Pinch gesture while hovering → register key press
- Emit `"keyboard:key"` with the character
- Cooldown between presses (prevent rapid-fire from shaky pinch)

### 34. Interaction: InteractionManager (`src/interaction/InteractionManager.js`)

Central router — maps cursor events to the correct controller based on what's under the cursor.

```javascript
class InteractionManager {
  constructor() {
    this.clickController = new ClickController();
    this.dragController = new DragController();
    this.scrollController = new ScrollController();
    this.hoverController = new HoverController();
  }

  // Determines what the cursor is over and routes events accordingly
  handleCursorEvent(event) {
    const target = event.target;

    if (!target) return;  // cursor over nothing

    if (target.closest('.window-titlebar'))     → route to DragController (window move)
    if (target.closest('.window-resize-handle'))→ route to DragController (window resize)
    if (target.closest('.desktop-icon'))        → route to ClickController (icon interaction)
    if (target.closest('.window-content'))      → route to ScrollController + ClickController
    if (target.closest('.key'))                 → route to ClickController (keyboard key)
    if (target.closest('.taskbar'))             → route to ClickController (taskbar)
    if (target.closest('.start-menu'))          → route to ClickController (start menu)
  }
}
```

### 35. Interaction: ClickController (`src/interaction/ClickController.js`)

Handles single click, double click, and right click.

**Logic:**
```
on "cursor:click" { button: "left" }:
  if target is desktop-icon:
    if time since lastClick < DOUBLE_CLICK_WINDOW and same icon:
      emit "desktop:open" (open file/folder)
    else:
      emit "desktop:select" (highlight icon)
    lastClick = now()

  if target is .key:
    emit "keyboard:key" with key value

  if target is .taskbar-app:
    emit "taskbar:click" → focus/open window

on "cursor:click" { button: "right" }:
  emit "desktop:contextmenu" at cursor position

on "cursor:doubleclick":
  emit "desktop:open" for the target icon
```

### 36. Interaction: DragController (`src/interaction/DragController.js`)

Handles all drag operations — icons, windows, window resize.

**Drag types:**
1. **Icon drag**: Pick up desktop icon, move it, drop to reposition or into folder
2. **Window move**: Drag titlebar to move window
3. **Window resize**: Drag resize handle to change window dimensions

```
on "cursor:dragstart":
  if target is .desktop-icon:
    dragType = "icon"
    dragTarget = icon element
  if target is .window-titlebar:
    dragType = "window-move"
    dragTarget = parent window
  if target is .window-resize-handle:
    dragType = "window-resize"
    dragTarget = parent window
    resizeDirection = handle direction (n, s, e, w, ne, nw, se, sw)

on "cursor:dragmove":
  switch dragType:
    "icon"         → move icon element with cursor
    "window-move"  → emit "window:move" with new position
    "window-resize"→ emit "window:resize" with new dimensions

on "cursor:dragend":
  switch dragType:
    "icon" → check drop target:
      if folder icon → emit "fs:move" (move file into folder)
      if desktop     → snap icon to grid
    "window-move"  → finalize position
    "window-resize"→ finalize size
```

### 37. Interaction: ScrollController (`src/interaction/ScrollController.js`)

Scrolls content areas (file explorer, text editor, terminal) based on scroll gestures.

**Logic:**
- Listen for `"gesture:scroll"` events
- Find the scrollable element under cursor
- Apply `scrollTop += delta * SCROLL_SPEED_FACTOR`
- Smooth scroll with requestAnimationFrame lerp

### 38. Interaction: HoverController (`src/interaction/HoverController.js`)

Manages hover state — enter/leave detection, tooltip timing.

**Logic:**
```
on "cursor:move":
  newTarget = document.elementFromPoint(x, y)
  if newTarget != lastTarget:
    emit "hover:leave" for lastTarget
    emit "hover:enter" for newTarget
    if newTarget has [data-tooltip]:
      start tooltip timer (show after 800ms hover)
  lastTarget = newTarget
```

### 39. UI: Taskbar (`src/ui/Taskbar.js`)

Bottom bar — start button, pinned apps, open app indicators, clock.

**DOM structure:**
```html
<div class="taskbar">
  <button class="taskbar-start">⊞</button>
  <div class="taskbar-apps">
    <div class="taskbar-app" data-app="file-explorer">
      <img src="app-explorer.svg" />
    </div>
    <!-- ... more pinned/open apps -->
  </div>
  <div class="taskbar-tray">
    <span class="taskbar-clock">12:34 PM</span>
    <button class="taskbar-camera-toggle" title="Toggle camera preview">📷</button>
  </div>
</div>
```

**Behavior:**
- Click start button → toggle StartMenu
- Click app icon → focus window if open, else launch new instance
- Clock updates every minute
- Camera toggle shows/hides the PiP camera preview

### 40. UI: ContextMenu (`src/ui/ContextMenu.js`)

Right-click context menu that appears at cursor position.

**Menu items depend on target:**

On desktop (empty space):
```
New Folder
New Text File
───────────
Paste
───────────
Change Wallpaper
Refresh Desktop
```

On desktop icon:
```
Open
───────────
Rename
Delete
───────────
Properties
```

On window titlebar:
```
Minimize
Maximize
───────────
Close
```

### 41. UI: StartMenu (`src/ui/StartMenu.js`)

App launcher that slides up from taskbar.

**Available apps:**
- File Explorer
- Text Editor
- Image Viewer
- Terminal
- Settings

**DOM structure:**
```html
<div class="start-menu">
  <div class="start-menu-header">Magic Desktop</div>
  <div class="start-menu-apps">
    <div class="start-menu-app" data-app="file-explorer">
      <img src="app-explorer.svg" />
      <span>File Explorer</span>
    </div>
    <!-- ... more apps -->
  </div>
</div>
```

### 42. UI: HUD (`src/ui/HUD.js`)

Overlay showing system status and gesture hints.

**Displays:**
- Hand tracking status (searching / 1 hand / 2 hands)
- Current gesture recognized (point, pinch, grab, etc.)
- Tutorial hints for new users ("Pinch to click", "Make a fist to drag")
- Temporary messages from `"hud:message"` events
- Camera FPS counter (debug mode)

Position: top-right corner, semi-transparent, auto-fade after 3 seconds.

### 43. Persistence: StorageManager (`src/persistence/StorageManager.js`)

Wraps IndexedDB for all persistent storage.

**Databases:**
- `magic-desktop-fs`: Virtual file system (files & folders)
- `magic-desktop-state`: Desktop state (icon positions, open windows, settings)

```javascript
class StorageManager {
  async openDB(name, stores) { /* IndexedDB open with upgrade */ }
  async get(storeName, key) { /* ... */ }
  async put(storeName, key, value) { /* ... */ }
  async delete(storeName, key) { /* ... */ }
  async getAll(storeName) { /* ... */ }
  async clear(storeName) { /* ... */ }
}
```

### 44. Persistence: StateSerializer (`src/persistence/StateSerializer.js`)

Serializes/deserializes the full desktop state for save/restore.

**Saved state:**
```javascript
{
  version: 1,
  desktop: {
    icons: [{ id, path, x, y }],         // icon positions on desktop
    wallpaper: "url or color",
  },
  windows: [
    { appType, filePath, x, y, w, h, minimized, maximized }
  ],
  settings: { /* user preferences */ }
}
```

### 45. Persistence: SettingsManager (`src/persistence/SettingsManager.js`)

User preferences — cursor style, wallpaper, hand tracking sensitivity, etc.

```javascript
const DEFAULTS = {
  wallpaper: '/assets/wallpapers/default.jpg',
  cursorSize: 24,
  cursorColor: '#ffffff',
  showHandSkeleton: false,
  smoothingBeta: 0.007,
  clickCooldown: 200,
  doubleClickWindow: 400,
  theme: 'dark',
};
```

### 46. Utils: DOMUtils (`src/utils/DOMUtils.js`)

Helper functions for common DOM operations.

```javascript
export function createElement(tag, className, parent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (parent) parent.appendChild(el);
  return el;
}

export function removeElement(el) {
  el?.parentNode?.removeChild(el);
}

export function generateId() {
  return 'id_' + Math.random().toString(36).substr(2, 9);
}
```

---

## Parallel Build Strategy

The architecture is designed for parallel agent development with zero file overlap.

### Batch 1: 4 Agents — No Dependencies

All 4 agents work simultaneously. They share **only** the EventBus event contract (defined above). No agent imports from another agent's files.

| Agent | Scope | Files | Key output |
|-------|-------|-------|------------|
| **A** | Foundation + Camera + Tracking | 13 files | Camera feed → smoothed hand landmarks on EventBus |
| **B** | Gesture Recognition | 8 files | Hand landmarks → gesture events on EventBus |
| **C** | Desktop + FileSystem | 10 files + assets | Virtual FS, desktop icons, wallpaper (respond to events) |
| **D** | Windows + UI | 9 files | Window management, taskbar, context menu, HUD (respond to events) |

### Batch 2: 2 Agents — Depends on Batch 1

| Agent | Scope | Files | Dependencies |
|-------|-------|-------|-------------|
| **E** | Cursor + Interaction | 8 files | Imports from gesture events, targets from Batch 1 DOM elements |
| **F** | Virtual Keyboard | 4 files | Imports from cursor events, emits key events |

### Batch 3: 1 Agent — Depends on Batch 2

| Agent | Scope | Files | Dependencies |
|-------|-------|-------|-------------|
| **G** | App.js + Built-in Apps + Persistence | 10 files | Wires everything together, builds apps that consume all systems |

### Key Parallel Build Rule
> **No agent may create, modify, or import a file assigned to another agent within the same batch.** All cross-agent communication goes through the EventBus event contracts defined above.

---

## Test Cases

### T1: Camera Initialization
```
TEST: Camera feed starts and hand tracking initializes
STEPS:
  1. Open app in browser
  2. Grant camera permission
EXPECTED:
  - Camera preview appears (PiP corner or hidden)
  - HUD shows "Hand tracking ready"
  - No console errors
```

### T2: Cursor Tracking
```
TEST: Virtual cursor follows hand pointing gesture
STEPS:
  1. Show hand to camera
  2. Extend index finger (point gesture)
  3. Move hand around
EXPECTED:
  - Virtual cursor appears on screen
  - Cursor follows hand movement smoothly (no jitter)
  - Cursor disappears when hand leaves frame
```

### T3: Single Click (Pinch)
```
TEST: Pinch gesture triggers click on desktop icon
STEPS:
  1. Point at a desktop icon (cursor hovers over it)
  2. Pinch thumb and index finger together quickly
  3. Release pinch
EXPECTED:
  - Icon highlights (selected state)
  - Click animation on cursor
  - Only that icon is selected
```

### T4: Double Click (Open File)
```
TEST: Double-pinch or peace gesture opens a file
STEPS:
  1. Point at a text file icon
  2. Pinch twice rapidly (within 400ms)
EXPECTED:
  - Text Editor window opens
  - File content displayed in editor
  - Window appears in taskbar
```

### T5: Drag Icon
```
TEST: Pinch-hold and move repositions desktop icon
STEPS:
  1. Point at a desktop icon
  2. Pinch and hold for 300ms
  3. Move hand while maintaining pinch
  4. Release pinch
EXPECTED:
  - Icon follows cursor during drag (semi-transparent)
  - Icon snaps to grid on release
  - Icon stays at new position
```

### T6: Drag File Into Folder
```
TEST: Dragging a file icon onto a folder moves it
STEPS:
  1. Drag a file icon onto a folder icon
  2. Release pinch over the folder
EXPECTED:
  - Folder highlights when file hovers over it
  - File disappears from desktop after drop
  - Opening the folder shows the moved file
```

### T7: Window Management
```
TEST: Open, move, resize, minimize, maximize, and close a window
STEPS:
  1. Double-click file to open window
  2. Grab titlebar and drag to move window
  3. Grab resize handle and drag to resize
  4. Click minimize button
  5. Click app in taskbar to restore
  6. Click maximize button
  7. Click close button
EXPECTED:
  - Window moves smoothly when dragging titlebar
  - Window resizes from resize handles
  - Minimize hides window, taskbar icon persists
  - Restore shows window at previous position
  - Maximize fills screen
  - Close removes window and taskbar entry
```

### T8: Right-Click Context Menu
```
TEST: Peace gesture or long-pinch triggers context menu
STEPS:
  1. Point at empty desktop space
  2. Perform right-click gesture
EXPECTED:
  - Context menu appears at cursor position
  - Menu shows: New Folder, New Text File, Paste, Change Wallpaper, Refresh
  - Clicking outside menu dismisses it
```

### T9: Virtual Keyboard
```
TEST: Virtual keyboard appears when text input is focused
STEPS:
  1. Open Text Editor
  2. Click on the text area
EXPECTED:
  - Virtual keyboard slides up from bottom
  - Cursor can hover over keys (highlight effect)
  - Pinching a key types the character
  - Text appears in the editor
```

### T10: Virtual Keyboard Typing
```
TEST: User can type a sentence using virtual keyboard
STEPS:
  1. Open Text Editor, focus text area
  2. Use point + pinch to type "Hello World"
  3. Press Enter key
EXPECTED:
  - Each key press shows visual feedback
  - Characters appear in correct order
  - Shift key capitalizes next character
  - Backspace deletes last character
  - Enter creates new line
```

### T11: File Explorer Navigation
```
TEST: File Explorer browses the virtual file system
STEPS:
  1. Open File Explorer from Start Menu
  2. Navigate into a folder (double-click)
  3. Click breadcrumb to go back
EXPECTED:
  - Explorer shows files and folders at current path
  - Breadcrumb updates on navigation
  - Back navigation works via breadcrumb clicks
```

### T12: Start Menu
```
TEST: Start menu opens and launches apps
STEPS:
  1. Click the start button on taskbar
  2. Click an app in the start menu
EXPECTED:
  - Start menu slides up with app list
  - Clicking app launches it (new window)
  - Start menu closes after selection
```

### T13: Scroll Gesture
```
TEST: Open palm push/pull scrolls content
STEPS:
  1. Open File Explorer with many files
  2. Show open palm to camera
  3. Push palm toward screen (or pull away)
EXPECTED:
  - Content scrolls down when pushing
  - Content scrolls up when pulling
  - Scroll speed proportional to movement speed
```

### T14: Swipe Gesture
```
TEST: Swipe gesture dismisses windows
STEPS:
  1. Open a window
  2. With cursor on window, perform quick horizontal swipe
EXPECTED:
  - Window closes with a slide-out animation
```

### T15: File Operations via Context Menu
```
TEST: Create, rename, and delete files via context menu
STEPS:
  1. Right-click on desktop → New Text File
  2. Right-click on new file → Rename → type new name
  3. Right-click on file → Delete
EXPECTED:
  - New file appears on desktop with default name
  - Rename replaces the label, file path updates
  - Delete removes icon and file from filesystem
```

### T16: State Persistence
```
TEST: Desktop state persists across page reloads
STEPS:
  1. Rearrange some icons on desktop
  2. Open a window
  3. Reload the page
EXPECTED:
  - Icons remain at their rearranged positions
  - Files created in the virtual FS still exist
  - Previously open windows are NOT restored (only FS and icon layout persist)
```

### T17: Multi-Hand Support
```
TEST: Both hands tracked simultaneously
STEPS:
  1. Show both hands to camera
  2. Point with right hand (primary cursor)
  3. Show gestures with left hand
EXPECTED:
  - Right hand controls cursor by default
  - Both hands detected in HUD status
  - No interference between hands
```

---

## Dependencies

```json
{
  "name": "magic-desktop",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@mediapipe/tasks-vision": "^0.10.18",
    "idb": "^8.0.0"
  },
  "devDependencies": {
    "vite": "^6.0.0"
  }
}
```

**Dependency rationale:**
- `@mediapipe/tasks-vision`: Hand landmark detection — same as magic-hands, proven reliable
- `idb`: Lightweight IndexedDB promise wrapper — cleaner API than raw IndexedDB
- `vite`: Fast dev server with HMR — same as magic-hands

**No UI framework** — the DOM is simple enough to manage with vanilla JS. Adding React/Vue would increase bundle size and complexity for no benefit in this use case.

---

## Notes & Decisions Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-04-05 | DOM rendering instead of Three.js | Desktop is fundamentally 2D — DOM gives us native text rendering, accessibility, CSS transitions, and `elementFromPoint` hit testing for free |
| 2026-04-05 | IndexedDB instead of localStorage | Virtual file system needs to store binary data (images) and can exceed localStorage's 5-10MB limit |
| 2026-04-05 | `idb` wrapper for IndexedDB | Raw IndexedDB API is callback-based and verbose — `idb` provides clean Promise-based API with no overhead |
| 2026-04-05 | Peace sign for double-click | More natural than rapid double-pinch — double-pinch is hard to execute without jitter |
| 2026-04-05 | Camera hidden by default (PiP toggle) | Unlike magic-hands where the camera IS the background, here the desktop wallpaper is the background — camera is just input |
| 2026-04-05 | 6 gesture detectors (not 8 like magic-hands) | Desktop interaction needs point, pinch, grab, scroll, swipe, peace — no need for rotate or scale detectors (windows resize via handles) |
| 2026-04-05 | Grid-snapped icons | Prevents messy desktop — icons auto-align to grid cells like real OS desktops |
| 2026-04-05 | Virtual keyboard at z-index above windows | Keyboard must overlay everything when active — user needs to see both input target and keys |
| 2026-04-05 | Event Bus architecture (same as magic-hands) | Proven pattern — enables parallel agent development with zero coupling |
| 2026-04-05 | Right hand = primary cursor by default | Most users are right-handed — left hand can be used for secondary gestures later |
