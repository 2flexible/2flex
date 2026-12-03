# AGENTS.md

The instructions for the agents that work on this repository. The rules below
are short on purpose, the procedures that need more than a few steps live in
the skills of the `skills` folder and are loaded on demand.

## The project

2flex is a block based infinite canvas library for the browser. A canvas owns
the scene, a block owns its options and draws itself on the context of the
canvas. A block can be nested into another block, a mixin adds a behaviour to
a block, and the react bindings turn a block into a component.

## The repository

| Folder                 | What it holds                                             |
| ---------------------- | --------------------------------------------------------- |
| `packages/2flex`       | The library itself, published as `@2flexible/2flex`       |
| `packages/2flex-react` | The react bindings, published as `@2flexible/2flex-react` |
| `packages/cli`         | The command line, published as `@2flexible/cli`           |
| `packages/registry`    | The blocks and templates the command line writes          |
| `examples/2flex`       | The examples of the library, every one is a project       |
| `examples/2flex-react` | The examples of the react bindings                        |
| `docs`                 | The guides, written by hand, and the generated reference  |
| `lint`                 | The custom lint rules of the project                      |
| `scripts`              | The scripts of the repository                             |

The repository is a pnpm workspace managed by Nx, the code is written in
TypeScript, the tools are [Vite+](https://viteplus.dev).

## Getting started

```bash
pnpm install
```

## The commands

| Command                    | What it does                                           |
| -------------------------- | ------------------------------------------------------ |
| `pnpm run check`           | Formats, lints and type checks the whole repository    |
| `pnpm run lint`            | Lints the repository                                   |
| `pnpm run format`          | Formats the repository                                 |
| `pnpm run test`            | Tests the packages that the change touches             |
| `pnpm run test:all`        | Tests every package                                    |
| `pnpm run test:docs`       | Checks the manifest and the links of the documentation |
| `pnpm run build:all`       | Builds every package                                   |
| `pnpm run generate-docs`   | Regenerates the reference under `docs/api`             |
| `pnpm run verify:examples` | Builds every example and opens it in a browser         |
| `pnpm run changeset`       | Writes a changeset for the change                      |

There is no `typecheck` script, the types are checked by `pnpm run check`.

Run `pnpm run check` before the end of a change, and `pnpm run test` when the
change touches the behaviour of the library.

## Critical rules

The linter of the project enforces these rules, the wrong and the right way
is written down in the `rules` folder of the skills.

- **No `enum`.** Use a union of string literals.
- **No access modifiers.** Use a `#private` field, the class is public by default.
- **An exported class ends with `Block`.** The exceptions are the support
  classes and the mixins, they are listed in `lint/2flex-rules.js`.
- **An exported options type ends with `Options`.**
- **The message of an error starts with `[2flex] `.**
- **No `any`.** Use a concrete type or `unknown`.
- **An import inside a package is relative.** The name of the package is
  only used by the tests, the examples and the other packages.
- **A mixin exports `I<Name>Options` and keeps `<Name>BlockAccessors` to
  itself.**

## The style of the code

The formatter is Oxfmt, the linter is Oxlint.

- Four spaces, no semicolons, single quotes, a width of eighty columns.
- A type is imported inline, `import { type Foo } from './Foo'`.
- A comment explains why, not what, and it ends with a period.
- A doc comment of an exported symbol starts with a sentence and describes
  the behaviour, it becomes the text of the reference.

## The naming

| Kind                        | Pattern                | Example                                         |
| --------------------------- | ---------------------- | ----------------------------------------------- |
| A source file               | PascalCase             | `src/shapes/RectangleBlock.ts`                  |
| A test file                 | camelCase and `Block`  | `src/tests/unit/rectangleBlock.test.ts`         |
| A mixin file                | PascalCase and `Block` | `src/mixins/AnimationBlock.ts`                  |
| A page of the documentation | kebab-case             | `docs/units-and-utilities.md`                   |
| An example                  | kebab-case             | `examples/2flex/01-getting-started/first-scene` |
| A block of the registry     | kebab-case             | `packages/registry/blocks/checkbox/checkbox.ts` |

## The documentation

- A guide is a markdown file under `docs` with a frontmatter that holds
  `id`, `title` and `description`.
- Every page is listed in `docs/config.json`, the `to` of a page is the path
  of its file without the extension, a page of the reference uses
  `api/<slug>`.
- The pages under `docs/api` are generated from the sources, they are never
  edited by hand. The text of a page comes from the doc comment of the
  symbol it documents.
- An alert is written as an alert of GitHub, `> [!NOTE]`, `> [!WARNING]` or
  `> [!TIP]`.
- A block of code can hold a title, ` ```ts title="scene.ts" `.

## The changesets

Every change that is visible to the users of the library needs a changeset,
`pnpm run changeset` writes one. The body of a changeset holds a short
sentence about the change and the kind of it, a patch, a minor or a major
version.

## The skills

The procedures of the repository are written as skills, they are read on
demand by the agent that matches the task.

| Skill               | Use it for                          |
| ------------------- | ----------------------------------- |
| `add-shape`         | A new block or shape in the library |
| `add-mixin`         | A new mixin in the library          |
| `write-docs`        | A page of the documentation         |
| `add-example`       | A new example                       |
| `registry-block`    | A new block of the registry         |
| `registry-template` | A new template of the registry      |
| `release-changeset` | A changeset and a release           |
