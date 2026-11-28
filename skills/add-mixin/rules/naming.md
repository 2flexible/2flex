# The naming of a mixin

The linter of the project holds the rules of this file, they are the rule
`2flex/mixin-options-naming`.

## The options of a mixin

**Incorrect:**

```ts
export interface ShadowOptions extends BaseBlockOptions {
    shadow?: boolean
}
```

**Correct:**

```ts
export interface IShadowOptions extends BaseBlockOptions {
    shadow?: boolean
}
```

The name of the options is `I` and the name of the mixin without the word
`Block`, so the mixin `ShadowBlock` has the options `IShadowOptions`.

## The accessors of a mixin

**Incorrect:**

```ts
export interface ShadowBlockAccessors extends OwnOptionAccessors<
    IShadowOptions,
    BaseBlockOptions
> {}
```

**Correct:**

```ts
interface ShadowBlockAccessors extends OwnOptionAccessors<
    IShadowOptions,
    BaseBlockOptions
> {}
```

The accessors are not exported, they are merged into the class of the
factory.

## The file of a mixin

**Incorrect:**

```text
packages/2flex/src/mixins/shadow.ts
```

**Correct:**

```text
packages/2flex/src/mixins/ShadowBlock.ts
```

The name of the file is the name of the mixin, the mixin is called
`<Name>Block`.

## The merge of the accessors

**Incorrect:**

```ts
    class ShadowBlock extends Base {
        // ...
    }
    return ShadowBlock
```

**Correct:**

```ts
    class ShadowBlock extends Base {
        // ...
    }
    interface ShadowBlock extends ShadowBlockAccessors {}
    return ShadowBlock
```

Without the merge the options of the mixin are not typed on the block.

## The constructor of a mixin

**Incorrect:**

```ts
    class ShadowBlock extends Base {
        constructor(options: IShadowOptions) {
            super(options)
        }
    }
```

**Correct:**

```ts
    class ShadowBlock extends Base {
        constructor(...args: any[]) {
            super(...args)
        }
    }
```

The mixin does not know the signature of the class it extends, the arguments
are handed on unchanged.
