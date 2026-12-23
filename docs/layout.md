---
id: layout
title: Layout Block
description: Arrange blocks in flexible rows, columns and grids.
---

A `LayoutBlock` calculates its children's positions and sizes according to layout rules. Use it to build toolbars, panels, dashboards and other groups that adapt as their content or available space changes.

Choose `layout: 'flex'` for children arranged along one axis, or `layout: 'grid'` for rows and columns. Add children with `addChild()`. The layout positions its relative children automatically.

## Flex layout

Flex layout arranges children along a main axis. Use a row for horizontal placement or a column for vertical placement.

### Direction and alignment

| Option           | Effect                                    |
| ---------------- | ----------------------------------------- |
| `flexDirection`  | Sets the main axis to a row or column.    |
| `justifyContent` | Distributes children along the main axis. |
| `alignItems`     | Aligns children along the cross axis.     |
| `gap`            | Sets the spacing between children.        |
| `padding`        | Adds space inside the container edges.    |

```ts
import { LayoutBlock, RectangleBlock } from '@2flexible/2flex'

const row = new LayoutBlock({
    x: 24, y: 54, width: 320, height: 220,
    layout: 'flex',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
})

for (const color of ['#2563eb', '#0d9488', '#ea580c']) {
    row.addChild(new RectangleBlock({
        width: 62, height: 56, margin: [0, 6], backgroundColor: color,
    }))
}

canvas.add(row)
```

Change the direction and alignment to see how the two axes switch. Use the arrows beside the property values to cycle through the available options.

<div data-guide-demo="flex"></div>

### Wrapping children

Use `flexWrap: 'wrap'` to create additional lines when the children exceed the available space. With `'nowrap'`, they remain on one line. The children can shrink to fit when their shrink factors permit it.

```ts
row.set({
    flexWrap: 'wrap',
    alignContent: 'start',
    gap: 8,
})
```

Adjust the container width and toggle wrapping. The number of rows reflects the resulting layout.

<div data-guide-demo="flex-wrap"></div>

### Flexible sizing

Each child can keep an explicit size or use flexible sizing to share the available space along the main axis.

- `flexBasis` sets the starting size before distributing free or missing space.
- `flexGrow` determines how a child receives extra space. A grow factor of 2 receives twice the share of a factor of 1.
- `flexShrink` determines how a child gives up space when the available size is insufficient. Set it to 0 to prevent shrinking.

```ts
const first = new RectangleBlock({
    width: 80,
    height: 64,
    flexBasis: 80,
    flexGrow: 1,
    flexShrink: 1,
})

const second = new RectangleBlock({
    width: 80,
    height: 64,
    flexBasis: 80,
    flexGrow: 2,
    flexShrink: 1,
})

row.addChild(first)
row.addChild(second)
```

Resize the container and change the factors in the inspector to see the actual widths of the children.

<div data-guide-demo="flex-sizing"></div>

## Grid layout

Grid layout arranges children in rows and columns. A track is the space occupied by a column or row. Define track sizes on the container and add blocks in the order they should appear.

### Columns, rows and gaps

`gridTemplateColumns` and `gridTemplateRows` accept numeric track sizes in pixels. The grid places children from left to right and continues on the next row.

```ts
const grid = new LayoutBlock({
    x: 24, y: 54, width: 320, height: 220,
    layout: 'grid',
    gridTemplateColumns: [93, 93, 93],
    gridTemplateRows: [95, 95],
    gap: 10,
    padding: 10,
})

for (let i = 0; i < 6; i++) {
    grid.addChild(new RectangleBlock({
        backgroundColor: '#2563eb',
        borderRadius: 5,
    }))
}

canvas.add(grid)
```

Change the number of columns and the gap. This example recalculates the equal track sizes to fit inside the container.

<div data-guide-demo="grid"></div>

### Independent track sizes

Columns can have different widths and rows can have different heights. Use `gapColumn` and `gapRow` to set their spacing independently.

```ts
grid.set({
    gridTemplateColumns: [110, 140],
    gridTemplateRows: [64, 90],
    gapColumn: 16,
    gapRow: 12,
})
```

Adjust any track and observe the blocks resize to follow the new grid.

<div data-guide-demo="grid-tracks"></div>

### Aligning items inside cells

A child with explicit dimensions can occupy only part of its grid cell. Use `justifyItems` to align children horizontally and `alignItems` to align them vertically. The options `start`, `center` and `end` position each item within its track.

```ts
grid.set({
    justifyItems: 'center',
    alignItems: 'center',
})
```

Move the alignment along either axis. The dashed cell outlines provide a reference for the children's positions.

<div data-guide-demo="grid-alignment"></div>

Read [responsiveness](/docs/responsiveness/) for size constraints and units, and [overflow and clipping](/docs/overflow/) for content that extends beyond the container.
