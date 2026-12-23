---
id: image
title: Image
description: Load, fit and clip images in the canvas scene.
---

`ImageBlock` renders a raster or vector image as part of the canvas. It accepts a URL or a Canvas 2D image source, such as a loaded `HTMLImageElement`, `HTMLCanvasElement` or `ImageBitmap`.

## Image sources

Pass an image URL to `source` and set the dimensions of the block. The image loads asynchronously and the block redraws when it is ready.

```ts
import { ImageBlock } from '@2flexible/2flex'

const image = new ImageBlock({
    x: 24,
    y: 57,
    width: 328,
    height: 225,
    source: '/guide-media/forearm-scorpion.png',
    objectFit: 'scale-down',
})

canvas.add(image)
```

PNG images retain their raster resolution. SVG images can also be drawn from a URL and preserve transparency. Choose each source in the inspector to compare the supplied images.

<div data-guide-demo="image"></div>

Use a same-origin image or an image from a server that permits canvas use when you need to export the rendered canvas.

## Fitting

The source image has its own dimensions. The block's `width` and `height` define the drawing frame independently. Use `objectFit` to control the image within that frame.

| Fit          | Behavior                                                           |
| ------------ | ------------------------------------------------------------------ |
| `contain`    | Fits the source inside the frame while preserving its proportions. |
| `cover`      | Fills the frame while preserving proportions, cropping the excess. |
| `fill`       | Stretches the source to the frame's dimensions.                    |
| `scale-down` | Shrinks the source when necessary and centers it in the frame.     |

When both source dimensions exceed the frame dimensions, the current `contain` implementation can shrink the source further than expected. Use `scale-down` for centered proportional downscaling.

```ts
image.set({
    source: '/guide-media/forearm-scorpion.png',
    width: 320,
    height: 220,
    objectFit: 'cover',
})
```

Switch fitting modes and change the frame height. The dashed boundary shows the frame, and the silhouette shows how the source is scaled or cropped.

<div data-guide-demo="image-fit"></div>

## Repeating images

Use `repeatX` and `repeatY` to tile an image across its block. A positive integer divides the frame into that number of tiles along the corresponding axis. A value of `'fill'` uses the source dimensions where possible and draws complete tiles that fit inside the frame. An unset axis occupies the full available dimension.

```ts
const pattern = new ImageBlock({
    width: 324,
    height: 240,
    source: '/guide-media/forearm-scorpion-dark.svg',
    repeatX: 3,
    repeatY: 2,
})

canvas.add(pattern)
```

Change the repeat count for each axis to create horizontal, vertical or grid patterns. Tiling fills each tile's dimensions independently of `objectFit`. This example uses a small raster preview of the supplied SVG so `'fill'` can display several source-sized tiles.

<div data-guide-demo="image-repeat"></div>

## Clipping

Use `clipX` and `clipY` to offset the starting position of the source in source pixels. With `objectFit: 'fill'`, these offsets shift the visible source region. The fitting mode calculates the source sampling dimensions, including when `clipWidth` and `clipHeight` are supplied. Use a clipping parent to define an exact visible viewport.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const viewport = new RectangleBlock({
    width: 215,
    height: 185,
    overflow: 'hidden',
})

viewport.addChild(new ImageBlock({
    position: 'relative',
    width: 180,
    height: 263,
    source: '/guide-media/forearm-scorpion-dark.svg',
    objectFit: 'fill',
    clipX: 20,
    clipY: 40,
}))

canvas.add(viewport)
```

Adjust the source offsets in the inspector. The percentages are converted to source pixels. Resize the clipping viewport or use **Full frame** to reveal the entire drawing. Use **Crop** to restore the smaller viewport.

<div data-guide-demo="image-clip"></div>

See [Overflow and clipping](/docs/overflow/) for container clipping and [Video](/docs/video/) for video fitting and cropping.
