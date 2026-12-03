# The manifest of the registry

The command line reads the items of the registry, so a field that is written
wrong makes the template fail to install.

## The kind of an item

**Incorrect:**

```json
{
    "name": "example-scada"
}
```

**Correct:**

```json
{
    "name": "example-scada",
    "type": "template"
}
```

The kind of an item tells the command line where the files of it are written,
a block goes into the folder of the blocks and a template goes into the
folder of the templates.

## The entry of a template

**Incorrect:**

```json
{
    "name": "example-scada",
    "type": "template",
    "files": [
        {
            "path": "templates/example-scada/ValveBlock.ts",
            "target": "example-scada/ValveBlock.ts",
            "exports": ["ValveBlock"]
        }
    ]
}
```

**Correct:**

```json
{
    "name": "example-scada",
    "type": "template",
    "files": [
        {
            "path": "templates/example-scada/ExampleScada.ts",
            "target": "example-scada/ExampleScada.ts",
            "exports": ["createExampleScada"]
        },
        {
            "path": "templates/example-scada/ValveBlock.ts",
            "target": "example-scada/ValveBlock.ts",
            "exports": ["ValveBlock"]
        }
    ]
}
```

The first file of a template is its entry, the first export of the entry is
the function that builds the scene. The command line prints it, so the user
knows how the scene is built.

## The classes of a template

**Incorrect:**

```json
{
    "name": "example-scada",
    "type": "template"
}
```

**Correct:**

```json
{
    "name": "example-scada",
    "type": "template",
    "blocks": ["ValveBlock", "PumpBlock"]
}
```

The classes of a template have to be registered on a canvas, the field names
them all.

## The path of a file

**Incorrect:**

```json
{
    "path": "ExampleScada.ts",
    "target": "example-scada/ExampleScada.ts"
}
```

**Correct:**

```json
{
    "path": "templates/example-scada/ExampleScada.ts",
    "target": "example-scada/ExampleScada.ts"
}
```

The `path` is the place of the file inside of the registry, the `target` is
the place of the file inside of the folder of the templates. The folders of
the path and of the target are the same, so the relative imports of the files
of the template keep their shape in the project of the user.

## The exports of a file

**Incorrect:**

```json
{
    "path": "templates/example-scada/ExampleScada.ts",
    "target": "example-scada/ExampleScada.ts",
    "exports": ["ExampleScada"]
}
```

**Correct:**

```json
{
    "path": "templates/example-scada/ExampleScada.ts",
    "target": "example-scada/ExampleScada.ts",
    "exports": ["createExampleScada"]
}
```

The exports of a file are the names the file exports, they are written into
the barrel of the folder of the templates, so they have to be the real names
of the file.

## The import of a file of a template

**Incorrect:**

```ts
import { ShapeBlock } from '../../2flex/src/ShapeBlock'
```

**Correct:**

```ts
import { ShapeBlock } from '@2flexible/2flex'
```

A template of the registry is copied into the project of a consumer, so it
imports the library by its name.
