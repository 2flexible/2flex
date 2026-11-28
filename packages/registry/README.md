# The registry of the custom blocks of 2flex

The registry holds the blocks that are written into the projects of the users.
The website of the library serves the registry, the command line reads it from
there and writes the blocks into a project.

```bash
npx @2flexible/cli add checkbox         # the block for the core library
npx @2flexible/cli add checkbox-react   # the block for a project of react
```

## The flow

| Step                                   | What happens                                    |
| -------------------------------------- | ----------------------------------------------- |
| The blocks are written here            | `packages/registry` of the library              |
| The website reads them while it builds | `src/lib/registry-source.ts` of the website     |
| The website serves them as json        | `/registry/index.json`, `/registry/<name>.json` |
| The command line writes them           | `src/blocks/<name>/<name>.ts` of the project    |

The website reads the registry from the repository of the library, the same
way it reads the documentation, so the site never holds a copy of it. The
registry is served by the website, so a block of the website is the block of
the library.

## The layout

```
registry.json                          the index of the items
blocks/checkbox/checkbox.ts            the source of a block
blocks/checkbox/checkbox.react.ts      the react component of a block
```

Every block has a folder of its own, the files of the block are written into
the folder of the block in the project of the user as well.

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
