---
id: custom-block
title: Custom blocks
description: Create reusable block classes with their own options, interactions and animations.
---

A custom block is a class built on top of an existing 2flex block. Use it to encapsulate a visual model and the state or behavior shared by its instances. It inherits the sizing, positioning, layout and interaction options of its base class.

## Define a reusable block

Extend a suitable block class. Register additional options with `addProperty()` in the constructor and define their TypeScript accessors with `OwnOptionAccessors`.

```ts
import {
    ShapeBlock,
    type ShapeBlockOptions,
    type OwnOptionAccessors,
} from '@2flexible/2flex'

interface StatusBlockOptions extends ShapeBlockOptions {
    running?: boolean
}

class StatusBlock extends ShapeBlock<StatusBlockOptions> {
    constructor(options: StatusBlockOptions) {
        super(options)
        this.addProperty('running', false)
    }

    override draw() {
        const ctx = this.context
        if (!ctx) return

        ctx.fillStyle = this.running() ? '#0d9488' : '#64748b'
        ctx.fillRect(this.x(), this.y(), this.width(), this.height())
    }
}

interface StatusBlock extends OwnOptionAccessors<
    StatusBlockOptions, ShapeBlockOptions
> {}
```

Create instances just as you would create any built-in block. Each instance has independent option values.

```ts
const pumpA = new StatusBlock({
    x: 26, y: 112, width: 151, height: 80,
    running: true,
})

const pumpB = new StatusBlock({
    x: 196, y: 112, width: 151, height: 80,
    running: false,
})

canvas.add(pumpA, pumpB)
pumpB.set({ running: true })
```

The styled indicators below share one class and each has its own `running` state.

<div data-guide-demo="custom-block"></div>

## Keep interaction inside the class

Use native block events to define behavior once. A counter can update a registered `count` option whenever it is clicked. Expose methods to let external controls operate on the same state.

```ts
interface CounterBlockOptions extends ShapeBlockOptions {
    count?: number
    step?: number
}

class CounterBlock extends ShapeBlock<CounterBlockOptions> {
    constructor(options: CounterBlockOptions) {
        super(options)
        this.addProperty('count', 0)
        this.addProperty('step', 1)
        this.click(() => this.increment())
    }

    increment() {
        this.set({ count: this.count() + this.step() })
    }

    reset() {
        this.set({ count: 0 })
    }

    override draw() {
        const ctx = this.context
        if (!ctx) return

        ctx.fillStyle = '#eff6ff'
        ctx.fillRect(this.x(), this.y(), this.width(), this.height())
        ctx.fillStyle = '#334155'
        ctx.font = '32px sans-serif'
        ctx.fillText(String(this.count()), this.x() + 20, this.y() + 50)
    }
}

interface CounterBlock extends OwnOptionAccessors<
    CounterBlockOptions, ShapeBlockOptions
> {}
```

Click the counter itself or change its options in the property inspector. Any instance receives the same click behavior from its class.

<div data-guide-demo="custom-interaction"></div>

## Animate custom properties

Registered properties can also be used as animation keyframes. A class can expose playback methods so animation behavior stays with each instance.

```ts
interface PulseBlockOptions extends ShapeBlockOptions {
    level?: number
}

class PulseBlock extends ShapeBlock<PulseBlockOptions> {
    #animationId?: string

    constructor(options: PulseBlockOptions) {
        super(options)
        this.addProperty('level', 0.2)
    }

    play() {
        if (this.#animationId) {
            this.animationStart(this.#animationId)
            return
        }

        this.#animationId = this.animate({
            level: [0.2, 1, 0.2],
            duration: 1300,
            iterations: Infinity,
            autoStart: true,
        })
    }

    pause() {
        if (this.#animationId) this.animationStop(this.#animationId)
    }

    override draw() {
        const ctx = this.context
        if (!ctx) return

        const radius = Math.min(this.width(), this.height()) / 2
        ctx.beginPath()
        ctx.arc(this.x() + this.width() / 2,
            this.y() + this.height() / 2,
            radius * this.level(), 0, Math.PI * 2)
        ctx.fillStyle = '#2563eb'
        ctx.fill()
    }
}

interface PulseBlock extends OwnOptionAccessors<
    PulseBlockOptions, ShapeBlockOptions
> {}
```

The pulse changes only its drawing state while its block dimensions stay constant. Play or pause it through the instance's methods. Use `removeAnimation()` to dispose of an animation that is no longer needed.

<div data-guide-demo="custom-animation"></div>

## Register and restore a custom block

Register the constructor with the canvas before loading a payload containing its class. Registered property values are stored with the scene. The constructor recreates the behavior when a new instance is loaded.

```ts
canvas.registerBlocks(StatusBlock, CounterBlock, PulseBlock)
const saved = canvas.export()
canvas.load(saved)
```

Use [custom shapes](/docs/custom-shape/) for reusable drawing geometry and [animations](/docs/animation/) for animation playback options.
