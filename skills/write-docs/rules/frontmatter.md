# The frontmatter of a page

The manifest of the navigation is checked against the schema of the
documentation, `docs/config.schema.json`, so only the fields of the schema
are written into an entry.

## The frontmatter of a page

**Incorrect:**

```markdown
---
title: The viewport
description: The camera of the canvas.
---
```

**Correct:**

```markdown
---
id: viewport
title: The viewport
description: The camera of the canvas, the part of the scene that is on the screen.
---
```

A guide holds `id`, `title` and `description`. The `id` matches the name of
the file of the page.

## The entry of a page in the navigation

**Incorrect:**

```json
{
    "sections": [
        {
            "label": "Guide",
            "children": [
                { "label": "The viewport", "to": "viewport.md", "icon": "eye" }
            ]
        }
    ]
}
```

**Correct:**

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

The `to` of a page is the path of its file without the extension, and a
field that the schema does not know, `icon` here, is rejected.

## The path of a page

**Incorrect:**

```json
{ "label": "The viewport", "to": "The Viewport" }
```

**Correct:**

```json
{ "label": "The viewport", "to": "the-viewport" }
```

The path holds lowercase words that are separated by a dash, the path of a
page of the reference starts with `api/`.

## The page of the reference

**Incorrect:**

```json
{ "label": "CircleBlock", "to": "circle-block" }
```

**Correct:**

```json
{ "label": "CircleBlock", "to": "api/circle-block" }
```

A page of the reference lives under `docs/api`, so its path starts with
`api/`.

## The reference of a symbol

**Incorrect:**

```text
docs/api/circle-block.md
```

The file is edited by hand.

**Correct:**

```bash
pnpm run generate-docs
```

The file is written by the generator of the reference, the text of the page
comes from the doc comment of the symbol.
