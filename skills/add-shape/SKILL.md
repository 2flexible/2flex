---
name: add-shape
description: >-
  Adds a new block or shape to the 2flex library in packages/2flex, a new
  exported class that extends ShapeBlock or BaseBlock, a new set of options,
  or a new drawing routine. Use when the task is to create a new block or a
  new element for the canvas, even when the request only says "add a
  triangle" or "I need a custom shape on the canvas". Not for the blocks of
  the registry, not for the react bindings, and not for a block that is
  already there.
metadata:
  author: 2flex
  version: "1.0"
---

# Add a shape

A shape is a class that extends `ShapeBlock` and draws itself on the context
of the canvas. The class is exported by the package, so a consumer of the
library can add it to a canvas.

## Preflight

1. Read `packages/2flex/src/ShapeBlock.ts` and `packages/2flex/src/BaseBlock.ts`,
   they hold the options that every shape inherits.
2. Read the shape that is closest to the one you are adding, `CircleBlock` is
   the shortest one and `RectangleBlock` the one with the most options.
3. Run `git status --short`, a file that is already there is not written
   twice.

## Critical rules

- **The class is named `<Name>Block`**, the linter rejects an exported class
  that does not end with `Block`.
- **The options are named `<Name>BlockOptions`** and they extend
  `ShapeBlockOptions`.
- **The accessors are kept to themselves**, `interface <Name>BlockAccessors`
  is not exported, it is merged into the class at the end of the file.
- **The errors start with `[2flex] `.**
- **The imports are relative**, `'../ShapeBlock'` and not `'@2flexible/2flex'`.
- **No `enum`, no access modifier, no `any`.**

The wrong and the right way is written down in [rules/naming.md](rules/naming.md)
and in [rules/errors.md](rules/errors.md).

## The procedure

### 1. The file of the shape

`packages/2flex/src/shapes/<Name>Block.ts`

```ts
import { type OwnOptionAccessors } from '../BaseBlock'
import { ShapeBlock } from '../ShapeBlock'
import { type ShapeBlockOptions } from '../ShapeBlock'

/**
 * The options of the triangle.
 */
export interface TriangleBlockOptions extends ShapeBlockOptions {
    /**
     * The colour the triangle is filled with.
     */
    fillColor?: string
}

interface TriangleBlockAccessors extends OwnOptionAccessors<
    TriangleBlockOptions,
    ShapeBlockOptions
> {}

/**
 * A triangle with three points.
 */
export class TriangleBlock<
    T extends TriangleBlockOptions = TriangleBlockOptions,
> extends ShapeBlock<T> {
    constructor(options: TriangleBlockOptions) {
        super(options as T)
        this.#defineProperties()
    }

    #defineProperties() {
        this.addProperty('fillColor', 'black')
    }

    draw(): void {
        const context = this.context
        if (!context) return
        const half = this.__boxWidth() / 2
        context.beginPath()
        context.fillStyle = this.fillColor()
        context.moveTo(this.realCenterX, this.realCenterY - half)
        context.lineTo(this.realCenterX + half, this.realCenterY + half)
        context.lineTo(this.realCenterX - half, this.realCenterY + half)
        context.closePath()
        context.fill()
    }
}

export interface TriangleBlock extends TriangleBlockAccessors {}
```

The anatomy of the class is written down in [block-anatomy.md](block-anatomy.md).

### 2. The exports

The class and the type of its options are exported by the barrel of the
shapes and by the package.

`packages/2flex/src/shapes/index.ts`

```ts
export { TriangleBlock } from './TriangleBlock'
export { type TriangleBlockOptions } from './TriangleBlock'
```

`packages/2flex/src/index.ts`

```ts
import { TriangleBlock } from './shapes/index'
import { type TriangleBlockOptions } from './shapes/index'
```

```ts
export {
    // ...
    TriangleBlock,
}

export type {
    // ...
    TriangleBlockOptions,
}
```

### 3. The test

`packages/2flex/src/tests/unit/triangleBlock.test.ts`

The suites name the class under test in PascalCase, the file is named after
the class in camelCase. The way the tests are written is written down in
[testing.md](testing.md).

```ts
import { describe, it, expect, afterEach } from 'vite-plus/test'
import { Canvas, ShapeBlock, TriangleBlock } from '@2flexible/2flex'
import { flush, removeCanvasElements } from './helpers'

describe('TriangleBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should create a TriangleBlock instance', () => {
        const triangle = new TriangleBlock({})
        expect(triangle).toBeInstanceOf(TriangleBlock)
    })

    it('should create a ShapeBlock instance', () => {
        const triangle = new TriangleBlock({})
        expect(triangle).toBeInstanceOf(ShapeBlock)
    })
})
```

### 4. The documentation

Three places hold the text of a new shape.

| File                | What it holds                                 |
| ------------------- | --------------------------------------------- |
| `docs/triangle.md`  | The guide of the shape, written by hand       |
| `docs/config.json`  | The entry of the page in the navigation       |
| `docs/api-index.md` | The class in the list of the exported symbols |

The page of the guide is registered in `docs/config.json` with the `to` of
the path of the file without its extension, `triangle` for
`docs/triangle.md`. The reference under `docs/api` is generated, it is never
edited by hand, so `pnpm run generate-docs` writes it.

The way a page is written is written down in the skill `write-docs`.

### 5. The changeset

Every change that is visible to the users of the library needs a changeset.

```bash
pnpm run changeset
```

The changeset bumps `@2flexible/2flex` and its body names the new class.

## The validation loop

```bash
node skills/add-shape/scripts/check-block.mjs TriangleBlock
pnpm run check
pnpm run test
pnpm run test:docs
```

The script lists what is missing and where it belongs, it exits with a
failure while a step of the procedure is not done. Fix what it reports and
run it again, then run the checks of the repository.

## Gotchas

- **The options of a shape are relative by default.** A number of an option
  is resolved against the width of the block, so a border of `2` is two
  pixels on a block of a hundred pixels and two hundred on a block of a
  thousand. A number that is not relative is declared with `fromPercentage`,
  `fromVW` and the other helpers of `Utils`.
- **The properties of a shape are declared in `#defineProperties`**, the
  accessors of the options do not exist before the constructor calls it.
- **The class is generic**, `class TriangleBlock<T extends TriangleBlockOptions
  = TriangleBlockOptions> extends ShapeBlock<T>`, so a consumer can narrow
  the options of a block.
- **The last line of the file merges the accessors into the class**, without
  it the options of the block are not typed.
- **`docs/api-index.md` counts the exported classes in its first
  sentence**, the sentence is updated with the new class.
- **The reference under `docs/api` is generated**, the text of the page comes
  from the doc comments of the sources, so the description of a class belongs
  into the doc comment of the class.
