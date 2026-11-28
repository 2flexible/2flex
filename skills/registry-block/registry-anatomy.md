# The anatomy of an item of the registry

The manifest of the registry is `packages/registry/registry.json`. It holds
an item per block and an item per framework the block has a component for.

## The item of a block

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

| Field              | What it holds                                        |
| ------------------ | ---------------------------------------------------- |
| `name`             | The name the item is added with                      |
| `type`             | The kind of the item, `block`                        |
| `title`            | The name of the item in the list of the command line |
| `description`      | A short sentence about the item                      |
| `dependencies`     | The packages the item needs                          |
| `itemDependencies` | The items of the registry the item needs             |
| `block`            | The name of the class that is registered on a canvas |
| `files`            | The files of the item                                |

## The item of a react component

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

The name of the item carries the framework, the `variant` holds the kind of
the project the item is written into, and the `itemDependencies` holds the
item of the block the component needs.

## The file of an item

```json
{
    "path": "blocks/switch/switch.ts",
    "target": "switch/switch.ts",
    "exports": ["SwitchBlock"]
}
```

| Field     | What it holds                                                |
| --------- | ------------------------------------------------------------ |
| `path`    | The place of the file inside of the registry                 |
| `target`  | The place of the file inside of the folder of the blocks     |
| `exports` | The names the file exports, they are written into the barrel |

## The folder of a block

```text
packages/registry/blocks/switch/
├── switch.ts        the block
└── switch.react.ts  the component of react
```

The name of the folder is the name of the item, the name of the file is the
name of the item and the suffix of the file.

## The block of a registry

A block of the registry is copied into the project of a consumer, so it
imports the library by its name and it holds no import of the repository.

```ts
import {
    RectangleBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
} from '@2flexible/2flex'
```

The class of the block ends with `Block` and the options end with
`Options`, the linter of the project holds both.

```ts
export class SwitchBlock extends RectangleBlock<SwitchBlockOptions> {}

export interface SwitchBlock extends OwnOptionAccessors<
    SwitchBlockOptions,
    RectangleBlockOptions
> {}
```
