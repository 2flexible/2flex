# The command line of 2flex

The command line writes the custom blocks and the templates of the registry of
2flex into a project.

```bash
npx @2flexible/cli add checkbox         # the block for the core library
npx @2flexible/cli add checkbox-react   # the block for a project of react
npx @2flexible/cli add boiler-scada     # the scene of the boiler
npx @2flexible/cli list                 # the items of the registry
```

The blocks are written into the folder of the blocks of the project, the
templates into the folder of the templates. Every block gets a folder of its
own, the barrel of the folder is written as well, so the blocks are imported
from one place.

## The configuration

The command line reads the `2flex.json` of the project, the file is looked up
in the folder of the command and in its parents. Every key of it is optional,
the defaults of the command line are used when it is missing.

```json
{
    "registry": "https://2flexible-new.com/registry",
    "blocks": "src/blocks",
    "templates": "src/templates",
    "import": "@2flexible/2flex",
    "reactImport": "@2flexible/2flex-react",
    "react": "auto"
}
```

- `registry` is the registry the blocks are read from, it is a url or a
  folder of the disk. The registry of the library is used when it is missing.
- `blocks` and `templates` are the folders the blocks and the templates are
  written into, they are relative to the folder of the configuration.
- `import` and `reactImport` are the packages the blocks import the library
  and the react bindings from, the imports of the written files are rewritten
  to them.
- `react` tells whether the items of the registry for react are written, the
  value `auto` writes them when the project has react as a dependency.

## The registry

The registry holds the blocks and the templates of the library. It is served
by the website of the library, and it is published as
[`@2flexible/registry`](https://www.npmjs.com/package/@2flexible/registry),
so a folder of the disk can be used as well.

## The links

- The library: [`@2flexible/2flex`](https://www.npmjs.com/package/@2flexible/2flex)
- The react bindings: [`@2flexible/2flex-react`](https://www.npmjs.com/package/@2flexible/2flex-react)
- The guide of the library: [2flexible.com/2flex](https://2flexible.com/2flex)
