# The anatomy of a mixin

A mixin is a factory that takes a class and returns a class that extends
it. The file of a mixin holds four parts.

## The imports

```ts
import {
    type BaseBlock,
    type BaseBlockOptions,
    type OwnOptionAccessors,
} from '../BaseBlock'
import { SELECTABLE_RUNNING_EVENT } from '../const'
import { type BlockConstructor } from '../types'
```

`BlockConstructor` is the type of a constructor, it is the type of the class
that the mixin extends.

## The options

The options of a mixin are an interface that extends the options of the
base block.

```ts
export interface IShadowOptions extends BaseBlockOptions {
    shadow?: boolean
}
```

The name of the interface is `I` and the name of the mixin without the word
`Block`, so the mixin `ShadowBlock` has the options `IShadowOptions`. The
lint rule `2flex/mixin-options-naming` rejects any other name.

## The accessors

```ts
interface ShadowBlockAccessors extends OwnOptionAccessors<
    IShadowOptions,
    BaseBlockOptions
> {}
```

The accessors are not exported, the same lint rule rejects an exported one.
A mixin that adds no options declares none, so the mixin of the animation
has no accessors and no merge.

## The factory

```ts
export const ShadowBlock = <TBase extends BlockConstructor<BaseBlock>>(
    Base: TBase
) => {
    class ShadowBlock extends Base {
        constructor(...args: any[]) {
            super(...args)
            this.addProperty('shadow', false)
        }
    }
    interface ShadowBlock extends ShadowBlockAccessors {}
    return ShadowBlock
}
```

| Part                                                    | What it does                           |
| ------------------------------------------------------- | -------------------------------------- |
| `<TBase extends BlockConstructor<BaseBlock>>`           | The type of the class that is extended |
| `Base: TBase`                                           | The class that is extended             |
| `class <Name>Block extends Base`                        | The class of the behaviour             |
| `interface <Name>Block extends <Name>BlockAccessors {}` | The merge of the accessors             |
| `return <Name>Block`                                    | The class that the factory returns     |

The constructor of the mixin takes a rest parameter and hands it to the base
class, the arguments of a block reach the mixin unchanged.

## The behaviour of the mixin

A mixin that adds a behaviour uses the hooks of the base block.

```ts
block.__addEvent('mousedown', mouseDownEvent)
block.__updateRunningEvent(SELECTABLE_RUNNING_EVENT, true)
block.__isRunningEventActive(SELECTABLE_RUNNING_EVENT)
block.__invokeChange()
block.__registerZIndex()
block.canvas?.demandInvoke(block)
```

The names of the hooks begin with two underscores, they are the API of the
library for the mixins and for the support classes.

## The state of the mixin

A state that is not an option is a private field of the class of the
factory.

```ts
class SelectableBlock extends Base {
    #isSelectable: boolean
    #eventsAdded = false
}
```

The state is read through the accessors of the options, the block of the
consumer never sees the private field.

## The order of the file

```text
the imports
the interface of the options
the interface of the accessors
the factory
    the class
        the private fields
        the constructor
        the private methods
    the merge of the accessors
    the return of the class
```
