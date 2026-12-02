---
name: add-mixin
description: >-
  Adds a new mixin to the 2flex library in packages/2flex/src/mixins, a
  behaviour that is added to every block, such as dragging, resizing or
  animating. Use when the task is to create a mixin, to give the blocks of
  the library a new behaviour, or to extend a block with something every
  block can do. Not for a new shape, not for a behaviour that belongs to a
  single block, and not for the react bindings.
metadata:
  author: 2flex
  version: "1.0"
---

# Add a mixin

A mixin is a factory that takes a class and returns a class that extends
it. The mixins are put together in `packages/2flex/src/Block.ts`, so the
block of the library carries the behaviour of all of them.

## Preflight

1. Read `packages/2flex/src/Block.ts`, it holds the chain of the mixins and
   the options they bring.
2. Read the mixin that is closest to the one you are adding,
   `SelectableBlock` is the shortest one and `AnimationBlock` the one with
   the most options.
3. Read `packages/2flex/src/const.ts`, the running events of the library live
   there.

## Critical rules

- **The file is named `<Name>Block.ts`**, the name of the mixin is
  `<Name>Block`.
- **The options are named `I<Name>Options`**, they extend
  `BaseBlockOptions`, and the lint rule `2flex/mixin-options-naming` rejects
  any other name.
- **The accessors are named `<Name>BlockAccessors`** and they are **not
  exported**, the same lint rule rejects an exported one. A mixin that adds
  no options declares none, the mixin of the animation is such a one.
- **The class of the mixin is returned**, the factory ends with
  `interface <Name>Block extends <Name>BlockAccessors {}` and
  `return <Name>Block`.
- **The errors start with `[2flex] `.**
- **The imports are relative**, `'../BaseBlock'` and not
  `'@2flexible/2flex'`.

The wrong and the right way is written down in [rules/naming.md](rules/naming.md).

## The procedure

### 1. The file of the mixin

`packages/2flex/src/mixins/<Name>Block.ts`

```ts
import {
    type BaseBlock,
    type BaseBlockOptions,
    type OwnOptionAccessors,
} from '../BaseBlock'
import { type BlockConstructor } from '../types'

export interface IShadowOptions extends BaseBlockOptions {
    shadow?: boolean
}

interface ShadowBlockAccessors extends OwnOptionAccessors<
    IShadowOptions,
    BaseBlockOptions
> {}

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

The anatomy of a mixin is written down in [mixin-anatomy.md](mixin-anatomy.md).

### 2. The chain of the mixins

The options of the mixin are added to the options of the block, and the
factory is put into the chain of `packages/2flex/src/Block.ts`.

```ts
import { type IShadowOptions } from './mixins/ShadowBlock'
import { ShadowBlock } from './mixins/ShadowBlock'
```

```ts
export interface BlockOptions
    extends
        BaseBlockOptions,
        IShadowOptions,
        IOverflowOptions {
```

```ts
export class Block<T extends BlockOptions = BlockOptions> extends ShadowBlock(
    OverflowBlock(HotLineBlock(SelectableBlock(BaseBlock)))
) {
```

The chain is read from the inside out, the mixin that is written last is the
outermost class.

### 3. The test

`packages/2flex/src/tests/unit/shadowBlock.test.ts`

```ts
import { describe, it, expect, afterEach } from 'vite-plus/test'
import { Block, Canvas } from '@2flexible/2flex'
import { flush, removeCanvasElements } from './helpers'

describe('ShadowBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should add the shadow option to a block', () => {
        const block = new Block({})
        expect(block.shadow()).toBe(false)
    })
})
```

### 4. The changeset

```bash
pnpm run changeset
```

The changeset bumps `@2flexible/2flex` and its body names the new mixin.

## The validation loop

```bash
node skills/add-mixin/scripts/check-mixin.mjs ShadowBlock
pnpm run check
pnpm run test
```

The script lists what is missing and where it belongs, it exits with a
failure while a step of the procedure is not done. Fix what it reports and
run it again, then run the checks of the repository.

## Gotchas

- **The constructor of a mixin takes a rest parameter**, the arguments are
  handed to the base class unchanged. The lint rule
  `typescript/no-explicit-any` is turned off for the mixins, because the
  parameter cannot be typed any other way.
- **The private fields of a mixin belong to the class of the factory**, they
  are not reachable from the block, so the state is read with the accessors
  of the options.
- **A mixin that draws or that handles the mouse registers a running
  event**, the name of the event is a constant of `const.ts`, and the event
  is unregistered when the behaviour is switched off.
- **A change of a mixin is a change of every block**, the tests of the
  library are the proof of it, run the whole suite and not the file of the
  new mixin alone.
- **The options of a mixin are the options of every block**, a name that
  clashes with an option of the library breaks the consumers of the package.
