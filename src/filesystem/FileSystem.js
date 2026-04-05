/**
 * FileSystem — Virtual file system backed by IndexedDB.
 *
 * Provides POSIX-like file operations (create, read, write, delete, rename,
 * move, list) and persists all data to an IndexedDB store via the `idb`
 * wrapper. Emits events on the shared EventBus so other modules can react
 * to file-system changes.
 *
 * Usage:
 *   import fileSystem from './FileSystem.js';
 *   await fileSystem.init();
 *   const node = await fileSystem.read('/Desktop/Welcome.txt');
 */

import { openDB } from 'idb';
import { FileNode } from './FileNode.js';
import { getFileType } from './FileTypes.js';
import bus from '../core/EventBus.js';

/** Database name and version */
const DB_NAME = 'magic-desktop-fs';
const DB_VERSION = 1;
const STORE_NAME = 'files';

class FileSystem {
  constructor() {
    /** @type {import('idb').IDBPDatabase|null} */
    this.db = null;
  }

  /* ------------------------------------------------------------------ */
  /*  Initialisation                                                     */
  /* ------------------------------------------------------------------ */

  /**
   * Open (or create) the IndexedDB database and seed default files when
   * the store is empty.
   */
  async init() {
    this.db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'path' });
        }
      },
    });

    // Seed defaults if the database is fresh
    const count = await this.db.count(STORE_NAME);
    if (count === 0) {
      await this._seedDefaults();
    }

    // Wire up EventBus listeners
    this._bindEvents();
  }

  /**
   * Populate the store with a starter directory tree and a welcome file.
   * @private
   */
  async _seedDefaults() {
    const now = Date.now();

    const defaults = [
      new FileNode({ path: '/Desktop/',  name: 'Desktop',  type: 'folder', createdAt: now, modifiedAt: now }),
      new FileNode({
        path: '/Desktop/Welcome.txt',
        name: 'Welcome.txt',
        type: 'file',
        content: 'Welcome to Magic Desktop!\n\nUse your hand gestures to interact with files and folders.',
        size: 82,
        createdAt: now,
        modifiedAt: now,
      }),
      new FileNode({ path: '/Desktop/Photos/', name: 'Photos', type: 'folder', createdAt: now, modifiedAt: now }),
      new FileNode({ path: '/Documents/',      name: 'Documents', type: 'folder', createdAt: now, modifiedAt: now }),
      new FileNode({ path: '/Downloads/',      name: 'Downloads', type: 'folder', createdAt: now, modifiedAt: now }),
    ];

    const tx = this.db.transaction(STORE_NAME, 'readwrite');
    for (const node of defaults) {
      await tx.store.put(node.toJSON());
    }
    await tx.done;
  }

  /**
   * Register EventBus listeners so other modules can trigger FS operations
   * via events instead of direct method calls.
   * @private
   */
  _bindEvents() {
    bus.on('fs:create', async ({ path, content, meta }) => {
      if (path.endsWith('/')) {
        await this.createFolder(path);
      } else {
        await this.createFile(path, content, meta);
      }
    });

    bus.on('fs:delete', async ({ path }) => {
      await this.delete(path);
    });

    bus.on('fs:rename', async ({ oldPath, newPath }) => {
      await this.rename(oldPath, newPath);
    });

    bus.on('fs:move', async ({ sourcePath, destPath }) => {
      await this.move(sourcePath, destPath);
    });
  }

  /* ------------------------------------------------------------------ */
  /*  CRUD operations                                                    */
  /* ------------------------------------------------------------------ */

  /**
   * Create a new file at `path` with optional content and metadata.
   *
   * @param {string} path    - Full virtual path, e.g. "/Desktop/notes.txt"
   * @param {string} [content=''] - Text content
   * @param {Object} [meta={}]    - Extra metadata (icon, etc.)
   * @returns {Promise<FileNode>}
   */
  async createFile(path, content = '', meta = {}) {
    const name = path.split('/').filter(Boolean).pop();
    const now = Date.now();
    const node = new FileNode({
      path,
      name,
      type: 'file',
      content,
      size: new Blob([content]).size,
      createdAt: now,
      modifiedAt: now,
      icon: meta.icon || null,
    });

    await this.db.put(STORE_NAME, node.toJSON());
    bus.emit('fs:changed', { action: 'create', path });
    return node;
  }

  /**
   * Create a new folder. Folder paths always end with "/".
   *
   * @param {string} path - e.g. "/Desktop/NewFolder/"
   * @returns {Promise<FileNode>}
   */
  async createFolder(path) {
    // Ensure trailing slash
    if (!path.endsWith('/')) path += '/';
    const name = path.split('/').filter(Boolean).pop();
    const now = Date.now();
    const node = new FileNode({
      path,
      name,
      type: 'folder',
      createdAt: now,
      modifiedAt: now,
    });

    await this.db.put(STORE_NAME, node.toJSON());
    bus.emit('fs:changed', { action: 'create', path });
    return node;
  }

  /**
   * Read a FileNode by its path.
   *
   * @param {string} path
   * @returns {Promise<FileNode|null>}
   */
  async read(path) {
    const data = await this.db.get(STORE_NAME, path);
    return data ? FileNode.fromJSON(data) : null;
  }

  /**
   * Update the content of an existing file.
   *
   * @param {string} path
   * @param {string} content
   * @returns {Promise<FileNode|null>}
   */
  async write(path, content) {
    const data = await this.db.get(STORE_NAME, path);
    if (!data) return null;

    data.content = content;
    data.size = new Blob([content]).size;
    data.modifiedAt = Date.now();

    await this.db.put(STORE_NAME, data);
    bus.emit('fs:changed', { action: 'write', path });
    return FileNode.fromJSON(data);
  }

  /**
   * Delete a file or folder. If the target is a folder, all children whose
   * path starts with the folder path are also removed (recursive delete).
   *
   * @param {string} path
   */
  async delete(path) {
    const node = await this.db.get(STORE_NAME, path);
    if (!node) return;

    const tx = this.db.transaction(STORE_NAME, 'readwrite');

    if (node.type === 'folder') {
      // Delete every descendant whose path starts with this folder's path
      const allKeys = await tx.store.getAllKeys();
      for (const key of allKeys) {
        if (typeof key === 'string' && key.startsWith(path)) {
          await tx.store.delete(key);
        }
      }
    } else {
      await tx.store.delete(path);
    }

    await tx.done;
    bus.emit('fs:changed', { action: 'delete', path });
  }

  /**
   * Rename a file or folder. For folders, all children paths are updated
   * to reflect the new prefix.
   *
   * @param {string} oldPath
   * @param {string} newPath
   */
  async rename(oldPath, newPath) {
    const tx = this.db.transaction(STORE_NAME, 'readwrite');
    const allEntries = await tx.store.getAll();

    for (const entry of allEntries) {
      if (entry.path === oldPath || entry.path.startsWith(oldPath)) {
        const updatedPath = newPath + entry.path.slice(oldPath.length);
        const updatedName = updatedPath.replace(/\/$/, '').split('/').filter(Boolean).pop();

        // Remove old record
        await tx.store.delete(entry.path);

        // Insert updated record
        entry.path = updatedPath;
        entry.name = updatedName;
        entry.modifiedAt = Date.now();
        await tx.store.put(entry);
      }
    }

    await tx.done;
    bus.emit('fs:changed', { action: 'rename', oldPath, newPath });
  }

  /**
   * Move a file or folder from `sourcePath` into a destination folder.
   *
   * @param {string} sourcePath - e.g. "/Desktop/photo.png"
   * @param {string} destPath   - e.g. "/Documents/photo.png"
   */
  async move(sourcePath, destPath) {
    await this.rename(sourcePath, destPath);
  }

  /**
   * List immediate children of a folder path.
   *
   * @param {string} folderPath - e.g. "/Desktop" or "/Desktop/"
   * @returns {Promise<FileNode[]>}
   */
  async list(folderPath) {
    // Normalise: ensure trailing slash for prefix matching
    const prefix = folderPath.endsWith('/') ? folderPath : folderPath + '/';

    const all = await this.db.getAll(STORE_NAME);
    const children = [];

    for (const entry of all) {
      if (entry.path === prefix) continue; // skip the folder itself
      if (!entry.path.startsWith(prefix)) continue;

      // Only immediate children: after removing the prefix, there should be
      // no further "/" (except a trailing one for folders).
      const relative = entry.path.slice(prefix.length);
      const segments = relative.replace(/\/$/, '').split('/');
      if (segments.length === 1) {
        children.push(FileNode.fromJSON(entry));
      }
    }

    return children;
  }

  /**
   * Check whether a path exists in the store.
   *
   * @param {string} path
   * @returns {Promise<boolean>}
   */
  async exists(path) {
    const result = await this.db.get(STORE_NAME, path);
    return result !== undefined;
  }
}

/** Singleton instance */
const fileSystem = new FileSystem();
export default fileSystem;
