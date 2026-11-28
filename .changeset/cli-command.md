---
'@2flexible/cli': minor
---

The command line that adds the custom blocks of 2flex to a project.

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
