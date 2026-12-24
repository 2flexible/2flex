---
title: ImageBlock
description: An image with object-fit, clipping, and tiling.
slug: image-block
---

# Class: ImageBlock\<T\>

Draws an image URL or a canvas-compatible image source with fitting, cropping and tiling.

## Type Parameters

| Type Parameter                                                                            | Default type                                  |
| ----------------------------------------------------------------------------------------- | --------------------------------------------- |
| <a id="type-parameter-t"></a> `T` _extends_ [`ImageBlockOptions`](image-block-options.md) | [`ImageBlockOptions`](image-block-options.md) |

## Constructors

### Constructor

```ts
new ImageBlock<T>(options): ImageBlock<T>;
```

#### Parameters

| Parameter | Type                                          |
| --------- | --------------------------------------------- |
| `options` | [`ImageBlockOptions`](image-block-options.md) |

#### Returns

`ImageBlock`\<`T`\>

## Properties

### objectFit

```ts
objectFit: OptionAccessor<ImageBlockOptions, "objectFit">;
```

Fits the source within the block using `contain`, `cover`, `fill` or
`scale-down` (default). Tiling takes precedence when either repeat option
is set.

---

### source

```ts
source: OptionAccessor<ImageBlockOptions, "source">;
```

The source drawn inside the block.

---

### clipX

```ts
clipX: OptionAccessor<ImageBlockOptions, "clipX">;
```

Horizontal sampling offset in the source. Defaults to 0. Cover fitting computes its own offset.

---

### clipY

```ts
clipY: OptionAccessor<ImageBlockOptions, "clipY">;
```

Vertical sampling offset in the source. Defaults to 0. Cover fitting computes its own offset.

---

### clipWidth

```ts
clipWidth: OptionAccessor<ImageBlockOptions, "clipWidth">;
```

Requested source sampling width. Fitting can recalculate it, and tiling uses the remaining source width.

---

### clipHeight

```ts
clipHeight: OptionAccessor<ImageBlockOptions, "clipHeight">;
```

Requested source sampling height. Fitting can recalculate it, and tiling uses the remaining source height.

---

### repeatX

```ts
repeatX: OptionAccessor<ImageBlockOptions, "repeatX">;
```

Horizontal tiling. A positive tile count divides the block width into
equal tiles. Use `'fill'` to draw whole source-sized tiles where they fit.
An unset axis uses the full block width.

---

### repeatY

```ts
repeatY: OptionAccessor<ImageBlockOptions, "repeatY">;
```

Vertical tiling. A positive tile count divides the block height into
equal tiles. Use `'fill'` to draw whole source-sized tiles where they fit.
An unset axis uses the full block height.

## Methods

### set()

```ts
set(options): void;
```

#### Parameters

| Parameter | Type |
| --------- | ---- |
| `options` | `T`  |

#### Returns

`void`

---

### init()

```ts
init(): void;
```

#### Returns

`void`
