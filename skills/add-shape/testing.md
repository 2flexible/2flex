# The tests of a shape

The tests of a shape live in `packages/2flex/src/tests/unit/`. The file is
named after the class in camelCase, `triangleBlock.test.ts` for
`TriangleBlock`.

## The runner

The tests of the library run in a browser, the `Canvas` of the library needs
a real context to draw on. The import of the test helpers is the one of the
package.

```ts
import { describe, it, expect, afterEach, vi } from 'vite-plus/test'
import { page } from 'vite-plus/test/browser'
import { Canvas, ShapeBlock, TriangleBlock } from '@2flexible/2flex'
import { flush, removeCanvasElements } from './helpers'
```

## The helpers

`packages/2flex/src/tests/unit/helpers.ts` holds the helpers of the tests.

| Helper                   | What it does                                    |
| ------------------------ | ----------------------------------------------- |
| `flush(frames)`          | Lets the render loop of the canvas pass         |
| `allowMouse(canvas)`     | Lets the canvas receive the mouse events        |
| `waitFor(predicate)`     | Waits for a state that the loop reaches in time |
| `dispatchMouse(...)`     | Sends a mouse event to an element               |
| `drawFilledBlock(...)`   | Makes a block paint its own box                 |
| `removeCanvasElements()` | Removes the canvases of the tests               |

The canvas applies the changes it queues inside the render loop, which is
driven by `requestAnimationFrame`, so a test has to let a frame pass before
it asserts.

## The shape of a suite

The suite names the class under test in PascalCase, the lint rule
`vitest/prefer-lowercase-title` is turned off for that reason.

```ts
describe('TriangleBlock', () => {
    afterEach(() => {
        vi.restoreAllMocks()
        removeCanvasElements()
    })

    describe('constructor', () => {
        it('should create a TriangleBlock instance', () => {
            triangle = new TriangleBlock({})
            expect(triangle).toBeInstanceOf(TriangleBlock)
        })
    })
})
```

The suites of the library are `constructor`, `set`, `draw` and the name of
the option or of the behaviour that is under test.

## The drawing

The drawing is asserted on the context of the block, so an own offscreen
canvas captures the state of every stroke.

```ts
const createDrawingContext = (size = 200) => {
    const offscreen = new OffscreenCanvas(size, size)
    const context = offscreen.getContext('2d')!
    const strokes: StrokeState[] = []
    vi.spyOn(context, 'stroke').mockImplementation((path?: Path2D) => {
        strokes.push({
            lineWidth: context.lineWidth,
            strokeStyle: context.strokeStyle as string,
        })
        stroke(path)
    })
    return { context, strokes }
}
```

A shape that fills itself is asserted with a pixel, the helper `pixelAt`
reads the colour of a point of the canvas.

```ts
const pixelAt = (context: OffscreenCanvasRenderingContext2D, x: number, y: number) =>
    [...context.getImageData(x, y, 1, 1).data]
```

## The options

An option is set with the setter of the block and read with the accessor of
the same name.

```ts
it('should set the fill colour of the triangle', () => {
    triangle.fillColor('red')
    expect(triangle.fillColor()).toBe('red')
})
```

The state that is drawn is asserted after a `flush()`, the canvas draws the
block on the next frame.

## The rules of the tests

- The tests of the library import the package by its name, the lint rule
  `2flex/no-internal-import` is turned off for them.
- A test file uses `any` on purpose, the lint rule
  `typescript/no-explicit-any` is turned off for the tests.
- A focused or a disabled test is rejected by the linter.
- The expectations of a test stand on their own, `expect` is never used
  outside of a test.
