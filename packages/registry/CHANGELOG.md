# @2flexible/registry

## 0.1.6

### Patch Changes

- d16c3d4: Add Arrow, Code Editor, Color Selector, ComboBox and Switch blocks with React components. Use SwitchBlock in place of the checkbox switch appearance.

  Improve number steppers, editing colours, dropdown interaction and change callbacks. Register solid metal and animated water-flow versions of the straight pipe, 90-degree elbow, Y-branch, tee junction, four-way cross and S-bend offset with their React components.

- Updated dependencies [d16c3d4]
  - @2flexible/2flex@1.2.5

## 0.1.5

### Patch Changes

- 2b1b39f: Improve input and selectbox controls with compact, themeable numeric steppers with hold-to-repeat, focused editing colours, configurable dropdowns, a reusable switch appearance for checkboxes, and user change callbacks. Dropdown selections keep overlapping controls from receiving the same click.

## 0.1.4

### Patch Changes

- b01a40e: Expanded the Boiler SCADA registry with standalone equipment blocks, improved
  pipe connections and rendering, and rebuilt the installable Boiler SCADA
  template.

  ### Boiler equipment

  - Registered standalone boiler blocks and their React variants, including
    the boiler drum, vertical drum, top cylinder output, centrifugal blower,
    side-outlet blower, inline gauge, capped exhaust pipe and tapered stack.
  - Added straight pipes, four-way crosses, S-bend offsets, 90-degree elbows,
    Y-branches and tee junctions with current, solid-metal and animated
    water-flow finishes.
  - Added pressure regulators, red and green handwheel valves, geared valves,
    lever relief valves, dual-lever valve assemblies and fuel selector valves.
  - Added feedwater and make-up water flow meters, pressure indicator
    controllers, dual-inlet spray chambers, heating and spray cutaways,
    air dampers with position feedback, pilot gas trains, ignition transformers
    and water softener treatment plants.
  - Added six optional boiler drum ports, four optional vertical drum side
    ports, four top cylinder output ports and two tapered stack side pipes.
    Removed the dark rectangle from the boiler drum and the air damper's
    built-in click action.

  ### Pipe connections and rendering

  - Added a shared endpoint utility that installs with the joinable blocks.
    Aligned free flanges during whole-block dragging, highlighted each flange
    using its material shading during join previews and persisted connections
    through canvas export and import.
  - Preserved pipe dimensions during joining, used native dragging, resizing
    and rotation, and migrated previously saved straight-pipe endpoint geometry.
  - Refined flange profiles, collars, fasteners, pipe connections, metallic
    lighting and cutaway animations across the boiler equipment, including
    the Y-branch body lighting, flow meters and valve assemblies.
  - Reused static artwork during air damper and heating and spray cutaway
    animations.

  ### Boiler SCADA template

  - Replaced the former template-local equipment, panel, shape and instrument
    APIs with standalone registry blocks.
  - Consolidated the installable boiler templates into `boiler-scada`, an
    assembled plant with 128 native equipment and pipe blocks, 136 flange
    connections, and equipment-aligned instrument readouts.
  - Constructed the scene in TypeScript with separate deaerator, feedwater,
    steam, fuel, exhaust, connection and annotation files.
  - Declared the 15 required custom block dependencies in the template so the
    CLI installs the complete scene and its shared utilities automatically.

- Updated dependencies [db555a2]
  - @2flexible/2flex@1.2.4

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
