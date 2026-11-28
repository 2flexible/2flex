---
title: base-block-options
description: The `base-block-options` API of the 2flex library.
slug: base-block-options
---

# Interface: BaseBlockOptions

The options every block understands.

The options of the blocks are read through accessors. Calling an option
without a value returns the current one, calling it with a value writes the
new one.

## Properties

### name?

```ts
name?: ResolvedAs<string, string | undefined>;
```

The name of the block.

The name is used to find a block with [Canvas.find](canvas.md#find).

---

### x?

```ts
x?: RelativeType;
```

The horizontal position of the block.

The value is a number of pixels or a relative value, for example `50%`
or `2rem`.

---

### y?

```ts
y?: RelativeType;
```

The vertical position of the block.

---

### cornerTopLeft?

```ts
cornerTopLeft?: XY;
```

The position of the top left corner of the block.

The corners are set by the layout of the parent, setting them by hand
takes the block out of the layout.

---

### cornerTopRight?

```ts
cornerTopRight?: XY;
```

The position of the top right corner of the block.

---

### cornerBottomLeft?

```ts
cornerBottomLeft?: XY;
```

The position of the bottom left corner of the block.

---

### cornerBottomRight?

```ts
cornerBottomRight?: XY;
```

The position of the bottom right corner of the block.

---

### width?

```ts
width?: RelativeType;
```

The width of the block.

---

### height?

```ts
height?: RelativeType;
```

The height of the block.

---

### minWidth?

```ts
minWidth?: RelativeType;
```

The smallest width the block can have.

---

### minHeight?

```ts
minHeight?: RelativeType;
```

The smallest height the block can have.

---

### maxWidth?

```ts
maxWidth?: RelativeType;
```

The biggest width the block can have.

---

### maxHeight?

```ts
maxHeight?: RelativeType;
```

The biggest height the block can have.

---

### scale?

```ts
scale?: RelativeType;
```

The scale of the block.

---

### position?

```ts
position?: Position;
```

The way the block is placed in its parent.

The value is `relative`, `absolute`, `fixed` or `sticky`.

---

### top?

```ts
top?: RelativeType;
```

The distance to the top edge of the parent.

---

### bottom?

```ts
bottom?: RelativeType;
```

The distance to the bottom edge of the parent.

---

### left?

```ts
left?: RelativeType;
```

The distance to the left edge of the parent.

---

### right?

```ts
right?: RelativeType;
```

The distance to the right edge of the parent.

---

### padding?

```ts
padding?: ResolvedAs<ShortHandRelativeType, ShortHandRelativeType | undefined>;
```

The space between the border of the block and its children.

---

### paddingTop?

```ts
paddingTop?: RelativeType;
```

The space between the top border of the block and its children.

---

### paddingRight?

```ts
paddingRight?: RelativeType;
```

The space between the right border of the block and its children.

---

### paddingBottom?

```ts
paddingBottom?: RelativeType;
```

The space between the bottom border of the block and its children.

---

### paddingLeft?

```ts
paddingLeft?: RelativeType;
```

The space between the left border of the block and its children.

---

### margin?

```ts
margin?: ResolvedAs<ShortHandRelativeType, ShortHandRelativeType | undefined>;
```

The space around the block.

---

### marginTop?

```ts
marginTop?: RelativeType;
```

The space above the block.

---

### marginRight?

```ts
marginRight?: RelativeType;
```

The space to the right of the block.

---

### marginBottom?

```ts
marginBottom?: RelativeType;
```

The space below the block.

---

### marginLeft?

```ts
marginLeft?: RelativeType;
```

The space to the left of the block.

---

### rotate?

```ts
rotate?: RelativeType;
```

The rotation of the block in radians.

---

### rotationCenterX?

```ts
rotationCenterX?: RelativeType;
```

The horizontal coordinate of the centre of the rotation.

---

### rotationCenterY?

```ts
rotationCenterY?: RelativeType;
```

The vertical coordinate of the centre of the rotation.

---

### rotationCenter?

```ts
rotationCenter?: SelfType;
```

The point of the block the rotation turns around.

The value is `self`, `parent` or `custom`.

---

### horizontalFlip?

```ts
horizontalFlip?: boolean;
```

Whether the block is mirrored on its vertical axis.

---

### verticalFlip?

```ts
verticalFlip?: boolean;
```

Whether the block is mirrored on its horizontal axis.

---

### zIndex?

```ts
zIndex?: number;
```

The z index of the block.

The block takes part in the stacking order of the scene when the value
is set.

---

### order?

```ts
order?: number;
```

The order of the block in its parent.

---

### hidden?

```ts
hidden?: boolean;
```

Whether the block is drawn.

A hidden block is not drawn and its children are not drawn either.

---

### important?

```ts
important?: BaseBlockOptions;
```

The options that are set on the block itself and not on its parent.

---

### flexShrink?

```ts
flexShrink?: number;
```

---

### flexBasis?

```ts
flexBasis?: FlexBasis;
```

---

### flexGrow?

```ts
flexGrow?: number;
```

---

### onRender?

```ts
onRender?: onRender;
```

---

### dependencies?

```ts
dependencies?: Dependencies;
```
