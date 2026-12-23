---
id: line
title: Line
description: Draw straight lines, Bézier curves, connected paths and attached endpoints.
---

`LineBlock` represents a path made of segments. Each segment has start and end coordinates and can have Bézier control coordinates. A root line uses scene coordinates, and the block derives its bounds from the path.

## Straight lines

Create a line with a stroke color and width, then add a segment with a start and an end.

```ts
import { LineBlock } from '@2flexible/2flex'

const line = new LineBlock({
    lineColor: '#2563eb',
    lineWidth: 5,
    fillColor: 'transparent',
})

line.addControlPointToHead({
    startX: 55,
    startY: 205,
    endX: 305,
    endY: 95,
})

canvas.add(line)
```

Each segment has an ID. Segment IDs are used in the names of their options, so the first segment's coordinates can be updated using `line.set({ 'endX-0': 320 })`.

Edit the start and end coordinates to see how the path's direction and length change.

<div data-guide-demo="line"></div>

## Stroke appearance

Use `lineColor` for the stroke and `lineWidth` for its width. Line blocks also support the drawing options inherited from `ShapeBlock`, such as `lineCap`, `lineJoin` and `lineDash`.

```ts
line.set({
    lineColor: '#0d9488',
    lineWidth: 8,
    lineCap: 'round',
    lineDash: [15, 12],
})
```

A dash pattern is a list of alternating dash and gap lengths in pixels. Set an empty array for a solid line.

<div data-guide-demo="line-stroke"></div>

## Bézier curves

Set `startControlX`, `startControlY`, `endControlX` and `endControlY` to define a cubic Bézier curve. The control points determine the direction and curvature near each endpoint.

```ts
const curve = new LineBlock({
    lineColor: '#2563eb',
    lineWidth: 5,
    fillColor: 'transparent',
    selectable: true,
    draggable: true,
    editable: true,
})

curve.addControlPointToHead({
    startX: 46, startY: 230,
    endX: 314, endY: 230,
    startControlX: 95, startControlY: 57,
    endControlX: 265, endControlY: 57,
    startDraggable: true, endDraggable: true,
    startControllable: true, endControllable: true,
})
```

Drag the curve to move the entire path. Double-click the curve to enter editing mode. Drag the endpoints or control handles, or edit the control coordinates in the inspector. Clicking outside the path exits editing mode.

Use `controlPointsSize`, `controlPointStrokeColor`, `controlPointBackgroundColor` and `controlLineWidth` to customize the native editing handles.

<div data-guide-demo="line-curve"></div>

## Multiple segments

A path can contain several consecutive segments. Each segment begins at the end of the previous segment.

```ts
const path = new LineBlock({
    lineColor: '#2563eb',
    lineWidth: 5,
    fillColor: 'transparent',
})

path.addControlPointToHead({
    startX: 40, startY: 220,
    endX: 125, endY: 220,
})

path.addControlPointToTail({
    startX: 125, startY: 220,
    endX: 125, endY: 86,
})

path.addControlPointToTail({
    startX: 125, startY: 86,
    endX: 270, endY: 86,
})
```

Use `addControlPointToHead()` or `addControlPointToTail()` to extend a path. Use `removeControlPointHead()` or `removeControlPointTail()` to remove a segment. The `addControlPoint()` and `removeControlPoint()` methods also accept segment IDs.

Add and remove segments, or edit the last endpoint.

<div data-guide-demo="line-segments"></div>

## Closed and filled paths

Use `closeLine` to connect the final endpoint to the first point. Set `fillColor` to fill the interior, making the path suitable for polygons and custom shapes.

```ts
path.set({
    closeLine: true,
    fillColor: '#0d9488',
})
```

An open path with a visible fill is implicitly closed for filling. The `closeLine` option controls whether the closing edge is also stroked.

<div data-guide-demo="line-closed"></div>

## Attached endpoints

Attach a line endpoint to another block using `stickyStart` or `stickyEnd`. Each attachment holds a block and optional X and Y offsets from that block's position. The line follows the blocks as they move.

```ts
const connection = new LineBlock({
    lineColor: '#64748b',
    lineWidth: 4,
    fillColor: 'transparent',
})

connection.addControlPointToHead({
    startX: 120, startY: 115,
    endX: 245, endY: 216,
    stickyStart: { block: source, x: 92, y: 29 },
    stickyEnd: { block: target, x: 0, y: 29 },
})

canvas.add(connection, source, target)
```

Drag either of the two blocks to see the line follow its attached endpoints. The inspector displays the resulting scene coordinates.

<div data-guide-demo="line-connections"></div>

For block coordinates and movement, see [Transformations](/docs/transform/) and [Interactions](/docs/interactions/).
