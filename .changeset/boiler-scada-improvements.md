---
'@2flexible/registry': patch
---

Expanded the Boiler SCADA registry with standalone equipment blocks, improved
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
