---
id: animation
title: Animations
description: Animate block properties, choose easing, control timing and playback, and animate custom drawings.
---

An animation changes block properties over time. Use `animate()` on a block to define keyframes and timing. The returned animation ID identifies that animation on its block.

## Keyframes

Keyframes are successive values of an animated property. Set a duration in milliseconds and provide the values in an array. 2flex interpolates each pair of adjacent keyframes.

```ts
const id = block.animate({
    duration: 900,
    easing: 'ease-in-out',
    iterations: Infinity,
    x: [52, 270, 160, 52],
    y: [75, 75, 207, 75],
})

block.animationStart(id)
```

The default is `autoStart: false`. Set `autoStart: true` to start immediately after creating the animation. The duration applies to each keyframe segment.

Play the animation to follow the three positions. The inspector displays the block's current coordinates.

<div data-guide-demo="animation"></div>

## Animating multiple properties

Animate several properties in one animation by providing a keyframe array for each property. Supported numeric and color values interpolate over time. Discrete values switch when interpolation crosses its midpoint.

```ts
import { degreeToRadian } from '@2flexible/2flex'

block.animate({
    autoStart: true,
    duration: 1200,
    easing: 'ease-in-out',
    iterations: Infinity,
    width: [140, 175, 140],
    height: [90, 125, 90],
    rotate: [0, degreeToRadian(38), 0],
    backgroundColor: ['#2563eb', '#0d9488', '#2563eb'],
    borderRadius: [8, 28, 8],
})
```

Observe the size, orientation, color and corner radius changing together.

<div data-guide-demo="animation-properties"></div>

## Easing

Easing controls how progress changes between keyframes.

| Easing                   | Behavior                              |
| ------------------------ | ------------------------------------- |
| `linear`                 | Constant progress.                    |
| `ease-in`                | Starts slowly and accelerates.        |
| `ease-out`               | Starts quickly and decelerates.       |
| `ease-in-out`            | Slows near both ends.                 |
| `ease`                   | Smooth acceleration and deceleration. |
| `step-start`, `step-end` | Changes in discrete steps.            |

```ts
block.animate({
    autoStart: true,
    duration: 2000,
    easing: 'ease-out',
    iterations: 1,
    x: [30, 310],
})
```

The four animations below cover the same distance in the same duration. Compare their positions as they progress.

<div data-guide-demo="animation-easing"></div>

## Timing and iterations

| Option       | Effect                                                                          |
| ------------ | ------------------------------------------------------------------------------- |
| `duration`   | Time in milliseconds between keyframes.                                         |
| `delay`      | Wait before the animation begins.                                               |
| `iterations` | Number of completed keyframe segments. Use `Infinity` to continue indefinitely. |
| `direction`  | Playback order. Use `normal`, `reverse`, `alternate` or `alternate-reverse`.    |
| `onFinish`   | Callback when a finite animation completes.                                     |

```ts
for (const [index, block] of blocks.entries()) {
    block.animate({
        autoStart: true,
        duration: 1200,
        delay: index * 400,
        iterations: 1,
        x: [30, 300],
        onFinish: () => console.log('Animation finished'),
    })
}
```

The example starts each animation with a different delay. Change the stagger and iteration settings and run it again to see when each block finishes.

<div data-guide-demo="animation-timing"></div>

## Playback controls

Keep the ID returned by `animate()` to control playback while the animation exists.

```ts
const id = block.animate({
    duration: 1800,
    x: [32, 300],
    iterations: Infinity,
})

block.animationStart(id)
block.animationStop(id)
block.animationStart(id)
block.animationReverse(id)
```

| Method                      | Effect                                    |
| --------------------------- | ----------------------------------------- |
| `animationStart(id)`        | Starts or resumes an animation.           |
| `animationStop(id)`         | Pauses at its current value.              |
| `animationReverse(id)`      | Reverses the keyframe order.              |
| `animationFinish(id)`       | Applies the final keyframe and stops.     |
| `animationDuration(id, ms)` | Changes the segment duration.             |
| `animationDelay(id, ms)`    | Sets the animation's delay configuration. |
| `removeAnimation(id)`       | Removes the animation from playback.      |

The example uses duration to control timing. In the current implementation, `animationPlaybackRate(id, value)` scales numeric interpolation within a segment.

<div data-guide-demo="animation-playback"></div>

## Custom animation callbacks

Pass a callback as the second argument to `animate()` to update values used by custom drawing. It receives the frame timestamp and eased progress between 0 and 1.

```ts
import { ShapeBlock } from '@2flexible/2flex'

let phase = 0
const rotor = new ShapeBlock({ width: 184, height: 184 })

rotor.draw((context) => {
    context.save()
    context.translate(rotor.x() + 92, rotor.y() + 92)
    context.rotate(phase * Math.PI * 2)
    context.fillStyle = '#2563eb'
    context.fillRect(-64, -8, 128, 16)
    context.restore()
})

rotor.animate({
    duration: 1600,
    iterations: Infinity,
    easing: 'linear',
    autoStart: true,
    x: [0, 0],
}, (_, progress) => {
    phase = progress
})

canvas.add(rotor)
```

The constant `x` keyframes keep the drawing in the same position while the progress repeats. Use this approach for custom indicators, rotating equipment and other drawings.

<div data-guide-demo="animation-callback"></div>
