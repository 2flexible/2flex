---
id: custom-shape
title: Custom shapes
description: Build reusable geometry with ShapeBlock and its resolved dimensions.
---

Extend `ShapeBlock` to draw geometry specific to an application. The canvas calls the shape's `draw()` method when it needs to render. The context is a Canvas 2D drawing context and the inherited block options handle transforms, positioning and interaction.

## Draw from resolved geometry

Read the block's `x()`, `y()`, `width()` and `height()` inside `draw()`. These are its current resolved scene coordinates and dimensions. A triangle can derive its three points directly from its bounds.

```ts
import { ShapeBlock, type ShapeBlockOptions, type OwnOptionAccessors } from '@2flexible/2flex'

class TriangleBlock extends ShapeBlock {
    override draw() {
        const ctx = this.context
        if (!ctx) return

        const x = this.x(), y = this.y()
        const w = this.width(), h = this.height()

        ctx.save()
        ctx.fillStyle = this.fillStyle() ?? '#0d9488'
        ctx.strokeStyle = this.strokeStyle() ?? '#115e59'
        ctx.lineWidth = this.lineWidth() ?? 3
        ctx.beginPath()
        ctx.moveTo(x + w / 2, y + 2)
        ctx.lineTo(x + w - 2, y + h - 2)
        ctx.lineTo(x + 2, y + h - 2)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
    }
}

const triangle = new TriangleBlock({
    x: 78, y: 65, width: 210, height: 180,
    fillStyle: '#0d9488',
    strokeStyle: '#115e59',
    lineWidth: 3,
    draggable: true,
    selectable: true,
    hotLines: true,
    resizable: true,
    rotatable: true,
})

canvas.add(triangle)
```

Use the inherited appearance accessors to style the path. The canvas applies the block transformations. Drag, resize or rotate the triangle using standard block interactions.

<div data-guide-demo="custom-shape"></div>

## Parameterized paths

Register properties that describe a shape's geometry. This polygon uses the number of outer points and an inner radius ratio. A ratio of `1` produces a regular polygon, while smaller ratios produce a star.

```ts
interface PolygonBlockOptions extends ShapeBlockOptions {
    points?: number
    innerRatio?: number
}

class PolygonBlock extends ShapeBlock<PolygonBlockOptions> {
    constructor(options: PolygonBlockOptions) {
        super(options)
        this.addProperty('points', 5)
        this.addProperty('innerRatio', 0.6)
    }

    override draw() {
        const ctx = this.context
        if (!ctx) return

        const x = this.x() + this.width() / 2
        const y = this.y() + this.height() / 2
        const radius = Math.min(this.width(), this.height()) / 2 - 2
        const n = Math.max(3, Math.round(this.points()))
        const ratio = Math.max(0.15, Math.min(1, this.innerRatio()))
        const vertices = ratio < 1 ? n * 2 : n

        ctx.save()
        ctx.fillStyle = this.fillStyle() ?? '#7c3aed'
        ctx.strokeStyle = this.strokeStyle() ?? '#5b21b6'
        ctx.lineWidth = this.lineWidth() ?? 3
        ctx.beginPath()
        for (let i = 0; i < vertices; i++) {
            const angle = -Math.PI / 2 + i * Math.PI * 2 / vertices
            const r = ratio < 1 && i % 2 === 1 ? radius * ratio : radius
            const px = x + Math.cos(angle) * r
            const py = y + Math.sin(angle) * r
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
    }
}

interface PolygonBlock extends OwnOptionAccessors<
    PolygonBlockOptions, ShapeBlockOptions
> {}
```

Change the point count and inner radius ratio to generate different closed paths from the same class.

<div data-guide-demo="custom-polygon"></div>

## Combine geometry in one shape

A shape can draw several related elements together. A dial uses an arc for its track, a shorter arc for the current value, and a needle and text readout derived from the same property.

```ts
interface DialBlockOptions extends ShapeBlockOptions {
    value?: number
}

class DialBlock extends ShapeBlock<DialBlockOptions> {
    constructor(options: DialBlockOptions) {
        super(options)
        this.addProperty('value', 65)
    }

    override draw() {
        const ctx = this.context
        if (!ctx) return

        const x = this.x() + this.width() / 2
        const y = this.y() + this.height() / 2
        const radius = Math.min(this.width(), this.height()) / 2 - 15
        const start = Math.PI * 0.75
        const sweep = Math.PI * 1.5
        const progress = Math.max(0, Math.min(100, this.value())) / 100

        ctx.save()
        ctx.lineWidth = 13
        ctx.lineCap = 'round'
        ctx.strokeStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.arc(x, y, radius, start, start + sweep)
        ctx.stroke()

        ctx.strokeStyle = '#0d9488'
        ctx.beginPath()
        ctx.arc(x, y, radius, start, start + sweep * progress)
        ctx.stroke()
        ctx.restore()
    }
}

interface DialBlock extends OwnOptionAccessors<
    DialBlockOptions, ShapeBlockOptions
> {}
```

The instrument below adds ticks, a needle and a percentage readout to this arc geometry. Updating `value` keeps all these elements synchronized.

<div data-guide-demo="custom-dial"></div>

Keep strokes, effects and paths within the block's bounds. Register new shape classes before restoring a serialized scene. See [custom blocks](/docs/custom-block/) for option definitions and state, and [Canvas 2D drawing](/docs/custom-drawing/) for drawing context techniques.
