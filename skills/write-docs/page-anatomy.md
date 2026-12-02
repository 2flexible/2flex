# The anatomy of a page

A page of the documentation is a markdown file with a frontmatter.

## The frontmatter

```markdown
---
id: viewport
title: The viewport
description: The camera of the canvas, the part of the scene that is on the screen.
---
```

| Field         | What it holds                                             |
| ------------- | --------------------------------------------------------- |
| `id`          | The name of the page, it matches the name of the file     |
| `title`       | The name of the page in the navigation                    |
| `description` | A short sentence about the page, it is used in the search |

The frontmatter of a page of the reference holds `title`, `description` and
`slug`, it is written by the generator of the reference.

## The body

The body is written in plain markdown.

### The headings

A page starts with the text of the page and uses the headings of the
second level for the parts of it.

```markdown
## The camera of the canvas

The text of the part.
```

### The alerts

A note is written as an alert of GitHub.

```markdown
> [!NOTE]
>
> The text of the note.

> [!WARNING]
>
> The text of the warning.

> [!TIP]
>
> The text of the tip.
```

The alert holds a blank line with `>` before its text, so the alert is one
block.

### The blocks of code

A block of code can hold a title, the language of the block is the language
of the code.

````markdown
```typescript title="scene.ts"
const canvas = new Canvas('canvas', 600, 400)
```
````

The tabs of the package managers are written as a directive.

```markdown
<!-- ::start:tabs variant="package-manager" -->
```

### The links

A link points to a page of the documentation with the path of the site, and
to the outside with a full address.

```markdown
The [viewport](/docs/viewport/) of the canvas.
The [CircleBlock](/api/circle-block) of the library.
```

The check of the documentation follows the links of the pages, a link to a
page that does not exist fails the check.

## The pages of the guide

| Page                | What it holds                           |
| ------------------- | --------------------------------------- |
| `docs/<slug>.md`    | The guides, written by hand in markdown |
| `docs/api-index.md` | The index of the exported symbols       |
| `docs/config.json`  | The sections of the navigation          |

## The pages of the reference

The pages under `docs/api` are generated from the sources of the library by
TypeDoc. They are committed to the repository, so the website does not have
to run the generator.

```bash
pnpm run generate-docs
```

The name of a page of the reference is the slug of the symbol, the slug of
`RectangleBlock` is `rectangle-block`, so the page is
`docs/api/rectangle-block.md`.

The text of a page comes from the doc comment of the symbol it documents,
so the description of a class belongs into the doc comment of the class.
