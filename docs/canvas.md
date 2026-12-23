---
id: canvas
title: Canvas
description: Create and manage the canvas, viewport, scene, history and saved diagrams.
---

A `Canvas` owns the scene, renders its blocks, handles input and maintains the viewport. Blocks retain their own geometry while the canvas decides which part of the scene is visible.

## Canvas lifecycle

Create a canvas from an existing HTML canvas element, or pass its ID to the `Canvas` constructor. The dimensions are logical canvas pixels and the library handles the display's pixel density.

```ts
import { Canvas } from '@2flexible/2flex'

const element = document.querySelector<HTMLCanvasElement>('#scene')!
const canvas = Canvas.fromElement(element, 800, 480, {
    zoomType: 'point',
    fps: 60,
})

canvas.resize(640, 360)
canvas.flush()
```

`resize()` changes the drawing surface while keeping the scene. The rendering loop processes queued changes automatically. Use `flush()` to apply them immediately before reading updated geometry or exporting data.

Call `destroy()` when the canvas is no longer needed. It releases the render loop and listeners. Create a new `Canvas` when mounting the interface again.

<div data-guide-demo="canvas"></div>

## Viewport and camera

The viewport stores a translation (`tx`, `ty`) in canvas pixels and a uniform zoom factor (`scale`). Changing these values moves the visible scene while preserving the blocks' positions and dimensions.

```ts
canvas.view = { tx: 40, ty: 20, scale: 1.5 }
canvas.flush()
```

At a scale of `1.5`, a block with a width of 100 scene pixels occupies 150 canvas pixels. Set initial camera values with `positionX`, `positionY` and `positionZ` when constructing a canvas.

| Input         | Effect                                                 |
| ------------- | ------------------------------------------------------ |
| Ctrl + wheel  | Zoom the focused canvas.                               |
| Wheel         | Pan vertically when keyboard movement is enabled.      |
| Shift + wheel | Pan horizontally.                                      |
| Space + drag  | Pan the focused canvas when mouse movement is enabled. |

`zoomType: 'point'` zooms around the pointer. The `'center'` mode zooms around the canvas center. Use `zoomSpeed`, `zoomInvSpeed` and `moveSpeed` to configure these inputs.

<div data-guide-demo="viewport"></div>

### Cursor coordinates

Use `canvas.getCursorPosition(event)` to convert a mouse or wheel event into scene coordinates. This accounts for the canvas element's position, viewport translation and zoom.

```ts
canvas.canvas.addEventListener('mousemove', (event) => {
    const { x, y } = canvas.getCursorPosition(event)
})
```

For a position expressed in scene coordinates, convert to canvas pixels with `canvasX = x * canvas.view.scale + canvas.view.tx` and the equivalent formula for Y. Move the pointer inside the example to see both coordinates.

<div data-guide-demo="canvas-pointer"></div>

## Scene management

Add one or more blocks as roots of the scene. Define a `name` to identify a block, then use `find()` to retrieve it or `remove()` to remove it.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const pump = new RectangleBlock({
    name: 'pump',
    x: 40,
    y: 40,
    width: 80,
    height: 60,
    backgroundColor: '#0d9488',
})

canvas.add(pump)
canvas.flush()

const [found] = canvas.find({ name: 'pump' })
found?.set({ x: 140 })
canvas.remove(pump)
```

Pass multiple blocks to `canvas.add()` or `canvas.remove()`. Use the same block references when removing them. `clearRect()` clears canvas pixels, while `remove()` removes blocks from the scene.

<div data-guide-demo="scene"></div>

### Finding blocks

`canvas.find()` queries the entire scene, including nested blocks. Use `findChilds()` on a parent to restrict the search to its descendants. Query options are matched against the current block values.

```ts
const sensors = canvas.find({ name: 'sensor' })
const panelSensors = panel.findChilds({ name: 'sensor' })
```

Try searching for sensors or valves across the canvas or within Panel A. Matching blocks remain highlighted.

<div data-guide-demo="canvas-queries"></div>

### Paint order and visibility

Use `zIndex` to control the stacking order of overlapping blocks. A higher value paints above lower values in the same stacking context. Blocks with equal stacking order follow their scene order. Use `hidden` to toggle a block's visibility while keeping its scene data.

```ts
pump.set({ zIndex: 3, hidden: false })
```

<div data-guide-demo="canvas-stacking"></div>

## History

Canvas history tracks editing actions when `history` is enabled. Configure its capacity with `historySize`, and call `undo()` or `redo()` from your application controls.

```ts
const canvas = new Canvas('scene', 800, 480, {
    history: true,
    historySize: 100,
})

