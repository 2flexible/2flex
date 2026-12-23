---
id: responsiveness
title: Responsiveness
description: Adapt block sizes and layouts with relative units, size limits, padding and margins.
---

Responsive blocks adapt to the dimensions of their parent or canvas. Combine relative sizes with minimum and maximum dimensions to keep content usable as the available space changes.

## Units

2flex accepts numbers and length strings for geometry options such as `width`, `height`, `left` and `top`. Numbers represent scene pixels.

| Unit           | Example           | Resolved against                                                  |
| -------------- | ----------------- | ----------------------------------------------------------------- |
| Number or `px` | `100`, `'100px'`  | A fixed length of 100 scene pixels.                               |
| `%`            | `'50%'`           | Half of the corresponding parent dimension.                       |
| `em`           | `'0.25em'`        | One quarter of the corresponding parent dimension.                |
| `vw`           | `'15vw'`          | 15% of the canvas width.                                          |
| `vh`           | `'15vh'`          | 15% of the canvas height.                                         |
| `rem`          | `'0.15rem'`       | 15% of the canvas width.                                          |
| Physical units | `'2cm'`, `'10mm'` | Pixel lengths converted from `cm`, `mm`, `q`, `in`, `pc` or `pt`. |

For a root block, parent-relative units use the corresponding canvas dimension. For a child block, they use its parent's width or height. `vw`, `vh` and `rem` use the canvas dimensions directly, even when the block has a parent.

<div data-guide-demo="responsive-units"></div>

Change the parent width to compare fixed and relative lengths. The resolved values beside the bars show what the block actually measures. A `50%` block grows with its parent, while `100` remains 100 scene pixels. The canvas-relative bars are recalculated when the example’s canvas changes size.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const child = new RectangleBlock({
    width: '50%',
    height: '0.25em',
})

parent.addChild(child)

child.width()  // Resolved width in scene pixels
child.height() // Resolved height in scene pixels
```

Viewport zoom changes the display scale of these dimensions. See [viewport and camera](/docs/canvas/#viewport-and-camera) to understand how scene geometry maps to the screen.

## Minimum and maximum sizes

Use `minWidth`, `maxWidth`, `minHeight` and `maxHeight` to constrain the resolved dimensions of a block. These options accept supported length values just like `width` and `height`.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const panel = new RectangleBlock({
    x: 24, y: 48,
    width: 300, height: 188,
    backgroundColor: '#e2e8f0',
})

const child = new RectangleBlock({
    position: 'relative',
    left: 12, top: 22,
    width: '80%', height: '70%',
    minWidth: 110, maxWidth: 220,
    minHeight: 60, maxHeight: 110,
    backgroundColor: '#2563eb',
})

panel.addChild(child)
canvas.add(panel)
```

<div data-guide-demo="size-limits"></div>

The dashed outline shows the child's requested size before the limits are applied. The solid rectangle shows its resolved size. Initially, 80% of 300 is 240 px, but `maxWidth: 220` limits the child to 220 px. The height is constrained independently.

| Option                  | Effect                                                |
| ----------------------- | ----------------------------------------------------- |
| `minWidth`, `minHeight` | Preserve a usable minimum even when a parent shrinks. |
| `maxWidth`, `maxHeight` | Limit growth when more space becomes available.       |

Set limits so the minimum is less than or equal to the maximum. A minimum can exceed the space available in a parent. Use [overflow](/docs/overflow/) to control how that content is displayed.

## Padding and margins

Padding adds space inside a block's outer edges. A child's margin reserves space around its outer edges in the parent's layout. The block's `width()` and `height()` return its content dimensions.

<div data-guide-demo="box-spacing"></div>

The blue rectangle shows the content, the green region shows padding, and the orange region shows the space reserved by the margin. Change the values in the property editor to see where each type of spacing is applied.

For a content width of 150 px, padding of 18 px and margin of 14 px on each side:

- The painted width is 150 + 18 + 18 = 186 px.
- The layout width is 186 + 14 + 14 = 214 px.

```ts
const card = new RectangleBlock({
    width: 150,
    height: 68,
    padding: 18,
    margin: 14,
    backgroundColor: '#99f6e4',
})
```

`padding` and `margin` accept a single value, a space-separated length string or a shorthand array.

| Value             | Sides                                                  |
| ----------------- | ------------------------------------------------------ |
| `12`              | All four sides.                                        |
| `[8, 16]`         | 8 px on top and bottom, 16 px on left and right.       |
| `[8, 16, 12]`     | Top, horizontal sides, bottom.                         |
| `[8, 16, 12, 20]` | Top, right, bottom, left.                              |
| `'8px 16px'`      | The same vertical and horizontal spacing as `[8, 16]`. |

Use individual options such as `paddingLeft`, `paddingTop`, `marginRight` or `marginBottom` to update one side. These options also accept supported relative units.
