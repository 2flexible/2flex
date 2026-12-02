# The format of a changeset

A changeset is a markdown file in the `.changeset` folder. Its name is
kebab-case and it describes the change, so `triangle-shape.md` holds the
note of a new shape.

## The frontmatter

```markdown
---
'@2flexible/2flex': minor
---
```

The frontmatter holds the packages the change touches and the kind of the
version of every one of them.

```markdown
---
'@2flexible/2flex': minor
'@2flexible/2flex-react': patch
---
```

## The body

The body starts with a short sentence about the change, and it is followed
by the sections of the change and the points of it.

```markdown
Added a shape that draws a triangle.

### The new shape

- Added the `TriangleBlock`, which draws a triangle with a fill colour.
- The shape is exported by the package, so it is added to a canvas by name.

### The options

- Added the `fillColor` option, which is the colour the triangle is filled
  with. It is `black` by default.
```

| Part               | What it does                                        |
| ------------------ | --------------------------------------------------- |
| The first sentence | The note of the change, it is the summary           |
| A `###` section    | A group of points about one part of the change      |
| A `-` point        | One change, it starts with a verb in the past tense |

## The house style

The notes of the repository are written in plain English, they name the
symbols in backticks and they start with a verb in the past tense.

```markdown
Added the `add` command, which writes the blocks of a registry into the
project.

### The command line

- Added the `add` command, which writes the blocks of a registry into the
  project. The files of the blocks are written into the folder of the
  blocks.
- Added the `list` command, which prints the items of the registry.
```

**Written like this:**

```markdown
The new add command is added, it writes the blocks.
```

## The kinds of the version

```markdown
---
'@2flexible/2flex': patch
---
```

| Kind    | When it is used                             |
| ------- | ------------------------------------------- |
| `patch` | A fix, a change that does not break the api |
| `minor` | A new feature, an addition to the api       |
| `major` | A change that breaks the api of a version   |

## The packages

| Package                  | When it is bumped                      |
| ------------------------ | -------------------------------------- |
| `@2flexible/2flex`       | A change of the library                |
| `@2flexible/2flex-react` | A change of the react bindings         |
| `@2flexible/cli`         | A change of the command line           |
| `@2flexible/registry`    | A change of the blocks of the registry |

## The changelog

The release writes the notes of the changesets into the `CHANGELOG.md` of
every package.

```markdown
## 1.3.0

### Minor Changes

- a1b2c3d: Added a shape that draws a triangle.
```

The name of the commit of the changeset is written before the note, so the
note of a change can be found in the history of the repository.
