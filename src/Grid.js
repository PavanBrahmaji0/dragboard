/**
 * 2D responsive grid engine managing cell occupancy, collision resolution,
 * coordinate conversions, compaction, and card positioning.
 */
export class Grid {
  /**
   * @param {object} opts
   * @param {HTMLElement} opts.el
   * @param {number} opts.columns
   * @param {number} opts.rowHeight
   * @param {number} opts.gap
   * @param {string} [opts.gridBackground]
   * @param {string} [opts.gridPatternColor]
   * @param {string} [opts.gridPattern]
   */
  constructor({ el, columns, rowHeight, gap, gridBackground, gridPatternColor, gridPattern }) {
    /** @type {HTMLElement} */
    this.el = el;
    /** @type {number} */
    this.columns = columns;
    /** @type {number} */
    this.rowHeight = rowHeight;
    /** @type {number} */
    this.gap = gap;
    /** @type {Map<string, { card: import('./Card.js').Card, x: number, y: number, w: number, h: number }>} */
    this.cards = new Map();
    /** @type {boolean[][]} */
    this.matrix = [];

    this.el.style.setProperty('--db-cols', columns);
    this.el.style.setProperty('--db-row-height', rowHeight + 'px');
    this.el.style.setProperty('--db-gap', gap + 'px');

    if (gridBackground)    this.el.style.background = gridBackground;
    if (gridPatternColor)  this.el.style.setProperty('--db-grid-line-color', gridPatternColor);
    if (gridPattern)       this.el.setAttribute('data-pattern', gridPattern);

    this._ensureRows(8);
    this._batchDepth = 0;
    this._previewEl = null;

    requestAnimationFrame(() => {
      if (this.el.isConnected) this._updateCellW();
    });
  }

  /* ── Row management ───────────────────────────────────────────────────── */

  _ensureRows(minRows) {
    while (this.matrix.length < minRows) {
      this.matrix.push(new Array(this.columns).fill(false));
    }
  }

  _requiredRows() {
    let max = 8;
    for (const { y, h } of this.cards.values()) max = Math.max(max, y + h + 2);
    return max;
  }

  /* ── Cell-width CSS var (drives cube pattern) ────────────────────────── */

  _updateCellW() {
    const { cellW } = this._cellSize();
    this.el.style.setProperty('--db-cell-w', cellW + 'px');
  }

  /* ── Pixel ↔ grid conversion ──────────────────────────────────────────── */

  _cellSize() {
    const rect = this.el.getBoundingClientRect();
    const innerW = rect.width - this.gap * 2;
    let cellW = (innerW - this.gap * (this.columns - 1)) / this.columns;
    // Guard: container not in DOM yet or zero-width — use parent width as fallback
    if (cellW <= 0) {
      const parentW = (this.el.parentElement?.getBoundingClientRect().width || 800) - this.gap * 2;
      cellW = (parentW - this.gap * (this.columns - 1)) / this.columns;
    }
    if (cellW <= 0) cellW = 60; // absolute minimum — prevents negative widths
    const cellH = this.rowHeight;
    return { cellW, cellH };
  }

  pixelToCell(clientX, clientY) {
    const rect = this.el.getBoundingClientRect();
    const { cellW, cellH } = this._cellSize();
    const localX = clientX - rect.left - this.gap;
    const localY = clientY - rect.top  - this.gap;
    const col = Math.max(0, Math.min(this.columns - 1, Math.floor(localX / (cellW + this.gap))));
    const row = Math.max(0, Math.floor(localY / (cellH + this.gap)));
    return { col, row };
  }

  cellToPixel(col, row) {
    const { cellW, cellH } = this._cellSize();
    const x = this.gap + col * (cellW + this.gap);
    const y = this.gap + row * (cellH + this.gap);
    return { x, y };
  }

  cellSpanToPixel(w, h) {
    const { cellW, cellH } = this._cellSize();
    const pw = w * cellW + (w - 1) * this.gap;
    const ph = h * cellH + (h - 1) * this.gap;
    return { pw, ph };
  }

  /* ── Occupancy helpers ────────────────────────────────────────────────── */

  _occupy(x, y, w, h, state) {
    this._ensureRows(y + h + 1);
    for (let r = y; r < y + h; r++) {
      for (let c = x; c < x + w; c++) {
        this.matrix[r][c] = state;
      }
    }
  }

