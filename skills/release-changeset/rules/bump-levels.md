# The kind of the version

The kind of the version tells the users of the library what a change does
to their code.

## A fix

**Incorrect:**

```markdown
---
'@2flexible/2flex': minor
---

Fixed the width of the border of a rectangle.
```

**Correct:**

```markdown
---
'@2flexible/2flex': patch
---

Fixed the width of the border of a rectangle.
```

A fix that does not change the api of a package is a `patch`.

## A new feature

**Incorrect:**

```markdown
---
'@2flexible/2flex': patch
---

Added the `TriangleBlock`.
```

**Correct:**

```markdown
---
'@2flexible/2flex': minor
---

Added the `TriangleBlock`.
```

A new feature that adds to the api of a package is a `minor`.

## A break of the api

**Incorrect:**

```markdown
---
'@2flexible/2flex': minor
---

Renamed the option `background` of the rectangle to `backgroundColor`.
```

**Correct:**

```markdown
---
'@2flexible/2flex': major
---

Renamed the option `background` of the rectangle to `backgroundColor`.
```

A change that breaks the code of the users is a `major`.

## An option that is added

**Incorrect:**

```markdown
---
'@2flexible/2flex': major
---

Added the `lineHeight` option to the text block.
```

**Correct:**

```markdown
---
'@2flexible/2flex': minor
---

Added the `lineHeight` option to the text block.
```

An option that is added is not a break of the api, the code of the users
keeps working, so the change is a `minor`.

## A change of the tests

**Incorrect:**

```markdown
---
'@2flexible/2flex': patch
---

Added a test for the border of a circle.
```

**Correct:**

```markdown

```

A change of the tests of the repository is not visible to the users of the
library, so it needs no changeset at all.

## The packages of the change

**Incorrect:**

```markdown
---
'@2flexible/2flex': minor
'@2flexible/2flex-react': minor
'@2flexible/cli': minor
---

Added the `TriangleBlock` to the library.
```

**Correct:**

```markdown
---
'@2flexible/2flex': minor
---

Added the `TriangleBlock` to the library.
```

A package is only named when the change touches it, the react bindings are
not changed by a new shape of the library.
