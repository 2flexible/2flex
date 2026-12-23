---
id: rectangle
title: Rectangle
description: Draw rectangular shapes, customize corners and borders, and create containers.
---

`RectangleBlock` draws a rectangle with an optional fill, rounded corners and borders. Use it for boxes, cards, buttons, panels and other rectangular components.

## Geometry and fill

Set `x` and `y` to position the block, `width` and `height` to size it, and `backgroundColor` to fill the rectangle.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const rectangle = new RectangleBlock({
    x: 48, y: 65,
    width: 220, height: 155,
    backgroundColor: '#2563eb',
    borderRadius: 16,
})

canvas.add(rectangle)
```

The background accepts color values, including hexadecimal and RGBA colors. Use the alpha component of an RGBA color to change the fill's transparency.

```ts
rectangle.set({
    backgroundColor: 'rgba(37, 99, 235, 0.5)',
})
```

<div data-guide-demo="rectangle"></div>

## Rounded corners

Use `borderRadius` to round all corners or control each corner independently. The four-value array follows the corners clockwise from the top left.

| Value             | Corners                                                                        |
| ----------------- | ------------------------------------------------------------------------------ |
| `24`              | All four corners are 24 px.                                                    |
| `[32, 8]`         | Top left and bottom right are 32 px, the others 8 px.                          |
| `[40, 10, 30]`    | Top left is 40 px, top right and bottom left are 10 px, bottom right is 30 px. |
| `[40, 10, 30, 4]` | Top left, top right, bottom right and bottom left respectively.                |

```ts
rectangle.set({
    borderRadius: [40, 10, 30, 4],
})
```

Adjust the four corner radii or choose one of the shorthand presets.

<div data-guide-demo="rectangle-corners"></div>

## Borders

Use the `border` tuple to define the whole outline. Its values are the width, style and color. Both `solid` and `dotted` styles are supported.

```ts
rectangle.set({
    border: [5, 'solid', '#1e3a8a'],
})
```

The same border can be written as a string, such as `'5px solid #1e3a8a'`. The outline follows the rectangle's rounded corners.

<div data-guide-demo="rectangle-border"></div>

## Individual side borders

Set `borderTop`, `borderRight`, `borderBottom` or `borderLeft` to draw edges independently. Every side accepts the same border tuple.

```ts
rectangle.set({
    borderTop: [7, 'solid', '#2563eb'],
    borderRight: [4, 'solid', '#0d9488'],
    borderBottom: [8, 'dotted', '#ea580c'],
    borderLeft: [5, 'solid', '#7c3aed'],
})
```

When individual side borders are defined, the rectangle draws those sides. Change their widths, styles and the corner radius to see the result.

<div data-guide-demo="rectangle-sides"></div>

## Rectangles as containers

A rectangle can contain other blocks. Relative children are arranged inside its content area, and padding creates space between the content and the painted rectangle's edges.

```ts
const panel = new RectangleBlock({
    x: 24, y: 58,
    width: 280, height: 164,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#e2e8f0',
})

const header = new RectangleBlock({
    width: '100%',
    height: 42,
    borderRadius: 6,
    backgroundColor: '#2563eb',
})

const content = new RectangleBlock({
    width: '100%',
    height: 80,
    marginTop: 12,
    borderRadius: 6,
    backgroundColor: '#ffffff',
})

panel.addChild(header)
panel.addChild(content)
canvas.add(panel)
```

Resize the panel or change its padding and the content rectangle's percentage width. The child adjusts to the parent.

<div data-guide-demo="rectangle-panel"></div>

For units and size constraints, see [Responsiveness](/docs/responsiveness/). For built-in editing behaviors such as dragging and resizing, see [Interactions](/docs/interactions/).
