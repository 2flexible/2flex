---
id: circle
title: Circle
description: Draw circles, ellipses, sectors, rings and circular gauges.
---

`CircleBlock` draws a circle or ellipse inside its bounds. Change the dimensions, angular range and inner radius to build different circular shapes.

## Circle geometry and fill

Set equal `width` and `height` values for a circle. Its diameter follows those dimensions, and its radius is half the diameter. The `x` and `y` options position its bounding box.

```ts
import { CircleBlock } from '@2flexible/2flex'

const circle = new CircleBlock({
    x: 85, y: 61,
    width: 190, height: 190,
    backgroundColor: '#2563eb',
})

canvas.add(circle)
```

The background color accepts hexadecimal and RGBA values. The fill opacity can be set with the alpha component of an RGBA color. The examples use `hotLineStrokeWidth: 0` so the circle's drawn radius matches its measured bounds.

<div data-guide-demo="circle"></div>

## Ellipses

Set different widths and heights to form an ellipse. The horizontal radius follows the width, and the vertical radius follows the height.

```ts
const ellipse = new CircleBlock({
    x: 56, y: 84,
    width: 248,
    height: 144,
    backgroundColor: '#0d9488',
})
```

Change the width and height independently. The dashed bounding box and center axes show how the ellipse fits its dimensions.

<div data-guide-demo="circle-ellipse"></div>

## Sectors and angles

Use `startAngle` and `endAngle` to define an angular range. The angles are measured in radians and increase clockwise from the right-hand axis. The default range is `0` to `2 * Math.PI`, which draws a full circle.

```ts
import { degreeToRadian } from '@2flexible/2flex'

const sector = new CircleBlock({
    width: 182,
    height: 182,
    startAngle: degreeToRadian(30),
    endAngle: degreeToRadian(230),
    backgroundColor: '#2563eb',
})
```

The difference between the start and end angles defines the sector's sweep. Use `degreeToRadian()` to specify angles in degrees.

<div data-guide-demo="circle-sector"></div>

## Rings and inner radius

Set `innerRadius` to create a hole in a circular shape. Use an inner radius of zero for a filled sector or circle. A circular ring has a thickness equal to the difference between its outer radius and inner radius.

```ts
const ring = new CircleBlock({
    width: 196,
    height: 196,
    startAngle: 0,
    endAngle: 2 * Math.PI,
    innerRadius: 57,
    backgroundColor: '#0d9488',
})
```

Increase the inner radius to make the ring thinner. Keep it smaller than the outer radius.

<div data-guide-demo="circle-ring"></div>

## Borders

Use the `border` tuple to set the outline width, style and color. Its stroke follows the circular or elliptical path.

```ts
const outlinedCircle = new CircleBlock({
    width: 196,
    height: 196,
    backgroundColor: '#e2e8f0',
    border: [7, 'solid', '#1e3a8a'],
})
```

Set a transparent border color to hide the outline. The current circle renderer draws a solid stroke.

<div data-guide-demo="circle-border"></div>

## Circular progress indicators

Combine a background ring sector and a foreground sector to display progress. Calculate the foreground end angle from the start angle, available sweep and progress value.

```ts
const start = degreeToRadian(135)
const sweep = degreeToRadian(270)

const options = {
    x: 75, y: 51,
    width: 210,
    height: 210,
    innerRadius: 79,
    startAngle: start,
}

const track = new CircleBlock({
    ...options,
    endAngle: start + sweep,
    backgroundColor: '#e2e8f0',
})

const progress = new CircleBlock({
    ...options,
    endAngle: start + sweep * 0.68,
    backgroundColor: '#2563eb',
})

canvas.add(track, progress)
```

Change the value, start angle, available sweep or inner radius to explore different gauge shapes.

<div data-guide-demo="circle-gauge"></div>

See [Transformations](/docs/transform/) for block rotation and sizing, or [Animations](/docs/animation/) to animate a circular indicator.
