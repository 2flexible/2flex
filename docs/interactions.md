---
id: interactions
title: Interactions
description: Enable built-in pointer interactions for moving, selecting, resizing and rotating blocks.
---

Blocks have built-in editing behaviors. Enable the options that match the interaction you want to provide. Change them at runtime to switch between editing and viewing.

| Option       | Behavior                                             |
| ------------ | ---------------------------------------------------- |
| `draggable`  | Moves a block with the pointer.                      |
| `selectable` | Selects a block with pointer input.                  |
| `resizable`  | Changes a block's dimensions using edges or corners. |
| `rotatable`  | Rotates a block by dragging outside its corners.     |
| `hotLines`   | Draws the selection outline and corner handles.      |

## Dragging

Enable `selectable` and `draggable` to move a block by dragging its body.

```ts
block.set({
    selectable: true,
    draggable: true,
    draggableX: true,
    draggableY: true,
})
```

Change `draggableX` or `draggableY` to restrict movement along one axis. The position inspector updates as you drag the block.

<div data-guide-demo="interactions"></div>

Use `onDraggable` to respond while the block is being dragged.

## Selection

Enable `selectable` to make a block respond to selection. Set `hotLines: true` to display its selection outline. Clicking an empty area clears the selection.

```ts
block.set({
    selectable: true,
    hotLines: true,
    hotCornerSize: 8,
    hotCornerStrokeColor: '#2563eb',
    hotCornerBackgroundColor: '#ffffff',
    hotLineStrokeColor: '#2563eb',
    hotLineStrokeWidth: 1,
})
```

Click either block. Disable selection on an individual block or adjust the outline and corner handle sizes. See [Customization](/docs/block-customization/#hotlines-and-selection-handles) for all hotline styling options.

<div data-guide-demo="interaction-selection"></div>

## Resizing

Enable `resizable` and `selectable`. Select the block, then drag an edge or corner to change its width and height. Use the size limits to constrain the native resize behavior.

```ts
block.set({
    selectable: true,
    resizable: true,
    hotLines: true,
    minWidth: 70,
    minHeight: 45,
    maxWidth: 250,
    maxHeight: 180,
})
```

Resize the block and adjust its minimum or maximum dimensions. The inspector displays the resolved size.

<div data-guide-demo="interaction-resize"></div>

Use `onResizable` to respond while resizing. The `horizontalFlipResize` and `verticalFlipResize` options allow a block to mirror when a resize crosses an edge.

## Rotation

Enable `rotatable` and `selectable`. Select the block, move the pointer just outside a corner, and drag around its center to rotate it.

```ts
block.set({
    selectable: true,
    rotatable: true,
    hotLines: true,
    rotationCenter: 'self',
    hotRotatableAreaSize: 22,
    hotRotatableAreaGap: 5,
})
```

`hotRotatableAreaSize` sets the size of the corner interaction area. `hotRotatableAreaGap` sets its distance from the corner. The example marks these areas with dashed outlines.

<div data-guide-demo="interaction-rotation"></div>

Use `onRotatable` to respond while rotating. The native `rotate` value is measured in radians. Use `degreeToRadian()` or `radianToDegree()` to work with degrees.

For programmatic movement, sizing and rotation, see [Transformations](/docs/transform/). For event handlers, see [Events](/docs/events/).
