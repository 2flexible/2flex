---
id: react
title: React
description: Build and manage declarative canvas scenes with React components, state, refs and custom blocks.
---

The React bindings expose 2flex blocks as React components. The `Canvas` component owns the canvas instance and releases it when unmounted. Component props map to block options, and React component nesting creates the corresponding block hierarchy.

## Installation

In an existing React project, install the library and its React bindings.

```bash
npm install @2flexible/2flex @2flexible/2flex-react
```

The bindings support React 18 and later. See [Installation](/docs/install/) for the other package managers.

## Components and props

Import `Canvas` and the block components from `@2flexible/2flex-react`. Pass dimensions, position, appearance and interaction options directly as props.

```tsx
import { Canvas, Rectangle, Text } from '@2flexible/2flex-react'

export function Diagram() {
    return (
        <Canvas width={560} height={335}>
            <Rectangle
                x={62} y={83}
                width={238} height={144}
                backgroundColor="#2563eb"
                draggable selectable hotLines
                borderRadius={11}
            >
                <Text
                    position="relative" left={17} top={15}
                    text="Pump 01" fontSize={22}
                    color="#ffffff"
                />
            </Rectangle>
        </Canvas>
    )
}
```

| Component   | Block class      |
| ----------- | ---------------- |
| `Block`     | `Block`          |
| `Layout`    | `LayoutBlock`    |
| `Rectangle` | `RectangleBlock` |
| `Circle`    | `CircleBlock`    |
| `Line`      | `LineBlock`      |
| `Text`      | `TextBlock`      |
| `Image`     | `ImageBlock`     |
| `Video`     | `VideoBlock`     |

Changes to React props update the existing native blocks. Relative children follow their parent as it moves. Resize the parent through the property inspector, change the label, or drag the parent.

<div data-guide-demo="react-props"></div>

## State and events

Use ordinary React state to drive block options. Native block events map to React event props such as `onClick`, `onMouseDown`, `onMouseMove` and `onDblClick`.

```tsx
import { useState } from 'react'
import { Canvas, Rectangle, Text } from '@2flexible/2flex-react'

export function PumpControl() {
    const [running, setRunning] = useState(false)

    return (
        <Canvas width={560} height={335}>
            <Rectangle
                x={50} y={88}
                width={272} height={145}
                backgroundColor={running ? '#0d9488' : '#64748b'}
                onClick={() => setRunning(value => !value)}
            >
                <Text
                    position="relative" left={18} top={20}
                    text={running ? 'Pump running' : 'Pump stopped'}
                    color="#ffffff"
                />
            </Rectangle>
        </Canvas>
    )
}
```

Click the control to update React state. Both the canvas block and the property inspector reflect the current value.

<div data-guide-demo="react-state"></div>

## Rendering lists and layouts

Render a list of block components with stable React keys. When an item is added, the bindings create its block. Removing an item detaches the block from the scene. Use a `Layout` component to arrange the resulting blocks.

```tsx
<Layout
    x={35} y={76}
    width={306} height={196}
    layout="grid"
    gridTemplateColumns={[95, 95, 95]}
    gridTemplateRows={[87, 87]}
    gap={10}
>
    {items.map(item => (
        <Rectangle
            key={item.id}
            width={95} height={87}
            position="relative"
            backgroundColor={item.color}
        />
    ))}
</Layout>
```

The example adds and removes React components from a grid while its layout updates automatically.

<div data-guide-demo="react-list"></div>

## Native canvas and block instances

`Canvas` accepts `onReady` and a forwarded ref to access the native canvas. A block component's `ref` gives you its underlying block instance.

```tsx
import { useRef } from 'react'
import type { Canvas as CanvasCore, RectangleBlock } from '@2flexible/2flex'

const canvasRef = useRef<CanvasCore | null>(null)
const blockRef = useRef<RectangleBlock | null>(null)

<Canvas ref={canvasRef} width={560} height={335}>
    <Rectangle ref={blockRef} width={200} height={110} />
</Canvas>

// From an application event handler:
canvasRef.current?.flush()
```

Use `useCanvas()` inside a component rendered under a ready `Canvas`. Use `useBlock()` inside an already mounted block to access its parent. Gate components that call these hooks until their corresponding instance exists.

```tsx
import { useEffect, useState } from 'react'
import { Text, useCanvas, useBlock } from '@2flexible/2flex-react'

function ParentReadout({ requestedWidth }: { requestedWidth: number }) {
    const canvas = useCanvas()
    const parent = useBlock()
    const [width, setWidth] = useState(0)

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            canvas.flush()
            setWidth(Math.round(parent.width()))
        })
        return () => cancelAnimationFrame(frame)
    }, [canvas, parent, requestedWidth])

    return <Text text={`Parent width: ${width} px`} />
}
```

The example reads the current width of the parent through its native block instance after each React update.

<div data-guide-demo="react-hooks"></div>

When the `width` or `height` prop of `Canvas` changes, the surface resizes while its scene is retained. The Canvas constructor options are read during mount. Unmounting the component releases the canvas automatically.

## Custom block components

Wrap a custom class with `makeBlockComponent()` to use it declaratively in React. Its registered options become component props.

```tsx
import { ShapeBlock, type ShapeBlockOptions, type OwnOptionAccessors } from '@2flexible/2flex'
import { Canvas, makeBlockComponent } from '@2flexible/2flex-react'

interface MeterOptions extends ShapeBlockOptions {
    value?: number
}

class MeterBlock extends ShapeBlock<MeterOptions> {
    constructor(options: MeterOptions = {}) {
        super(options)
        this.addProperty('value', 40)
    }

    override draw() {
        const ctx = this.context
        if (!ctx) return
        const x = this.x(), y = this.y()
        const w = this.width(), h = this.height()
        ctx.fillStyle = '#e2e8f0'
        ctx.fillRect(x, y, w, h)
        ctx.fillStyle = '#0d9488'
        ctx.fillRect(x, y, w * this.value() / 100, h)
    }
}

interface MeterBlock extends OwnOptionAccessors<MeterOptions, ShapeBlockOptions> {}

const Meter = makeBlockComponent(MeterBlock)

<Canvas width={560} height={335}>
    <Meter x={43} y={94} width={286} height={138} value={40} />
</Canvas>
```

The example uses a custom meter class. Its `value` property changes when React updates the corresponding prop.

<div data-guide-demo="react-custom"></div>

See [Custom blocks](/docs/custom-block/) for implementing the class and [Registry and templates](/docs/custom-blocks/) for installable React-compatible blocks.
