# @pavan_brahmaji/dragboard

A zero-dependency, framework-agnostic drag-and-drop dashboard grid library with live multi-direction resize, TypeScript types (`.d.ts` + JSDoc `checkJs`), and **no build step required**.

Works directly in vanilla JS (`<script type="module">`), React, Angular, and Vue.

## Features

- **Drag & drop** widgets from a sidebar onto a responsive 2D grid (mouse & touch)
- **Resize** cards in 8 directions (`n`, `ne`, `e`, `se`, `s`, `sw`, `w`, `nw`) — configurable globally or per card
- **4 built-in widgets**: KPI metric (`kpi`), Analytics chart (`chart`), Data table (`table`), and Notes (`text`)
- **7 grid background patterns**: `cubes`, `dots`, `lines`, `columns`, `dashed`, `cross`, `none`
- **5 sidebar positions**: `left`, `right`, `top`, `bottom`, `float`
- **Lock mode** (`disable()` / `enable()`): disables interactions, hides remove buttons, fades grid lines
- **TypeScript support**: hand-authored `.d.ts` declarations plus `tsconfig.json` (`checkJs: true`) with JSDoc types — zero build step
- **35+ CSS custom properties** for scoped per-instance theming
- **Custom icons & CSS classes** — HTML strings, SVG, or icon fonts
- **Per-card constraints**: `minW`, `maxW`, `minH`, `maxH`, `noMove`, `noResize`, `locked`, `resizeHandles`
- **Rich event system**: `card:added`, `card:removed`, `card:moved`, `card:resized`, `dropped`, `dragstart`, `dragstop`, `resizestart`, `resizestop`, `change`, `compact`, `enable`, `disable`
- **Zero dependencies** — no runtime or build dependencies

## Installation

```bash
npm install @pavan_brahmaji/dragboard
```

## Quick Start

```html
<link rel="stylesheet" href="node_modules/@pavan_brahmaji/dragboard/src/dashboard.css">

<div id="root">
  <div id="sidebar"></div>
</div>

<script type="module">
  import { Dashboard } from '@pavan_brahmaji/dragboard';

  const dash = await Dashboard.create({
    container: '#root',
    sidebar:   '#sidebar',
    columns:   12,
    rowHeight: 80,
    gap:       8,
  });
</script>
```

When using a bundler (Vite, Webpack, etc.), you can import the stylesheet via the package export:

```js
import '@pavan_brahmaji/dragboard/css';
import { Dashboard } from '@pavan_brahmaji/dragboard';
```

## Subpath Exports

| Import Path | Exports |
|---|---|
| `@pavan_brahmaji/dragboard` | `Dashboard`, `DEFAULT_ICONS`, `Grid`, `Card`, `Sidebar`, `ConfigPanel`, `EventEmitter`, `KpiWidget`, `TextWidget`, `TableWidget`, `ChartWidget` |
| `@pavan_brahmaji/dragboard/css` | `src/dashboard.css` |
| `@pavan_brahmaji/dragboard/widgets/KpiWidget` | `KpiWidget` |
| `@pavan_brahmaji/dragboard/widgets/TextWidget` | `TextWidget` |
| `@pavan_brahmaji/dragboard/widgets/TableWidget` | `TableWidget` |
| `@pavan_brahmaji/dragboard/widgets/ChartWidget` | `ChartWidget` |

## Configuration Options (`DashboardOptions`)

```js
const dash = await Dashboard.create({
  container:          '#root',                  // required (selector string or HTMLElement)
  sidebar:            '#sidebar',               // optional (selector string or HTMLElement)
  configPath:         './widget-config.json',   // optional URL fetched async
  widgetConfig:       { kpi: { unit: '€' } },   // optional inline defaults (skips configPath fetch)

  columns:            12,
  rowHeight:          80,
  gap:                8,

  sidebarPosition:    'left',                   // 'left' | 'right' | 'top' | 'bottom' | 'float'
  gridPattern:        'cubes',                  // 'cubes' | 'dots' | 'lines' | 'columns' | 'dashed' | 'cross' | 'none'
  gridBackground:     '#ffffff',
  gridPatternColor:   '#e2e8f0',
  showGridInEditMode: true,

  disappearOnDrop:    true,                     // disable sidebar item after first drop
  draggable:          true,
  cardConfigurable:   false,                    // show gear config button on cards
  resizeHandles:      'se',                     // 'none' | 'se' | '2side' | '4corners' | 'all' | 'n,s,e,w,...'

  theme: {
    '--db-card-radius':    '4px',
    '--db-card-header-bg': '#0f172a',
  },

  cssClasses: {
    card:          'my-card',
    cardHeader:    'my-header',
    cardBody:      'my-body',
    cardBtn:       'my-btn',
    cardBtnClose:  'my-close-btn',
    cardBtnConfig: 'my-config-btn',
    sidebar:       'my-sidebar',
    sidebarHeader: 'my-sidebar-header',
    sidebarItem:   'my-item',
  },

  icons: {
    drag:   '<i class="fa fa-grip-vertical"></i>',
    close:  '<i class="fa fa-times"></i>',
    config: '<i class="fa fa-cog"></i>',
    lock:   '&#128274;',
    unlock: '&#128275;',
    menu:   '&#9776;',
    empty:  '&#8681;',
  },

  widgets: [],                                  // extra/override WidgetDefinition[]
  initialCards: [
    {
      widgetType: 'kpi',
      x: 0, y: 0, w: 2, h: 2,
      minW: 2, maxW: 4, minH: 2, maxH: 3,
      noMove: false, noResize: false, locked: false,
      resizeHandles: 'all',
      config: { title: 'Revenue', value: '84,200' },
    },
    { widgetType: 'chart', x: 2, y: 0, w: 4, h: 3 },
  ],
  onChange: (layout) => {},                     // legacy callback (prefer dash.on('change', ...))
});
```

