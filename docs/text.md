---
id: text
title: Text
description: Draw, style, wrap, measure and edit text on the canvas.
---

`TextBlock` draws text as part of the scene. Use it for labels, readouts, annotations and editable content. Text blocks support the same positioning, layout, transformation and interaction options as other blocks.

## Text and typography

Set the content with `text` and the font with `fontFamily`, `fontSize`, `fontWeight` and `fontStyle`. Use `color` for the glyph fill and `letterSpacing` to adjust the space between characters.

```ts
import { TextBlock } from '@2flexible/2flex'

const label = new TextBlock({
    x: 40,
    y: 120,
    text: 'Typography',
    fontFamily: 'sans-serif',
    fontSize: 32,
    fontWeight: 'bold',
    fontStyle: 'normal',
    color: '#334155',
    letterSpacing: 1,
})

canvas.add(label)
```

Change the content or font options through `set()`. The text is rendered again with the new values.

<div data-guide-demo="text"></div>

## Fill and outline

Set `strokeColor` and `strokeWidth` to draw an outline around each glyph. Use a transparent `color` for outlined text.

```ts
label.set({
    color: 'transparent',
    strokeColor: '#2563eb',
    strokeWidth: 2,
})
```

<div data-guide-demo="text-stroke"></div>

## Wrapping and line height

Specify a width to control where text wraps. The `wrap` option determines how a line breaks.

| Value    | Behavior                                |
| -------- | --------------------------------------- |
| `word`   | Wraps at word boundaries when possible. |
| `letter` | Wraps between characters.               |
| `nowrap` | Draws the text on a single line.        |

Use `lineHeight` to change the distance between lines. A value of `1.5` or `'150%'` sets the line height to one and a half times the font size.

```ts
const paragraph = new TextBlock({
    width: 172,
    fontSize: 22,
    text: 'Monitor feedwater flow rate',
    wrap: 'word',
    lineHeight: 1.5,
    color: '#334155',
})
```

Change the width and wrapping mode to see how the text extends or breaks at the dashed boundary. Wrap controls horizontal line breaks. Enable **Clip overflow** to clip the text at its parent boundary using `overflow: 'hidden'`.

<div data-guide-demo="text-wrap"></div>

## Automatic sizing

Omit `width` and `height` to let a text block calculate its dimensions from the content and font. Supply a width and omit the height for text that can grow as it wraps.

```ts
const status = new TextBlock({
    text: 'Ready',
    fontSize: 30,
    color: '#334155',
})

canvas.add(status)
status.set({ text: 'System ready' })
```

The inspector displays the calculated width and height as the content changes. You can also use `measureText()` to retrieve Canvas text metrics for a string.

<div data-guide-demo="text-auto-size"></div>

## Alignment in containers

Use a layout container to align a text block with other content. A flex layout with a row direction places the text horizontally using `justifyContent` and vertically using `alignItems`.

```ts
import { LayoutBlock } from '@2flexible/2flex'

const container = new LayoutBlock({
    width: 304,
    height: 156,
    layout: 'flex',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
})

container.addChild(new TextBlock({
    position: 'relative',
    width: 90,
    height: 33,
    text: 'Ready',
    fontSize: 30,
    color: '#2563eb',
}))

canvas.add(container)
```

<div data-guide-demo="text-alignment"></div>

## Editing text

Set `editable: true` to allow native text editing on the canvas. Double-click the text to enter editing mode, type to change the content, drag to select characters, and click outside the text to finish editing.

```ts
const editableLabel = new TextBlock({
    text: 'Edit this label',
    fontSize: 25,
    color: '#ffffff',
    editable: true,
    caret: true,
    onEditable: (block) => {
        console.log(block.text())
    },
})
```

The `onEditable` callback receives the block when its text is edited. Set `caret: false` to hide the caret.

<div data-guide-demo="text-editing"></div>

See [Layout Block](/docs/layout/) for container alignment and [Overflow and clipping](/docs/overflow/) for bounded content.
