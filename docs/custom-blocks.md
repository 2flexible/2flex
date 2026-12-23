---
id: custom-blocks
title: Registry and templates
description: Install reusable source-code blocks, React components, shared utilities and complete canvas scenes.
---

The 2flex registry provides reusable controls, industrial equipment and scene templates. The CLI installs their source files directly into your application, where you can use or customize them like other project files.

## Install blocks

List available registry items, then install the blocks you need from the root of your project. You can install multiple items in the same command.

```bash
npx @2flexible/cli list
npx @2flexible/cli add checkbox input selectbox
```

By default, the CLI writes blocks to `src/blocks`, places each block in its own folder, and maintains `src/blocks/index.ts` for its public exports.

```ts
import { CheckboxBlock, InputBlock, SelectboxBlock } from './blocks'

const enabled = new CheckboxBlock({
    x: 43, y: 74, width: 24, height: 24,
    checked: true,
    backgroundColor: '#ffffff',
    border: [1, 'solid', '#94a3b8'],
})

const setpoint = new InputBlock({
    x: 43, y: 122, width: 270, height: 35,
    inputType: 'number', value: '48',
    backgroundColor: '#ffffff', textColor: '#111827',
})

const mode = new SelectboxBlock({
    x: 43, y: 176, width: 270, height: 35,
    items: ['Automatic', 'Manual'],
    fontSize: 12,
    value: 'Automatic',
    backgroundColor: '#1f2937', textColor: '#ffffff',
})

canvas.add(enabled, setpoint, mode)
```

The example uses the actual registry controls. Click the checkbox, edit the number field, or choose an item from the selectbox. Their values are available through normal block options.

<div data-guide-demo="registry-controls"></div>

## Shared dependencies and block behavior

A registry item can declare dependencies on other items and include shared utility files. The CLI installs the required files and rewrites the imports for the configured project paths.

```bash
npx @2flexible/cli add straight-pipe
```

The straight pipe includes shared flange drawing and connection utilities. Create two instances and use their native joint behavior. A draggable pipe aligns with a free joint when moved within joining range. You can also join the blocks programmatically.

```ts
import { StraightPipeBlock } from './blocks'

const left = new StraightPipeBlock({
    x: 43, y: 131, width: 130, height: 32,
    finish: 'current',
})

const right = new StraightPipeBlock({
    x: 205, y: 167, width: 115, height: 32,
    draggable: true, selectable: true,
})

canvas.add(left, right)
canvas.flush()
right.joinEndpoint('left', left, 'right')
```

Drag the movable pipe toward the fixed pipe to preview and join its flange. Switch to a water cutaway to see the installed block's animation. Both pipe instances share the same reusable block implementation.

<div data-guide-demo="registry-pipes"></div>

## React variants

Registry blocks can also provide React component variants. Install the React variant by name. Its required core block is installed automatically.

```bash
npx @2flexible/cli add checkbox-react
```

Import the generated component from your blocks folder and use it inside the React `Canvas`.

```tsx
import { Canvas } from '@2flexible/2flex-react'
import { Checkbox } from './blocks'

<Canvas width={560} height={335}>
    <Checkbox x={40} y={40} width={24} height={24} checked />
</Canvas>
```

The live example uses the checkbox's actual React variant and controls its `checked` option through React state.

<div data-guide-demo="react-registry"></div>

With the default `react: 'auto'` setting, the CLI also installs React variants when it detects React in the project's dependencies. See [React](/docs/react/) for props, events and custom components.

## Install a complete template

A template is a reusable scene built from multiple blocks. Installing Boiler SCADA downloads its required boiler blocks, shared utilities and all template files, then creates their exports in the project's configured folders.

```bash
npx @2flexible/cli add boiler-scada
```

Import its scene factory and design dimensions from `src/templates/index.ts`.

```ts
import { Canvas } from '@2flexible/2flex'
import {
    createBoilerScada,
    SCADA_WIDTH,
    SCADA_HEIGHT,
} from './templates'

const canvas = new Canvas('scene', 960, 540)
const boiler = createBoilerScada(canvas)
const scale = Math.min(canvas.width / SCADA_WIDTH, canvas.height / SCADA_HEIGHT)
canvas.view = {
    tx: (canvas.width - SCADA_WIDTH * scale) / 2,
    ty: (canvas.height - SCADA_HEIGHT * scale) / 2,
    scale,
}
canvas.flush()
```

The factory registers the required block classes, builds the equipment hierarchy, aligns the pipe joints and adds the scene to the canvas. It returns references to equipment such as the boiler drum and burner, along with the connected pipes.

The preview below draws the installed template. Use the region controls to inspect its equipment.

<div data-guide-demo="registry-template"></div>

## Project configuration

Place a `2flex.json` file in your project to configure where the CLI writes files and where it reads registry items.

```json
{
    "registry": "https://2flexible-new.com/registry",
    "blocks": "src/blocks",
    "templates": "src/templates",
    "import": "@2flexible/2flex",
    "reactImport": "@2flexible/2flex-react",
    "react": "auto"
}
```

| Option                  | Purpose                                         |
| ----------------------- | ----------------------------------------------- |
| `registry`              | Registry URL or a local registry directory.     |
| `blocks`                | Destination for blocks and shared utilities.    |
| `templates`             | Destination for assembled scenes.               |
| `import`, `reactImport` | Package imports used in generated source files. |
| `react`                 | Controls installation of React variants.        |

The CLI preserves existing modified files by default. Register custom block classes with the canvas before loading a saved scene that contains them.

Browse the [blocks](https://2flexible-new.com/blocks/) and [templates](https://2flexible-new.com/templates/) collections to discover available registry items.
