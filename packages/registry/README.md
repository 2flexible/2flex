# The registry of the custom blocks and templates of 2flex

The registry holds the blocks and the templates that are written into the
projects of the users. The website of the library serves the registry, the
command line reads it from there and writes the blocks into a project.

```bash
npx @2flexible/cli add checkbox         # the block for the core library
npx @2flexible/cli add checkbox-react   # the block for a project of react
npx @2flexible/cli add boiler-scada     # the scene of the boiler
```

## The flow

| Step                                   | What happens                                    |
| -------------------------------------- | ----------------------------------------------- |
| The blocks are written here            | `packages/registry` of the library              |
| The website reads them while it builds | `src/lib/registry-source.ts` of the website     |
| The website serves them as json        | `/registry/index.json`, `/registry/<name>.json` |
| The command line writes them           | `src/blocks/<name>/<name>.ts` of the project    |
| The command line writes the templates  | `src/templates/<name>/<name>.ts` of the project |

The website reads the registry from the repository of the library, the same
way it reads the documentation, so the site never holds a copy of it. The
registry is served by the website, so a block of the website is the block of
the library.

## The layout

```
registry.json                          the index of the items
blocks/checkbox/checkbox.ts            the source of a block
blocks/checkbox/checkbox.react.ts      the react component of a block
templates/boiler-scada/BoilerScada.ts  the source of a template
templates/boiler-scada/shapes/         the shapes of a template
```

Every block has a folder of its own, the files of the block are written into
the folder of the block in the project of the user as well. A template has a
folder of its own too, it holds a scene and every part of the scene is a file
of its own, so a project can change a part of it without touching the rest.

The index holds an item for every block:

```json
{
    "name": "checkbox",
    "type": "block",
    "title": "Checkbox",
    "description": "A box that is checked and unchecked with a click.",
    "dependencies": [],
    "itemDependencies": [],
    "block": "CheckboxBlock",
    "files": [
        {
            "path": "blocks/checkbox/checkbox.ts",
            "target": "checkbox/checkbox.ts",
            "exports": ["CheckboxBlock"]
        }
    ]
}
```

- `path` is the place of the file in the registry, `target` is the place of
  the file in the folder of the blocks.
- `exports` are the names the file exports, they are written into the barrel
  of the folder of the blocks.
- `itemDependencies` are the items of the registry the item needs, they
  are added before the item itself.
- `block` is the class of the block, it is the class that has to be registered
  on a canvas.

## The variants of a block

A block has an item for the core library and an item for every framework it
has a component for. The name of the item carries the framework, so the
version of the block is told when it is added.

```json
{
    "name": "checkbox-react",
    "type": "block",
    "title": "Checkbox for React",
    "variant": "react",
    "itemDependencies": ["checkbox"],
    "block": "CheckboxBlock",
    "files": [
        {
            "path": "blocks/checkbox/checkbox.react.ts",
            "target": "checkbox/checkbox.react.ts",
            "exports": ["Checkbox"]
        }
    ]
}
```

- `variant` is the kind of the project the item is written for, an item with
  a variant is only written into a project of that kind. An item without a
  variant is written into every project.
- The item of a framework holds the component of the block, the block itself
  is a dependency of it, so it is written as well.

## The templates of the registry

A template is a scene, it is written into the folder of the templates and it
gets a barrel of its own. The folder of the templates is read from the
`templates` key of the `2flex.json` of the project, it is `src/templates` when
the project has no configuration.

```json
{
    "name": "boiler-scada",
    "type": "template",
    "title": "Boiler SCADA",
    "description": "A boiler control screen with a deaerator, a steam drum, a burner, a stack, pipes, instruments and two control panels.",
    "dependencies": [],
    "itemDependencies": [],
    "blocks": ["ValveBlock", "PumpBlock"],
    "files": [
        {
            "path": "templates/boiler-scada/BoilerScada.ts",
            "target": "boiler-scada/BoilerScada.ts",
            "exports": ["createBoilerScada"]
        }
    ]
}
```

- `type` is the kind of the item, `block` or `template`. An item without a
  kind is a block.
- `blocks` are the classes of the item, they have to be registered on a
  canvas. A template holds many classes, the field names them all.
- The first file of a template is its entry, the first export of the entry is
  the function that builds the scene. The command line prints it.

A template is a set of blocks of its own, so it holds no block of the
registry. Every part of the scene is a file of its own, the parts that have a
state of their own are blocks with options, the parts that are only drawn are
composed of the blocks of the library.

## The blocks of the registry

A block of the registry is a class that extends a block of the library, so it
holds the layout, the events and the serialization of it. The options of the
block are registered with `addProperty`, and the class is typed with the
helper `OwnOptionAccessors`, so the options of the block are known by the code
that uses it.

A block draws its own icons with the lines of the canvas, so it needs no image
and no asset of its own.

## The format of the registry

The website serves the index of the registry under `/registry/index.json` and
an item of it under `/registry/<name>.json`. The item holds the content of
its files, so the command line writes the block without reading the repository
of the library.

The schema of the format is served under `/registry/schema.json`.
