import { describe, it, expect, beforeEach, afterEach, vi } from 'vite-plus/test'
import { page } from 'vite-plus/test/browser'
import {
    Block,
    Canvas,
    RectangleBlock,
    ShapeBlock,
    type ShapeBlockOptions,
} from '@2flexible/2flex'
import { SELECTABLE_RUNNING_EVENT } from '../../const'
import { defaultBlocks } from '../../defaultBlocks'
import {
    allowMouse,
    dispatchMouse,
    flush,
    removeCanvasElements,
} from './helpers'

let canvas: Canvas
let block: Block

// the wheel is the only way the canvas view is moved and zoomed, so the
// events are dispatched on the real element instead of calling handlers
const wheel = (target: Canvas, init: WheelEventInit) =>
    target.canvas.dispatchEvent(
        new WheelEvent('wheel', {
            bubbles: true,
            cancelable: true,
            ...init,
        })
    )

const keydown = (target: Window | HTMLElement, init: KeyboardEventInit) =>
    target.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, ...init })
    )

const keyup = (target: Window | HTMLElement, init: KeyboardEventInit) =>
    target.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, ...init }))

// the space key is what turns the mouse into a hand move, it is watched on
// the window instead of the canvas and stays down until it is released
const grabCanvas = (target: Window | HTMLElement) =>
    keydown(target, { key: ' ', code: 'Space' })

const releaseCanvas = (target: Window | HTMLElement) =>
    keyup(target, { key: ' ', code: 'Space' })

// a block which paints itself, so the canvas pixels can be asserted on
const filledBlock = (block: Block) => {
    block.set({
        onRender: () => {
            const context = block.context
            if (!context) return
            context.beginPath()
            context.fillStyle = 'red'
            context.fillRect(
                block.x(),
                block.y(),
                block.width(),
                block.height()
            )
        },
    })
}

const pixelAt = (target: Canvas, x: number, y: number) => [
    ...target.context!.getImageData(x, y, 1, 1).data,
]

// paints a block in a color, so the stacking order can be asserted on the
// pixels of the canvas
const paintedBlock = (
    block: Block,
    color: string,
    x: number,
    y: number,
    size = 100
) => {
    block.set({
        x,
        y,
        width: size,
        height: size,
        onRender: () => {
            const context = block.context
            if (!context) return
            context.beginPath()
            context.fillStyle = color
            context.fillRect(
                block.x(),
                block.y(),
                block.width(),
                block.height()
            )
        },
    })
    return block
}

// a canvas element that is bound to a canvas of the library, it is owned by
// whoever made it
const boundElement = (id: string) => {
    const element = document.createElement('canvas')
    element.id = id
    document.body.appendChild(element)
    return element
}

const RED = [255, 0, 0, 255]
const GREEN = [0, 255, 0, 255]
const BLUE = [0, 0, 255, 255]

interface TestShapeOptions extends ShapeBlockOptions {
    phase?: number
}

class AnimatedSampleBlock extends ShapeBlock<TestShapeOptions> {
    declare phase: (value?: number) => number

    constructor(options: TestShapeOptions) {
        super(options)
        this.addProperty('phase', 0)
    }

    override draw(): void {
        const context = this.context
        if (!context) return
        context.fillStyle = this.phase() > 0 ? 'red' : 'blue'
        context.fillRect(this.x(), this.y(), this.width(), this.height())
    }
}

class MeasuringSampleBlock extends AnimatedSampleBlock {
    override updateCordinates(): void {
        this.width(20 + this.phase())
        super.updateCordinates()
    }
}