pump.set({ x: 140 })
canvas.flush()

canvas.undo()
canvas.redo()
```

The focused canvas also supports Ctrl + Z and Ctrl + Shift + Z. Move the block several times and undo or redo each change.

<div data-guide-demo="history"></div>

## Save and restore scenes

`canvas.export()` serializes canvas settings, block options and the scene hierarchy to JSON. Store the string in a file, local storage or your application's data store. Use `canvas.load()` to restore it.

```ts
const saved = canvas.export()
localStorage.setItem('diagram', saved)

const stored = localStorage.getItem('diagram')
if (stored) canvas.load(stored)
```

Built-in block classes are registered automatically. Register any custom block classes before loading a scene that uses them.

```ts
canvas.registerBlocks(MyCustomBlock)
canvas.load(saved)
```

Keep media URLs and custom behavior available when restoring a scene. JavaScript callbacks must be supplied by the application. Save the preview, move or add a block, and restore the saved state.

<div data-guide-demo="serialization"></div>

## Canvas options

The options passed to `Canvas` or `Canvas.fromElement()` configure the rendering surface and how it responds to input.

| Options                                          | Purpose                                                                      |
| ------------------------------------------------ | ---------------------------------------------------------------------------- |
| `positionX`, `positionY`, `positionZ`            | Initial viewport translation and zoom.                                       |
| `zoomType`, `zoomSpeed`, `zoomInvSpeed`          | Zoom origin and scale factors.                                               |
| `keyboardMovement`, `mouseMovement`, `moveSpeed` | Wheel panning, Space-dragging and movement distance.                         |
| `history`, `historySize`                         | Editing history and its capacity.                                            |
| `fps`                                            | Target rendering frequency.                                                  |
| `tileSize`                                       | Size of the render tiles in pixels.                                          |
| `maxQuality`, `qualitySettleDelay`               | Maximum raster quality and delay for refinement after zooming.               |
| `clipToViewport`                                 | Limits rasterization to the visible part of the canvas in scroll containers. |

Use `canvas.context` to access the native drawing context, and `changeCursor()` or `resetCursor()` to control the cursor appearance. Read the current raster scale from `canvas.renderScale`.

## Performance

2flex renders the scene in tiles and tracks invalidated blocks. A drawing-only animation can update its affected region while block geometry and layout stay unchanged. Animating positions, sizes and layout properties may require recalculating other blocks.

### Limit animation work

Use native animation properties and callbacks to keep animation state with the relevant block. Update values that actually change, and stop or remove animations when they are no longer needed.

```ts
const animationId = block.animate({
    backgroundColor: ['#0d9488', '#b9e4dc', '#0d9488'],
    duration: 1000,
    iterations: Infinity,
    autoStart: true,
})

// When the effect is no longer needed:
block.removeAnimation(animationId)
```

The example lets you change the number of scene blocks and animate one block or all of them. Each block retains its original geometry. The inspector reports the number of active animations. Use browser performance tools to measure the actual frame timing.

<div data-guide-demo="performance"></div>

### Rendering hints

- Keep paths, shadows and strokes inside the block's bounds so invalidation covers its artwork.
- Cache paths or reusable geometry when their dimensions and parameters stay constant. Recalculate gradients and image data only when their inputs change.
- Use registered properties with `set()` and native animations so rendering invalidation follows option changes.
- Batch related changes in a single `set()` call and let the canvas process its render queue. Use `flush()` when an immediate result is required.
- Pause unused animations and videos, remove blocks that are no longer needed, and call `destroy()` when a canvas is unmounted.
- Profile real scenes during idle animation, dragging and zooming. Compare rendering, scripting, and frame duration in the browser's performance profiler.

### Canvas rendering settings

```ts
const canvas = new Canvas('scene', 800, 480, {
    fps: 60,
    tileSize: 256,
    maxQuality: 2,
    qualitySettleDelay: 150,
    clipToViewport: true,
})
```

`fps` sets the target drawing frequency. `tileSize` affects the area and number of tiles that need rasterization. `maxQuality` caps render density and `qualitySettleDelay` controls when the canvas refines rendering after zooming. `clipToViewport` limits rasterization to the visible canvas region in the page and scroll containers. Tune these options using measurements from your own scene.

See the [Canvas API reference](/api/canvas/) for the complete class and option list.
