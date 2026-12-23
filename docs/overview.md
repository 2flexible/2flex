---
id: overview
title: Scene architecture
description: Understand how a scene, its blocks and the viewport fit together.
---

A scene is a tree of blocks owned by a canvas. A rectangle can contain a text block while remaining a single movable object in the scene.

<div data-guide-demo="architecture"></div>

Drag the parent or double-click a coordinate to edit it. The child’s scene coordinates update as its parent or relative position changes.

The canvas updates the layout of blocks and draws the result. Each block owns its geometry and state. Moving a parent updates the position of its relative children. Absolute and fixed children are outside the parent’s layout.

## Scene tree

The canvas owns the root blocks. Each block can have its own children, forming a hierarchy. Use `removeChild()` and `addChild()` to move a block between parents.

<div data-guide-demo="architecture-tree"></div>

Choose a parent for the button. Its relative position stays the same, while its scene position and place in the tree change.

## Viewport

The viewport controls which part of the scene is visible. Panning and zooming change the view of the scene without editing the stored geometry.

<div data-guide-demo="architecture-viewport"></div>

Change the pan and zoom values. The parent’s position in scene coordinates stays constant, while its position in canvas pixels changes.

## Follow the data

<div data-guide-demo="architecture-data-flow"></div>

Change the parent’s width. `block.set()` schedules an update, the child’s relative width resolves against the parent, and the canvas redraws the affected scene.

Learn more about [parent and child blocks](/docs/the-block/#parent-and-child-blocks), [canvas](/docs/canvas/) and [coordinates](/docs/transform/#coordinate-systems).
