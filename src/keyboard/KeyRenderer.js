import { KEY_WIDTHS, isSpecialKey } from './KeyboardLayout.js';

export class KeyRenderer {
  constructor(container) {
    this.container = container;
    this.keys = new Map(); // key element → key value
  }

  renderLayout(layout) {
    this.container.innerHTML = '';
    this.keys.clear();

    for (const row of layout) {
      const rowEl = document.createElement('div');
      rowEl.className = 'keyboard-row';

      for (const key of row) {
        const keyEl = document.createElement('div');
        keyEl.className = 'key';
        keyEl.dataset.key = key;

        const width = KEY_WIDTHS[key];
        if (width) keyEl.dataset.width = String(width);
        if (key === ' ') keyEl.dataset.key = ' '; // spacebar

        const label = document.createElement('span');
        label.className = 'key-label';
        label.textContent = key === ' ' ? 'space' : key;
        keyEl.appendChild(label);

        rowEl.appendChild(keyEl);
        this.keys.set(keyEl, key);
      }

      this.container.appendChild(rowEl);
    }
  }

  setKeyState(keyEl, state) {
    // state: 'default', 'hover', 'pressed', 'held'
    keyEl.dataset.state = state;

    if (state === 'pressed') {
      // Add ripple effect
      const ripple = document.createElement('div');
      ripple.className = 'key-ripple';
      keyEl.appendChild(ripple);
      setTimeout(() => ripple.remove(), 300);

      // Reset to default after animation
      setTimeout(() => {
        if (keyEl.dataset.state === 'pressed') {
          keyEl.dataset.state = 'default';
        }
      }, 150);
    }
  }

  getKeyAtPoint(x, y) {
    // Hide cursor temporarily to avoid self-hit
    for (const [keyEl] of this.keys) {
      const rect = keyEl.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return keyEl;
      }
    }
    return null;
  }

  getKeyValue(keyEl) {
    return this.keys.get(keyEl) || null;
  }
}
