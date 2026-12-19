# @2flexible/cli

## 0.1.4

### Patch Changes

- e743abb: Fixed registry dependency imports and template installation instructions.

  - Rewrote relative imports to point to the installed locations of template
    and block dependencies, including shared utility files.
  - Resolved prerequisites from hosted registry item metadata and direct item
    URLs or files, installing all dependencies before the requested template.
  - Removed duplicate block registration instructions from template output.

## 0.1.3

### Patch Changes

- 52a12f2: Published the command line, the registry and the react bindings to npm for
  the first time, the workflow of the release publishes them now.

## 0.1.2

### Patch Changes

- ff68c97: Add the boiler SCADA template to the registry and the support of templates
  in the command line. `npx 2flex add boiler-scada` writes the screen of the
  boiler into the folder of the templates, the folder is read from the new
  `templates` key of the `2flex.json` of the project.

## 0.1.1

### Patch Changes

- 82818f4: The command line that adds the custom blocks of 2flex to a project.

  ### The command line

  - Added the `add` command, which writes the blocks of a registry into the project. The files of the blocks are written into the folder of the blocks, the barrel of the folder is updated and the classes of the blocks are printed with the line that registers them on a canvas.
  - Added the `list` command, which prints the items of the registry.
  - The registry and the folder of the blocks are read from the `2flex.json` of the project. The defaults of the command line are used when the file is missing.
  - The registry is served by the website of the library. The index of it is read from `index.json` of the registry, and an item of it from `<name>.json`, which holds the content of the files of the block. A registry that is a folder of files is read as well, its index is `registry.json` and its files are read from the folder.
  - Every block of the registry has a folder of its own, the files of the block are written into the folder of the block.
  - Every block of the registry has an item for the core library and an item for every framework it has a component for. The name of the item carries the framework, so `add checkbox` writes the block and `add checkbox-react` writes the block with its react component.
  - An item with a variant is only written into a project of that kind, the block of a framework needs the block of the core library and gets it as a dependency of the registry.
  - The imports of a block are rewritten, so a project that imports the library under another name gets the imports of its own name.
  - A file that is already there is kept, unless it is told to write it again with `--overwrite`.

### Patch Changes

- a3df2d2: Added React bindings and a custom-block CLI, fixed canvas resizing and
  parent-block detection, and expanded the documentation and runnable examples.

  ### Canvas and blocks

  - Added `Canvas.fromElement()`, `Canvas.resize()`, `Canvas.flush()`, and
    `Canvas.destroy()` so frameworks can own the canvas element and manage its
    lifecycle.
  - Preserved existing blocks when the canvas grid rebuilds its tiles during
    resizing.
  - Fixed `BaseBlock` parent detection in minified builds by comparing the
    constructor directly.
  - Extended `set()` to recognize options defined by custom block classes.

  ### React bindings

  - Added a `Canvas` component and components for the built-in shapes, layouts,
    and blocks, with typed options and event props.
  - Added `makeBlockComponent()` for custom blocks and the `useCanvas()` and
    `useBlock()` hooks for accessing the canvas and parent block.

  ### CLI and registry

  - Added `2flex add` and `2flex list` for installing and discovering custom
    blocks from a hosted or local registry.
  - Added configuration through `2flex.json`, dependency resolution for React
    variants, import rewriting, and an explicit `--overwrite` option.
  - Added checkbox, input, and selectbox blocks to the registry, with React
    variants for each.

  ### Documentation and project tooling

  - Added guides and generated API reference pages, with scripts to generate
    the documentation and verify its links.
  - Added runnable examples for canvas setup, blocks, layouts, shapes,
    interaction, animation, and React. Added scripts to scaffold, index, and
    verify examples, and switched those workflows to the Vite+ `vp` command.
  - Enabled Nx Cloud remote caching in GitHub Actions and added contributor
    guidance and skills for working on the project.
