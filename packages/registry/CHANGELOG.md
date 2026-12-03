# @2flexible/registry

## 0.1.3

### Patch Changes

- 52a12f2: Published the command line, the registry and the react bindings to npm for
  the first time, the workflow of the release publishes them now.
- Updated dependencies [52a12f2]
  - @2flexible/2flex-react@0.2.2

## 0.1.2

### Patch Changes

- ff68c97: Add the boiler SCADA template to the registry and the support of templates
  in the command line. `npx 2flex add boiler-scada` writes the screen of the
  boiler into the folder of the templates, the folder is read from the new
  `templates` key of the `2flex.json` of the project.

## 0.1.1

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