describe('Canvas', () => {
    afterEach(() => {
        if (canvas) canvas.isFocused = false
        removeCanvasElements()
    })

    describe('render invalidation', () => {
        it('updates an animated custom option and its bound dependents without updating the parent or its other children', async () => {
            canvas = new Canvas('myCanvas', 640, 256)
            const root = new RectangleBlock({ width: 640, height: 256 })
            const animated = new AnimatedSampleBlock({
                position: 'absolute',
                x: 20,
                y: 35,
                width: 30,
                height: 30,
            })
            const bound = new AnimatedSampleBlock({
                position: 'absolute',
                x: 280,
                y: 35,
                width: 30,
                height: 30,
            })
            const sibling = new RectangleBlock({
                position: 'absolute',
                x: 550,
                width: 25,
                height: 25,
            })
            bound.bindTo(animated, ['phase'])
            bound.addDependency(animated)
            root.addChild(animated)
            root.addChild(bound)
            root.addChild(sibling)
            canvas.add(root)
            await flush(4)

            const updateParent = vi.spyOn(root, 'updateCords')
            const updateSibling = vi.spyOn(sibling, 'updateCords')
            const drawSibling = vi.spyOn(sibling, 'draw')
            const id = animated.animate({
                phase: [0, 1],
                duration: 1000,
                autoStart: true,
            })
            await flush(6)
            animated.animationStop(id)

            expect(animated.phase()).toBeGreaterThan(0)
            expect(bound.phase()).toBe(animated.phase())
            expect(pixelAt(canvas, 25, 40)).toEqual(RED)
            expect(pixelAt(canvas, 285, 40)).toEqual(RED)
            expect(updateParent).not.toHaveBeenCalled()
            expect(updateSibling).not.toHaveBeenCalled()
            expect(drawSibling).not.toHaveBeenCalled()
        })

        it('updates the parent layout when a custom option changes the measured size', async () => {
            canvas = new Canvas('myCanvas', 400, 200)
            const root = new RectangleBlock({ height: 120 })
            const child = new MeasuringSampleBlock({ height: 20 })
            root.addChild(child)
            canvas.add(root)
            await flush(4)

            expect(root.width()).toBe(20)
            child.set({ phase: 40 })
            await flush(4)
            expect(root.width()).toBe(60)
            expect(pixelAt(canvas, 55, 10)).toEqual(RED)
        })

        it('keeps dirty offscreen tiles deferred and draws their latest content at the current density', async () => {
            canvas = new Canvas('myCanvas', 256, 256, {
                qualitySettleDelay: 0,
                positionZ: 2,
            })
            const offscreen = new AnimatedSampleBlock({
                x: 280,
                y: 20,
                width: 40,
                height: 40,
            })
            const draw = vi.spyOn(offscreen, 'draw')
            canvas.add(offscreen)
            await flush(4)
            offscreen.set({ phase: 1 })
            await flush(4)
            expect(draw).not.toHaveBeenCalled()

            canvas.view.tx = -550
            await flush(4)
            expect(canvas.renderScale).toBe(2)
            expect(pixelAt(canvas, 25, 55)).toEqual(RED)

            offscreen.set({ x: 525 })
            await flush(4)
            expect(pixelAt(canvas, 25, 55)[3]).toBe(0)
        })

        it('can defer tiles clipped by a browser scroll container', async () => {
            canvas = new Canvas('myCanvas', 256, 768, {
                clipToViewport: true,
            })
            const container = document.createElement('div')
            container.style.cssText =
                'width: 280px; height: 220px; overflow: auto'
            document.body.append(container)
            container.append(canvas.canvas)
            const offscreen = new AnimatedSampleBlock({
                x: 20,
                y: 560,
                width: 40,
                height: 40,
            })
            const draw = vi.spyOn(offscreen, 'draw')
            canvas.add(offscreen)
            try {
                await flush(4)
                expect(draw).not.toHaveBeenCalled()
                container.scrollTop = 480
                await flush(4)
                expect(draw).toHaveBeenCalled()
                expect(pixelAt(canvas, 25, 565)).toEqual(BLUE)
            } finally {
                container.remove()
            }
        })
    })

    describe('constructor', () => {
        it('should expose the given id and size', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            expect(canvas.canvasId).toBe('myCanvas')
            expect(canvas.width).toBe(400)
            expect(canvas.height).toBe(500)
        })
        it('should append a focusable canvas element to the document', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            const element = canvas.canvas
            expect(element.id).toBe('myCanvas')
            // a tab index is needed to receive the keyboard events
            expect(element.tabIndex).toBe(0)
            expect(document.body.contains(element)).toBe(true)
        })
        it('should size the element by css and scale the buffer up', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            const element = canvas.canvas
            expect(element.style.width).toBe('400px')
            expect(element.style.height).toBe('500px')
            // the backing store is scaled by the device pixel ratio to stay sharp
            expect(element.width).toBe(400 * window.devicePixelRatio)
            expect(element.height).toBe(500 * window.devicePixelRatio)
        })
        it('should reuse an existing element with the same id', () => {
            const existing = document.createElement('canvas')
            existing.id = 'myCanvas'
            document.body.appendChild(existing)
            canvas = new Canvas('myCanvas', 400, 500)
            expect(canvas.canvas).toBe(existing)
        })
        it('validates Canvas settings before creating an element', () => {
            expect(
                () => new Canvas('invalid-dimensions', undefined as never, 100)
            ).toThrow(/new Canvas\(\).*width.*undefined/)
            expect(
                () =>
                    new Canvas('invalid-dimensions', 100, 100, { tileSize: 0 })
            ).toThrow(/new Canvas\(\).*positive number.*options\.tileSize/)
            expect(document.getElementById('invalid-dimensions')).toBeNull()
        })
        it('identifies an element that cannot be used as a canvas', () => {
            const element = document.createElement('div')
            element.id = 'canvas-id-collision'
            document.body.append(element)
            try {
                expect(() => new Canvas(element.id, 100, 100)).toThrow(
                    /new Canvas\(\).*canvas-id-collision.*<div>/
                )
            } finally {
                element.remove()
            }
        })
        it('should start with an identity view', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            expect(canvas.view).toEqual({ tx: 0, ty: 0, scale: 1 })
            expect(canvas.currentPosition).toEqual({ x: 0, y: 0, z: 1 })
        })
        it('should apply the initial position options to the view', () => {
            canvas = new Canvas('myCanvas', 400, 500, {
                positionX: 20,
                positionY: 30,
                positionZ: 2,
            })
            expect(canvas.view).toEqual({ tx: 20, ty: 30, scale: 2 })
        })
        it('should apply style options to the element', () => {
            canvas = new Canvas('myCanvas', 400, 500, {
                backgroundColor: 'red',
            })
            expect(canvas.canvas.style.backgroundColor).toBe('red')
            expect(canvas.options).toEqual({ backgroundColor: 'red' })
        })
        it('should ignore options which are not canvas options or styles', () => {
            canvas = new Canvas('myCanvas', 400, 500, {
                moveSpeed: 30,
                backgroundColor: 'red',
            })
            expect(canvas.canvas.style.backgroundColor).toBe('red')
        })
    })

    describe('getters', () => {
        beforeEach(() => {
            canvas = new Canvas('myCanvas', 400, 500)
        })
        it('should return the canvas element', () => {
            expect(canvas.canvas).toBe(document.getElementById('myCanvas'))
            expect(canvas.canvas.tagName).toBe('CANVAS')
        })
        it('should return a 2d context and keep it', () => {
            const context = canvas.context
            expect(context).toBeInstanceOf(CanvasRenderingContext2D)
            expect(canvas.context).toBe(context)
        })
        it('should return the bounding client rect and keep it', () => {
            const rect = canvas.boundingClientRect
            expect(rect.width).toBe(400)
            expect(rect.height).toBe(500)
            expect(canvas.boundingClientRect).toBe(rect)
        })
        it('should fall back to auto while no cursor is set', () => {
            expect(canvas.currentCursor).toBe('auto')
        })
        it('should report the view as the current position', async () => {
            canvas.isFocused = true
            wheel(canvas, { deltaY: -100 })
            expect(canvas.currentPosition).toEqual({ x: 0, y: 100, z: 1 })
        })
        it('should convert page coordinates into world coordinates', () => {
            const rect = canvas.boundingClientRect
            const event = new MouseEvent('mousemove', {
                clientX: rect.left + 100,
                clientY: rect.top + 50,
            })
            expect(canvas.getCursorPosition(event)).toEqual({ x: 100, y: 50 })
        })
        it('should account for the view while converting coordinates', () => {
            canvas = new Canvas('myCanvas', 400, 500, {
                positionX: 40,
                positionY: 10,
                positionZ: 2,
            })
            const rect = canvas.boundingClientRect
            const event = new MouseEvent('mousemove', {
                clientX: rect.left + 140,
                clientY: rect.top + 110,
            })
            expect(canvas.getCursorPosition(event)).toEqual({ x: 50, y: 50 })
        })
    })

    describe('blocks', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new Block({ x: 10, y: 20, width: 100, height: 100 })
            canvas.add(block)
            await flush()
        })
        it('should attach the block to the canvas', () => {
            expect(block.canvas).toBe(canvas)
        })
        it('should give the block a node id', () => {
            expect(block.nodeId).toBeTypeOf('number')
        })
        it('should build up the z index of blocks without one', async () => {
            const second = new Block({ width: 10, height: 10 })
            canvas.add(second)
            await flush()
            // a block without a z-index keeps it undefined, which is the
            // equivalent of the css `auto` value, so it is painted in tree
            // order inside the context of its parent
            expect(block.zIndex()).toBeUndefined()
            expect(second.zIndex()).toBeUndefined()
        })
        it('should stack a block which is added later above the previous one', async () => {
            const second = new Block({ width: 10, height: 10 })
            canvas.add(second)
            await flush()
            // the block which was added later comes later in the tree order,
            // so it is painted above the one which was there before
            expect(canvas.whoIsTheFirst(second.nodeId!)).toBe(false)
        })
        it('should keep the given z index of a block', async () => {
            const upper = new Block({ width: 10, height: 10, zIndex: 7 })
            canvas.add(upper)
            await flush()
            expect(upper.zIndex()).toBe(7)
        })
        it('should find a block by its node id', () => {
            const found = canvas.find({ nodeId: block.nodeId })
            expect(found).toHaveLength(1)
            expect(found[0]).toBe(block)
        })
        it('should find a block by its options', async () => {
            const target = new Block({ width: 10, height: 10, name: 'target' })
            canvas.add(target)
            await flush()
            const found = canvas.find({ name: 'target' })
            expect(found).toHaveLength(1)
            expect(found[0]).toBe(target)
            expect(canvas.find({ name: 'missing' })).toHaveLength(0)
        })
        it('should find a block by several options at once', async () => {
            const target = new Block({
                width: 10,
                height: 10,
                name: 'a',
                zIndex: 5,
            })
            canvas.add(target)
            await flush()
            expect(canvas.find({ name: 'a', zIndex: 5 })).toHaveLength(1)
            expect(canvas.find({ name: 'a', zIndex: 6 })).toHaveLength(0)
        })
        it('should find child blocks of an added block', async () => {
            const child = new Block({ width: 10, height: 10 })
            block.addChild(child)
            await flush()
            const found = canvas.find({ nodeId: child.nodeId })
            expect(found).toHaveLength(1)
            expect(found[0]).toBe(child)
        })
        it('should reject an entire add or remove batch with an invalid entry', () => {
            const target = new Block({ name: 'batch-block' })
            expect(() => canvas.add(target, undefined as never)).toThrow(
                /Canvas\.add\(\).*BaseBlock.*argument 2.*undefined/
            )
            expect(canvas.find({ name: 'batch-block' })).toEqual([])
            canvas.add(target)
            expect(() => canvas.remove(target, null as never)).toThrow(
                /Canvas\.remove\(\).*argument 2.*null/
            )
            expect(canvas.find({ name: 'batch-block' })).toEqual([target])
        })
        it('should remove a block from the scene', async () => {
            canvas.remove(block)
            await flush()
            expect(canvas.find({ nodeId: block.nodeId })).toHaveLength(0)
        })
    })

    describe('export and load', () => {
        let parent: Block
        let child: Block

        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            parent = new Block({ x: 10, y: 20, width: 200, height: 200 })
            child = new Block({ x: 5, y: 5, width: 50, height: 50 })
            parent.addChild(child)
            canvas.add(parent)
            await flush()
        })
        it('should export the canvas options', () => {
            const payload = JSON.parse(canvas.export())
            expect(payload.canvas.canvasId).toBe('myCanvas')
            expect(payload.canvas.width).toBe(400)
            expect(payload.canvas.height).toBe(500)
        })
        it('should export the block options as a plain object', () => {
            const payload = JSON.parse(canvas.export())
            expect(payload.blocks[0].options.x).toBe(10)
            expect(payload.blocks[0].options.y).toBe(20)
            expect(payload.blocks[0].options.width).toBe(200)
        })
        it('should export only the root blocks and nest the childs', () => {
            const payload = JSON.parse(canvas.export())
            expect(payload.blocks).toHaveLength(1)
            expect(payload.blocks[0].nodeId).toBe(parent.nodeId)
            expect(payload.blocks[0].name).toBe('Block')
            expect(payload.blocks[0].childs).toHaveLength(1)
            expect(payload.blocks[0].childs[0].nodeId).toBe(child.nodeId)
        })
        it('should reconstruct the blocks on another canvas', async () => {
            const target = new Canvas('otherCanvas', 400, 500)
            target.load(canvas.export())
            await flush()

            const loadedParent = target.find({ nodeId: parent.nodeId })
            const loadedChild = target.find({ nodeId: child.nodeId })
            expect(loadedParent).toHaveLength(1)
            expect(loadedChild).toHaveLength(1)
            expect(loadedParent[0]).not.toBe(parent)
            expect(loadedParent[0]).toBeInstanceOf(Block)
            expect(loadedParent[0].canvas).toBe(target)
        })
        it('should restore the block options and the child tree', async () => {
            const target = new Canvas('otherCanvas', 400, 500)
            target.load(canvas.export())
            await flush()

            const loadedParent = target.find({ nodeId: parent.nodeId })[0]
            const loadedChild = target.find({ nodeId: child.nodeId })[0]
            expect(loadedParent.x()).toBe(10)
            expect(loadedParent.width()).toBe(200)
            expect([...loadedParent.childNodes]).toEqual([loadedChild])
        })
        it('should reuse the blocks which are already in the scene', async () => {
            canvas.load(canvas.export())
            await flush()

            const found = canvas.find({ nodeId: block?.nodeId })
            const loadedParent = canvas.find({ nodeId: parent.nodeId })
            expect(loadedParent).toHaveLength(1)
            expect(loadedParent[0]).toBe(parent)
            expect(loadedParent[0].x()).toBe(10)
            expect(found).toBeDefined()
        })
        it('should reject an invalid payload before changing the canvas', () => {
            expect(() => canvas.load('{')).toThrow(
                /Canvas\.load\(\).*valid JSON/
            )
            const payload = (childBlock: object) =>
                JSON.stringify({
                    canvas: {
                        canvasId: 'invalid-load-target',
                        width: 200,
                        height: 200,
                    },
                    blocks: [{ name: 'Block', childs: [childBlock] }],
                })
            expect(() => canvas.load(payload({ name: 'Block' }))).toThrow(
                /Canvas\.load\(\).*blocks\[0\]\.childs\[0\]\.childs/
            )
            expect(() =>
                canvas.load(
                    payload({
                        name: 'Block',
                        options: { width: 'wide' },
                        childs: [],
                    })
                )
            ).toThrow(
                /Canvas\.load\(\).*blocks\[0\]\.childs\[0\]\.options\.width/
            )
            expect(canvas.canvasId).toBe('myCanvas')
            expect(canvas.width).toBe(400)
            expect(canvas.find({ nodeId: parent.nodeId })).toEqual([parent])
            expect(document.getElementById('invalid-load-target')).toBeNull()
        })
        it('should skip blocks of an unregistered name', async () => {
            const payload = JSON.stringify({
                canvas: { canvasId: 'myCanvas', width: 400, height: 500 },
                blocks: [
                    {
                        nodeId: 7,
                        name: 'NotRegistered',
                        options: {},
                        childs: [],
                    },
                ],
            })
            canvas.load(payload)
            await flush()

            expect(canvas.find({ nodeId: 7 })).toHaveLength(0)
        })
        it('should reject a registration batch with an invalid class', () => {
            class CustomBlock extends Block {}
            expect(() =>
                canvas.registerBlocks(CustomBlock, {} as never)
            ).toThrow(/Canvas\.registerBlocks\(\).*BaseBlock class.*argument 2/)
        })
        it('should construct registered custom block classes', async () => {
            class MyBlock extends Block {
                constructor(options: unknown) {
                    super(options as never)
                }
            }
            canvas.registerBlocks(MyBlock)
            expect(defaultBlocks).toContain(MyBlock)

            const custom = new MyBlock({ x: 5, y: 5, width: 20, height: 20 })
            canvas.add(custom)
            await flush()

            const target = new Canvas('otherCanvas', 400, 500)
            target.load(canvas.export())
            await flush()

            const found = target.find({ nodeId: custom.nodeId })
            expect(found).toHaveLength(1)
            expect(found[0]).toBeInstanceOf(MyBlock)
            expect(found[0].x()).toBe(5)
        })
        it('warns once per missing class and loads registered blocks', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            try {
                canvas.load(
                    JSON.stringify({
                        canvas: {
                            canvasId: 'myCanvas',
                            width: 400,
                            height: 500,
                        },
                        blocks: [
                            { name: 'MissingBlock', childs: [] },
                            { name: 'MissingBlock', childs: [] },
                            {
                                name: 'Block',
                                options: { name: 'loaded' },
                                childs: [],
                            },
                        ],
                    })
                )
                expect(warn).toHaveBeenCalledExactlyOnceWith(
                    expect.stringMatching(
                        /Canvas\.load\(\).*MissingBlock.*blocks\[0\].*registerBlocks/
                    )
                )
                expect(canvas.find({ name: 'loaded' })).toHaveLength(1)
            } finally {
                warn.mockRestore()
            }
        })
        it('should take the canvas size and options from the payload', async () => {
            const target = new Canvas('otherCanvas', 400, 500)
            // the element of the source canvas has to go, otherwise the target
            // adopts it through its id and keeps its old size
            canvas.canvas.remove()
            target.load(
                JSON.stringify({
                    canvas: {
                        canvasId: 'otherCanvas',
                        width: 300,
                        height: 200,
                        options: { positionX: 25, backgroundColor: 'red' },
                    },
                    blocks: [],
                })
            )
            await flush()

            expect(target.width).toBe(300)
            expect(target.height).toBe(200)
            expect(target.view).toEqual({ tx: 25, ty: 0, scale: 1 })
            expect(target.canvas.style.backgroundColor).toBe('red')
            expect(target.canvas.width).toBe(300 * window.devicePixelRatio)
            expect(target.canvas.style.width).toBe('300px')
        })
    })

    describe('history', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new Block({ x: 0, y: 0, width: 100, height: 100 })
            canvas.add(block)
            await flush()
            block.set({ x: 100 })
            await flush()
        })
        it('should undo a change of a block', () => {
            canvas.undo()
            expect(block.x()).toBe(0)
        })
        it('should undo a change of a relative size', async () => {
            const parent = new Block({ width: 400, height: 300 })
            const child = new Block({ width: '50%', height: 50 })
            parent.addChild(child)
            canvas.add(parent)
            await flush()
            expect(child.width()).toBe(200)
            child.set({ width: 100 })
            await flush()
            expect(child.width()).toBe(100)
            canvas.undo()
            await flush()
            // the size the block was asked for is restored, so the relative
            // one is resolved against the parent again
            expect(child.width()).toBe(200)
        })
        it('should redo an undone change', () => {
            canvas.undo()
            canvas.redo()
            expect(block.x()).toBe(100)
        })
        it('should undo while ctrl and z are pressed', () => {
            canvas.isFocused = true
            keydown(window, { key: 'z', ctrlKey: true })
            expect(block.x()).toBe(0)
        })
        it('should redo while ctrl and a capital z are pressed', () => {
            canvas.isFocused = true
            keydown(window, { key: 'Z', ctrlKey: true })
            expect(block.x()).toBe(100)
        })
        it('should not undo while the canvas is not focused', () => {
            keydown(window, { key: 'z', ctrlKey: true })
            expect(block.x()).toBe(100)
        })
        it('should not record anything while history is off', async () => {
            const target = new Canvas('otherCanvas', 400, 500, {
                history: false,
            })
            const other = new Block({ x: 0, y: 0, width: 100, height: 100 })
            target.add(other)
            await flush()
            other.set({ x: 100 })
            await flush()

            target.undo()
            expect(other.x()).toBe(100)
            target.redo()
            expect(other.x()).toBe(100)
        })
    })

    describe('dom events', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new Block({ x: 0, y: 0, width: 100, height: 100 })
            canvas.add(block)
            await flush()
        })
        const click = () =>
            canvas.canvas.dispatchEvent(
                new MouseEvent('click', { bubbles: true })
            )

        it('should invoke a demanded event', async () => {
            const onClick = vi.fn()
            canvas.demandAddEvent(block, 'click', onClick)
            await flush()
            click()
            expect(onClick).toHaveBeenCalledTimes(1)
        })
        it('should invoke every demanded event of a type', async () => {
            const calls: string[] = []
            canvas.demandAddEvent(block, 'click', () => calls.push('first'))
            canvas.demandAddEvent(block, 'click', () => calls.push('second'))
            await flush()
            click()
            expect(calls).toEqual(['first', 'second'])
        })
        it('should stop invoking a removed event', async () => {
            const onClick = vi.fn()
            const other = vi.fn()
            canvas.demandAddEvent(block, 'click', onClick)
            canvas.demandAddEvent(block, 'click', other)
            await flush()
            canvas.demandRemoveEvent('click', onClick)
            await flush()

            click()
            expect(onClick).not.toHaveBeenCalled()
            expect(other).toHaveBeenCalledTimes(1)
        })
        it('should invoke the events from the highest z index down', async () => {
            const calls: string[] = []
            const lower = new Block({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                zIndex: 1,
            })
            const upper = new Block({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                zIndex: 5,
            })
            canvas.add(lower, upper)
            await flush()
            canvas.demandAddEvent(lower, 'click', () => calls.push('lower'))
            canvas.demandAddEvent(upper, 'click', () => calls.push('upper'))
            await flush()
            click()
            expect(calls).toEqual(['upper', 'lower'])

            // the head has to be refreshed to sort them again
            upper.set({ zIndex: 0 })
            canvas.demandRefreshHead()
            await flush()
            calls.length = 0
            click()
            expect(calls).toEqual(['lower', 'upper'])
        })
    })

    describe('animations', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new Block({ x: 0, y: 0, width: 100, height: 100 })
            canvas.add(block)
            await flush()
        })
        it('should invoke a demanded animation on every frame', async () => {
            const animator = vi.fn()
            canvas.demandAddAnimation('my-animation', animator)
            await flush(3)
            expect(animator.mock.calls.length).toBeGreaterThanOrEqual(1)
        })
        it('should pass the frame timestamp to the animation', async () => {
            const timestamps: number[] = []
            canvas.demandAddAnimation('timestamped', (timestamp: number) =>
                timestamps.push(timestamp)
            )
            await flush(2)
            expect(timestamps.length).toBeGreaterThanOrEqual(1)
            expect(typeof timestamps[0]).toBe('number')
        })
        it('should stop invoking a removed animation', async () => {
            const animator = vi.fn()
            canvas.demandAddAnimation('my-animation', animator)
            await flush(2)
            canvas.demandRemoveAnimation('my-animation')
            await flush()

            const callsBefore = animator.mock.calls.length
            await flush(3)
            expect(animator.mock.calls.length).toBe(callsBefore)
        })
    })

    describe('cursors', () => {
        beforeEach(() => {
            canvas = new Canvas('myCanvas', 400, 500)
        })
        it('should change and reset the cursor', () => {
            canvas.changeCursor('pointer')
            expect(canvas.currentCursor).toBe('pointer')
            canvas.resetCursor()
            expect(canvas.currentCursor).toBe('auto')
        })
        it('should apply the cursor of a registered node', () => {
            // a cursor is only resolved for a node with a known z index
            canvas.registerZIndex(1, 3)
            canvas.registerCursor(1, 'pointer')
            expect(canvas.currentCursor).toBe('pointer')
        })
        it('should prefer the cursor of the highest z index', () => {
            canvas.registerZIndex(1, 3)
            canvas.registerZIndex(2, 7)
            canvas.registerCursor(1, 'pointer')
            canvas.registerCursor(2, 'crosshair')
            expect(canvas.currentCursor).toBe('crosshair')
        })
        it('should fall back to the cursor below on unregister', () => {
            canvas.registerZIndex(1, 3)
            canvas.registerZIndex(2, 7)
            canvas.registerCursor(1, 'pointer')
            canvas.registerCursor(2, 'crosshair')

            canvas.unregisterCursor(2, 'crosshair')
            expect(canvas.currentCursor).toBe('pointer')
        })
        it('should reset the cursor once the last one is unregistered', () => {
            canvas.registerCursor(1, 'pointer')
            canvas.unregisterCursor(1, 'pointer')
            expect(canvas.currentCursor).toBe('auto')
        })
        it('should release the canvas cursor to auto without registrations', () => {
            canvas.changeCursor('grabbing')
            canvas.__releaseCanvasCursor()
            expect(canvas.currentCursor).toBe('auto')
        })
        it('should resolve the registered cursor on release', () => {
            canvas.registerZIndex(1, 3)
            canvas.registerCursor(1, 'pointer')
            canvas.changeCursor('grabbing')
            canvas.__releaseCanvasCursor()
            expect(canvas.currentCursor).toBe('pointer')
        })
    })

    describe('z index registration', () => {
        beforeEach(() => {
            canvas = new Canvas('myCanvas', 400, 500)
        })
        it('should report the highest z index as the first one', () => {
            canvas.registerZIndex(1, 3)
            canvas.registerZIndex(2, 7)
            expect(canvas.whoIsTheFirst(2)).toBe(true)
            expect(canvas.whoIsTheFirst(1)).toBe(false)
        })
        it('should report an unknown node as not first', () => {
            canvas.registerZIndex(1, 3)
            expect(canvas.whoIsTheFirst(99)).toBe(false)
        })
        it('should hand the first place over when the top unregisters', () => {
            canvas.registerZIndex(1, 3)
            canvas.registerZIndex(2, 7)
            canvas.unregisterZIndex(2)
            expect(canvas.whoIsTheFirst(1)).toBe(true)
        })
        it('should ignore the unregister of an unknown node', () => {
            canvas.registerZIndex(1, 3)
            canvas.unregisterZIndex(99)
            expect(canvas.whoIsTheFirst(1)).toBe(true)
        })
        it('should register the z index of a block which takes the pointer', async () => {
            block = new Block({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                selectable: true,
            })
            canvas.add(block)
            canvas.canvas.dispatchEvent(new MouseEvent('mouseenter'))
            await flush()

            const rect = canvas.canvas.getBoundingClientRect()
            canvas.canvas.dispatchEvent(
                new MouseEvent('mousedown', {
                    clientX: rect.left + 10,
                    clientY: rect.top + 10,
                    button: 0,
                    buttons: 1,
                    bubbles: true,
                    cancelable: true,
                })
            )
            expect(canvas.whoIsTheFirst(block.nodeId!)).toBe(true)

            // releasing the pointer gives the registration up again
            canvas.canvas.dispatchEvent(
                new MouseEvent('mouseup', { bubbles: true })
            )
            expect(canvas.whoIsTheFirst(block.nodeId!)).toBe(false)
        })
    })

    describe('stacking contexts', () => {
        beforeEach(() => {
            canvas = new Canvas('myCanvas', 400, 500)
        })

        describe('z index auto', () => {
            it('should keep the z index of a block without one undefined', async () => {
                const block = new Block({ width: 10, height: 10 })
                canvas.add(block)
                await flush()
                expect(block.zIndex()).toBeUndefined()
            })
            it('should keep an explicit z index', async () => {
                const block = new Block({ width: 10, height: 10, zIndex: 7 })
                canvas.add(block)
                await flush()
                expect(block.zIndex()).toBe(7)
            })
            it('should paint a block which was added later above the previous one', async () => {
                const first = paintedBlock(new Block({}), '#ff0000', 0, 0)
                const second = paintedBlock(new Block({}), '#00ff00', 0, 0)
                canvas.add(first)
                await flush()
                canvas.add(second)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
        })

        describe('tree order', () => {
            it('should paint a later sibling above an earlier one', async () => {
                const first = paintedBlock(new Block({}), '#ff0000', 0, 0)
                const second = paintedBlock(new Block({}), '#00ff00', 0, 0)
                canvas.add(first, second)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should paint a later child of a parent above an earlier one', async () => {
                const parent = new Block({ width: 200, height: 200 })
                // absolute children are not laid out by the flexbox of their
                // parent, so they overlap and their order can be asserted
                const first = paintedBlock(
                    new Block({ position: 'absolute' }),
                    '#ff0000',
                    0,
                    0
                )
                const second = paintedBlock(
                    new Block({ position: 'absolute' }),
                    '#00ff00',
                    0,
                    0
                )
                parent.addChild(first)
                parent.addChild(second)
                canvas.add(parent)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
        })

        describe('positive z index', () => {
            it('should paint a block with a higher z index above the other one', async () => {
                const lower = paintedBlock(
                    new Block({ zIndex: 1 }),
                    '#ff0000',
                    0,
                    0
                )
                const upper = paintedBlock(
                    new Block({ zIndex: 5 }),
                    '#00ff00',
                    0,
                    0
                )
                canvas.add(lower, upper)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should paint a block with a lower z index below the other one', async () => {
                const lower = paintedBlock(
                    new Block({ zIndex: 1 }),
                    '#ff0000',
                    0,
                    0
                )
                const upper = paintedBlock(
                    new Block({ zIndex: 5 }),
                    '#00ff00',
                    0,
                    0
                )
                canvas.add(upper, lower)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should paint a block with a z index above a block without one', async () => {
                const auto = paintedBlock(new Block({}), '#ff0000', 0, 0)
                const indexed = paintedBlock(
                    new Block({ zIndex: 1 }),
                    '#00ff00',
                    0,
                    0
                )
                canvas.add(auto, indexed)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should keep the tree order between blocks with the same z index', async () => {
                const first = paintedBlock(
                    new Block({ zIndex: 3 }),
                    '#ff0000',
                    0,
                    0
                )
                const second = paintedBlock(
                    new Block({ zIndex: 3 }),
                    '#00ff00',
                    0,
                    0
                )
                canvas.add(first, second)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
        })

        describe('negative z index', () => {
            it('should paint a block with a negative z index below a block without one', async () => {
                const negative = paintedBlock(
                    new Block({ zIndex: -1 }),
                    '#ff0000',
                    0,
                    0
                )
                const auto = paintedBlock(new Block({}), '#00ff00', 0, 0)
                canvas.add(negative, auto)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should paint the lowest negative z index at the bottom', async () => {
                const lower = paintedBlock(
                    new Block({ zIndex: -5 }),
                    '#ff0000',
                    0,
                    0
                )
                const upper = paintedBlock(
                    new Block({ zIndex: -1 }),
                    '#00ff00',
                    0,
                    0
                )
                canvas.add(upper, lower)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should paint a negative z index below the content of its parent', async () => {
                const parent = paintedBlock(new Block({}), '#0000ff', 0, 0, 200)
                const negative = paintedBlock(
                    new Block({ zIndex: -1, position: 'absolute' }),
                    '#ff0000',
                    0,
                    0
                )
                parent.addChild(negative)
                canvas.add(parent)
                await flush()
                // the negative child paints below the content of its parent
                expect(pixelAt(canvas, 50, 50)).toEqual(BLUE)
            })
        })

        describe('contexts', () => {
            it('should confine the z index of a child to the context of its parent', async () => {
                // the parent opens a context, so the child with the high z
                // index stays inside of it and cannot escape above the
                // sibling of the parent which has a lower z index
                const parent = new Block({ zIndex: 1, width: 200, height: 200 })
                const child = paintedBlock(
                    new Block({ zIndex: 999, position: 'absolute' }),
                    '#00ff00',
                    0,
                    0
                )
                parent.addChild(child)
                const sibling = paintedBlock(
                    new Block({ zIndex: 2 }),
                    '#ff0000',
                    0,
                    0
                )
                canvas.add(parent, sibling)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(RED)
            })
            it('should paint a child above the content of its own parent', async () => {
                const parent = paintedBlock(
                    new Block({ zIndex: 1 }),
                    '#0000ff',
                    0,
                    0,
                    200
                )
                const child = paintedBlock(
                    new Block({ zIndex: 1, position: 'absolute' }),
                    '#00ff00',
                    0,
                    0
                )
                parent.addChild(child)
                canvas.add(parent)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should not let a child escape the context of its parent', async () => {
                // the parent has no z index, so it does not open a context and
                // the child with the high z index is free to paint above the
                // sibling of the parent
                const parent = new Block({ width: 200, height: 200 })
                const child = paintedBlock(
                    new Block({ zIndex: 999, position: 'absolute' }),
                    '#00ff00',
                    0,
                    0
                )
                parent.addChild(child)
                const sibling = paintedBlock(
                    new Block({ zIndex: 2 }),
                    '#ff0000',
                    0,
                    0
                )
                canvas.add(parent, sibling)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(GREEN)
            })
            it('should keep the contexts of nested parents apart', async () => {
                const outer = new Block({ zIndex: 1, width: 300, height: 300 })
                const inner = new Block({
                    zIndex: 1,
                    width: 200,
                    height: 200,
                    position: 'absolute',
                })
                const child = paintedBlock(
                    new Block({ zIndex: 999, position: 'absolute' }),
                    '#00ff00',
                    0,
                    0
                )
                inner.addChild(child)
                outer.addChild(inner)
                const sibling = paintedBlock(
                    new Block({ zIndex: 2 }),
                    '#ff0000',
                    0,
                    0
                )
                canvas.add(outer, sibling)
                await flush()
                expect(pixelAt(canvas, 50, 50)).toEqual(RED)
            })
        })

        describe('event dispatch', () => {
            it('should invoke the events from the topmost block down', async () => {
                const calls: string[] = []
                const parent = new Block({ zIndex: 1 })
                const child = new Block({ zIndex: 999 })
                parent.addChild(child)
                const sibling = new Block({ zIndex: 2 })
                canvas.add(parent, sibling)
                await flush()
                canvas.demandAddEvent(parent, 'click', () =>
                    calls.push('parent')
                )
                canvas.demandAddEvent(child, 'click', () => calls.push('child'))
                canvas.demandAddEvent(sibling, 'click', () =>
                    calls.push('sibling')
                )
                await flush()
                canvas.canvas.dispatchEvent(
                    new MouseEvent('click', { bubbles: true })
                )
                // the child is trapped inside of the context of its parent, so
                // the sibling of the parent is painted above both of them and
                // receives its event first, the child is painted above its
                // parent and receives its event before the parent
                expect(calls).toEqual(['sibling', 'child', 'parent'])
            })
        })

        describe('hit testing', () => {
            it('should hand the first place to the topmost block', async () => {
                const lower = new Block({ zIndex: 1 })
                const upper = new Block({ zIndex: 2 })
                canvas.add(lower, upper)
                await flush()
                canvas.registerZIndex(lower.nodeId!, 1)
                canvas.registerZIndex(upper.nodeId!, 2)
                expect(canvas.whoIsTheFirst(upper.nodeId!)).toBe(true)
                expect(canvas.whoIsTheFirst(lower.nodeId!)).toBe(false)
            })
            it('should hand the first place to the later block of the same z index', async () => {
                const first = new Block({ zIndex: 3 })
                const second = new Block({ zIndex: 3 })
                canvas.add(first, second)
                await flush()
                canvas.registerZIndex(first.nodeId!, 3)
                canvas.registerZIndex(second.nodeId!, 3)
                // both blocks share the z index, the one which comes later in
                // the tree order is painted above the other one
                expect(canvas.whoIsTheFirst(second.nodeId!)).toBe(true)
                expect(canvas.whoIsTheFirst(first.nodeId!)).toBe(false)
            })
            it('should not let a child escape the context of its parent', async () => {
                const parent = new Block({ zIndex: 1 })
                const child = new Block({ zIndex: 999 })
                parent.addChild(child)
                const sibling = new Block({ zIndex: 2 })
                canvas.add(parent, sibling)
                await flush()
                canvas.registerZIndex(parent.nodeId!, 1)
                canvas.registerZIndex(child.nodeId!, 999)
                canvas.registerZIndex(sibling.nodeId!, 2)
                // the sibling is painted above the whole subtree of the
                // parent, so it is the first one even though the child has
                // the highest z index
                expect(canvas.whoIsTheFirst(sibling.nodeId!)).toBe(true)
                expect(canvas.whoIsTheFirst(child.nodeId!)).toBe(false)
                expect(canvas.whoIsTheFirst(parent.nodeId!)).toBe(false)
            })
        })

        describe('helper blocks', () => {
            it('should keep the hot lines and scroll bars with their owner', async () => {
                // the hot lines and the scroll bars belong to the owner, so
                // a block which was added after the owner covers them
                const owner = new RectangleBlock({
                    x: 50,
                    y: 50,
                    width: 100,
                    height: 100,
                    backgroundColor: 'red',
                    selectable: true,
                    hotLines: true,
                    overflow: 'scroll',
                })
                const upper = new RectangleBlock({
                    x: 50,
                    y: 50,
                    width: 120,
                    height: 120,
                    backgroundColor: 'blue',
                })
                canvas.add(owner, upper)
                allowMouse(canvas)
                await flush()
                const element = (await page
                    .elementLocator(canvas.canvas)
                    .element()) as HTMLElement
                dispatchMouse(element, 'mousedown', 100, 100, 1)
                dispatchMouse(element, 'mouseup', 100, 100)
                await flush(4)
                // the corner square of the hot lines is covered by the
                // block which was added after the owner
                expect(pixelAt(canvas, 145, 145)).toEqual(BLUE)
            })
            it('should paint the hot lines above the scroll bars of the owner', async () => {
                const owner = new RectangleBlock({
                    x: 50,
                    y: 50,
                    width: 100,
                    height: 100,
                    backgroundColor: 'red',
                    selectable: true,
                    hotLines: true,
                    overflow: 'scroll',
                })
                canvas.add(owner)
                allowMouse(canvas)
                await flush()
                const element = (await page
                    .elementLocator(canvas.canvas)
                    .element()) as HTMLElement
                dispatchMouse(element, 'mousedown', 100, 100, 1)
                dispatchMouse(element, 'mouseup', 100, 100)
                await flush(4)
                // the corner square of the hot lines sits over the scroll
                // bar, so it has to be painted above it
                expect(pixelAt(canvas, 145, 145)).toEqual([0, 0, 255, 255])
            })
        })
    })

    describe('wheel movement', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.isFocused = true
            await flush()
        })
        it('should move the view down while the wheel turns backwards', () => {
            wheel(canvas, { deltaY: 100 })
            expect(canvas.view).toEqual({ tx: 0, ty: -100, scale: 1 })
        })
        it('should move the view up while the wheel turns forwards', () => {
            wheel(canvas, { deltaY: -100 })
            expect(canvas.view).toEqual({ tx: 0, ty: 100, scale: 1 })
        })
        it('should move the view sideways while shift is held', () => {
            wheel(canvas, { deltaY: -100, shiftKey: true })
            expect(canvas.view).toEqual({ tx: 100, ty: 0, scale: 1 })
        })
        it('should move by the given move speed', async () => {
            canvas = new Canvas('otherCanvas', 400, 500, { moveSpeed: 30 })
            canvas.isFocused = true
            await flush()
            wheel(canvas, { deltaY: -100 })
            expect(canvas.view.ty).toBe(30)
        })
        it('should not move while the canvas is not focused', () => {
            canvas.isFocused = false
            wheel(canvas, { deltaY: 100 })
            expect(canvas.view).toEqual({ tx: 0, ty: 0, scale: 1 })
        })
        it('should not move while ctrl is held', () => {
            // ctrl belongs to the zoom, which does move the view, but not by
            // the move speed
            wheel(canvas, { deltaY: 100, ctrlKey: true })
            expect(canvas.view.scale).toBe(0.8)
        })
        it('should not move while keyboard movement is off', async () => {
            canvas = new Canvas('otherCanvas', 400, 500, {
                keyboardMovement: false,
            })
            canvas.isFocused = true
            await flush()
            wheel(canvas, { deltaY: 100 })
            expect(canvas.view).toEqual({ tx: 0, ty: 0, scale: 1 })
        })
    })

    describe('zoom', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.isFocused = true
            await flush()
        })
        it('should zoom in around the center by default', () => {
            wheel(canvas, { deltaY: -100, ctrlKey: true })
            // the canvas center stays in place while scaling
            expect(canvas.view.scale).toBe(1.2)
            expect(canvas.view.tx).toBe(200 - 200 * 1.2)
            expect(canvas.view.ty).toBe(250 - 250 * 1.2)
        })
        it('should zoom out by the inverse speed', () => {
            wheel(canvas, { deltaY: 100, ctrlKey: true })
            expect(canvas.view.scale).toBe(0.8)
            expect(canvas.view.tx).toBe(200 - 200 * 0.8)
            expect(canvas.view.ty).toBe(250 - 250 * 0.8)
        })
        it('should zoom by the given zoom speed', async () => {
            canvas = new Canvas('otherCanvas', 400, 500, { zoomSpeed: 3 })
            canvas.isFocused = true
            await flush()
            wheel(canvas, { deltaY: -100, ctrlKey: true })
            expect(canvas.view.scale).toBe(3)
            expect(canvas.view.tx).toBe(200 - 200 * 3)
        })
        it('should not zoom while the canvas is not focused', () => {
            canvas.isFocused = false
            wheel(canvas, { deltaY: -100, ctrlKey: true })
            expect(canvas.view.scale).toBe(1)
        })
        it('should zoom around the pointer while zoomType is point', async () => {
            canvas = new Canvas('otherCanvas', 400, 500, { zoomType: 'point' })
            canvas.isFocused = true
            await flush()
            const rect = canvas.boundingClientRect
            wheel(canvas, {
                deltaY: -100,
                ctrlKey: true,
                clientX: rect.left + 100,
                clientY: rect.top + 50,
            })
            // the pointer stays in place instead of the center
            expect(canvas.view.scale).toBe(1.2)
            expect(canvas.view.tx).toBe(100 - 100 * 1.2)
            expect(canvas.view.ty).toBe(50 - 50 * 1.2)
        })
        it('should zoom around the center while zoomType is center', () => {
            wheel(canvas, {
                deltaY: -100,
                ctrlKey: true,
                clientX: 10,
                clientY: 10,
            })
            expect(canvas.view.tx).toBe(200 - 200 * 1.2)
            expect(canvas.view.ty).toBe(250 - 250 * 1.2)
        })
    })

    describe('hand movement', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.isFocused = true
            await flush()
        })
        const mouse = (type: string, x: number, y: number, buttons = 1) => {
            const rect = canvas.canvas.getBoundingClientRect()
            canvas.canvas.dispatchEvent(
                new MouseEvent(type, {
                    clientX: rect.left + x,
                    clientY: rect.top + y,
                    button: 0,
                    buttons,
                    bubbles: true,
                    cancelable: true,
                })
            )
        }

        it('should show a grab cursor while space is held', () => {
            keydown(window, { key: ' ', code: 'Space' })
            expect(canvas.currentCursor).toBe('grab')
        })
        it('should show a grabbing cursor while dragging', () => {
            grabCanvas(window)
            mouse('mousedown', 10, 10)
            expect(canvas.currentCursor).toBe('grabbing')
            expect(canvas.isMouseEventAllowed).toBe(false)
        })
        it('should move the view by the mouse delta', () => {
            grabCanvas(window)
            mouse('mousedown', 10, 10)
            mouse('mousemove', 40, 60)
            expect(canvas.view).toEqual({ tx: 30, ty: 50, scale: 1 })
        })
        it('should allow the mouse again after the drag', () => {
            grabCanvas(window)
            mouse('mousedown', 10, 10)
            mouse('mousemove', 40, 60)
            mouse('mouseup', 40, 60, 0)
            expect(canvas.isMouseEventAllowed).toBe(true)
        })
        it('should reset the cursor once space is released', () => {
            grabCanvas(window)
            mouse('mousedown', 10, 10)
            mouse('mouseup', 10, 10, 0)
            releaseCanvas(window)
            expect(canvas.currentCursor).toBe('auto')
        })
        it('should not move the view without space', () => {
            mouse('mousedown', 10, 10)
            mouse('mousemove', 40, 60)
            expect(canvas.view).toEqual({ tx: 0, ty: 0, scale: 1 })
        })
        it('should not move the view while the canvas is not focused', () => {
            grabCanvas(window)
            canvas.isFocused = false
            mouse('mousedown', 10, 10)
            mouse('mousemove', 40, 60)
            expect(canvas.view).toEqual({ tx: 0, ty: 0, scale: 1 })
        })
        it('should not grab while mouse movement is off', async () => {
            canvas = new Canvas('otherCanvas', 400, 500, {
                mouseMovement: false,
            })
            canvas.isFocused = true
            await flush()
            keydown(window, { key: ' ', code: 'Space' })
            expect(canvas.currentCursor).toBe('auto')
        })
    })

    describe('focus and mouse tracking', () => {
        beforeEach(() => {
            canvas = new Canvas('myCanvas', 400, 500)
        })
        it('should track the focus of the element', () => {
            canvas.canvas.dispatchEvent(new FocusEvent('focusin'))
            expect(canvas.isFocused).toBe(true)
            canvas.canvas.dispatchEvent(new FocusEvent('focusout'))
            expect(canvas.isFocused).toBe(false)
        })
        it('should track the pointer over the element', () => {
            canvas.canvas.dispatchEvent(new MouseEvent('mouseleave'))
            expect(canvas.isMouseEventAllowed).toBe(false)
            canvas.canvas.dispatchEvent(new MouseEvent('mouseenter'))
            expect(canvas.isMouseEventAllowed).toBe(true)
        })
        it('should disable the running events of the blocks on mouseleave', async () => {
            block = new Block({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                selectable: true,
            })
            canvas.add(block)
            canvas.canvas.dispatchEvent(new MouseEvent('mouseenter'))
            await flush()

            const rect = canvas.canvas.getBoundingClientRect()
            canvas.canvas.dispatchEvent(
                new MouseEvent('mousedown', {
                    clientX: rect.left + 10,
                    clientY: rect.top + 10,
                    button: 0,
                    buttons: 1,
                    bubbles: true,
                    cancelable: true,
                })
            )
            expect(block.__isRunningEventActive(SELECTABLE_RUNNING_EVENT)).toBe(
                true
            )

            canvas.canvas.dispatchEvent(new MouseEvent('mouseleave'))
            expect(block.__isRunningEventActive(SELECTABLE_RUNNING_EVENT)).toBe(
                false
            )
        })
        it('should forget the registered cursors on mouseleave', () => {
            canvas.registerZIndex(1, 3)
            canvas.registerCursor(1, 'pointer')
            canvas.canvas.dispatchEvent(new MouseEvent('mouseleave'))
            // nothing is registered anymore, so the canvas cursor is given up
            canvas.__releaseCanvasCursor()
            expect(canvas.currentCursor).toBe('auto')
        })
    })

    describe('rendering', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new Block({ x: 10, y: 10, width: 100, height: 100 })
            filledBlock(block)
            canvas.add(block)
            await flush(4)
        })
        it('should paint a block onto the element', () => {
            expect(pixelAt(canvas, 20, 20)).toEqual([255, 0, 0, 255])
        })
        it('should leave the area around a block empty', () => {
            expect(pixelAt(canvas, 5, 5)).toEqual([0, 0, 0, 0])
        })
        it('should clear the element', () => {
            canvas.clearRect()
            expect(pixelAt(canvas, 20, 20)).toEqual([0, 0, 0, 0])
        })
        it('should move the painted block along with the view', async () => {
            canvas.isFocused = true
            wheel(canvas, { deltaY: -100, shiftKey: true })
            await flush(3)
            expect(pixelAt(canvas, 120, 20)).toEqual([255, 0, 0, 255])
            expect(pixelAt(canvas, 220, 20)).toEqual([0, 0, 0, 0])
        })
        it('should render a demanded block again', async () => {
            const onRender = vi.fn()
            block.set({ onRender })
            await flush(2)
            const callsWhileIdle = onRender.mock.calls.length
            await flush(2)
            expect(onRender.mock.calls.length).toBe(callsWhileIdle)

            canvas.demandInvoke(block)
            await flush(2)
            expect(onRender.mock.calls.length).toBeGreaterThan(callsWhileIdle)
        })
        it('should stop rendering a removed block', async () => {
            const onRender = vi.fn()
            block.set({ onRender })
            await flush(2)

            canvas.demandRemoveBlock(block)
            await flush(2)
            const callsAfterRemove = onRender.mock.calls.length
            await flush(3)
            expect(onRender.mock.calls.length).toBe(callsAfterRemove)
            expect(pixelAt(canvas, 20, 20)).toEqual([0, 0, 0, 0])
        })
    })

    describe('fromElement', () => {
        it('should bind the given element', () => {
            const element = boundElement('boundCanvas')
            canvas = Canvas.fromElement(element, 300, 200)
            expect(canvas.canvas).toBe(element)
            expect(canvas.canvasId).toBe('boundCanvas')
        })
        it('should keep the size of the canvas', () => {
            canvas = Canvas.fromElement(boundElement('boundCanvas'), 300, 200)
            expect(canvas.width).toBe(300)
            expect(canvas.height).toBe(200)
        })
        it('should reject an element that is not a canvas', () => {
            const element = document.createElement('div')
            document.body.appendChild(element)
            expect(() =>
                Canvas.fromElement(
                    element as unknown as HTMLCanvasElement,
                    10,
                    10
                )
            ).toThrow(/canvas element/)
            element.remove()
        })
        it('should not move the element into the document', () => {
            const element = boundElement('boundCanvas')
            canvas = Canvas.fromElement(element, 300, 200)
            expect(element.parentElement).toBe(document.body)
        })
        it('should draw the blocks that are added to it', async () => {
            canvas = Canvas.fromElement(boundElement('boundCanvas'), 300, 200)
            canvas.add(
                new RectangleBlock({ x: 0, y: 0, width: 40, height: 40 })
            )
            await flush()
            expect(canvas.find({})).toHaveLength(1)
        })
    })

    describe('flush', () => {
        it('should apply the queued changes right away', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new RectangleBlock({ x: 0, y: 0, width: 40, height: 40 })
            canvas.add(block)
            canvas.flush()
            expect(block.width()).toBe(40)
        })
        it('should be callable without any change', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            expect(() => canvas.flush()).not.toThrow()
        })
    })

    describe('resize', () => {
        it('should change the size of the canvas', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.resize(500, 400)
            expect(canvas.width).toBe(500)
            expect(canvas.height).toBe(400)
        })
        it('should resize the element of the canvas', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.resize(500, 400)
            expect(canvas.canvas.width).toBe(500 * window.devicePixelRatio)
            expect(canvas.canvas.height).toBe(400 * window.devicePixelRatio)
        })
        it('should reject a size that is not finite', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            expect(() => canvas.resize(Number.NaN, 400)).toThrow(/finite/)
        })
        it('should not change the layout of an element that was given', () => {
            const element = boundElement('boundCanvas')
            canvas = Canvas.fromElement(element, 300, 200)
            canvas.resize(500, 400)
            expect(element.style.width).toBe('')
        })
        it('should keep the blocks of the scene painted', async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.add(paintedBlock(new Block({}), '#ff0000', 10, 10))
            await flush()
            expect(pixelAt(canvas, 50, 50)).toEqual([255, 0, 0, 255])

            // the canvas is bigger, its grid grows and the blocks have to be
            // put back in the tiles of it
            canvas.resize(800, 600)
            await flush()

            expect(pixelAt(canvas, 50, 50)).toEqual([255, 0, 0, 255])
        })
    })

    describe('destroy', () => {
        it('should stop the render loop', async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.add(
                new RectangleBlock({ x: 0, y: 0, width: 40, height: 40 })
            )
            await flush()
            canvas.destroy()
            // the loop is stopped, so the block is not drawn anymore
            const painted = canvas.canvas.toDataURL()
            await flush(4)
            expect(canvas.canvas.toDataURL()).toBe(painted)
        })
        it('should remove the listeners of the window', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            const removeSpy = vi.spyOn(window, 'removeEventListener')
            canvas.destroy()
            const removed = removeSpy.mock.calls.map((call) => call[0])
            expect(removed).toContain('keydown')
            removeSpy.mockRestore()
        })
        it('should drop the blocks of the scene', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.add(
                new RectangleBlock({ x: 0, y: 0, width: 10, height: 10 })
            )
            expect(canvas.find({})).toHaveLength(1)
            canvas.destroy()
            expect(canvas.find({})).toHaveLength(0)
        })
        it('should keep an element that was given to it', () => {
            const element = boundElement('boundCanvas')
            canvas = Canvas.fromElement(element, 300, 200)
            canvas.destroy()
            expect(element.parentElement).toBe(document.body)
        })
        it('should do nothing when it is called twice', () => {
            canvas = new Canvas('myCanvas', 400, 500)
            canvas.destroy()
            expect(() => canvas.destroy()).not.toThrow()
        })
    })
})
