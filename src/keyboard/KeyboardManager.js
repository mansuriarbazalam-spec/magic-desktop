import bus from '../core/EventBus.js';
import { LAYOUTS, isSpecialKey } from './KeyboardLayout.js';
import { KeyRenderer } from './KeyRenderer.js';

export class KeyboardManager {
  constructor() {
    this.container = document.getElementById('keyboard-layer');
    this.keyboardEl = null;
    this.renderer = null;
    this.visible = false;
    this.currentLayout = 'qwerty';
    this.shiftActive = false;
    this.targetElement = null;    // the input/textarea we're typing into
    this.lastKeyTime = 0;
    this.keyCooldown = 180;       // ms between key presses
    this.hoveredKey = null;
  }

  init() {
    this.createKeyboard();
    this.renderer = new KeyRenderer(this.keyboardEl.querySelector('.keyboard-keys'));

    bus.on('keyboard:show', (data) => this.show(data));
    bus.on('keyboard:hide', () => this.hide());

    // Listen for cursor movement to highlight keys
    bus.on('cursor:move', ({ x, y }) => this.onCursorMove(x, y));
    bus.on('cursor:click', ({ x, y, target }) => this.onCursorClick(x, y, target));
  }

  createKeyboard() {
    this.keyboardEl = document.createElement('div');
    this.keyboardEl.className = 'virtual-keyboard';
    this.keyboardEl.innerHTML = `
      <div class="keyboard-dismiss">
        <div class="keyboard-dismiss-handle"></div>
      </div>
      <div class="keyboard-keys"></div>
    `;
    this.container.appendChild(this.keyboardEl);

    // Dismiss handle
    this.keyboardEl.querySelector('.keyboard-dismiss').addEventListener('click', () => this.hide());
  }

  show({ target, type = 'full' }) {
    this.targetElement = target || null;
    this.currentLayout = type === 'numpad' ? 'numpad' : 'qwerty';
    this.shiftActive = false;
    this.renderer.renderLayout(LAYOUTS[this.currentLayout]);
    this.container.classList.add('visible');
    this.visible = true;
  }

  hide() {
    this.container.classList.remove('visible');
    this.visible = false;
    this.targetElement = null;
  }

  toggle() {
    if (this.visible) this.hide();
    else this.show({});
  }

  onCursorMove(x, y) {
    if (!this.visible) return;

    const keyEl = this.renderer.getKeyAtPoint(x, y);

    if (keyEl !== this.hoveredKey) {
      // Leave previous key
      if (this.hoveredKey) {
        this.renderer.setKeyState(this.hoveredKey, 'default');
      }
      // Enter new key
      if (keyEl) {
        this.renderer.setKeyState(keyEl, 'hover');
      }
      this.hoveredKey = keyEl;
    }
  }

  onCursorClick(x, y, target) {
    if (!this.visible) return;

    const keyEl = target?.closest('.key');
    if (!keyEl) return;

    const now = Date.now();
    if (now - this.lastKeyTime < this.keyCooldown) return;
    this.lastKeyTime = now;

    const key = this.renderer.getKeyValue(keyEl);
    if (!key) return;

    this.renderer.setKeyState(keyEl, 'pressed');
    this.processKey(key);
  }

  processKey(key) {
    if (isSpecialKey(key)) {
      this.handleSpecialKey(key);
    } else {
      const char = this.shiftActive ? key.toUpperCase() : key;

      // Send character to the real OS via IPC
      window.electronAPI?.keyboardType(char);
      bus.emit('keyboard:key', { key: char, type: 'char' });

      // Auto-disable shift after one character
      if (this.shiftActive) {
        this.shiftActive = false;
        this.renderer.renderLayout(LAYOUTS.qwerty);
      }
    }
  }

  handleSpecialKey(key) {
    switch (key) {
      case '⇧':
        this.shiftActive = !this.shiftActive;
        this.renderer.renderLayout(LAYOUTS[this.shiftActive ? 'shift' : 'qwerty']);
        break;
      case '⌫':
        window.electronAPI?.keyboardPress('Backspace');
        bus.emit('keyboard:key', { key: 'Backspace', type: 'special' });
        break;
      case '↵':
        window.electronAPI?.keyboardPress('Enter');
        bus.emit('keyboard:key', { key: 'Enter', type: 'special' });
        bus.emit('keyboard:submit', { value: '' });
        break;
      case '123':
        this.currentLayout = 'symbols';
        this.renderer.renderLayout(LAYOUTS.symbols);
        break;
      case '#+=':
        this.currentLayout = 'symbols2';
        this.renderer.renderLayout(LAYOUTS.symbols2);
        break;
      case 'abc':
        this.currentLayout = 'qwerty';
        this.shiftActive = false;
        this.renderer.renderLayout(LAYOUTS.qwerty);
        break;
      case '🌐':
        // Cycle through layouts
        const cycle = ['qwerty', 'symbols', 'numpad'];
        const idx = cycle.indexOf(this.currentLayout);
        this.currentLayout = cycle[(idx + 1) % cycle.length];
        this.renderer.renderLayout(LAYOUTS[this.currentLayout]);
        break;
    }
  }
}
