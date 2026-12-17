---
name: registry-template
description: >-
  Adds a new template to the registry of 2flex, a scene that is written into
  the project of the user by the command line, together with its entry in the
  manifest of the registry, its blocks and its tests. Use when the task is to
  add a scene to the registry, to publish a screen that the command line
  installs, or to add a template beside the blocks of the registry. Not for a
  block of the registry, not for the command line itself, and not for the
  examples.
metadata:
  author: 2flex
  version: "1.0"
---

# Add a template to the registry

The registry holds the templates that are written into the projects of the
users. A template is a scene, it is built from the blocks of the library and
it is installed with the command line.

```bash
npx @2flexible/cli add boiler-scada
```

## Preflight

1. Read `packages/registry/templates/boiler-scada/BoilerScada.ts`, it holds
   the pattern of a template.
2. Read `packages/registry/registry.json`, it holds the items of the
   registry.
3. Read `packages/cli/src/types.ts`, it holds the shape of an item and of the
   files of an item.

## Critical rules

- **The name of an item is the name it is added with**, `add boiler-scada`
  writes the item `boiler-scada`.
- **A template is an item of the kind `template`**, it is written into the
  folder of the templates, it is not written into the folder of the blocks.
- **The first file of a template is its entry**, the first export of the entry
  is the function that builds the scene. The command line prints it.
- **Every part of the scene is a file of its own**, a part that has a state
  of its own is a block with options, a part that is only drawn is composed
  of the blocks of the library.
- **A template holds no block of the registry**, it is written into a
  project on its own, so it holds the blocks it needs.
- **A template imports the library by its name**, the lint rule
  `2flex/no-internal-import` is turned off for the registry.

The wrong and the right way is written down in [rules/manifest.md](rules/manifest.md).

## The procedure

### 1. The folder of the template

`packages/registry/templates/<name>/`

```
templates/boiler-scada/
├── BoilerScada.ts       the entry, it builds the scene
├── theme.ts             the colours, the fonts and the sizes
├── shapes/              the shapes the scene needs
├── instruments/         the instruments of the scene
├── equipment/           the vessels and the machines of the scene
└── panels/              the control panels of the scene
```

The file of the entry exports the scene and the handles of it:

```ts
/**
 * The screen of the mimic board.
 */
import { RectangleBlock, type BaseBlock } from '@2flexible/2flex'
import { ValveBlock } from './shapes/ValveBlock'

export interface ExampleScada {
    /**
     * The root of the screen, it is added to a canvas.
     */
    root: RectangleBlock
    /**
     * The valves of the screen.
     */
    valves: Map<string, ValveBlock>
    /**
     * Writes the state of a valve of the screen.
     */
    setValveOpen(name: string, open: boolean): void
}

export const createExampleScada = (): ExampleScada => {
    const root = new RectangleBlock({
        x: 0,
        y: 0,
        width: 1280,
        height: 520,
        position: 'absolute',
    })
    const valves = new Map<string, ValveBlock>()
    // the parts of the scene are added to the root, they are placed by hand
    const valve = new ValveBlock({
        x: 100,
        y: 200,
        position: 'absolute',
    })
    valves.set('control', valve)
    root.addChild(valve)
    return {
        root,
        valves,
        setValveOpen(name: string, open: boolean) {
            valves.get(name)?.open(open)
        },
    }
}
```

### 2. The blocks of the template

A block of a template extends a block of the library, it registers its
options with `addProperty` and it is typed with `OwnOptionAccessors`, so the
options of the block are known by the code that uses it.

```ts
/**
 * A valve of the mimic board.
 */
import {
    ShapeBlock,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'

export interface ValveBlockOptions extends ShapeBlockOptions {
    /**
     * Whether the valve is open.
     */
    open?: boolean
}

export class ValveBlock extends ShapeBlock<ValveBlockOptions> {
    constructor(options: ValveBlockOptions) {
        super(options)
        this.addProperty('open', false)
        this.click(() => this.set({ open: !this.open() }))
    }
}

export interface ValveBlock extends OwnOptionAccessors<
    ValveBlockOptions,
    ShapeBlockOptions
> {}
```

> [!NOTE] A text of an option stays a text
>
> The library reads a text that starts with a digit as a length, the
> converter of the option keeps the value of it a text. The helper
> `addTextProperty` of the template does it.

For animated equipment, keep the animation in the block that draws it.
Use a property registered with `addProperty` and keyframe it with
`animate()` for effects that change only the drawing. The template can
pass the starting values and other options through the constructor.
See the [animated artwork example](../registry-block/SKILL.md#animated-artwork).

### 3. The item of the registry

`packages/registry/registry.json` holds an item per template.

```json
{
    "name": "example-scada",
    "type": "template",
    "title": "Example SCADA",
    "description": "A screen of a mimic board with a valve and a pump.",
    "dependencies": [],
    "itemDependencies": [],
    "blocks": ["ValveBlock", "PumpBlock"],
    "files": [
        {
            "path": "templates/example-scada/ExampleScada.ts",
            "target": "example-scada/ExampleScada.ts",
            "exports": ["createExampleScada"]
        }
    ]
}
```

Every file of the template is an entry of the `files`, the `path` is the place
of the file in the registry and the `target` is the place of the file in the
folder of the templates.

### 4. The test of the template

`packages/registry/tests/unit/exampleScada.test.ts`

The tests of the registry run in a browser, like the tests of the library.

```ts
import { describe, it, expect, afterEach } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { createExampleScada } from '../../templates/example-scada/ExampleScada'
import { flush, removeCanvasElements } from './helpers'

describe('ExampleScada', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should build the screen', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createExampleScada()
        canvas.add(scene.root)
        await flush(4)
        expect(scene.valves.get('control')).toBeDefined()
    })
})
```

### 5. The changeset

```bash
pnpm run changeset
```

The changeset bumps `@2flexible/registry` and its body names the new
template.

## The validation loop

```bash
node skills/registry-template/scripts/check-registry-item.mjs example-scada
pnpm run check
pnpm run test
```

The script reports what a template of the registry is missing, it exits with a
failure while a step of the procedure is not done. Fix what it reports and
run it again.

## Gotchas

- **The files of a template are written into a folder per template**, the
  `target` of a file is `example-scada/ExampleScada.ts`, so the project holds
  a folder per template.
- **The relative imports of the files of a template keep their shape**, the
  `path` and the `target` of a file hold the same folders, so a file that
  imports `./shapes/ValveBlock` finds it in the project as well.
- **A draggable block has to be selectable**, the drag of the library needs
  the `selectable` option of the block.
- **The layout of the library needs the size of the children**, a child of a
  flex layout without a size of its own is laid out with the size of zero, so
  the parts of a panel are placed by hand.
