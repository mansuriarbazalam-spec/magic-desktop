import bus from '../core/EventBus.js';

export class OverlayManager {
  constructor() {
    this.keyboardVisible = false;
  }

  init() {
    bus.on('keyboard:show', () => {
      this.keyboardVisible = true;
      window.electronAPI?.setClickThrough(false);
    });

    bus.on('keyboard:hide', () => {
      this.keyboardVisible = false;
      window.electronAPI?.setClickThrough(true);
    });
  }
}
