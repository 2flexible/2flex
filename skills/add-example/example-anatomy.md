# The anatomy of an example

An example is a project of its own, the files of it are the same for every
example.

## The files of an example

```text
examples/2flex/05-interaction/hover/
├── index.html      the page, it holds the canvas element
├── meta.json       the title and the description of the example
├── package.json    the project, it is written by the scaffold
├── tsconfig.json   the compiler options, it is written by the scaffold
└── src/
    └── main.ts     the code of the example
```

## The meta of an example

```json
{
    "title": "Hover",
    "description": "A block that changes its colour when the mouse is over it."
}
```

| Field         | What it holds                                       |
| ------------- | --------------------------------------------------- |
| `title`       | The name of the example, it is the name of the page |
| `description` | The sentence under the title                        |
| `kind`        | `react` for an example of the react bindings        |

A folder that holds a `meta.json` is an example of its own, a folder that
holds none is a group of examples.

## The page of the example

The `index.html` holds the `canvas` element of the page and the script of
the example.

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>2flex — Hover</title>
        <style>
            canvas {
                border-radius: 8px;
                background: #111827;
            }
        </style>
    </head>
    <body>
        <canvas id="canvas" width="600" height="400"></canvas>
        <p>A block that changes its colour when the mouse is over it.</p>
        <script type="module" src="/src/main.ts"></script>
    </body>
</html>
```

## The code of the example

```ts
/**
 * The hover of a block.
 *
 * The mouse events of a block are given by the options of the block, so the
 * colour of the block follows the mouse.
 */
import { Canvas, RectangleBlock } from '@2flexible/2flex'

const initCanvas = new Canvas('canvas', 600, 400)

const block = new RectangleBlock({
    x: 100,
    y: 100,
    width: 120,
    height: 80,
    backgroundColor: 'red',
    onMouseEnter: () => block.backgroundColor('green'),
    onMouseLeave: () => block.backgroundColor('red'),
})

initCanvas.add(block)
```

The example imports the library by its name, the way a consumer of the
package imports it.

### Viewport clipping for scrollable previews

A tall preview can use `clipToViewport: true` to rasterize only tiles
visible through the page and its browser scroll containers.

```ts
const canvas = new Canvas('canvas', 1000, 3920, {
    clipToViewport: true,
})
```

Clipped pixels may be stale until they come into view. For examples that
read or export the full canvas bitmap, leave the option at its default
of `false`.

## The project of an example

The `package.json` of an example is written by the script of the scaffold.

```json
{
    "name": "2flex-example-hover",
    "private": true,
    "version": "0.0.0",
    "type": "module",
    "description": "A block that changes its colour when the mouse is over it.",
    "scripts": {
        "dev": "vp dev",
        "build": "tsc --noEmit && vp build",
        "preview": "vp preview",
        "typecheck": "tsc --noEmit"
    },
    "dependencies": {
        "@2flexible/2flex": "file:../../../../packages/2flex"
    }
}
```

## The groups of the examples

| Group                | What it holds                    |
| -------------------- | -------------------------------- |
| `01-getting-started` | The first steps with the library |
| `02-blocks`          | The blocks of the library        |
| `03-layout`          | The layout of a scene            |
| `04-shapes`          | The shapes of the library        |
| `05-interaction`     | The mouse and the keyboard       |
| `06-animation`       | The animation of the blocks      |
| `07-canvas`          | The canvas itself                |

## The index of the examples

The `README.md` of the folder of the package holds a table per group, it is
written from the `meta.json` of the examples.

```markdown
## 05-interaction

| Example       | What it shows                                   |
| ------------- | ----------------------------------------------- |
| [hover](05-interaction/hover) | A block that changes its colour. |
```
