# @2flexible/2flex-react

## 0.2.2

### Patch Changes

- 52a12f2: Published the command line, the registry and the react bindings to npm for
  the first time, the workflow of the release publishes them now.

## 0.2.1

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

- Updated dependencies [a3df2d2]
  - @2flexible/2flex@1.2.3

## 0.2.0

### Minor Changes

- 389d9ac: The first release of the react bindings of 2flex.

  ### The components

  - Added the `Canvas` component, which renders the `canvas` element and owns the canvas of the library. Every block that is rendered inside of it is added to the scene.
  - Added a component for every shape of the library: `Rectangle`, `Circle`, `Text`, `Line`, `Image`, `Video`, `Layout` and `Block`.
  - The props of a component are the options of its block, the name of an option can be written in camel case or in kebab case. The type of the props knows the options of the block, so a typo is caught by the compiler.
  - The events of a block are given as props, so `onClick` is the click of the block and `onMouseEnter` is the enter of the mouse into it.

  ### A block of your own

  - Added `makeBlockComponent()`, which turns a block of the library into a component of react. A custom block becomes a component with one call, the options of the block are the props of the component and they are typed.
  - Added the `useCanvas()` and the `useBlock()` hooks, they return the canvas of the component and the block the component is nested into.

### Patch Changes

- Updated dependencies [389d9ac]
  - @2flexible/2flex@1.2.2
