# 2flex Registry

The registry provides reusable custom blocks, React components and templates
for 2flex. The CLI installs their source files and dependencies directly into
projects.

## Usage

```bash
npx @2flexible/cli list
npx @2flexible/cli add checkbox
npx @2flexible/cli add boiler-scada
```

Blocks are installed in `src/blocks` and templates in `src/templates` by
default. Configure these paths and the registry source in `2flex.json`.
Adding a template automatically downloads its required custom blocks and
shared utilities. The CLI installs them before the scene, rewrites imports
for the configured paths and generates barrel exports.

## Structure

```text
registry.json   Registry manifest
blocks/         Custom blocks, variants and shared utilities
templates/      Reusable scenes
tests/          Registry tests
```

The [registry manifest](registry.json) lists the available items, their files,
exports, dependencies and supported variants.

Register custom block classes with the canvas before restoring saved scenes.

## Development

Each block or template has its own directory. Add its files and dependencies to
`registry.json` and include a regression test when changing behavior.

```bash
pnpm --filter @2flexible/registry test:ci
```

The registry is served by the 2flex website and published as
[`@2flexible/registry`](https://www.npmjs.com/package/@2flexible/registry).
The CLI supports both hosted and local registries.
