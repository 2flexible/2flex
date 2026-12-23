---
id: custom-drawing
title: Canvas 2D drawing
description: Draw paths, gradients, shadows and clipped artwork inside a ShapeBlock.
---

Use a `ShapeBlock.draw()` callback when a scene needs custom artwork. The callback receives the Canvas 2D drawing context. Use resolved block coordinates so the artwork follows the block when its geometry changes.

## Draw a path

Begin a path, define its geometry, then fill or stroke it. Read the block's appearance options to configure the path directly in the callback.

```ts
import { ShapeBlock } from '@2flexible/2flex'

const shape = new ShapeBlock({
    x: 79, y: 65, width: 210, height: 180,
    fillStyle: '#2563eb',
    strokeStyle: '#1e40af',
    lineWidth: 3,
})

shape.draw((ctx) => {
    const x = shape.x(), y = shape.y()
    const w = shape.width(), h = shape.height()

    ctx.save()
    ctx.fillStyle = shape.fillStyle() ?? '#2563eb'
    ctx.strokeStyle = shape.strokeStyle() ?? '#1e40af'
    ctx.lineWidth = shape.lineWidth() ?? 3
    ctx.beginPath()
    ctx.moveTo(x + w / 2, y + 2)
    ctx.lineTo(x + w - 2, y + h - 2)
    ctx.lineTo(x + 2, y + h - 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
})

canvas.add(shape)
```

Change the block's size or rotation. The drawing follows the transformed block.

<div data-guide-demo="custom-drawing"></div>

## Gradients and shadows

Canvas 2D gradients interpolate colors along a line or around a center. Create the gradient from the block's current geometry and assign it to `fillStyle`. Shadow properties affect the subsequent drawing operation.

```ts
let angle = 45

shape.draw((ctx) => {
    const x = shape.x(), y = shape.y()
    const w = shape.width(), h = shape.height()

    ctx.save()
    const direction = angle * Math.PI / 180
    const cx = x + w / 2, cy = y + h / 2
    const dx = Math.cos(direction) * w / 2
    const dy = Math.sin(direction) * h / 2
    const gradient = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy)
    gradient.addColorStop(0, '#2563eb')
    gradient.addColorStop(1, '#10b981')

    ctx.fillStyle = gradient
    ctx.shadowColor = 'rgba(15, 23, 42, 0.32)'
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 4
    ctx.beginPath()
    ctx.roundRect(x + 20, y + 20, w - 40, h - 40, 20)
    ctx.fill()
    ctx.restore()
})
```

Keep enough space inside the block's bounds for shadows and strokes. The inspector changes the gradient direction, radius and shadow blur.

<div data-guide-demo="drawing-gradient"></div>

## Clipping and context state

Canvas 2D `clip()` restricts subsequent drawing operations to a path. Surround the operation with `save()` and `restore()` so temporary clipping regions, transforms and styles do not affect other drawing operations.

```ts
shape.draw((ctx) => {
    const x = shape.x(), y = shape.y()
    const w = shape.width(), h = shape.height()
    const cx = x + w / 2, cy = y + h / 2

    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, Math.min(w, h) / 2 - 10, 0, Math.PI * 2)
    ctx.clip()

    ctx.fillStyle = '#2563eb'
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = '#0d9488'
    ctx.fillRect(x, y, w / 2, h)
    ctx.restore()
})
```

Adjust or disable the circular clip to see the underlying artwork. The outline is drawn after restoring the context.

<div data-guide-demo="drawing-clip"></div>

## Updating a callback drawing

A normal `block.set()` call schedules a redraw when an option changes. If a callback reads a value held outside the block, use `canvas.demandInvoke(shape)` after updating that value to request a redraw.

```ts
angle = 90
canvas.demandInvoke(shape)
```

For reusable models, register the values as custom block properties. See [custom shapes](/docs/custom-shape/) and the [Canvas performance hints](/docs/canvas/#performance) for managing complex drawings.
