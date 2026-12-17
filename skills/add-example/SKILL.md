---
name: add-example
description: >-
  Adds a new example to the examples of 2flex, a standalone project under
  examples/2flex or examples/2flex-react that shows one use of the library.
  Use when the task is to write an example, to show a feature with running
  code, or to add a project to the examples folder. Not for the
  documentation, not for the blocks of the registry, and not for the code of
  the library.
metadata:
  author: 2flex
  version: "1.0"
---

# Add an example

Every example is a project of its own, so it is written the way a consumer
of the package writes the code. The project of an example is started from its
own folder.

## Preflight

1. Read the example that is closest to the one you are adding, it shows the
   way the library is used.
2. Read `scripts/examples.ts`, it holds the shape of the `meta.json` of an
   example and the way the examples are found.
3. Run `git status --short`, a file that is already there is not written
   twice.

## Critical rules

- **An example lives in `examples/<package>/<group>/<example>/`**, the name
  of the folder is kebab-case.
- **The `meta.json` holds `title` and `description`**, the title is the name
  of the example and the description is the sentence under it.
- **The example imports the library by its name**, `@2flexible/2flex`, the
  lint rule `2flex/no-internal-import` is turned off for the examples.
- **The project of the example is written by a script**, `package.json`,
  `tsconfig.json` and `index.html` are not written by hand.

## The procedure

### 1. The folder of the example

```bash
mkdir -p examples/2flex/05-interaction/hover
```

The groups of the examples of the library are numbered, so they are read in
the order of the numbers, `01-getting-started` is the first one and
`07-canvas` the last.

### 2. The meta of the example

`examples/2flex/05-interaction/hover/meta.json`

```json
{
    "title": "Hover",
    "description": "A block that changes its colour when the mouse is over it."
}
```

The description is the sentence under the title of the page of the example,
so it is written in the third person and it names what the example shows.

### 3. The code of the example

`examples/2flex/05-interaction/hover/src/main.ts`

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

For a large canvas inside a browser scroll container, read the
[viewport clipping guidance](example-anatomy.md#viewport-clipping-for-scrollable-previews).

### 4. The project of the example

The files that are the same for every example are written by a script, so
they are not copied by hand. The script leaves the code of the example
alone.

```bash
pnpm run scaffold-examples
```

The script writes the `package.json`, the `tsconfig.json` and the
`index.html` of the example. The `index.html` holds the `canvas` element of
the page, the `package.json` holds the scripts of the example and the
dependency on the library.

| Script           | Action                                   |
| ---------------- | ---------------------------------------- |
| `pnpm dev`       | Starts the dev server of the example     |
| `pnpm build`     | Type-checks the code and builds it       |
| `pnpm preview`   | Serves the built example                 |
| `pnpm typecheck` | Type-checks the code without building it |

### 5. The index of the examples

The index of the examples is written from the `meta.json` of the examples,
so it stays in sync with them.

```bash
pnpm run write-examples-index
```

The index is the `README.md` of the folder of the package, it holds a table
per group.

### 6. The check of the example

Every example is built, served and opened in a browser, the script checks
that it is drawn on its canvas and that it holds no error.

```bash
pnpm run verify:examples
```

## The validation loop

```bash
node skills/add-example/scripts/check-example.mjs 2flex/05-interaction/hover
pnpm run check
pnpm run verify:examples
```

The script reports what an example is missing, it exits with a failure while
a step of the procedure is not done. Fix what it reports and run it again.

## Gotchas

- **The script of the scaffold does not overwrite the code of an example**,
  the `src/main.ts` of an example is written by hand and is never replaced.
- **An example is a project of its own**, it has its own `package.json` and
  its own `node_modules`, so the library is used the way a consumer of the
  package uses it.
- **The group of an example is numbered**, the number is the order of the
  group in the index.
- **An example of the react bindings holds `kind: "react"`** in its
  `meta.json`, the script of the scaffold writes the project of a react
  example then.
- **The description of an example is the sentence under its title**, it is
  the same sentence in the `meta.json` and on the page of the example.
- **An example is verified in a browser**, a change that breaks the drawing
  of an example is caught by `pnpm run verify:examples` and not by the tests
  of the library.
