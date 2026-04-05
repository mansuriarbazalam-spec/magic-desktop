/**
 * FileNode — Data model representing a single file or folder
 * in the virtual file system.
 *
 * Each node stores its full path, name, type, optional content,
 * size in bytes, timestamps, and an icon identifier.
 */
export class FileNode {
  /**
   * @param {Object} opts
   * @param {string} opts.path        - Absolute virtual path, e.g. "/Desktop/hello.txt"
   * @param {string} opts.name        - Display name, e.g. "hello.txt"
   * @param {string} opts.type        - "file" or "folder"
   * @param {string|null} [opts.content]   - Text content for files, null for folders
   * @param {number} [opts.size]      - Size in bytes
   * @param {number} [opts.createdAt] - Unix timestamp (ms)
   * @param {number} [opts.modifiedAt] - Unix timestamp (ms)
   * @param {string|null} [opts.icon] - Icon identifier; resolved from FileTypes if null
   */
  constructor({
    path,
    name,
    type,
    content = null,
    size = 0,
    createdAt = Date.now(),
    modifiedAt = Date.now(),
    icon = null,
  }) {
    this.path = path;
    this.name = name;
    this.type = type;
    this.content = content;
    this.size = size;
    this.createdAt = createdAt;
    this.modifiedAt = modifiedAt;
    this.icon = icon;
  }

  /**
   * Returns true if this node is a folder.
   * @returns {boolean}
   */
  isFolder() {
    return this.type === 'folder';
  }

  /**
   * Returns true if this node is a file.
   * @returns {boolean}
   */
  isFile() {
    return this.type === 'file';
  }

  /**
   * Returns the parent path of this node.
   * @returns {string}
   */
  parentPath() {
    const parts = this.path.replace(/\/$/, '').split('/');
    parts.pop();
    const parent = parts.join('/');
    return parent === '' ? '/' : parent + '/';
  }

  /**
   * Serialise to a plain object (for IndexedDB storage).
   * @returns {Object}
   */
  toJSON() {
    return {
      path: this.path,
      name: this.name,
      type: this.type,
      content: this.content,
      size: this.size,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
      icon: this.icon,
    };
  }

  /**
   * Create a FileNode from a plain object retrieved from IndexedDB.
   * @param {Object} data
   * @returns {FileNode}
   */
  static fromJSON(data) {
    return new FileNode(data);
  }
}
