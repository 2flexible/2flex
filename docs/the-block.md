---
id: the-block
title: Block fundamentals
description: Choose, configure, size, nest and style blocks.
---

A block is the basic unit of a 2flex scene. It has options such as position, size and name. Visual blocks add drawing options to this common model.

## Block types

Every built-in block shares the common block options. Choose a class based on what it needs to do.

| Class            | Purpose                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| `Block`          | Geometry, state, parent-child relationships, interaction and animation. |
| `LayoutBlock`    | Arranges child blocks in flex or grid layouts.                          |
| `ShapeBlock`     | Draws custom geometry using Canvas 2D options or a drawing callback.    |
| `RectangleBlock` | Draws rectangles with backgrounds, borders and rounded corners.         |
| `CircleBlock`    | Draws circles, ellipses, sectors and rings.                             |
| `LineBlock`      | Draws straight lines, curves and editable connections.                  |
| `TextBlock`      | Draws labels, formatted text and editable text.                         |
| `ImageBlock`     | Displays images with fitting and cropping options.                      |
| `VideoBlock`     | Displays and controls video directly on the canvas.                     |

For example, use a `LayoutBlock` for a row of controls and a `RectangleBlock` for each control's background. Add a `TextBlock` as a child when a control needs a label.

See [custom shapes](/docs/custom-shape/) to draw new geometry.

## Create a block

```ts
import { RectangleBlock } from '@2flexible/2flex'

const card = new RectangleBlock({
    name: 'card',
    x: 190,
    y: 75,
    width: 180,
    height: 90,
    backgroundColor: '#2563eb',
})

canvas.add(card)
```

## Read and write options

Options expose methods with the same name. Calling a method without an argument reads its resolved value. Use `set()` to update options, schedule a redraw and record the change in canvas history.

```ts
card.width()       // 180
card.set({ width: 240 })
card.set({ x: 160, height: 110 })
```

<div data-guide-demo="block-options"></div>

Use the arrows or double-click a property value to edit the block’s options. Drag or resize the rectangle to update its geometry.

## Units and sizing

A numeric width such as `300` sets a fixed size in scene pixels. A relative width such as `'50%'` uses half of the parent’s width.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const panel = new RectangleBlock({
    x: 24, y: 82,
    width: 300, height: 130,
    backgroundColor: '#e2e8f0',
})

panel.addChild(new RectangleBlock({
    position: 'relative',
    left: 20, top: 42,
    width: '50%', height: 60,
    backgroundColor: '#2563eb',
}))

canvas.add(panel)
```

<div data-guide-demo="units"></div>

The dimension lines show the actual parent and child widths. Change either value in the property editor to see the calculation update.

A relative size is resolved during layout. `width()` returns the resulting numeric width in scene pixels.

Set `minWidth`, `maxWidth`, `minHeight` and `maxHeight` when geometry needs limits. See [responsiveness](/docs/responsiveness/) for more units, size constraints, padding and margins. Utilities such as `degreeToRadian()`, `lerp()` and `clamp()` are exported by the library.

## Parent and child blocks

Add a child to a block when the two belong together. A relative child participates in its parent’s layout and follows the parent as it moves.

```ts
import { RectangleBlock, TextBlock } from '@2flexible/2flex'

const panel = new RectangleBlock({
    x: 85, y: 55, width: 200, height: 130,
    backgroundColor: '#2563eb',
    draggable: true, selectable: true,
})

panel.addChild(new TextBlock({
    position: 'relative',
    left: 20, top: 24,
    text: 'Pump 01', fontSize: 18, color: 'white',
}))

canvas.add(panel)
```

<div data-guide-demo="nesting"></div>

Use `parent.removeChild(child)` to detach a child, and `canvas.remove(parent)` to remove the parent from the scene. A [layout block](/docs/layout/) can position its children automatically.

## Appearance

`ShapeBlock` exposes Canvas 2D drawing properties as block options. 2flex applies them to its drawing context when the shape renders. Built-in shapes also expose their own appearance options.

### Drawing with options

Create geometry and configure its fill, stroke and opacity directly on the block.

```ts
import { ShapeBlock } from '@2flexible/2flex'

const shape = new ShapeBlock({
    x: 115, y: 65,
    width: 180, height: 110,
    rect: { x: 0, y: 0, width: 180, height: 110 },
    fillStyle: '#2563eb',
    fill: { fill: true },
    strokeStyle: '#1e3a8a',
    stroke: { stroke: true },
    lineWidth: 4,
    lineDash: [10, 6],
    globalAlpha: 1,
})

canvas.add(shape)
```

<div data-guide-demo="appearance"></div>

Use `set()` to edit these options. The canvas redraws the shape with the updated context properties.

| Options                                                       | Controls                |
| ------------------------------------------------------------- | ----------------------- |
| `fillStyle`, `strokeStyle`                                    | Fill and outline colors |
| `lineWidth`, `lineDash`, `lineCap`, `lineJoin`                | Stroke appearance       |
| `globalAlpha`, `globalCompositeOperation`                     | Opacity and composition |
| `shadowColor`, `shadowBlur`, `shadowOffsetX`, `shadowOffsetY` | Shadows                 |
| `linearGradient`, `radialGradient`, `colorStops`              | Gradient fills          |
| `blur`, `brightness`, `contrast`, `saturate`                  | Drawing filters         |

### Drawing with a callback

Use `draw()` for custom paths or more complex drawing logic. Its callback receives the Canvas 2D context, so you can call native drawing methods and set context styles directly.

```ts
const custom = new ShapeBlock({ x: 190, y: 65, width: 180, height: 110 })

custom.draw((context) => {
    context.beginPath()
    context.roundRect(custom.x(), custom.y(), 180, 110, 16)
    context.fillStyle = '#0d9488'
    context.fill()
    context.strokeStyle = '#134e4a'
    context.lineWidth = 4
    context.stroke()
})

canvas.add(custom)
```

Set the styles used by the callback on its context. See [custom drawing](/docs/custom-drawing/) and [custom shapes](/docs/custom-shape/) for reusable drawing behavior.