  _isFree(x, y, w, h) {
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > this.columns) return false;
    const limitR = Math.min(y + h, this.matrix.length);
    for (let r = y; r < limitR; r++) {
      const row = this.matrix[r];
      for (let c = x; c < x + w; c++) {
        if (row[c]) return false;
      }
    }
    return true;
  }

  /* Find the nearest free position starting from (col, row) for a w×h block */
  findFreePosition(col, row, w, h, skipId = null) {
    w = Math.max(1, Math.min(w, this.columns));
    col = Math.max(0, Math.min(this.columns - w, col));
    row = Math.max(0, row);

    this._rebuildMatrix(skipId);

    if (this._isFree(col, row, w, h)) return { x: col, y: row };

    const maxCol = this.columns - w;
    for (let distance = 1; distance < 50; distance++) {
      for (let dy = 0; dy <= distance; dy++) {
        const dx = distance - dy;
        const cxs = dx === 0 ? [col] : [Math.min(maxCol, col + dx), Math.max(0, col - dx)];
        const cys = dy === 0 ? [row] : [row + dy, row - dy];
        for (const cy of cys) {
          if (cy < 0) continue;
          for (const cx of cxs) {
            if (this._isFree(cx, cy, w, h)) {
              return { x: cx, y: cy };
            }
          }
        }
      }
    }
    const bottom = this.matrix.length;
    return { x: 0, y: bottom };
  }

  _rebuildMatrix(skipId = null) {
    this.matrix = [];
    for (const [id, { x, y, w, h }] of this.cards) {
      if (id === skipId) continue;
      this._occupy(x, y, w, h, true);
    }
  }

  /* ── Card placement ───────────────────────────────────────────────────── */

  placeCard(card, x, y, w, h) {
    // Enforce per-card size constraints
    w = this._clampW(card, w);
    h = this._clampH(card, h);

    const { x: fx, y: fy } = this.findFreePosition(x, y, w, h, card.id);
    this.cards.set(card.id, { card, x: fx, y: fy, w, h });
    this._occupy(fx, fy, w, h, true);
    this._positionCard(card, fx, fy, w, h);
    this._commitLayout();
    return { x: fx, y: fy };
  }

  moveCard(card, toCol, toRow) {
    const entry = this.cards.get(card.id);
    if (!entry) return;
    if (card.locked) return { x: entry.x, y: entry.y };

    const { w, h } = entry;
    const { x, y } = this.findFreePosition(toCol, toRow, w, h, card.id);
    entry.x = x;
    entry.y = y;
    this._occupy(x, y, w, h, true);
    this._positionCard(card, x, y, w, h);
    this._commitLayout();
    return { x, y };
  }

  resizeCard(card, newW, newH) {
    const entry = this.cards.get(card.id);
    if (!entry) return;
    if (card.locked) return;

    newW = this._clampW(card, Math.max(1, newW));
    newH = this._clampH(card, Math.max(1, newH));

    const { x: fx, y: fy } = this.findFreePosition(entry.x, entry.y, newW, newH, card.id);
    entry.w = newW;
    entry.h = newH;
    entry.x = fx;
    entry.y = fy;
    this._occupy(fx, fy, newW, newH, true);
    this._positionCard(card, fx, fy, newW, newH);
    this._commitLayout();
  }

  /* Resize with explicit position — used by N/W/NW handles */
  resizeCardBounds(card, x, y, w, h) {
    const entry = this.cards.get(card.id);
    if (!entry) return;
    if (card.locked) return;

    w = this._clampW(card, Math.max(1, w));
    h = this._clampH(card, Math.max(1, h));
    x = Math.max(0, Math.min(x, this.columns - w));
    y = Math.max(0, y);

    const { x: fx, y: fy } = this.findFreePosition(x, y, w, h, card.id);
    entry.x = fx; entry.y = fy;
    entry.w = w;  entry.h = h;
    this._occupy(fx, fy, w, h, true);
    this._positionCard(card, fx, fy, w, h);
    this._commitLayout();
  }

  removeCard(cardId) {
    this.cards.delete(cardId);
    this._rebuildMatrix();
    this._commitLayout();
  }

  /* Enforce per-card min/max width/height constraints */
  _clampW(card, w) {
    if (card.minW != null) w = Math.max(w, card.minW);
    if (card.maxW != null) w = Math.min(w, card.maxW);
    return Math.max(1, Math.min(w, this.columns));
  }

  _clampH(card, h) {
    if (card.minH != null) h = Math.max(h, card.minH);
    if (card.maxH != null) h = Math.min(h, card.maxH);
    return Math.max(1, h);
  }

  _positionCard(card, x, y, w, h) {
    const { x: px, y: py } = this.cellToPixel(x, y);
    const { pw, ph } = this.cellSpanToPixel(w, h);
    card.el.style.left   = px + 'px';
    card.el.style.top    = py + 'px';
    card.el.style.width  = pw + 'px';
    card.el.style.height = ph + 'px';
  }

  repositionAll() {
    this._updateCellW();
    for (const [, { card, x, y, w, h }] of this.cards) {
      this._positionCard(card, x, y, w, h);
    }
  }

  _commitLayout() {
    if (this._batchDepth > 0) return;
    this._growGrid();
  }

  _growGrid() {
    const needed = this._requiredRows();
    this._ensureRows(needed);
    const gridH = needed * (this.rowHeight + this.gap) + this.gap;
    this.el.style.minHeight = gridH + 'px';
  }

  /* ── Compact: pack all cards upward to eliminate empty rows ─────────────── */

  /**
   * Pack all unlocked cards upward to eliminate empty vertical gaps.
   */
  compact() {
    this.matrix = [];
    const unlocked = [];

    for (const entry of this.cards.values()) {
      if (entry.card.locked) {
        this._occupy(entry.x, entry.y, entry.w, entry.h, true);
      } else {
        unlocked.push(entry);
      }
    }

    // Sort unlocked cards top-to-bottom, left-to-right
    unlocked.sort((a, b) => (a.y !== b.y ? a.y - b.y : a.x - b.x));

    for (const entry of unlocked) {
      let bestY = entry.y;
      for (let tryY = 0; tryY < entry.y; tryY++) {
        if (this._isFree(entry.x, tryY, entry.w, entry.h)) {
          bestY = tryY;
          break;
        }
      }

      entry.y = bestY;
      this._occupy(entry.x, bestY, entry.w, entry.h, true);
      this._positionCard(entry.card, entry.x, bestY, entry.w, entry.h);
    }

    this._commitLayout();
  }

  /* ── Public query ─────────────────────────────────────────────────────── */

  /**
   * Check whether a rectangular grid region is unoccupied.
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {string|null} [skipId=null]
   * @returns {boolean}
   */
  isAreaEmpty(x, y, w, h, skipId = null) {
    this._rebuildMatrix(skipId);
    return this._isFree(x, y, w, h);
  }

  /* ── Batch update (defer layout until end) ───────────────────────────── */

  /** Defer layout height recalculation until the matching {@link endBatch} call. */
  beginBatch() { this._batchDepth++; }

  /** Decrement batch depth and recalculate grid height when the outermost batch finishes. */
  endBatch() {
    if (this._batchDepth > 0) this._batchDepth--;
    if (this._batchDepth === 0) this._growGrid();
  }

  /* ── Drop preview ─────────────────────────────────────────────────────── */

  /**
   * Show and position the semi-transparent drop-target preview box.
   * @param {number} col
   * @param {number} row
   * @param {number} w
   * @param {number} h
   */
  showDropPreview(col, row, w, h) {
    if (!this._previewEl) {
      this._previewEl = this.el.querySelector('.db-drop-preview');
      if (!this._previewEl) {
        this._previewEl = document.createElement('div');
        this._previewEl.className = 'db-drop-preview';
        this.el.appendChild(this._previewEl);
      }
    }
    const clampedW = Math.max(1, Math.min(w, this.columns));
    const clampedCol = Math.max(0, Math.min(this.columns - clampedW, col));
    const clampedRow = Math.max(0, row);
    const { x, y } = this.cellToPixel(clampedCol, clampedRow);
    const { pw, ph } = this.cellSpanToPixel(clampedW, h);
    const p = this._previewEl;
    p.style.left    = x + 'px';
    p.style.top     = y + 'px';
    p.style.width   = pw + 'px';
    p.style.height  = ph + 'px';
    p.style.display = '';
  }

  /** Hide the drop-target preview box. */
  hideDropPreview() {
    if (this._previewEl) this._previewEl.style.display = 'none';
  }

  /* ── Serialise ────────────────────────────────────────────────────────── */

  /**
   * Serialize all placed cards into a plain layout array.
   * @returns {Array<{ id: string, widgetType: string, x: number, y: number, w: number, h: number, config: Record<string, any> }>}
   */
  serialize() {
    const layout = [];
    for (const [id, { card, x, y, w, h }] of this.cards) {
      layout.push({ id, widgetType: card.widgetType, x, y, w, h, config: card.getConfig() });
    }
    return layout;
  }
}
