---
id: overflow
title: Overflow and clipping
description: Control how content is displayed and scrolled inside containers.
---

Overflow occurs when a child extends beyond its container. The `overflow` option controls how that content is displayed.

| Value     | Behavior                                           |
| --------- | -------------------------------------------------- |
| `visible` | Allows content to extend beyond the container.     |
| `hidden`  | Clips content at the container boundary.           |
| `scroll`  | Clips content and provides scrollbars.             |
| `auto`    | Clips content and displays scrollbars when needed. |

## Visible and hidden overflow

Use `visible` for content that can extend beyond its parent, such as an annotation. Use `hidden` for bounded panels, image masks and other clipped content.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const parent = new RectangleBlock({
    x: 24, y: 50, width: 205, height: 105,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
})

parent.addChild(new RectangleBlock({
    left: 12, top: 18, width: 285, height: 69,
    backgroundColor: '#2563eb',
}))

canvas.add(parent)
```

The two containers below contain equally sized children. Change the container or child width to compare how visible and hidden overflow handle the same geometry.

<div data-guide-demo="overflow"></div>

## Horizontal scrolling

Use `overflowX` to control horizontal scrolling separately from the vertical axis. This is useful for a strip of cards, a wide timeline or a panel with more columns than available space.

```ts
parent.set({
    overflowX: 'scroll',
    overflowY: 'hidden',
})
```

Drag the scrollbar or edit the scroll distance in the property inspector. Resize the viewport to change how much of the content is visible.

<div data-guide-demo="overflow-horizontal"></div>

## Vertical scrolling

Use `overflowY` for lists or content that grows vertically inside a fixed-height container.

```ts
parent.set({
    overflowX: 'hidden',
    overflowY: 'scroll',
})
```

<div data-guide-demo="overflow-vertical"></div>

To scroll programmatically, set `overflowPositionX` or `overflowPositionY`. The offset is a negative translation of the content from its original position. A value of zero returns the content to its start.

```ts
parent.set({ overflowPositionY: -60 })
```

## Automatic scrollbars

Use `auto` when scrollbars should appear only as content grows beyond the available space. Use `scroll` when the scrollbar should remain visible.

```ts
parent.set({ overflowY: 'auto' })
```

Both panels below contain the same content. Increase the content height to see the scrollbar appear in the automatic panel, or reduce the height to make it fit again.

<div data-guide-demo="overflow-auto"></div>

## Nested clipping

Clipping also applies through a hierarchy. When both an outer and an inner container clip their children, the visible part of a nested child is limited by both boundaries.

```ts
const outer = new RectangleBlock({
    width: 250,
    height: 200,
    overflow: 'hidden',
})

const inner = new RectangleBlock({
    left: 108,
    top: 38,
    width: 170,
    height: 140,
    overflow: 'hidden',
})

outer.addChild(inner)
inner.addChild(new RectangleBlock({
    width: 190,
    height: 125,
    backgroundColor: '#2563eb',
}))
```

Move the inner container and resize its child. The dashed outlines show the boundaries of both clipping containers.

<div data-guide-demo="overflow-nested"></div>

See [Layout Block](/docs/layout/) for arranging content within a container and [Responsiveness](/docs/responsiveness/) for controlling its dimensions.
