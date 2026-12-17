---
name: registry-block
description: >-
  Adds a new block to the registry of 2flex, the collection of blocks that
  the command line writes into a project, together with its entry in the
  manifest of the registry and its react component. Use when the task is to
  add a block to the registry, to publish a block for the users of the
  command line, or to add a react variant of a block of the registry. Not
  for a shape of the library, not for the command line itself, and not for
  the examples.
metadata:
  author: 2flex
  version: "1.0"
---

# Add a block to the registry

The registry holds the blocks that the command line writes into a project.
A block of the registry is a file that a consumer of the library copies into
their own project, so it imports the library by its name.

## Preflight

1. Read `packages/registry/blocks/checkbox/checkbox.ts` and
   `packages/registry/blocks/checkbox/checkbox.react.ts`, they hold the
   pattern of a block of the registry.
2. Read `packages/registry/registry.json`, it holds the items of the
   registry.
3. Read `packages/cli/src/types.ts`, it holds the shape of an item and of
   the files of an item.

## Critical rules

- **The name of an item is the name it is added with**, `add checkbox` writes
  the item `checkbox`.
- **The item of a react component carries the framework in its name**, the
  item `checkbox-react` writes the component.
- **A react item needs the item of the block**, its `itemDependencies`
  holds the name of the item of the block.
- **The exports of a file are the names the file exports**, they are written
  into the barrel of the folder of the blocks of the project.
- **A block of the registry imports the library by its name**, the lint rule
  `2flex/no-internal-import` is turned off for the registry.

The wrong and the right way is written down in [rules/manifest.md](rules/manifest.md).

## The procedure

### 1. The file of the block

`packages/registry/blocks/<name>/<name>.ts`

```ts
/**
 * A switch that is turned on and off with a click.
 *
 * The switch is drawn with a rectangle of the canvas, so the block needs no
 * image and no asset of its own.
 */
import {
    RectangleBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
} from '@2flexible/2flex'

export interface SwitchBlockOptions extends RectangleBlockOptions {
    /**
     * Whether the switch is on.
     */
    on?: boolean
    /**
     * The colour of the switch while it is on.
     */
    onBackgroundColor?: ColorType
}

/**
 * A switch that is turned on and off with a click.
 */
export class SwitchBlock extends RectangleBlock<SwitchBlockOptions> {
    constructor(options: SwitchBlockOptions) {
        super(options)
        this.addProperty('on', false)
        this.addProperty('onBackgroundColor', '#2563eb')
        this.selectable(true)
        this.click(() => this.on(!this.on()))
    }
}

export interface SwitchBlock extends OwnOptionAccessors<
    SwitchBlockOptions,
    RectangleBlockOptions
> {}
```

The class of a block of the registry ends with `Block` and the options end
with `Options`, the linter holds both.

#### Animated artwork

Use the standard `animate()` API on the block's existing base class. For
an effect that only changes the drawing, register a data property in the
constructor and read it from `draw()`. For example, a rotating impeller
can use a phase from 0 to 1.

```ts
this.addProperty('phase', 0)
this.animate({
    phase: [0, 1],
    duration: 2000,
    iterations: Infinity,
    easing: 'linear',
    autoStart: true,
})
```

Declare `phase` in the block's options type and expose its accessor with
`OwnOptionAccessors`. With a simple property and no animation callback,
2flex can update a nested block locally when its layout is unchanged.
Keep geometry changes and dependencies on the normal update path. If the
effect needs a setter callback, a value converter, or an animation
callback, the core may use a broader update.

### 2. The component of react

`packages/registry/blocks/<name>/<name>.react.ts`

```ts
/**
 * A switch as a react component.
 *
 * The props of the component are the options of the block.
 */
import { makeBlockComponent } from '@2flexible/2flex-react'
import { SwitchBlock } from './switch'

export const Switch = makeBlockComponent(SwitchBlock)
```

### 3. The item of the registry

`packages/registry/registry.json` holds an item per block and an item per
framework the block has a component for.

```json
{
    "name": "switch",
    "type": "block",
    "title": "Switch",
    "description": "A switch that is turned on and off with a click.",
    "dependencies": [],
    "itemDependencies": [],
    "block": "SwitchBlock",
    "files": [
        {
            "path": "blocks/switch/switch.ts",
            "target": "switch/switch.ts",
            "exports": ["SwitchBlock"]
        }
    ]
}
```

```json
{
    "name": "switch-react",
    "type": "block",
    "title": "Switch for React",
    "description": "A switch that is turned on and off with a click, as a react component.",
    "dependencies": [],
    "itemDependencies": ["switch"],
    "variant": "react",
    "block": "SwitchBlock",
    "files": [
        {
            "path": "blocks/switch/switch.react.ts",
            "target": "switch/switch.react.ts",
            "exports": ["Switch"]
        }
    ]
}
```

### 4. The test of the block

`packages/registry/tests/unit/switch.test.ts`

The tests of the registry run in a browser, like the tests of the library.

```ts
import { describe, it, expect, afterEach } from 'vite-plus/test'
import { Canvas, RectangleBlock } from '@2flexible/2flex'
import { SwitchBlock } from '../../blocks/switch/switch'
import { flush, removeCanvasElements } from './helpers'

describe('SwitchBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should create a SwitchBlock instance', () => {
        const block = new SwitchBlock({})
        expect(block).toBeInstanceOf(SwitchBlock)
    })
})
```

### 5. The changeset

```bash
pnpm run changeset
```

The changeset bumps `@2flexible/registry` and its body names the new block.

## The validation loop

```bash
node skills/registry-block/scripts/check-registry-item.mjs switch
pnpm run check
pnpm run test
```

The script reports what a block of the registry is missing, it exits with a
failure while a step of the procedure is not done. Fix what it reports and
run it again.

## Gotchas

- **The files of an item are written into a folder per block**, the `target`
  of a file is `switch/switch.ts`, so the project holds a folder per block.
- **The exports of a file are written into the barrel of the folder**, the
  `exports` of a file hold the names the file exports, `SwitchBlock` for the
  block and `Switch` for the component.
- **A react item is only written into a project that has react**, the
  `variant` of the item holds the kind of the project.
- **A react item needs the item of the block**, without the
  `itemDependencies` the component is written without the block it needs.
- **The registry is a package of its own**, it is private, so the changeset
  of a new block bumps `@2flexible/registry`.
- **The command line reads the index of the registry**, the index of a
  registry that is a folder of files is its `registry.json`.
