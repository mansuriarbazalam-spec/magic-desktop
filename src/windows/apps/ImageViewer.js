import bus from '../../core/EventBus.js';
import fileSystem from '../../filesystem/FileSystem.js';

export class ImageViewer {
  constructor(container, filePath) {
    this.container = container;
    this.filePath = filePath;
    this.zoom = 1;
  }

  async init() {
    this.container.classList.add('image-viewer');

    let imageContent = null;
    if (this.filePath) {
      const node = await fileSystem.read(this.filePath);
      if (node) imageContent = node.content;
    }

    this.render(imageContent);
  }

  render(content) {
    this.container.innerHTML = `
      <div class="viewer-toolbar">
        <button class="viewer-zoom-in" title="Zoom in">+</button>
        <span class="viewer-zoom-level">100%</span>
        <button class="viewer-zoom-out" title="Zoom out">-</button>
        <button class="viewer-fit" title="Fit to window">\u229E</button>
      </div>
      <div class="viewer-canvas">
        ${content
          ? `<img class="viewer-image" src="${content}" alt="${this.filePath}" />`
          : `<div class="viewer-placeholder">
              <div class="viewer-placeholder-icon">\uD83D\uDDBC</div>
              <div>No image to display</div>
              <div class="viewer-info">${this.filePath || 'No file loaded'}</div>
            </div>`
        }
      </div>
      <div class="viewer-status">${this.filePath ? this.filePath.split('/').pop() : 'Image Viewer'}</div>
    `;

    this.container.querySelector('.viewer-zoom-in')?.addEventListener('click', () => this.setZoom(this.zoom * 1.25));
    this.container.querySelector('.viewer-zoom-out')?.addEventListener('click', () => this.setZoom(this.zoom / 1.25));
    this.container.querySelector('.viewer-fit')?.addEventListener('click', () => this.setZoom(1));
  }

  setZoom(level) {
    this.zoom = Math.max(0.1, Math.min(5, level));
    const img = this.container.querySelector('.viewer-image');
    if (img) img.style.transform = `scale(${this.zoom})`;
    const zoomEl = this.container.querySelector('.viewer-zoom-level');
    if (zoomEl) zoomEl.textContent = `${Math.round(this.zoom * 100)}%`;
  }

  destroy() {}
}
