---
title: VideoBlock
description: Video playback with fitting, clipping, and tiling.
slug: video-block
---

# Class: VideoBlock\<T\>

Plays an HTML video element on the canvas with fitting, cropping and frame tiling.

## Type Parameters

| Type Parameter                                                                            | Default type                                  |
| ----------------------------------------------------------------------------------------- | --------------------------------------------- |
| <a id="type-parameter-t"></a> `T` _extends_ [`VideoBlockOptions`](video-block-options.md) | [`VideoBlockOptions`](video-block-options.md) |

## Constructors

### Constructor

```ts
new VideoBlock<T>(options): VideoBlock<T>;
```

#### Parameters

| Parameter | Type                                          |
| --------- | --------------------------------------------- |
| `options` | [`VideoBlockOptions`](video-block-options.md) |

#### Returns

`VideoBlock`\<`T`\>

## Properties

### objectFit

```ts
objectFit: OptionAccessor<VideoBlockOptions, "objectFit">;
```

Fits the source within the block using `contain`, `cover`, `fill` or
`scale-down` (default). Tiling takes precedence when either repeat option
is set.

---

### source

```ts
source: OptionAccessor<VideoBlockOptions, "source">;
```

The source drawn inside the block.

---

### clipX

```ts
clipX: OptionAccessor<VideoBlockOptions, "clipX">;
```

Horizontal sampling offset in the source. Defaults to 0. Cover fitting computes its own offset.

---

### clipY

```ts
clipY: OptionAccessor<VideoBlockOptions, "clipY">;
```

Vertical sampling offset in the source. Defaults to 0. Cover fitting computes its own offset.

---

### clipWidth

```ts
clipWidth: OptionAccessor<VideoBlockOptions, "clipWidth">;
```

Requested source sampling width. Fitting can recalculate it, and tiling uses the remaining source width.

---

### clipHeight

```ts
clipHeight: OptionAccessor<VideoBlockOptions, "clipHeight">;
```

Requested source sampling height. Fitting can recalculate it, and tiling uses the remaining source height.

---

### repeatX

```ts
repeatX: OptionAccessor<VideoBlockOptions, "repeatX">;
```

Horizontal tiling. A positive tile count divides the block width into
equal tiles. Use `'fill'` to draw whole source-sized tiles where they fit.
An unset axis uses the full block width.

---

### repeatY

```ts
repeatY: OptionAccessor<VideoBlockOptions, "repeatY">;
```

Vertical tiling. A positive tile count divides the block height into
equal tiles. Use `'fill'` to draw whole source-sized tiles where they fit.
An unset axis uses the full block height.

---

### autoPlay

```ts
autoPlay: OptionAccessor<VideoBlockOptions, "autoPlay">;
```

---

### onPlay

```ts
onPlay: OptionAccessor<VideoBlockOptions, "onPlay">;
```

## Accessors

### isPlaying

#### Get Signature

```ts
get isPlaying(): boolean;
```

##### Returns

`boolean`

---

### isPaused

#### Get Signature

```ts
get isPaused(): boolean;
```

##### Returns

`boolean`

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

---

### pause()

```ts
pause(): void;
```

#### Returns

`void`

---

### play()

```ts
play(): void;
```

#### Returns

`void`
