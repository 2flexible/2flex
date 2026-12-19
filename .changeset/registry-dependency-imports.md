---
'@2flexible/cli': patch
---

Fixed registry dependency imports and template installation instructions.

- Rewrote relative imports to point to the installed locations of template
  and block dependencies, including shared utility files.
- Resolved prerequisites from hosted registry item metadata and direct item
  URLs or files, installing all dependencies before the requested template.
- Removed duplicate block registration instructions from template output.