## API Reference

### `Dashboard`

- `Dashboard.create(opts?)` — Async factory that loads `configPath` (when provided without `widgetConfig`), merges dashboard/widget defaults, and returns a `Promise<Dashboard>`.
- `new Dashboard(opts?)` — Synchronous constructor when not loading a remote `configPath`.
- `dash.addCard(spec)` — Places a card on the grid (resolving collisions to the nearest free slot) and returns the `Card` instance (or `undefined` for an unknown `widgetType`).
- `dash.removeCard(cardId)` — Destroys and removes a card by ID.
- `dash.getLayout()` — Returns a serializable `LayoutEntry[]` (`{ id, widgetType, x, y, w, h, config }`).
- `dash.loadLayout(specs)` — Clears the current grid and loads `specs` within a single `batchUpdate`.
- `dash.compact()` — Packs unlocked cards upward to eliminate empty vertical gaps.
- `dash.disable()` / `dash.enable()` — Toggles view/lock mode across the grid and sidebar.
- `dash.batchUpdate(fn)` — Defers grid height recalculation and `change` emission until `fn()` completes.
- `dash.isAreaEmpty(x, y, w, h, skipId?)` — Checks if a grid rectangle is unoccupied.
- `dash.on(event, cb)` / `dash.off(event, cb)` / `dash.once(event, cb)` — Chainable event subscription.
- `dash.destroy()` — Removes window listeners, disconnects observers, destroys all cards, closes any open modal, removes the float toggle, and cleans up the container.

### `Card`

- `card.applyConfig(partialConfig)` — Merges config changes, updates card header/background, invokes `widgetDef.update()`, and triggers `change`.
- `card.getConfig()` — Returns a shallow copy of the card's configuration.
- `card.destroy()` — Cancels any active drag/resize, calls `widgetDef.destroy()`, and removes the card DOM element.

### Events

| Event | Payload | Fired When |
|---|---|---|
| `card:added` | `{ card }` | A card is added |
| `card:removed` | `{ card }` | A card is removed |
| `card:moved` | `{ card }` | Card drag finishes |
| `card:resized` | `{ card }` | Card resize finishes |
| `dropped` | `{ card, x, y }` | A widget is dropped from the sidebar |
| `dragstart` | `{ card }` | Card drag starts |
| `dragstop` | `{ card }` | Card drag ends |
| `resizestart` | `{ card }` | Card resize starts |
| `resizestop` | `{ card }` | Card resize ends |
| `change` | `LayoutEntry[]` | Layout or card config changes (batched during `batchUpdate` / `loadLayout`) |
| `compact` | `void` | `dash.compact()` completes |
| `enable` | `void` | `dash.enable()` is called |
| `disable` | `void` | `dash.disable()` is called |

## Built-in Widgets

| Type | Default Size (`w × h`) | Config Fields |
|---|---|---|
| `kpi` | `2 × 2` | `title`, `bgColor`, `value`, `unit`, `trend` (`'up' \| 'down' \| 'flat'`), `trendValue` |
| `chart` | `4 × 3` | `title`, `bgColor`, `chartType` (`'bar' \| 'line'`), `barColor`, `lineColor`, `data` (JSON string or `Array<{ label, value }>`) |
| `table` | `4 × 3` | `title`, `bgColor`, `columns` (comma-separated string or `string[]`), `rows` (JSON string or `any[][]`) |
| `text` | `3 × 3` | `title`, `bgColor`, `content` |

## Custom Widget

```js
const MyWidget = {
  type:          'my-widget',
  label:         'My Widget',
  icon:          '🚀',
  description:   'Does something cool',
  defaultConfig: { w: 3, h: 2, title: 'My Widget', color: '#3b82f6' },
  configFields:  [
    { name: 'color', label: 'Color', type: 'color' },
  ],
  render(container, config) {
    container.innerHTML = `<div style="color:${config.color}">Hello!</div>`;
  },
  update(container, config) {
    container.querySelector('div').style.color = config.color;
  },
  destroy(container) {
    // cleanup ResizeObservers, timers, etc.
  },
};

const dash = await Dashboard.create({
  container: '#root',
  widgets: [MyWidget],
});
```

Passing a custom widget whose `type` matches a built-in widget replaces that built-in definition in both the grid and the sidebar.

