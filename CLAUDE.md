# Magic Desktop

Gesture-driven virtual desktop using webcam hand tracking as mouse replacement.

## Build & Dev
- `npm run dev` — Start dev server (Vite, port 5174)
- `npm run build` — Production build to dist/
- `npm run preview` — Preview production build

## Architecture
- Full architecture doc: `ARCHITECTURE.md`
- Event Bus pattern — all modules communicate via `src/core/EventBus.js`
- DOM-based rendering (no Three.js/WebGL)
- IndexedDB-backed virtual file system (`idb` package)

## Key Patterns
- All event names defined in ARCHITECTURE.md Event Contracts section
- Each module imports EventBus and communicates via events only
- Gesture detectors must have `detect(landmarks, handedness)` and `reset(handedness)` methods
- Per-hand state tracking (Map keyed by handedness)
- CSS z-index layers: camera(1) → desktop(2) → windows(3) → keyboard(4) → UI(5) → cursor(6) → debug(7) → HUD(8)

## Tech Stack
- Vite 6.x, vanilla JS (ES modules), MediaPipe Hands, idb (IndexedDB wrapper)
- No UI framework — DOM managed directly
