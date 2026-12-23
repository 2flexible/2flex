---
id: transform
title: Transformations
description: Understand coordinates, position blocks and change their geometry and orientation.
---

A block has a position, size and orientation in the scene. Its position mode determines how it responds to its parent or the viewport.

## Coordinate systems

The scene starts at `(0, 0)` in the top-left corner. X increases to the right and Y increases downwards.

- **Local coordinates** describe placement within a parent. A relative child uses offsets such as `left` and `top` from its position in the parent's layout.
- **Scene coordinates** describe the resolved position of a block in the scene. The block's `x()` and `y()` return these coordinates.
- **Canvas coordinates** describe the position in pixels after applying the viewport's translation and zoom.

Change the parent's position and the child's local offsets to see how the resolved scene and canvas coordinates change.

<div data-guide-demo="coordinates"></div>

With a viewport of `{ tx: 30, ty: 20, scale: 2 }`, a scene point at `(50, 40)` appears at canvas position `(130, 100)`.

```ts
const screenX = canvas.view.tx + sceneX * canvas.view.scale
const screenY = canvas.view.ty + sceneY * canvas.view.scale
```

Use `canvas.getCursorPosition(event)` to convert pointer coordinates into scene coordinates.

## Positioning

The `position` option controls how a block is placed. Each mode has its own relationship with the parent layout or viewport.

### Relative

Relative children participate in the parent's layout. Use `left` and `top` to offset their assigned positions. When the parent moves, its relative children move with it.

```ts
const child = new RectangleBlock({
    position: 'relative',
    left: 18,
    top: 34,
    width: 100,
    height: 52,
})

parent.addChild(child)
```

Move the parent or change the blue child's offsets. Its scene position also accounts for the preceding block in the parent's layout.

<div data-guide-demo="position-relative"></div>

### Absolute

An absolute block uses scene coordinates directly. Even when added as a child, its position is independent of its parent's layout.

```ts
const child = new RectangleBlock({
    position: 'absolute',
    x: 140,
    y: 106,
    width: 100,
    height: 52,
})

parent.addChild(child)
```

Move the parent to see the blue block retain its scene position.

<div data-guide-demo="position-absolute"></div>

### Fixed

A fixed block is anchored to the canvas viewport with edge offsets such as `left`, `top`, `right` and `bottom`. This is useful for controls that should stay visible as the camera pans.

```ts
const control = new RectangleBlock({
    position: 'fixed',
    left: 24,
    top: 24,
    width: 114,
    height: 42,
})

canvas.add(control)
```

Pan the camera or change the edge offsets. The blue block stays anchored to the viewport while scene content moves.

<div data-guide-demo="position-fixed"></div>

### Sticky

A sticky block follows its normal position until it reaches a specified edge. It then stays at that edge as the scene pans or its scrollable container scrolls.

```ts
const marker = new RectangleBlock({
    position: 'sticky',
    x: 150,
    y: 82,
    left: 24,
    width: 114,
    height: 42,
})

canvas.add(marker)
```

Pan the camera to move the blue block towards the left edge. When it reaches the configured offset, its canvas position stops moving.

<div data-guide-demo="position-sticky"></div>

See [layout](/docs/layout/) for automatic placement and [overflow](/docs/overflow/) for scrolling containers.

## Block transformations

Translation changes a block's position, rotation turns it around a pivot, and resizing changes its dimensions. Flipping mirrors the block along an axis.

| Option                                       | Effect                                              |
| -------------------------------------------- | --------------------------------------------------- |
| `x`, `y`                                     | Move the block in the scene.                        |
| `width`, `height`                            | Change its dimensions.                              |
| `rotate`                                     | Rotate the block in radians.                        |
| `rotationCenter`                             | Choose the block itself or its parent as the pivot. |
| `rotationCenterX`, `rotationCenterY`         | Adjust the pivot coordinates.                       |
| `horizontalFlipResize`, `verticalFlipResize` | Allow a resize across an edge to mirror the block.  |
| `scale`                                      | Apply a scale factor to the block's geometry.       |

```ts
import { degreeToRadian } from '@2flexible/2flex'

block.set({
    x: 110,
    y: 100,
    width: 160,
    height: 90,
    rotate: degreeToRadian(30),
    rotationCenter: 'self',
})
```

Change the block's position, size, angle and pivot in the inspector. Drag, resize or rotate the selected block directly. The uniform size control adjusts both dimensions proportionally, and the flip controls mirror it.

<div data-guide-demo="transform"></div>

The block's transformation affects its geometry. Changing `canvas.view.scale` zooms the entire scene. See [the viewport](/docs/canvas/#viewport-and-camera) and [interactions](/docs/interactions/).
