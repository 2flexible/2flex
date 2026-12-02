# The metadata of an example

The examples are found by the files of the `examples` folder, so the name of
a folder and the `meta.json` of an example decide what is read.

## The meta of an example

**Incorrect:**

```json
{
    "name": "hover",
    "text": "A block that changes its colour when the mouse is over it."
}
```

**Correct:**

```json
{
    "title": "Hover",
    "description": "A block that changes its colour when the mouse is over it."
}
```

The `meta.json` holds a `title` and a `description`, a field with another
name is not read.

## The name of the folder of an example

**Incorrect:**

```text
examples/2flex/05-interaction/HoverExample/
```

**Correct:**

```text
examples/2flex/05-interaction/hover/
```

The name of a folder is kebab-case, and the groups of the examples of the
library are numbered, so they are read in the order of the numbers.

## The description of an example

**Incorrect:**

```json
{
    "title": "Hover",
    "description": "hover"
}
```

**Correct:**

```json
{
    "title": "Hover",
    "description": "A block that changes its colour when the mouse is over it."
}
```

The description is the sentence under the title of the page of the example,
so it is a full sentence that names what the example shows.

## The example of the react bindings

**Incorrect:**

```json
{
    "title": "Custom block",
    "description": "A block of your own, used as a component."
}
```

**Correct:**

```json
{
    "title": "Custom block",
    "description": "A block of your own, used as a component.",
    "kind": "react"
}
```

An example of the react bindings lives in `examples/2flex-react` and holds
the `kind`, so the script of the scaffold writes the project of a react
example.

## The import of the library

**Incorrect:**

```ts
import { Canvas, RectangleBlock } from '../../../../packages/2flex/src'
```

**Correct:**

```ts
import { Canvas, RectangleBlock } from '@2flexible/2flex'
```

An example is written the way a consumer of the package writes the code, so
it imports the package by its name.
