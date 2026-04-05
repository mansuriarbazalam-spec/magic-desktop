import bus from '../core/EventBus.js';
import { GestureConfig } from '../gestures/GestureConfig.js';

export class ScrollController {
  constructor() {
    this.scrollTarget = null;
  }

  handleScroll({ direction, delta, velocity }) {
    // Find scrollable element under cursor using latest cursor:move data
    // For now, find the nearest scrollable element
    const scrollable = this.findScrollableElement();
    if (!scrollable) return;

    const amount = delta * GestureConfig.SCROLL_SPEED_FACTOR * 100;
    scrollable.scrollBy({
      top: direction === 'down' ? amount : -amount,
      behavior: 'smooth',
    });
  }

  findScrollableElement() {
    // Check active window content area first
    const activeWindow = document.querySelector('.window.focused .window-content');
    if (activeWindow && activeWindow.scrollHeight > activeWindow.clientHeight) {
      return activeWindow;
    }
    return null;
  }
}
