# The errors and the types of a shape

The linter of the project holds the rules of this file, they are the rules
`2flex/error-message-prefix`, `2flex/no-restricted-any` and `2flex/no-enum`.

## The message of an error

**Incorrect:**

```ts
throw new Error('the width of the block is not a number')
```

**Correct:**

```ts
throw new Error('[2flex] the width of the block is not a number')
```

The prefix tells the origin of the message in the console of an application
that uses the library.

## The type of an unknown value

**Incorrect:**

```ts
const options = this.getOptionCurrent('borderWidth') as any
```

**Correct:**

```ts
const width = this.getOptionCurrent('borderWidth') as number | undefined
```

A value that is not known is `unknown`, a value that is known is a
concrete type.

## The type of a set of values

**Incorrect:**

```ts
export enum BorderStyle {
    Solid,
    Dotted,
}
```

**Correct:**

```ts
export type BorderStyle = 'solid' | 'dotted'
```

The linter rejects an `enum`, a union of string literals takes its place.

## The import of a file of the package

**Incorrect:**

```ts
import { ShapeBlock } from '@2flexible/2flex'
```

**Correct:**

```ts
import { ShapeBlock } from '../ShapeBlock'
```

The name of the package is used by the tests, the examples and the other
packages, a file of the package imports its own files.

## The type of a value that is not known

**Incorrect:**

```ts
const value: unknown = this.options.get('fillColor')
if (typeof value === 'string') context.fillStyle = value
```

**Correct:**

```ts
const value = this.options.get('fillColor')
if (typeof value === 'string') context.fillStyle = value
```

`unknown` is narrowed by a check, it does not need a cast.

## The state of a shape

**Incorrect:**

```ts
export class TriangleBlock extends ShapeBlock {
    fillColor?: string
}
```

**Correct:**

```ts
export class TriangleBlock extends ShapeBlock {
    #fillColor?: string
}
```

A state that is not an option of the block is a private field.
