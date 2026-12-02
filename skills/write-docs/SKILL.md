---
name: write-docs
description: >-
  Writes a page of the documentation of 2flex under docs, or changes one that
  is already there. Use when the task is to document a feature, to write a
  guide, to fix the text of a page, to add a page to the navigation, or to
  write the description of a class or an option for the reference. Not for
  the code of the library, not for the reference under docs/api, which is
  generated, and not for the examples.
metadata:
  author: 2flex
  version: "1.0"
---

# Write the documentation

The documentation lives in the `docs` folder of the repository. The website
reads it from there, so a page is written once and it is served everywhere.

## Preflight

1. Read `docs/config.json`, it holds the sections of the navigation and the
   path of every page.
2. Read a page of the same section, the style of the section is the style of
   its pages.
3. Run `git status --short`, a page that is already changed is not written
   twice.

## Critical rules

- **A guide has a frontmatter**, it holds `id`, `title` and `description`.
- **Every page is listed in `docs/config.json`**, a page that is not listed
  is not reachable.
- **The `to` of a page is the path of its file without the extension**, a
  page of the reference is `api/<slug>`.
- **The pages under `docs/api` are generated**, they are never edited by
  hand. The text of a page comes from the doc comment of the symbol it
  documents.
- **An alert is written as an alert of GitHub**, `> [!NOTE]`,
  `> [!WARNING]` or `> [!TIP]`.
- **A block of code can hold a title**, ` ```typescript title="scene.ts" `.

The wrong and the right way is written down in
[rules/frontmatter.md](rules/frontmatter.md).

## The procedure

### 1. The page of the guide

`docs/<slug>.md`, the name of the file is kebab-case.

```markdown
---
id: viewport
title: The viewport
description: The camera of the canvas, the part of the scene that is on the screen.
---

The body of the page.
```

The anatomy of a page is written down in [page-anatomy.md](page-anatomy.md).

### 2. The entry in the navigation

The page is listed in `docs/config.json`, in the section it belongs to.

```json
{
    "sections": [
        {
            "label": "Guide",
            "tab": "guides",
            "children": [{ "label": "The viewport", "to": "viewport" }]
        }
    ]
}
```

The `to` of a page is the path of the file of the page without its
extension, `viewport` for `docs/viewport.md`. The pattern of the path is
checked by the schema of the manifest, a path holds lowercase words that are
separated by a dash, and the path of a page of the reference starts with
`api/`.

### 3. The reference of a symbol

The pages under `docs/api` are written by TypeDoc from the sources of the
library, they are committed to the repository, so the website does not have
to run it.

```bash
pnpm run generate-docs
```

The text of a page comes from the doc comment of the symbol, so the
description of a class belongs into the doc comment of the class.

```ts
/**
 * A rectangle with a fill, a border and rounded corners.
 */
export class RectangleBlock extends ShapeBlock {}
```

> **Do not change the files under `docs/api` by hand.** They are overwritten
> the next time the reference is generated.

### 4. The check of the documentation

```bash
pnpm run test:docs
```

The check reads the manifest of the navigation, validates it against the
schema of the documentation and checks that every internal link of every
page points to a page that exists.

## The validation loop

```bash
node skills/write-docs/scripts/check-doc-page.mjs viewport
pnpm run test:docs
```

The script reports what a page is missing, it exits with a failure while a
step of the procedure is not done. Fix what it reports and run it again.

## Gotchas

- **The manifest is checked against a schema**, a field that does not exist
  in the schema is rejected, so only `label`, `to`, `badge`, `addedAt`,
  `updatedAt` and `tab` are written into an entry.
- **The links of a page are checked**, a link to a page that does not exist
  fails the check of the documentation. The links to the outside of the
  documentation are not checked.
- **The links of the code blocks are not checked**, a snippet can hold
  anything.
- **The pages of the reference are listed in the section of the API**, their
  `to` starts with `api/`.
- **The description of a page is used in the search**, it is a short
  sentence that names what the page holds.
- **A page of the guide is written by hand**, the reference is generated. The
  two are never mixed.
