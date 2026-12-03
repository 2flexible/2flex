---
name: release-changeset
description: >-
  Writes a changeset for a change of 2flex, the file that holds the note of
  the change and the version it needs, and it walks through the release of
  the packages. Use when the task is to add a changeset, to write the note
  of a change for the changelog, to bump the version of a package, or to
  publish the packages to npm. Not for the code of the library, not for the
  documentation, and not for a change that is not visible to the users.
metadata:
  author: 2flex
  version: "1.0"
---

# Release a changeset

The changes are published with [changesets](https://github.com/changesets/changesets).
Every change that is visible to the users of the library needs a changeset,
the file holds the note of the change and the version it needs.

## Preflight

1. Run `git diff --name-only main`, it shows the packages the change touches.
2. Read the changesets that are already there, `ls .changeset`, the body of
   a changeset has a house style.
3. Read `packages/2flex/CHANGELOG.md`, it holds the notes of the releases
   that are already published.

## Critical rules

- **A changeset names the packages it bumps**, the frontmatter holds the
  name of the package and the kind of the version.
- **The kind of the version is `patch`, `minor` or `major`.**
- **The body is a short sentence about the change**, and it is followed by
  the sections of the change and the points of it.
- **A change that is not visible to the users needs no changeset**, a change
  of the tests or of the scripts of the repository is not one.

## The procedure

### 1. The changeset

```bash
pnpm run changeset
```

The command opens the editor of the changesets, the name of the file is
kebab-case and it is written into the `.changeset` folder.

```markdown
---
'@2flexible/2flex': minor
---

Added a shape that draws a triangle.

### The new shape

- Added the `TriangleBlock`, which draws a triangle with a fill colour. The
  options of the shape are the options of the other shapes, so it is used
  the same way.
- The shape is exported by the package, so it is added to a canvas by name.
```

The format of the body is written down in
[changeset-format.md](changeset-format.md).

### 2. The kind of the version

| Kind    | When it is used                             |
| ------- | ------------------------------------------- |
| `patch` | A fix, a change that does not break the api |
| `minor` | A new feature, an addition to the api       |
| `major` | A change that breaks the api of a version   |

A change of the library that is only a fix is a `patch`, even when it adds
an option, an option that is not there before is not a break of the api.

### 3. The packages of the change

| Package                  | When it is bumped                      |
| ------------------------ | -------------------------------------- |
| `@2flexible/2flex`       | A change of the library                |
| `@2flexible/2flex-react` | A change of the react bindings         |
| `@2flexible/cli`         | A change of the command line           |
| `@2flexible/registry`    | A change of the blocks of the registry |

A change of the library that the react bindings use is a change of the
library, the bindings are bumped only when they change themselves.

### 4. The release

The release runs when the change is merged into `main`, the workflow
`release.yml` builds every package and versions the changesets, it opens the
pull request `changeset-release/main` with the versions and the notes of the
release. The packages are published to npm when that pull request is merged.

```bash
pnpm run build:packages
pnpm run changeset:version
pnpm exec changeset publish --tag latest
```

The versions are written into the `package.json` of the packages, the notes
of the release are written into the `CHANGELOG.md` of every package.

## The validation loop

```bash
node skills/release-changeset/scripts/check-changeset.mjs @2flexible/2flex
pnpm run build:all
```

The script reports the changeset that is missing, it exits with a failure
while the change has no note. Fix what it reports and run it again.

## Gotchas

- **A changeset is written per change**, several changesets are written when
  a pull request carries several changes.
- **The name of the package is quoted in the frontmatter**, it is written as
  `'@2flexible/2flex': minor`.
- **The note of a change is written in the past tense**, "Added the
  `TriangleBlock`", not "Adds" and not "The `TriangleBlock` is added".
- **The note names the symbols in backticks**, so the changelog of the
  package reads well on the page of the release.
- **A private package is not published**, a changeset of a private package
  does not reach npm.
- **The workflow of the release does not run on a pull request**, it runs on
  a push into `main`, so the version is not written by hand.
- **The pull request of the version is not checked by the workflow of the
  checks**, it holds nothing but the version of the packages.
- **The arguments of a script are passed to it by pnpm**, the separator
  between the script and its arguments is not one of them, so the publish is
  `pnpm exec changeset publish --tag latest` and not
  `pnpm run changeset:publish -- --tag latest`.
- **The packages are published with the trusted publisher of npm**, the
  token of npm is not given to the action. The token is written into the
  npmrc of the runner and it is used instead of the identity of the
  workflow, so the registry refuses the publish.
- **Every package has a trusted publisher of its own**, it is set on the page
  of the package on npmjs.com, the workflow of the release is the publisher
  of them all.
- **The changesets of the repository are not deleted by hand**, the version
  command consumes them and writes the notes into the changelog.
