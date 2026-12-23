---
id: events
title: Events
description: Respond to pointer and keyboard input on blocks.
---

Register an event handler on the block that should receive the input. The handler receives the native mouse or keyboard event, so it can read coordinates, buttons and modifier keys and update block properties.

## Click and double-click

Use `click()` for a single action, such as toggling a button or opening a panel. Use `dblclick()` when an action requires a double-click.

```ts
import { RectangleBlock } from '@2flexible/2flex'

const button = new RectangleBlock({
    x: 65, y: 88, width: 220, height: 86,
    backgroundColor: '#2563eb',
    borderRadius: 9,
})

let active = false
let doubleClicks = 0

button.click(() => {
    active = !active
    button.set({ backgroundColor: active ? '#0d9488' : '#2563eb' })
})

button.dblclick(() => {
    doubleClicks++
})

canvas.add(button)
```

A double-click normally produces two click events followed by a double-click event. Try both gestures and observe the counters.

<div data-guide-demo="events"></div>

## Pointer enter and leave

Use `mouseenter()` and `mouseleave()` to respond when a pointer moves into or out of a block. These events are useful for highlighting a target or displaying additional information.

```ts
button.mouseenter(() => {
    button.set({ backgroundColor: '#0d9488' })
})

button.mouseleave(() => {
    button.set({ backgroundColor: '#2563eb' })
})
```

<div data-guide-demo="events-hover"></div>

## Press and release

`mousedown()` runs when the pointer button is pressed, and `mouseup()` runs when it is released over the block. These are useful for interactions that have a pressed state.

```ts
button.mousedown((event) => {
    if (event.button !== 0) return
    button.set({ backgroundColor: '#0d9488' })
})

const release = () => {
    button.set({ backgroundColor: '#2563eb' })
}

button.mouseup(release)
button.mouseleave(release)
```

A release can occur outside the original block. Use `mouseleave()` to cancel a press when the user moves away. A native `mouseleave` listener on `canvas.canvas` can also handle the pointer leaving the entire canvas.

<div data-guide-demo="events-press"></div>

## Pointer movement and coordinates

Use `mousemove()` to respond to pointer movement over a block. Convert the event into scene coordinates using `canvas.getCursorPosition(event)`. For an unrotated block, subtract the block's scene position to obtain its local coordinates.

```ts
block.mousemove((event) => {
    const { x, y } = canvas.getCursorPosition(event)
    const localX = x - block.x()
    const localY = y - block.y()

    console.log({ x, y, localX, localY })
})
```

Move over the area to see the pointer position, local offsets and native `buttons` value update.

<div data-guide-demo="events-pointer"></div>

See [coordinate systems](/docs/transform/#coordinate-systems) for the relationship between scene coordinates and canvas pixels.

## Hover and stacking order

Use `mouseover()` and `mouseout()` to track which block is hovered in a scene with overlapping elements. A block covered by another interactive block can lose its hovered state even while the pointer is within its bounds.

```ts
block.mouseover(() => {
    block.set({ border: [3, 'solid', '#ffffff'] })
})

block.mouseout(() => {
    block.set({ borderWidth: 0 })
})
```

The purple block has a higher `zIndex` than the blue block. Move the purple block using its position controls, then hover the covered and exposed areas. The inspector shows which block receives the hover.

<div data-guide-demo="events-overlap"></div>

## Keyboard events

Use `keydown()` and `keyup()` for keyboard-driven actions. Focusing the canvas allows its block keyboard handlers to receive events.

```ts
block.keydown((event) => {
    if (event.key === 'ArrowRight') {
        block.set({ x: block.x() + 12 })
    }
})

block.keyup((event) => {
    if (event.key === 'ArrowRight') {
        console.log('Right arrow released')
    }
})
```

Click the canvas and use the arrow keys to move the square. Adjust the step to control how far it moves on each key press.

<div data-guide-demo="events-keyboard"></div>

## Modifier keys and context menu

The native event provides information about the mouse button and modifier keys. Use `contextMenu()` for right-click actions. Call `event.preventDefault()` when the block handles the context menu itself.

```ts
block.click((event) => {
    console.log(event.button, event.shiftKey, event.ctrlKey)
})

block.contextMenu((event) => {
    event.preventDefault()
    // Open a contextual action for this block.
})
```

Click or right-click the block while holding Shift, Ctrl, Alt or Meta to inspect the event properties.

<div data-guide-demo="events-modifiers"></div>

Use [interactions](/docs/interactions/) for built-in dragging, selection and resizing behaviors.
