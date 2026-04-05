import bus from '../../core/EventBus.js';
import fileSystem from '../../filesystem/FileSystem.js';

export class TextEditor {
  constructor(container, filePath) {
    this.container = container;
    this.filePath = filePath;
    this.content = '';
    this.unsaved = false;
  }

  async init() {
    this.container.classList.add('text-editor');

    // Load file content
    if (this.filePath) {
      const node = await fileSystem.read(this.filePath);
      if (node) this.content = node.content || '';
    }

    this.render();

    // Listen for keyboard input from virtual keyboard
    this.unsubKey = bus.on('keyboard:key', ({ key, type }) => this.onKey(key, type));
  }

  render() {
    this.container.innerHTML = `
      <div class="editor-toolbar">
        <button class="editor-save" title="Save">\uD83D\uDCBE Save</button>
        <span class="editor-filename">${this.filePath ? this.filePath.split('/').pop() : 'Untitled'}</span>
        <span class="editor-status"></span>
      </div>
      <div class="editor-body">
        <div class="editor-line-numbers"></div>
        <textarea class="editor-textarea" spellcheck="false">${this.escapeHTML(this.content)}</textarea>
      </div>
    `;

    this.textarea = this.container.querySelector('.editor-textarea');
    this.lineNumbers = this.container.querySelector('.editor-line-numbers');
    this.statusEl = this.container.querySelector('.editor-status');

    // Save button
    this.container.querySelector('.editor-save').addEventListener('click', () => this.save());

    // Focus textarea to show keyboard
    this.textarea.addEventListener('focus', () => {
      bus.emit('keyboard:show', { target: this.textarea, type: 'full' });
    });

    // Track changes
    this.textarea.addEventListener('input', () => {
      this.unsaved = true;
      this.updateLineNumbers();
      this.updateStatus();
    });

    this.updateLineNumbers();
  }

  onKey(key, type) {
    // Only handle if this editor's textarea is the active focus target
    if (document.activeElement !== this.textarea) return;

    if (type === 'special') {
      if (key === 'Backspace') {
        const start = this.textarea.selectionStart;
        if (start > 0) {
          const val = this.textarea.value;
          this.textarea.value = val.substring(0, start - 1) + val.substring(this.textarea.selectionEnd);
          this.textarea.selectionStart = this.textarea.selectionEnd = start - 1;
        }
      } else if (key === 'Enter') {
        const start = this.textarea.selectionStart;
        const val = this.textarea.value;
        this.textarea.value = val.substring(0, start) + '\n' + val.substring(this.textarea.selectionEnd);
        this.textarea.selectionStart = this.textarea.selectionEnd = start + 1;
      }
    } else {
      const start = this.textarea.selectionStart;
      const val = this.textarea.value;
      this.textarea.value = val.substring(0, start) + key + val.substring(this.textarea.selectionEnd);
      this.textarea.selectionStart = this.textarea.selectionEnd = start + key.length;
    }

    this.unsaved = true;
    this.updateLineNumbers();
    this.updateStatus();
  }

  async save() {
    if (!this.filePath) return;
    await fileSystem.write(this.filePath, this.textarea.value);
    this.unsaved = false;
    this.updateStatus();
    bus.emit('hud:message', { text: 'File saved', type: 'info', duration: 2000 });
  }

  updateLineNumbers() {
    const lines = (this.textarea.value || '').split('\n').length;
    this.lineNumbers.innerHTML = Array.from({ length: lines }, (_, i) => `<div>${i + 1}</div>`).join('');
  }

  updateStatus() {
    this.statusEl.textContent = this.unsaved ? '\u25CF Modified' : '';
  }

  escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  destroy() {
    if (this.unsubKey) this.unsubKey();
  }
}
