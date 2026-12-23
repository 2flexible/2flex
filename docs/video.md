---
id: video
title: Video
description: Play, fit and clip video in the canvas scene.
---

`VideoBlock` draws a browser video element directly on the canvas. Its source is an `HTMLVideoElement`, and its geometry and transformations follow the same block options as other shapes.

## Video source and playback

Create the video element, set its source, and wait for the first frame before adding the block to the canvas.

```ts
import { VideoBlock } from '@2flexible/2flex'

const video = document.createElement('video')
video.src = '/guide-media/forearm-scorpion-stretch.mp4'
video.preload = 'auto'
video.playsInline = true
video.muted = true
video.loop = true

const player = new VideoBlock({
    x: 24,
    y: 66,
    width: 328,
    height: 184,
    source: video,
    objectFit: 'scale-down',
})

video.addEventListener('loadeddata', () => canvas.add(player), { once: true })
```

Call `player.play()` or `player.pause()` to control playback. The browser video element provides `currentTime`, `duration` and `loop` for seeking and repetition. The `autoPlay` option starts playback when the block initializes. Browser autoplay policies may require a user interaction.

```ts
player.play()
video.currentTime = 3
player.pause()
```

<div data-guide-demo="video"></div>

## Fitting

A video's intrinsic dimensions are available as `video.videoWidth` and `video.videoHeight` once its metadata is loaded. The block's dimensions define the drawing frame. Choose a fitting mode according to how the video should occupy it.

| Fit          | Behavior                                                      |
| ------------ | ------------------------------------------------------------- |
| `contain`    | Fits the entire video proportionally inside the frame.        |
| `cover`      | Fills the frame proportionally and crops the excess.          |
| `fill`       | Stretches the video to the frame's dimensions.                |
| `scale-down` | Shrinks the video when necessary and centers it in the frame. |

When both source dimensions exceed the frame dimensions, the current `contain` implementation can shrink the source further than expected. Use `scale-down` for centered proportional downscaling.

```ts
player.set({
    source: video,
    width: 278,
    height: 220,
    objectFit: 'cover',
})
```

The comparison uses a 320 × 180 preview of the supplied video. Adjust its width, height and fit while it plays or is paused.

<div data-guide-demo="video-fit"></div>

## Repeating video frames

Use `repeatX` and `repeatY` to draw several copies of the same video frame within one block. A positive integer sets the tile count on an axis. A value of `'fill'` uses the source dimensions where possible and draws complete tiles that fit. Leave an axis unset to use its full available dimension.

```ts
const tiles = new VideoBlock({
    width: 324,
    height: 216,
    source: video,
    repeatX: 2,
    repeatY: 2,
})

canvas.add(tiles)
```

Choose the horizontal and vertical repeat values in the inspector. Every tile uses the same video element, so playback and pausing affect all of them. The `video.loop` property controls whether playback starts again after the last frame.

<div data-guide-demo="video-repeat"></div>

## Clipping

Use `clipX` and `clipY` to offset the sampled video frame in source pixels. With `objectFit: 'fill'`, these offsets shift the visible source region. The fitting algorithm calculates the sampling dimensions, including when `clipWidth` and `clipHeight` are supplied. Put the video inside a parent with `overflow: 'hidden'` to clip it to a specific viewport.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const viewport = new RectangleBlock({
    width: 245,
    height: 160,
    overflow: 'hidden',
})

viewport.addChild(new VideoBlock({
    position: 'relative',
    source: video,
    width: 328,
    height: 184,
    objectFit: 'fill',
    clipX: 160,
    clipY: 90,
}))

canvas.add(viewport)
```

Change the source offsets and resize the viewport. Use **Full frame** to reveal the entire drawing and **Crop** to restore the smaller viewport. The clip applies to every frame during playback.

<div data-guide-demo="video-clip"></div>

When removing a video scene, pause the element and release its source if it is no longer needed. See [Image](/docs/image/) for still images and [Overflow and clipping](/docs/overflow/) for container clipping.
