# The anatomy of a shape

The file of a shape holds five parts, in this order.

## The imports

The imports of a file of the package are relative, the name of the package
is only used by the tests, the examples and the other packages.

```ts
import { type OwnOptionAccessors } from '../BaseBlock'
import { ShapeBlock } from '../ShapeBlock'
import { type ShapeBlockOptions } from '../ShapeBlock'
```

A type is imported inline, `import { type Foo } from './Foo'`.

## The types of the options

The options of a shape are an interface that extends the options of the
parent, `ShapeBlockOptions` for a shape and `BlockOptions` for a block that
is not drawn.

```ts
export interface TriangleBlockOptions extends ShapeBlockOptions {
    /**
     * The colour the triangle is filled with.
     */
    fillColor?: string
}
```

Every option carries a doc comment, the comment becomes the text of the
reference of the option. The comment starts with a sentence and describes the
behaviour, it ends with a period.

An option that holds a value the library resolves writes the resolved type
as well, so the type of the accessor is known.

```ts
borderRadius?: ResolvedAs<BorderRadius, number[]>
```

## The accessors

The accessors of the options are an interface that is **not exported**, it is
merged into the class at the end of the file. The lint rule
`2flex/mixin-options-naming` and the shape of the library ask for it.

```ts
interface TriangleBlockAccessors extends OwnOptionAccessors<
    TriangleBlockOptions,
    ShapeBlockOptions
> {}
```

The second type is the options of the parent, the accessors that are
inherited are not repeated.

## The class

```ts
export class TriangleBlock<
    T extends TriangleBlockOptions = TriangleBlockOptions,
> extends ShapeBlock<T> {
    constructor(options: TriangleBlockOptions) {
        super(options as T)
        this.#defineProperties()
    }
```

The class is generic, the type parameter narrows the options of a block. The
constructor takes the options of the class and hands them to the parent.

### The properties

Every option that is not inherited is declared as a property of the block.

```ts
    #defineProperties() {
        this.addProperty('fillColor', 'black')
    }
```

The signature of `addProperty` is:

```ts
addProperty<TBlock, TVal, TResolved>(
    method: string,
    defaultValue: TResolved,
    widthRelated?: boolean,
    func?: (block: TBlock, opt: TResolved) => void,
    valueConverter?: ValueConverterFunc<TVal, TResolved, TBlock>
): void
```

| Argument         | What it does                                        |
| ---------------- | --------------------------------------------------- |
| `method`         | The name of the option                              |
| `defaultValue`   | The value of the option when it is not given        |
| `widthRelated`   | The number is relative to the width of the block    |
| `func`           | Called when the option is set                       |
| `valueConverter` | Turns the value of the option into the stored value |

A private field holds the state that the option does not describe, the
private fields of a class are written with a `#`.

### The drawing

```ts
    draw(): void {
        const context = this.context
        if (!context) return
        // ...
    }
```

The drawing happens on the context of the block, so the method returns when
there is no context. The box of the block is read with `this.__boxWidth()` and
`this.__boxHeight()`, the position of the block with `this.realCenterX` and
`this.realCenterY`.

A shape that is not a path of the canvas overrides `checkInBound`, so the
mouse knows when it is over the shape and not over its box.

## The merge of the accessors

The last statement of the file merges the accessors into the class, so the
options of the block are typed.

```ts
export interface TriangleBlock extends TriangleBlockAccessors {}
```

## The order of the file

```text
the imports
the types of the options
the interface of the accessors
the class
    the private fields
    the constructor
    #defineProperties
    the setters
    draw
    the private methods
the merge of the accessors
```