## Angular Integration

```ts
import { Component, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';

@Component({
  template: `
    <div #root style="display:flex;flex:1;min-height:0">
      <div #sidebar></div>
    </div>
  `
})
export class DashboardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('root')    rootRef!: ElementRef;
  @ViewChild('sidebar') sidebarRef!: ElementRef;
  private dash: any;

  async ngAfterViewInit() {
    const { Dashboard } = await import('@pavan_brahmaji/dragboard');
    this.dash = await Dashboard.create({
      container: this.rootRef.nativeElement,
      sidebar:   this.sidebarRef.nativeElement,
    });
  }

  ngOnDestroy() { this.dash?.destroy(); }
}
```

## CSS Custom Properties

Override any of these globally on `:root` or per dashboard instance via `options.theme`:

| Variable | Default | Controls |
|---|---|---|
| `--db-color-bg` | `#f0f2f5` | Layout outer background |
| `--db-color-surface` | `#ffffff` | Grid & config modal surface background |
| `--db-color-header` | `#1e293b` | Float toggle background |
| `--db-color-border` | `#e2e8f0` | Shared border color |
| `--db-color-accent` | `#3b82f6` | Accent / focus / resize handle color |
| `--db-color-danger` | `#ef4444` | Danger / close hover accent |
| `--db-color-drop` | `rgba(59,130,246,0.15)` | Drop preview fill |
| `--db-color-drop-border` | `#3b82f6` | Drop preview border |
| `--db-shadow` | `0 2px 12px rgba(0,0,0,0.08)` | Grid, float toggle & sidebar item shadow |
| `--db-transition` | `0.18s ease` | Shared transition timing |
| `--db-card-bg` | `#ffffff` | Card surface background |
| `--db-card-border` | `#e2e8f0` | Card border color |
| `--db-card-radius` | `10px` | Card border radius |
| `--db-card-shadow` | `0 2px 12px rgba(0,0,0,0.10)` | Card default shadow |
| `--db-card-shadow-hover` | `0 4px 20px rgba(0,0,0,0.13)` | Card hover shadow |
| `--db-card-shadow-drag` | `0 8px 32px rgba(0,0,0,0.20)` | Card dragging shadow |
| `--db-card-header-bg` | `#1e293b` | Card header background |
| `--db-card-header-color` | `#ffffff` | Card header text/icon color |
| `--db-card-header-height` | `40px` | Card header height |
| `--db-card-header-font-size` | `13px` | Card title font size |
| `--db-card-header-font-weight` | `600` | Card title font weight |
| `--db-card-header-padding` | `0 10px 0 8px` | Card header padding |
| `--db-card-btn-size` | `26px` | Header button width/height |
| `--db-card-btn-bg` | `rgba(255,255,255,0.12)` | Header button background |
| `--db-card-btn-color` | `#ffffff` | Header button text color |
| `--db-card-btn-hover-bg` | `rgba(255,255,255,0.25)` | Header button hover background |
| `--db-card-btn-radius` | `6px` | Header button border radius |
| `--db-card-btn-font-size` | `14px` | Header button font size |
| `--db-card-btn-close-hover-bg` | `#ef4444` | Close button hover background |
| `--db-card-body-bg` | `transparent` | Card body background |
| `--db-card-body-padding` | `0` | Card body padding |
| `--db-sidebar-width` | `260px` | Sidebar width (left/right/float) |
| `--db-sidebar-h` | `88px` | Sidebar height (top/bottom) |
| `--db-sidebar-bg` | `#ffffff` | Sidebar background |
| `--db-sidebar-border` | `#e2e8f0` | Sidebar border color |
| `--db-sidebar-padding` | `20px 12px` | Sidebar inner padding |
| `--db-sidebar-header-bg` | `transparent` | Sidebar header background |
| `--db-sidebar-header-color` | `#64748b` | Sidebar header text color |
| `--db-sidebar-header-font-size` | `13px` | Sidebar title font size |
| `--db-sidebar-header-font-weight` | `700` | Sidebar title font weight |
| `--db-sidebar-item-bg` | `#ffffff` | Sidebar item background |
| `--db-sidebar-item-hover-bg` | `#f1f5f9` | Sidebar item hover background |
| `--db-sidebar-item-border` | `#e2e8f0` | Sidebar item border |
| `--db-sidebar-item-radius` | `10px` | Sidebar item border radius |
| `--db-sidebar-item-padding` | `12px 14px` | Sidebar item padding |
| `--db-sidebar-item-color` | `#334155` | Sidebar item label color |
| `--db-sidebar-item-sub-color` | `#94a3b8` | Sidebar item description color |
| `--db-grid-line-color` | `#e2e8f0` | Grid pattern color |
| `--db-grid-line-width` | `1px` | Grid pattern line thickness |

## Development & Testing

Run the zero-dependency test suite (uses Node's built-in `node:test` runner):

```bash
npm test
```

Type-check the JS source files via JSDoc + [tsconfig.json](tsconfig.json) (`checkJs: true`):

```bash
npx tsc --noEmit
```

## License

MIT
