---
id: first-scene
title: Quick start
description: Create a canvas, add a block and make it interactive.
---

Start with an existing canvas element in your HTML.

```html
<canvas id="scene"></canvas>
```

Create a 2flex canvas and add a rectangle.

```ts title="main.ts"
import { Canvas, RectangleBlock } from '@2flexible/2flex'

const canvas = new Canvas('scene', 560, 240)

const block = new RectangleBlock({
    x: 190,
    y: 70,
    width: 180,
    height: 100,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    draggable: true,
    selectable: true,
    resizable: true,
    rotatable: true,
    hotLines: true,
})

canvas.add(block)
```

<div data-guide-demo="first-scene"></div>

Drag the rectangle or select it to resize and rotate it. Double-click a value in the property editor to change it, then press Enter to apply or Escape to cancel.

## Update the block

```ts
block.set({ width: 220, backgroundColor: '#0d9488' })
```

Use the same `canvas` and `block` instances in later examples that refer to them. See [blocks](/docs/the-block/) for more about their options.
