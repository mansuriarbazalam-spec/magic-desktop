const koffi = require('koffi');
const user32 = koffi.load('user32.dll');

// Bind Windows API functions
const SetCursorPos = user32.func('bool __stdcall SetCursorPos(int x, int y)');
const mouse_event = user32.func('void __stdcall mouse_event(uint32_t dwFlags, uint32_t dx, uint32_t dy, int32_t dwData, uintptr_t dwExtraInfo)');
const keybd_event = user32.func('void __stdcall keybd_event(uint8_t bVk, uint8_t bScan, uint32_t dwFlags, uintptr_t dwExtraInfo)');

// Mouse event flags
const MOUSEEVENTF_LEFTDOWN   = 0x0002;
const MOUSEEVENTF_LEFTUP     = 0x0004;
const MOUSEEVENTF_RIGHTDOWN  = 0x0008;
const MOUSEEVENTF_RIGHTUP    = 0x0010;
const MOUSEEVENTF_MIDDLEDOWN = 0x0020;
const MOUSEEVENTF_MIDDLEUP   = 0x0040;
const MOUSEEVENTF_WHEEL      = 0x0800;
const WHEEL_DELTA = 120;

// Keyboard event flags
const KEYEVENTF_KEYUP = 0x0002;

class SystemControl {
  mouseMove(x, y) {
    SetCursorPos(Math.round(x), Math.round(y));
  }

  mouseClick(button = 'left') {
    const [down, up] = this._getMouseButtons(button);
    mouse_event(down, 0, 0, 0, 0);
    mouse_event(up, 0, 0, 0, 0);
  }

  mouseDoubleClick() {
    this.mouseClick('left');
    this.mouseClick('left');
  }

  mouseDown(button = 'left') {
    const [down] = this._getMouseButtons(button);
    mouse_event(down, 0, 0, 0, 0);
  }

  mouseUp(button = 'left') {
    const [, up] = this._getMouseButtons(button);
    mouse_event(up, 0, 0, 0, 0);
  }

  mouseScroll(direction, amount = 3) {
    const delta = direction === 'up' ? WHEEL_DELTA * amount : -WHEEL_DELTA * amount;
    mouse_event(MOUSEEVENTF_WHEEL, 0, 0, delta, 0);
  }

  keyboardType(text) {
    for (const char of text) {
      const vk = this._charToVK(char);
      if (vk !== null) {
        const needsShift = char !== char.toLowerCase() || '~!@#$%^&*()_+{}|:"<>?'.includes(char);
        if (needsShift) keybd_event(0x10, 0, 0, 0); // VK_SHIFT down
        keybd_event(vk, 0, 0, 0);
        keybd_event(vk, 0, KEYEVENTF_KEYUP, 0);
        if (needsShift) keybd_event(0x10, 0, KEYEVENTF_KEYUP, 0); // VK_SHIFT up
      }
    }
  }

  keyboardPress(key) {
    const vk = this._mapSpecialKey(key);
    if (vk !== null) {
      keybd_event(vk, 0, 0, 0);
      keybd_event(vk, 0, KEYEVENTF_KEYUP, 0);
    }
  }

  keyboardHotkey(keys) {
    const vks = keys.map(k => this._mapSpecialKey(k)).filter(v => v !== null);
    for (const vk of vks) keybd_event(vk, 0, 0, 0);
    for (const vk of vks.reverse()) keybd_event(vk, 0, KEYEVENTF_KEYUP, 0);
  }

  _getMouseButtons(button) {
    switch (button) {
      case 'right':  return [MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP];
      case 'middle': return [MOUSEEVENTF_MIDDLEDOWN, MOUSEEVENTF_MIDDLEUP];
      default:       return [MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP];
    }
  }

  _charToVK(char) {
    const upper = char.toUpperCase();
    if (upper >= 'A' && upper <= 'Z') return upper.charCodeAt(0); // 0x41-0x5A
    if (char >= '0' && char <= '9') return char.charCodeAt(0);     // 0x30-0x39
    // Map common punctuation to their VK codes
    const punctMap = {
      ' ': 0x20, '\t': 0x09, '\n': 0x0D,
      ';': 0xBA, '=': 0xBB, ',': 0xBC, '-': 0xBD, '.': 0xBE, '/': 0xBF,
      '`': 0xC0, '[': 0xDB, '\\': 0xDC, ']': 0xDD, "'": 0xDE,
      ':': 0xBA, '+': 0xBB, '<': 0xBC, '_': 0xBD, '>': 0xBE, '?': 0xBF,
      '~': 0xC0, '{': 0xDB, '|': 0xDC, '}': 0xDD, '"': 0xDE,
      '!': 0x31, '@': 0x32, '#': 0x33, '$': 0x34, '%': 0x35,
      '^': 0x36, '&': 0x37, '*': 0x38, '(': 0x39, ')': 0x30,
    };
    return punctMap[char] ?? null;
  }

  _mapSpecialKey(key) {
    const map = {
      'Enter': 0x0D, 'Backspace': 0x08, 'Tab': 0x09, 'Escape': 0x1B,
      'Space': 0x20, 'Delete': 0x2E,
      'ArrowUp': 0x26, 'ArrowDown': 0x28, 'ArrowLeft': 0x25, 'ArrowRight': 0x27,
      'control': 0x11, 'shift': 0x10, 'alt': 0x12, 'meta': 0x5B,
      'Home': 0x24, 'End': 0x23, 'PageUp': 0x21, 'PageDown': 0x22,
      'CapsLock': 0x14, 'F1': 0x70, 'F2': 0x71, 'F3': 0x72, 'F4': 0x73,
      'F5': 0x74, 'F6': 0x75, 'F7': 0x76, 'F8': 0x77,
    };
    // Also handle single letters/digits as key presses
    if (key.length === 1) return this._charToVK(key);
    return map[key] ?? null;
  }
}

module.exports = { SystemControl };
