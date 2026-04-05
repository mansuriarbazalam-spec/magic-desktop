import bus from './EventBus.js';
import CoordinateMapper from './CoordinateMapper.js';
import cameraManager from '../camera/CameraManager.js';
import handTracker from '../tracking/HandTracker.js';
import '../tracking/HandVisualizer.js';
import { GestureEngine } from '../gestures/GestureEngine.js';
import { CursorManager } from '../cursor/CursorManager.js';
import { KeyboardManager } from '../keyboard/KeyboardManager.js';
import { OverlayManager } from '../overlay/OverlayManager.js';
import { HUD } from '../ui/HUD.js';

export class App {
  async init() {
    // 1. Get screen size for coordinate mapping
    await CoordinateMapper.init();

    // 2. HUD
    const hud = new HUD();
    hud.init();

    // 3. Gesture engine
    const gestureEngine = new GestureEngine();
    gestureEngine.init();

    // 4. Cursor manager (sends IPC to move real cursor)
    const cursorManager = new CursorManager();
    cursorManager.init();

    // 5. Keyboard
    const keyboard = new KeyboardManager();
    keyboard.init();

    // 6. Overlay manager
    const overlay = new OverlayManager();
    overlay.init();

    // 7. Start hand tracking + camera
    await handTracker.init();
    await cameraManager.start();

    bus.emit('hud:message', { text: 'Magic Desktop ready! Show your hand.', type: 'info', duration: 5000 });
  }
}
