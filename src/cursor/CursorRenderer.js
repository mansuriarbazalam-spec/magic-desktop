export class CursorRenderer {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'cursor';
    this.el.dataset.state = 'idle';
    document.getElementById('cursor-layer').appendChild(this.el);
  }

  update(x, y, state) {
    // Offset so cursor center is at the point
    this.el.style.transform = `translate(${x - 12}px, ${y - 12}px)`;
    this.el.dataset.state = state;
  }

  show() { this.el.style.display = ''; }
  hide() { this.el.style.display = 'none'; }
}
