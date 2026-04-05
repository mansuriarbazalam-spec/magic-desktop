import bus from '../core/EventBus.js';
import { ClickController } from './ClickController.js';
import { DragController } from './DragController.js';
import { ScrollController } from './ScrollController.js';
import { HoverController } from './HoverController.js';

export class InteractionManager {
  constructor() {
    this.click = new ClickController();
    this.drag = new DragController();
    this.scroll = new ScrollController();
    this.hover = new HoverController();
  }

  init() {
    bus.on('cursor:click', (e) => this.click.handleClick(e));
    bus.on('cursor:doubleclick', (e) => this.click.handleDoubleClick(e));
    bus.on('cursor:dragstart', (e) => this.drag.handleDragStart(e));
    bus.on('cursor:dragmove', (e) => this.drag.handleDragMove(e));
    bus.on('cursor:dragend', (e) => this.drag.handleDragEnd(e));
    bus.on('cursor:move', (e) => this.hover.handleMove(e));
    bus.on('gesture:scroll', (e) => this.scroll.handleScroll(e));

    // Right-click via long pinch or specific gesture
    bus.on('gesture:swipe', (e) => this.handleSwipe(e));
  }

  handleSwipe(e) {
    // Swipe can dismiss windows or navigate
    bus.emit('hud:message', { text: `Swipe ${e.direction}`, type: 'info', duration: 1000 });
  }
}
