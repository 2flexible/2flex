# The naming of a shape

The linter of the project holds the rules of this file, they are the rules
`2flex/require-block-suffix`, `2flex/require-options-suffix` and
`2flex/no-access-modifiers`.

## The class of a shape

**Incorrect:**

```ts
export class Triangle {
    draw(): void {}
}
```

**Correct:**

```ts
export class TriangleBlock<
    T extends TriangleBlockOptions = TriangleBlockOptions,
> extends ShapeBlock<T> {
    draw(): void {}
}
```

## The options of a shape

**Incorrect:**

```ts
export interface TriangleOpts extends ShapeBlockOptions {
    fillColor?: string
}
```

**Correct:**

```ts
export interface TriangleBlockOptions extends ShapeBlockOptions {
    fillColor?: string
}
```

## The accessors of a shape

**Incorrect:**

```ts
export interface TriangleBlockAccessors extends OwnOptionAccessors<
    TriangleBlockOptions,
    ShapeBlockOptions
> {}
```

**Correct:**

```ts
interface TriangleBlockAccessors extends OwnOptionAccessors<
    TriangleBlockOptions,
    ShapeBlockOptions
> {}
```

The accessors are not exported, they are merged into the class at the end of
the file.

## The private state of a shape

**Incorrect:**

```ts
export class TriangleBlock extends ShapeBlock {
    private path?: Path2D
}
```

**Correct:**

```ts
export class TriangleBlock extends ShapeBlock {
    #path?: Path2D
}
```

The class is public by default, a private field is written with a `#` and an
access modifier is rejected by the linter.

## The name of the file of a shape

**Incorrect:**

```text
packages/2flex/src/shapes/triangle-block.ts
```

**Correct:**

```text
packages/2flex/src/shapes/TriangleBlock.ts
```

The name of a source file is PascalCase, the name of a test file is camelCase
and holds the word `Block`.

## The name of the page of a shape

**Incorrect:**

```text
docs/triangle-block.md
```

**Correct:**

```text
docs/triangle.md
```

The page of the guide is named after the shape without the word `Block`, the
page of the reference is named after the slug of the class, so
`docs/api/triangle-block.md`.
