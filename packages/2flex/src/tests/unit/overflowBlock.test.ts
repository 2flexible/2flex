import { describe, it, expect, beforeEach, afterEach } from 'vite-plus/test'
import { page } from 'vite-plus/test/browser'
import { Block, Canvas, LayoutBlock, RectangleBlock } from '@2flexible/2flex'
import {
    OVERFLOW_X_SCROLL_BAR_BLOCK_NAME,
    OVERFLOW_Y_SCROLL_BAR_BLOCK_NAME,
} from '../../const'
import {
    allowMouse,
    dispatchMouse,
    drawFilledBlock,
    flush,
    removeCanvasElements,
} from './helpers'

let block: Block
let childBlock: Block
let canvas: Canvas

describe('OverflowBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })
    describe('overflow', () => {
        // scroll bars are separate blocks added to the canvas scene, so they
        // are looked up by the side specific name they are created with
        const xScrollBars = () =>
            canvas.find({ name: OVERFLOW_X_SCROLL_BAR_BLOCK_NAME })
        const yScrollBars = () =>
            canvas.find({ name: OVERFLOW_Y_SCROLL_BAR_BLOCK_NAME })
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new Block({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                selectable: true,
            })
            canvas.add(block)
            await flush()
        })
        afterEach(() => {
            canvas.isFocused = false
        })
        it('keeps both scrollbars attached across zoom and pan', async () => {
            block.set({ x: 80, y: 90, overflow: 'scroll' })
            block.addChild(new Block({ width: 300, height: 300 }))
            await flush()
            const [horizontal] = xScrollBars()
            const [vertical] = yScrollBars()
            for (const view of [
                { scale: 2, tx: -100, ty: -140 },
                { scale: 2, tx: -60, ty: -90 },
                { scale: 0.75, tx: 20, ty: 40 },
            ]) {
                canvas.view = view
                canvas.flush()
                expect(horizontal.x()).toBeCloseTo(block.x())
                expect(horizontal.y() + horizontal.height()).toBeCloseTo(
                    block.y() + block.height()
                )
                expect(vertical.y()).toBeCloseTo(block.y())
                expect(vertical.x() + vertical.width()).toBeCloseTo(
                    block.x() + block.width()
                )
            }
        })
        it('scrolls by dragging the bars after zoom and pan', async () => {
            canvas.view = { scale: 2, tx: -100, ty: -140 }
            block.set({ x: 80, y: 90, overflow: 'scroll' })
            block.addChild(new Block({ width: 300, height: 300 }))
            await flush()
            allowMouse(canvas)
            const surface = canvas.canvas
            for (const [x, y, dx, dy] of [
                [80, 225, 30, 0],
                [245, 60, 0, 30],
            ]) {
                dispatchMouse(surface, 'mousedown', x, y, 1)
                dispatchMouse(surface, 'mousemove', x + dx, y + dy, 1)
                dispatchMouse(surface, 'mouseup', x + dx, y + dy, 0)
                await flush()
            }
            expect(block.overflowPositionX()).toBeLessThan(0)
            expect(block.overflowPositionY()).toBeLessThan(0)
        })
        it('keeps scrollbars on a fixed parent when the view changes', async () => {
            block.set({
                position: 'fixed',
                left: 80,
                top: 90,
                overflow: 'scroll',
            })
            await flush()
            canvas.view = { scale: 2, tx: -100, ty: -140 }
            canvas.flush()
            const [horizontal] = xScrollBars()
            const [vertical] = yScrollBars()
            expect(horizontal.x()).toBeCloseTo(block.x())
            expect(horizontal.y() + horizontal.height()).toBeCloseTo(
                block.y() + block.height()
            )
            expect(vertical.x() + vertical.width()).toBeCloseTo(
                block.x() + block.width()
            )
            expect(vertical.y()).toBeCloseTo(block.y())
        })
        it('should hide overflow', async () => {
            block.set({ overflow: 'hidden' })
            const childBlock = new Block({
                width: 300,
                height: 300,
            })
            drawFilledBlock(childBlock)
            block.addChild(childBlock)
            await flush()
            await expect(page.elementLocator(canvas.canvas)).toMatchScreenshot(
                'overflow-hidden'
            )
        })
        it('should show overflow', async () => {
            block.set({ overflow: 'visible' })
            const childBlock = new Block({
                width: 300,
                height: 300,
            })
            drawFilledBlock(childBlock)
            block.addChild(childBlock)
            await flush()
            await expect(page.elementLocator(canvas.canvas)).toMatchScreenshot(
                'overflow-visible'
            )
        })
        it('should create scroll bar for overflowX scroll', async () => {
            expect(xScrollBars()).toHaveLength(0)
            block.set({ overflowX: 'scroll' })
            await flush()
            expect(xScrollBars()).toHaveLength(1)
            expect(yScrollBars()).toHaveLength(0)
        })
        it('should create scroll bar for overflowY scroll', async () => {
            expect(yScrollBars()).toHaveLength(0)
            block.set({ overflowY: 'scroll' })
            await flush()
            expect(yScrollBars()).toHaveLength(1)
            expect(xScrollBars()).toHaveLength(0)
        })
        it('should create scroll bar for overflowX auto', async () => {
            expect(xScrollBars()).toHaveLength(0)
            block.set({ overflowX: 'auto' })
            await flush()
            expect(xScrollBars()).toHaveLength(1)
            expect(yScrollBars()).toHaveLength(0)
        })
        it('should create scroll bar for overflowY auto', async () => {
            expect(yScrollBars()).toHaveLength(0)
            block.set({ overflowY: 'auto' })
            await flush()
            expect(yScrollBars()).toHaveLength(1)
            expect(xScrollBars()).toHaveLength(0)
        })
        it('should scroll on wheel along x axis', async () => {
            const childBlock = new Block({ width: 150, height: 50 })
            block.addChild(childBlock)
            block.set({ overflowX: 'scroll' })
            await flush()

            canvas.isFocused = true

            // the wheel listener is registered on the canvas element itself
            canvas.canvas.dispatchEvent(
                new WheelEvent('wheel', {
                    shiftKey: true,
                    deltaY: 100,
                    clientX: 10,
                    clientY: 10,
                    bubbles: true,
                    cancelable: true,
                })
            )
            await flush()
            expect(childBlock.x()).toBe(-20)
        })
        it('should scroll on wheel along y axis', async () => {
            const childBlock = new Block({ width: 50, height: 150 })
            block.addChild(childBlock)
            block.set({ overflowY: 'scroll' })
            await flush()

            canvas.isFocused = true

            canvas.canvas.dispatchEvent(
                new WheelEvent('wheel', {
                    deltaY: 100,
                    clientX: 10,
                    clientY: 10,
                    bubbles: true,
                    cancelable: true,
                })
            )
            await flush()
            expect(childBlock.y()).toBe(-20)
        })
        it('should scroll on mouse drag when overflowX is auto', async () => {
            const childBlock = new Block({ width: 300, height: 50 })
            block.addChild(childBlock)
            block.set({ overflowX: 'auto' })
            allowMouse(canvas)
            await flush()

            const element = (await page
                .elementLocator(canvas.canvas)
                .element()) as HTMLElement

            // horizontal scrollbar is at the bottom 15px (y: 85..100)
            dispatchMouse(element, 'mousedown', 20, 92, 1)
            dispatchMouse(element, 'mousemove', 50, 92, 1)
            dispatchMouse(element, 'mouseup', 50, 92)
            await flush()

            expect(block.overflowPositionX()).toBeLessThan(0)
            expect(childBlock.x()).toBeLessThan(0)
        })
        it('should scroll on mouse drag when overflowY is auto', async () => {
            const childBlock = new Block({ width: 50, height: 300 })
            block.addChild(childBlock)
            block.set({ overflowY: 'auto' })
            allowMouse(canvas)
            await flush()

            const element = (await page
                .elementLocator(canvas.canvas)
                .element()) as HTMLElement

            // vertical scrollbar is at the right 15px (x: 85..100)
            dispatchMouse(element, 'mousedown', 92, 20, 1)
            dispatchMouse(element, 'mousemove', 92, 50, 1)
            dispatchMouse(element, 'mouseup', 92, 50)
            await flush()

            expect(block.overflowPositionY()).toBeLessThan(0)
            expect(childBlock.y()).toBeLessThan(0)
        })
        it('should scroll on mouse drag along both axes when overflow is auto', async () => {
            const childBlock = new Block({ width: 300, height: 300 })
            block.addChild(childBlock)
            block.set({ overflow: 'auto' })
            allowMouse(canvas)
            await flush()

            const element = (await page
                .elementLocator(canvas.canvas)
                .element()) as HTMLElement

            dispatchMouse(element, 'mousedown', 20, 92, 1)
            dispatchMouse(element, 'mousemove', 50, 92, 1)
            dispatchMouse(element, 'mouseup', 50, 92)
            await flush()

            expect(block.overflowPositionX()).toBeLessThan(0)
            expect(childBlock.x()).toBeLessThan(0)

            dispatchMouse(element, 'mousedown', 92, 20, 1)
            dispatchMouse(element, 'mousemove', 92, 50, 1)
            dispatchMouse(element, 'mouseup', 92, 50)
            await flush()

            expect(block.overflowPositionY()).toBeLessThan(0)
            expect(childBlock.y()).toBeLessThan(0)
        })
    })
    describe('overflow translation', () => {
        // translating only stores the new offset, the canvas clamps it back on
        // the next layout of the block, so the change has to be demanded
        const translateX = async (target: Block, x: number) => {
            target.__overflowTranslateX(x)
            target.__invokeChange()
            await flush(3)
        }
        const translateY = async (target: Block, y: number) => {
            target.__overflowTranslateY(y)
            target.__invokeChange()
            await flush(3)
        }
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            block = new Block({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                overflowX: 'scroll',
            })
            childBlock = new Block({ width: 300, height: 20 })
            block.addChild(childBlock)
            canvas.add(block)
            await flush()
        })
        it('should accumulate overflow translation on x', async () => {
            await translateX(block, -30)
            expect(block.overflowPositionX()).toBe(-30)
            await translateX(block, -30)
            expect(block.overflowPositionX()).toBe(-60)
        })
        it('should scroll back to the start of the overflow area on x', async () => {
            await translateX(block, -30)
            expect(block.overflowPositionX()).toBe(-30)
            // past the start of the area there is nothing left to scroll to
            await translateX(block, 50)
            expect(block.overflowPositionX()).toBe(0)
        })
        it('should clamp overflow translation on x to the overflowed childs', async () => {
            await translateX(block, -999)
            // the childs are 300 wide inside a 100 wide parent
            expect(block.overflowPositionX()).toBe(-200)
        })
        it('should not translate overflow position on x when childs fit', async () => {
            block.set({ width: 400 })
            await flush()
            await translateX(block, -50)
            expect(block.overflowPositionX()).toBe(0)
        })
        it('should accumulate and clamp overflow translation on y', async () => {
            const tallBlock = new Block({
                x: 0,
                y: 200,
                width: 100,
                height: 100,
                overflowY: 'scroll',
            })
            const tallChild = new Block({ width: 20, height: 300 })
            tallBlock.addChild(tallChild)
            canvas.add(tallBlock)
            await flush()
            await translateY(tallBlock, -30)
            expect(tallBlock.overflowPositionY()).toBe(-30)
            await translateY(tallBlock, -999)
            expect(tallBlock.overflowPositionY()).toBe(-200)
        })
        it('should not translate overflow position on y when childs fit', async () => {
            await translateY(block, -50)
            expect(block.overflowPositionY()).toBe(0)
        })
        it('should move childs by the overflow position', async () => {
            expect(childBlock.x()).toBe(0)
            await translateX(block, -20)
            expect(childBlock.x()).toBe(-20)
        })
    })
    describe('child clipping', () => {
        beforeEach(async () => {
            canvas = new Canvas('myCanvas', 400, 500)
            await flush()
        })
        it('should clip a child by its parent', async () => {
            block = new Block({
                x: 50,
                y: 50,
                width: 100,
                height: 100,
                overflow: 'hidden',
            })
            childBlock = new Block({ width: 300, height: 300 })
            drawFilledBlock(childBlock)
            block.addChild(childBlock)
            canvas.add(block)
            await flush()
            await expect(page.elementLocator(canvas.canvas)).toMatchScreenshot(
                'child-clipped-by-parent'
            )
        })
        it('should clip a child by a rotated parent', async () => {
            block = new Block({
                x: 150,
                y: 150,
                width: 100,
                height: 100,
                rotate: 0.8,
                overflow: 'hidden',
            })
            childBlock = new Block({ width: 300, height: 300 })
            drawFilledBlock(childBlock)
            block.addChild(childBlock)
            canvas.add(block)
            await flush()
            await expect(page.elementLocator(canvas.canvas)).toMatchScreenshot(
                'child-clipped-by-rotated-parent'
            )
        })
        it('should clip a grandchild by every clipping parent', async () => {
            block = new Block({
                x: 20,
                y: 20,
                width: 200,
                height: 200,
                overflow: 'hidden',
            })
            // the margin moves the middle block out of the outer one, so both
            // of their clip paths have to be applied to the red child
            const middleBlock = new Block({
                width: 100,
                height: 100,
                margin: 150,
                overflow: 'hidden',
            })
            const grandChildBlock = new Block({ width: 200, height: 200 })
            drawFilledBlock(grandChildBlock)
            block.addChild(middleBlock)
            middleBlock.addChild(grandChildBlock)
            canvas.add(block)
            await flush()
            expect([middleBlock.x(), middleBlock.y()]).toStrictEqual([170, 170])
            await expect(page.elementLocator(canvas.canvas)).toMatchScreenshot(
                'child-clipped-by-ancestors'
            )
        })
        it('should keep the scroll bars inside the child nodes of their owner', async () => {
            const owner = new Block({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                overflow: 'scroll',
            })
            canvas.add(owner)
            await flush()
            // the scroll bars are children of the owner, so they share its
            // stacking context and cannot paint above a block which is
            // above the owner
            expect([...owner.childNodes]).toHaveLength(2)
            expect(
                canvas.find({ name: OVERFLOW_X_SCROLL_BAR_BLOCK_NAME })
            ).toHaveLength(1)
            expect(
                canvas.find({ name: OVERFLOW_Y_SCROLL_BAR_BLOCK_NAME })
            ).toHaveLength(1)
        })
        it('paints both bars over each outlined rectangle added in sequence', async () => {
            for (const x of [20, 150, 280]) {
                const owner = new RectangleBlock({
                    position: 'absolute',
                    x,
                    y: 50,
                    width: 100,
                    height: 100,
                    backgroundColor: 'red',
                    selectable: true,
                    hotLines: true,
                })
                canvas.add(owner)
                await flush()
                owner.set({ overflow: 'scroll' })
                await flush()
            }
            for (const x of [20, 150, 280]) {
                for (const [px, py] of [
                    [x + 40, 142],
                    [x + 92, 90],
                ]) {
                    const pixel = canvas.context!.getImageData(
                        px,
                        py,
                        1,
                        1
                    ).data
                    expect([...pixel]).toEqual([128, 128, 128, 255])
                }
            }
        })
        it('should paint the scroll bars below the hot lines of their owner', async () => {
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
            // the corner square of the hot lines sits over the scroll bar,
            // so it has to be painted above it
            const pixel = [...canvas.context!.getImageData(145, 145, 1, 1).data]
            expect(pixel).toEqual([0, 0, 255, 255])
        })
        it('should paint the scroll bars of an owner below a block above it', async () => {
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
            // the scroll bars and the hot lines belong to the owner, so the
            // block above the owner covers them
            const pixel = [...canvas.context!.getImageData(145, 145, 1, 1).data]
            expect(pixel).toEqual([0, 0, 255, 255])
        })
        it('should reserve the scroll bar strip from the right axis of the layout', async () => {
            const owner = new LayoutBlock({
                x: 100,
                y: 100,
                width: 200,
                height: 200,
                overflow: 'scroll',
                justifyContent: 'end',
            })
            const child = new RectangleBlock({
                width: 50,
                height: 50,
                backgroundColor: 'orange',
            })
            owner.addChild(child)
            canvas.add(owner)
            await flush()
            // the vertical scroll bar takes the last 15px of the right axis,
            // so the child has to end before it
            expect(child.x() + child.width()).toBe(285)
        })
        it('should reserve the scroll bar strip from the bottom axis of the layout', async () => {
            const owner = new LayoutBlock({
                x: 100,
                y: 100,
                width: 200,
                height: 200,
                overflow: 'scroll',
                alignItems: 'end',
            })
            const child = new RectangleBlock({
                width: 50,
                height: 50,
                backgroundColor: 'orange',
            })
            owner.addChild(child)
            canvas.add(owner)
            await flush()
            expect(child.y() + child.height()).toBe(285)
        })
        it('should not lay a child of a scrolled block under the scroll bar', async () => {
            const owner = new RectangleBlock({
                x: 100,
                y: 100,
                width: 200,
                height: 200,
                backgroundColor: 'white',
                overflow: 'scroll',
            })
            const child = new RectangleBlock({
                width: 100,
                height: 50,
                backgroundColor: 'orange',
            })
            const second = new RectangleBlock({
                width: 100,
                height: 50,
                backgroundColor: 'orange',
            })
            owner.addChild(child)
            owner.addChild(second)
            canvas.add(owner)
            await flush()
            // two children of 100px fit the 200px block, but not the 185px
            // which are left by the vertical scroll bar, so the second one
            // has to wrap
            expect([child.x(), child.y()]).toStrictEqual([100, 100])
            expect([second.x(), second.y()]).toStrictEqual([100, 150])
        })
        it('should not reserve a scroll bar strip when there is no scroll bar', async () => {
            const owner = new RectangleBlock({
                x: 100,
                y: 100,
                width: 200,
                height: 200,
                backgroundColor: 'white',
            })
            const child = new RectangleBlock({
                width: 100,
                height: 50,
                backgroundColor: 'orange',
            })
            owner.addChild(child)
            canvas.add(owner)
            await flush()
            expect(child.x() + child.width()).toBe(200)
        })
        it('should not reserve a scroll bar strip of an auto block which does not overflow', async () => {
            const owner = new RectangleBlock({
                x: 100,
                y: 100,
                width: 200,
                height: 200,
                backgroundColor: 'white',
                overflow: 'auto',
            })
            const child = new RectangleBlock({
                width: 100,
                height: 50,
                backgroundColor: 'orange',
            })
            owner.addChild(child)
            canvas.add(owner)
            await flush()
            // the content fits, so no scroll bar is painted and no strip is
            // reserved
            expect(child.x() + child.width()).toBe(200)
        })
    })
})
