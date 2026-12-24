---
'@2flexible/registry': patch
---

Registered every pipe of the registry once per finish, so the straight pipe,
the 90-degree elbow, the Y-branch, the tee junction, the four-way cross and
the S-bend offset are added in solid metal or with an animated water flow.

### Pipes of a finish

- Added a block and a React component for every pipe of a finish, the block
  holds the finish of the pipe it is made from.
- Added the items `straight-pipe-solid-metal`, `straight-pipe-water-flow`,
  `90-degree-elbow-solid-metal`, `90-degree-elbow-water-flow`,
  `y-branch-solid-metal`, `y-branch-water-flow`,
  `tee-junction-solid-metal`, `tee-junction-water-flow`,
  `four-way-cross-solid-metal`, `four-way-cross-water-flow`,
  `s-bend-offset-solid-metal` and `s-bend-offset-water-flow` to the registry,
  every one of them with its React item.
- The items of a finish need the item of the pipe they are made from, the
  command line writes the pipe with it.
