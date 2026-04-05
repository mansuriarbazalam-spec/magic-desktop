# Magic Desktop

A gesture-driven virtual desktop where your webcam tracks hand movements and translates them into mouse-like interactions. No physical mouse or keyboard needed — your hand is the input device.

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:5174/** in Chrome (recommended for MediaPipe support). Grant camera permission when prompted.

## How to Use

### Hand Gestures

| Gesture | Action | How To |
|---------|--------|--------|
| **Point** | Move cursor | Extend index finger, curl all others |
| **Pinch** | Click | Touch thumb tip to index tip quickly |
| **Double Pinch** | Double-click (open file) | Pinch twice rapidly within 400ms |
| **Peace Sign** | Double-click (alternate) | Extend index + middle fingers, curl the rest |
| **Pinch + Hold + Move** | Drag | Pinch and hold for 300ms, then move hand |
| **Fist** | Grab & drag | Close all fingers into a fist, then move |
| **Open Palm Push/Pull** | Scroll | Show open palm, push toward or pull away from camera |
| **Fast Swipe** | Dismiss / navigate | Move open hand quickly left, right, up, or down |

### Desktop Interactions

- **Select an icon** — Point at it and pinch (click)
- **Open a file/folder** — Double-pinch or peace sign on an icon
- **Move an icon** — Pinch-hold on an icon and drag to a new position
- **Drop file into folder** — Drag a file icon onto a folder icon
- **Right-click menu** — Context menu appears on desktop right-click areas
- **Start Menu** — Click the start button (bottom-left) to launch apps
- **Window management** — Drag titlebar to move, drag edges to resize, use minimize/maximize/close buttons

### Virtual Keyboard

When you click on a text input (like the Text Editor or Terminal), the virtual keyboard appears at the bottom of the screen:

- **Hover** over keys to highlight them
- **Pinch** on a key to type it
- **Shift** (arrow key) capitalizes the next character
- **123** switches to numbers/symbols
- **Globe** cycles through layouts (QWERTY, symbols, numpad)
- **Drag down** on the handle bar to dismiss

### Built-in Apps

| App | Description |
|-----|-------------|
| **File Explorer** | Browse the virtual file system, grid/list views, breadcrumb navigation |
| **Text Editor** | Edit text files with line numbers, virtual keyboard input, save support |
| **Image Viewer** | Display images with zoom in/out |
| **Terminal** | Command-line interface (`ls`, `cd`, `mkdir`, `touch`, `rm`, `cat`, `echo`, `pwd`, `clear`) |

### Tips

- Use your **right hand** as the primary cursor (default)
- Keep your hand **well-lit** and **within camera frame**
- The **HUD** (top-right) shows hand tracking status and recognized gestures
- Files are stored in a **virtual file system** (IndexedDB) that persists across page reloads
- Desktop icon positions auto-save every 30 seconds

## Tech Stack

- **Vite** — Build tool
- **MediaPipe Hands** — Browser-native hand tracking (21 landmarks per hand)
- **IndexedDB** (via `idb`) — Persistent virtual file system
- **Vanilla JS + DOM** — No UI framework needed
- **One Euro Filter** — Real-time signal smoothing for hand tracking

## Project Structure

```
src/
├── core/          # EventBus, CoordinateMapper, App orchestrator
├── camera/        # Webcam access
├── tracking/      # MediaPipe hand detection + smoothing
├── gestures/      # 6 gesture detectors (point, pinch, grab, scroll, swipe, peace)
├── cursor/        # Virtual cursor state machine + renderer
├── desktop/       # Desktop icons, wallpaper, grid layout
├── filesystem/    # IndexedDB-backed virtual file system
├── windows/       # Window manager + built-in apps
├── keyboard/      # Virtual QWERTY/symbols/numpad keyboard
├── interaction/   # Click, drag, scroll, hover controllers
├── ui/            # Taskbar, context menu, start menu, HUD
└── persistence/   # Settings, state serialization
```

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full technical specification including event contracts, module specs, and build strategy.

## License

MIT
