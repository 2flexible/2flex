# The manifest of the registry

The command line reads the items of the registry, so a field that is written
wrong makes the block fail to install.

## The name of an item

**Incorrect:**

```json
{
    "name": "Switch",
    "type": "block"
}
```

**Correct:**

```json
{
    "name": "switch",
    "type": "block"
}
```

The name of an item is the name it is added with, `add switch` writes it.

## The item of a react component

**Incorrect:**

```json
{
    "name": "switch",
    "type": "block",
    "variant": "react"
}
```

**Correct:**

```json
{
    "name": "switch-react",
    "type": "block",
    "variant": "react",
    "itemDependencies": ["switch"]
}
```

The name of the item carries the framework, so the item of the block and the
item of the component do not overwrite each other.

## The path of a file

**Incorrect:**

```json
{
    "path": "switch.ts",
    "target": "switch/switch.ts"
}
```

**Correct:**

```json
{
    "path": "blocks/switch/switch.ts",
    "target": "switch/switch.ts"
}
```

The `path` is the place of the file inside of the registry, the `target` is
the place of the file inside of the project.

## The exports of a file

**Incorrect:**

```json
{
    "path": "blocks/switch/switch.ts",
    "target": "switch/switch.ts",
    "exports": ["Switch"]
}
```

**Correct:**

```json
{
    "path": "blocks/switch/switch.ts",
    "target": "switch/switch.ts",
    "exports": ["SwitchBlock"]
}
```

The exports are the names the file exports, they are written into the barrel
of the folder of the blocks, so they have to be the real names of the file.

## The class of a block

**Incorrect:**

```ts
export class Switch extends RectangleBlock<SwitchBlockOptions> {}
```

**Correct:**

```ts
export class SwitchBlock extends RectangleBlock<SwitchBlockOptions> {}
```

The class of a block of the registry ends with `Block`, the linter rejects
any other name.

## The import of a block of the registry

**Incorrect:**

```ts
import { RectangleBlock } from '../../2flex/src/ShapeBlock'
```

**Correct:**

```ts
import { RectangleBlock } from '@2flexible/2flex'
```

A block of the registry is copied into the project of a consumer, so it
imports the library by its name.
