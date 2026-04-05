import bus from '../../core/EventBus.js';
import fileSystem from '../../filesystem/FileSystem.js';

export class Terminal {
  constructor(container) {
    this.container = container;
    this.cwd = '/Desktop';
    this.history = [];
    this.inputBuffer = '';
  }

  async init() {
    this.container.classList.add('terminal-app');
    this.render();

    // Show keyboard when terminal is focused
    this.container.addEventListener('click', () => {
      bus.emit('keyboard:show', { target: this.inputEl, type: 'full' });
      this.inputEl.focus();
    });

    // Handle virtual keyboard input
    this.unsubKey = bus.on('keyboard:key', ({ key, type }) => this.onKey(key, type));

    this.print('Magic Desktop Terminal v1.0');
    this.print('Type "help" for available commands.\n');
    this.showPrompt();
  }

  render() {
    this.container.innerHTML = `
      <div class="terminal-output"></div>
      <div class="terminal-input-line">
        <span class="terminal-prompt"></span>
        <input class="terminal-input" type="text" spellcheck="false" autocomplete="off" />
      </div>
    `;
    this.outputEl = this.container.querySelector('.terminal-output');
    this.inputEl = this.container.querySelector('.terminal-input');
    this.promptEl = this.container.querySelector('.terminal-prompt');

    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.execute(this.inputEl.value);
        this.inputEl.value = '';
      }
    });
  }

  onKey(key, type) {
    if (document.activeElement !== this.inputEl) return;
    if (type === 'special') {
      if (key === 'Backspace') {
        this.inputEl.value = this.inputEl.value.slice(0, -1);
      } else if (key === 'Enter') {
        this.execute(this.inputEl.value);
        this.inputEl.value = '';
      }
    } else {
      this.inputEl.value += key;
    }
  }

  showPrompt() {
    this.promptEl.textContent = `${this.cwd} $ `;
  }

  print(text) {
    const line = document.createElement('div');
    line.className = 'terminal-line';
    line.textContent = text;
    this.outputEl.appendChild(line);
    this.outputEl.scrollTop = this.outputEl.scrollHeight;
  }

  async execute(input) {
    const trimmed = input.trim();
    if (!trimmed) return;

    this.print(`${this.cwd} $ ${trimmed}`);
    this.history.push(trimmed);

    const [cmd, ...args] = trimmed.split(/\s+/);
    const arg = args.join(' ');

    try {
      switch (cmd) {
        case 'help':
          this.print('Available commands:');
          this.print('  ls [path]            - list directory');
          this.print('  cd [path]            - change directory');
          this.print('  mkdir [name]         - create folder');
          this.print('  touch [name]         - create file');
          this.print('  rm [path]            - delete file/folder');
          this.print('  cat [path]           - print file');
          this.print('  echo [text] > [file] - write to file');
          this.print('  pwd                  - current directory');
          this.print('  clear                - clear screen');
          this.print('  help                 - show this help');
          break;

        case 'ls': {
          const target = this.resolvePath(arg || '.');
          const files = await fileSystem.list(target);
          if (!files) { this.print(`ls: cannot access '${target}': No such directory`); break; }
          for (const f of files) {
            this.print(`  ${f.type === 'folder' ? '\uD83D\uDCC1' : '\uD83D\uDCC4'} ${f.name}`);
          }
          break;
        }

        case 'cd': {
          if (!arg || arg === '~') { this.cwd = '/Desktop'; }
          else if (arg === '..') {
            this.cwd = this.cwd.split('/').slice(0, -1).join('/') || '/';
          } else {
            const target = this.resolvePath(arg);
            const node = await fileSystem.read(target);
            if (node && node.type === 'folder') { this.cwd = target; }
            else { this.print(`cd: not a directory: ${arg}`); }
          }
          break;
        }

        case 'mkdir': {
          if (!arg) { this.print('mkdir: missing operand'); break; }
          await fileSystem.createFolder(this.resolvePath(arg));
          this.print(`Created folder: ${arg}`);
          break;
        }

        case 'touch': {
          if (!arg) { this.print('touch: missing operand'); break; }
          await fileSystem.createFile(this.resolvePath(arg), '');
          this.print(`Created file: ${arg}`);
          break;
        }

        case 'rm': {
          if (!arg) { this.print('rm: missing operand'); break; }
          await fileSystem.delete(this.resolvePath(arg));
          this.print(`Deleted: ${arg}`);
          break;
        }

        case 'cat': {
          if (!arg) { this.print('cat: missing operand'); break; }
          const node = await fileSystem.read(this.resolvePath(arg));
          if (!node) { this.print(`cat: ${arg}: No such file`); break; }
          if (node.type === 'folder') { this.print(`cat: ${arg}: Is a directory`); break; }
          this.print(node.content || '');
          break;
        }

        case 'echo': {
          const redirectIdx = args.indexOf('>');
          if (redirectIdx === -1) {
            this.print(arg);
          } else {
            const text = args.slice(0, redirectIdx).join(' ');
            const file = args.slice(redirectIdx + 1).join(' ').trim();
            if (!file) { this.print('echo: missing file operand'); break; }
            const path = this.resolvePath(file);
            if (await fileSystem.exists(path)) {
              await fileSystem.write(path, text);
            } else {
              await fileSystem.createFile(path, text);
            }
            this.print(`Wrote to ${file}`);
          }
          break;
        }

        case 'pwd':
          this.print(this.cwd);
          break;

        case 'clear':
          this.outputEl.innerHTML = '';
          break;

        default:
          this.print(`${cmd}: command not found. Type "help" for available commands.`);
      }
    } catch (err) {
      this.print(`Error: ${err.message}`);
    }

    this.showPrompt();
  }

  resolvePath(p) {
    if (p.startsWith('/')) return p;
    if (p === '.') return this.cwd;
    return `${this.cwd}/${p}`.replace(/\/+/g, '/');
  }

  destroy() {
    if (this.unsubKey) this.unsubKey();
  }
}
