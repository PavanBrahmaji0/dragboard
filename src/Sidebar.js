/**
 * Widget palette sidebar with drag-to-grid items and a layout lock toggle.
 */
export class Sidebar {
  /**
   * @param {object} opts
   * @param {HTMLElement} opts.el
   * @param {Array<import('./Dashboard.js').WidgetDefinition>} opts.widgets
   * @param {(type: string, event: DragEvent) => void} opts.onDragStart
   * @param {() => void} [opts.onDragEnd]
   * @param {(locked: boolean) => void} [opts.onToggleLock]
   * @param {Record<string, string>} [opts.cssClasses]
   * @param {Record<string, string>} [opts.icons]
   */
  constructor({ el, widgets, onDragStart, onDragEnd, onToggleLock, cssClasses = {}, icons = {} }) {
    this.el = el;
    this.widgets = widgets;
    this.onDragStart = onDragStart;
    this.onDragEnd = onDragEnd;
    this.onToggleLock = onToggleLock || (() => {});
    this._cssClasses = cssClasses;
    this._icons = icons;
    this._items = new Map(); // type → DOM element
    this._locked = false;
    this._render();
  }

  _esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  _addClasses(el, cls) {
    if (!cls) return;
    const tokens = cls.trim().split(/\s+/).filter(Boolean);
    if (tokens.length) el.classList.add(...tokens);
  }

  _render() {
    this.el.innerHTML = `
      <div class="db-sidebar-header">
        <span class="db-sidebar-title">Widget Library</span>
        <button class="db-sidebar-lock-btn" title="Lock layout">
          <span class="db-sidebar-lock-icon">${this._icons.unlock ?? '&#128275;'}</span>
        </button>
      </div>
    `;

    this._addClasses(this.el, this._cssClasses.sidebar);
    this._addClasses(this.el.querySelector('.db-sidebar-header'), this._cssClasses.sidebarHeader);

    this._lockBtn = this.el.querySelector('.db-sidebar-lock-btn');
    this._lockIcon = this.el.querySelector('.db-sidebar-lock-icon');

    this._lockBtn.addEventListener('click', () => {
      this._locked = !this._locked;
      this._applyLockState();
      this.onToggleLock(this._locked);
    });

    for (const def of this.widgets) {
      const item = document.createElement('div');
      item.className = 'db-sidebar-item';
      this._addClasses(item, this._cssClasses.sidebarItem);
      item.draggable = true;
      item.dataset.widgetType = def.type;

      item.innerHTML = `
        <div class="db-sidebar-item-icon">${def.icon}</div>
        <div class="db-sidebar-item-info">
          <div class="db-sidebar-item-label">${this._esc(def.label)}</div>
          <div class="db-sidebar-item-sub">${this._esc(def.description || '')}</div>
        </div>
      `;

      item.addEventListener('dragstart', (e) => {
        if (item.classList.contains('db-sidebar-item--used') || this._locked) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('text/plain', def.type);
        this.onDragStart(def.type, e);
      });

      item.addEventListener('dragend', () => {
        this.onDragEnd?.();
      });

      this._items.set(def.type, item);
      this.el.appendChild(item);
    }
  }

  _applyLockState() {
    this.el.classList.toggle('db-sidebar--locked', this._locked);
    this._lockIcon.innerHTML = this._locked
      ? (this._icons.lock   ?? '&#128274;')
      : (this._icons.unlock ?? '&#128275;');
    this._lockBtn.title = this._locked ? 'Unlock layout' : 'Lock layout';
  }

  /**
   * Sync visual lock state without firing `onToggleLock`.
   */
  lock() {
    this._locked = true;
    this._applyLockState();
  }

  /**
   * Sync visual unlock state without firing `onToggleLock`.
   */
  unlock() {
    this._locked = false;
    this._applyLockState();
  }

  /**
   * Mark a widget type as used so it cannot be dragged again while `disappearOnDrop` is enabled.
   * @param {string} type
   */
  markUsed(type) {
    const item = this._items.get(type);
    if (!item) return;
    item.classList.add('db-sidebar-item--used');
    item.draggable = false;
  }

  /**
   * Re-enable dragging for a widget type in the sidebar.
   * @param {string} type
   */
  markFree(type) {
    const item = this._items.get(type);
    if (!item) return;
    item.classList.remove('db-sidebar-item--used');
    item.draggable = true;
  }
}
