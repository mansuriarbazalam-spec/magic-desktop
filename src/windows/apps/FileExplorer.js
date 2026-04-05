import bus from '../../core/EventBus.js';
import fileSystem from '../../filesystem/FileSystem.js';
import { getFileType, getIconSVG } from '../../filesystem/FileTypes.js';
import { formatFileSize, formatDate } from '../../utils/DOMUtils.js';

export class FileExplorer {
  constructor(container, initialPath) {
    this.container = container;
    this.path = initialPath || '/Desktop';
    this.view = 'grid'; // 'grid' | 'list'
  }

  async init() {
    this.container.classList.add('file-explorer');
    this.render();
    await this.navigate(this.path);

    // Listen for FS changes
    this.unsubscribe = bus.on('fs:changed', ({ path }) => {
      if (path.startsWith(this.path)) this.navigate(this.path);
    });
  }

  render() {
    this.container.innerHTML = `
      <div class="explorer-toolbar">
        <button class="explorer-back" title="Back">\u2190</button>
        <div class="explorer-breadcrumb"></div>
        <button class="explorer-view-toggle" title="Toggle view">\u2637</button>
      </div>
      <div class="explorer-content"></div>
    `;

    this.container.querySelector('.explorer-back').addEventListener('click', () => {
      const parent = this.path.split('/').slice(0, -1).join('/') || '/';
      this.navigate(parent);
    });

    this.container.querySelector('.explorer-view-toggle').addEventListener('click', () => {
      this.view = this.view === 'grid' ? 'list' : 'grid';
      this.navigate(this.path);
    });
  }

  async navigate(path) {
    this.path = path;
    const files = await fileSystem.list(path);
    this.renderBreadcrumb();
    this.renderFiles(files || []);
  }

  renderBreadcrumb() {
    const bc = this.container.querySelector('.explorer-breadcrumb');
    const parts = this.path.split('/').filter(Boolean);
    bc.innerHTML = `<span class="breadcrumb-item" data-path="/">/</span>`;
    let accumulated = '';
    for (const part of parts) {
      accumulated += '/' + part;
      bc.innerHTML += ` <span class="breadcrumb-sep">\u203A</span> <span class="breadcrumb-item" data-path="${accumulated}">${part}</span>`;
    }
    bc.querySelectorAll('.breadcrumb-item').forEach(el => {
      el.addEventListener('click', () => this.navigate(el.dataset.path));
    });
  }

  renderFiles(files) {
    const content = this.container.querySelector('.explorer-content');
    content.className = `explorer-content explorer-${this.view}`;

    if (files.length === 0) {
      content.innerHTML = '<div class="explorer-empty">This folder is empty</div>';
      return;
    }

    // Sort: folders first, then alphabetical
    files.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    if (this.view === 'grid') {
      content.innerHTML = files.map(f => {
        const icon = f.type === 'folder' ? 'folder' : getFileType(f.name).icon;
        return `<div class="explorer-item" data-path="${f.path}" data-type="${f.type}">
          <div class="explorer-item-icon">${getIconSVG(icon)}</div>
          <span class="explorer-item-name">${f.name}</span>
        </div>`;
      }).join('');
    } else {
      content.innerHTML = `
        <div class="explorer-list-header">
          <span>Name</span><span>Size</span><span>Modified</span>
        </div>
        ${files.map(f => {
          const icon = f.type === 'folder' ? 'folder' : getFileType(f.name).icon;
          return `<div class="explorer-item explorer-list-row" data-path="${f.path}" data-type="${f.type}">
            <span class="explorer-item-icon-small">${getIconSVG(icon)}</span>
            <span class="explorer-item-name">${f.name}</span>
            <span class="explorer-item-size">${f.type === 'folder' ? '\u2014' : formatFileSize(f.size)}</span>
            <span class="explorer-item-date">${formatDate(f.modifiedAt)}</span>
          </div>`;
        }).join('')}`;
    }

    // Wire click events
    content.querySelectorAll('.explorer-item').forEach(el => {
      el.addEventListener('dblclick', () => {
        if (el.dataset.type === 'folder') {
          this.navigate(el.dataset.path);
        } else {
          const fileType = getFileType(el.dataset.path.split('/').pop());
          bus.emit('window:open', { appType: fileType.app, filePath: el.dataset.path });
        }
      });
    });
  }

  destroy() {
    if (this.unsubscribe) this.unsubscribe();
  }
}
