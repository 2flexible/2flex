---
id: block-customization
title: Customization
description: Style block appearance, selection hotlines, interaction areas and pointer feedback.
---

Configure the appearance and interaction feedback of a block through its options. Update these options at runtime using `set()`.

## Block appearance

Individual shapes expose styling options. A `RectangleBlock` supports per-side borders, corner radii and background colors.

```ts
const card = new RectangleBlock({
    width: 210,
    height: 120,
    backgroundColor: '#2563eb',
    border: [2, 'solid', '#1e40af'],
    borderRadius: 16,
})
```

<div data-guide-demo="customization-appearance"></div>

Change the fill, border and radius in the property editor. Use `[topLeft, topRight, bottomRight, bottomLeft]` for individual corner radii and `borderTop`, `borderRight`, `borderBottom`, `borderLeft` for individual sides.

See [Rectangle](/docs/rectangle/) and [ShapeBlock drawing](/docs/the-block/#appearance) for shape-specific options and drawing effects.

## Drawing effects

Use a `ShapeBlock` to configure Canvas 2D styles, including opacity and shadows. Leave space around the path for the effect within the block’s bounds.

```ts
const shape = new ShapeBlock({
    width: 328,
    height: 218,
    rect: { x: 55, y: 49, width: 214, height: 120 },
    fillStyle: '#2563eb',
    fill: { fill: true },
    globalAlpha: 0.9,
    shadowColor: 'rgba(51, 65, 85, 0.65)',
    shadowBlur: 12,
    shadowOffsetX: 4,
    shadowOffsetY: 8,
})
```

<div data-guide-demo="customization-effects"></div>

Change the opacity, shadow color, blur, or offsets. See [Canvas 2D drawing](/docs/custom-drawing/) for gradients and further drawing options.

## Hotlines and selection handles

Enable `selectable` and `hotLines` to display an outline and corner handles when a block is selected. Style the outline and the handles independently.

```ts
block.set({
    selectable: true,
    resizable: true,
    hotLines: true,
    hotLineStrokeColor: '#7c3aed',
    hotLineStrokeWidth: 2,
    hotCornerSize: 12,
    hotCornerRadius: 4,
    hotCornerStrokeWidth: 2,
    hotCornerStrokeColor: '#7c3aed',
    hotCornerBackgroundColor: '#ffffff',
})
```

<div data-guide-demo="customization-hotlines"></div>

Select the rectangle in the preview. Increase the handle size or radius, change its fill or outline color, or customize the selection outline itself.

| Option                                         | Purpose                                   |
| ---------------------------------------------- | ----------------------------------------- |
| `hotLines`                                     | Shows selection feedback.                 |
| `hotLineStrokeColor`, `hotLineStrokeWidth`     | Selection outline color and thickness.    |
| `hotCornerSize`, `hotCornerRadius`             | Size and roundness of each corner handle. |
| `hotCornerStrokeColor`, `hotCornerStrokeWidth` | Handle outline color and thickness.       |
| `hotCornerBackgroundColor`                     | Handle fill color.                        |

## Interaction areas

The visible handles and the pointer-sensitive resize and rotation areas have separate options. Customize their size and distance from the block's edges to make interaction easier.

```ts
block.set({
    resizable: true,
    rotatable: true,
    hotResizableAreaSize: 18,
    hotResizableAreaGap: 1,
    hotRotatableAreaSize: 24,
    hotRotatableAreaGap: 5,
})
```

<div data-guide-demo="customization-hit-areas"></div>

Blue areas show where resizing starts. Orange areas show where rotation starts. Select the block and drag in either area to test the behavior. The shaded regions in this example visualize the native hit areas for clarity.

Enable specific handles using `resizableTop`, `resizableRight`, `resizableBottom`, `resizableLeft` and the corresponding corner options. The four `rotatableTopLeft`, `rotatableTopRight`, `rotatableBottomLeft` and `rotatableBottomRight` options control which corners accept rotation. See [Interactions](/docs/interactions/) for dragging, resizing and rotation.

## Hover and pressed styles

Use block events to update visual styles in response to pointer input. Call `canvas.changeCursor()` to choose a cursor, and `canvas.resetCursor()` when the pointer leaves.

```ts
button.mouseenter(() => {
    button.set({ backgroundColor: '#0d9488' })
    canvas.changeCursor('pointer')
})

button.mousedown(() => {
    button.set({ backgroundColor: '#115e59' })
})

button.mouseup(() => {
    button.set({ backgroundColor: '#0d9488' })
})

button.mouseleave(() => {
    button.set({ backgroundColor: '#2563eb' })
    canvas.resetCursor()
})
```

<div data-guide-demo="customization-states"></div>

Hover or press the button to see the configured styles. Set the colors and cursor in the inspector. See [Events](/docs/events/) to respond to additional input.
