import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import { Block, Canvas } from '@2flexible/2flex'
import { allowMouse, removeCanvasElements } from './helpers'

describe('Canvas multi-selection', () => {
    let canvas: Canvas
    let first: Block
    let second: Block

    function mouse(type: string, x: number, y: number, shiftKey = false) {
        const rect = canvas.canvas.getBoundingClientRect()
        canvas.canvas.dispatchEvent(
            new MouseEvent(type, {
                bubbles: true,
                button: 0,
                buttons: type === 'mouseup' ? 0 : 1,
                clientX: rect.left + x,
                clientY: rect.top + y,
                shiftKey,
            })
        )
        canvas.flush()
    }
    function click(x: number, y: number, shiftKey = false) {
        mouse('mousedown', x, y, shiftKey)
        mouse('mouseup', x, y, shiftKey)
    }
    beforeEach(() => {
        canvas = new Canvas('multi', 400, 300, { multiSelect: true })
        first = new Block({
            x: 40,
            y: 30,
            width: 50,
            height: 50,
            selectable: true,
            draggable: true,
        })
        second = new Block({
            x: 140,
            y: 30,
            width: 50,
            height: 50,
            selectable: true,
            draggable: true,
            draggableY: false,
        })
        canvas.add(first, second)
        canvas.flush()
        allowMouse(canvas)
    })
    afterEach(() => {
        canvas.destroy()
        removeCanvasElements()
    })
    it('keeps the group selected after the pointer leaves and returns', () => {
        canvas.selectAll()
        canvas.canvas.dispatchEvent(new MouseEvent('mouseleave'))
        allowMouse(canvas)
        expect(first.__isRunningEventActive('selecting')).toBe(false)
        expect(second.__isRunningEventActive('selecting')).toBe(false)
        expect(canvas.selectedBlocks).toEqual([first, second])
    })
    function selectGroup() {
        for (const block of [first, second]) {
            block.set({ hotLines: true, resizable: true, rotatable: true })
        }
        canvas.flush()
        canvas.selectAll()
        canvas.flush()
    }
    it('clears the previous single hotline across tile boundaries when joining a group', () => {
        first.set({ x: 260, y: 100, hotLines: true, hotCornerSize: 24 })
        second.set({ x: 330, y: 30 })
        canvas.flush()
        canvas.select(first)
        canvas.flush()
        const ratio = canvas.canvas.width / canvas.width
        const pixel = () =>
            canvas.context!.getImageData(252 * ratio, 100 * ratio, 1, 1).data[3]
        expect(pixel()).toBeGreaterThan(0)
        canvas.selectAll()
        canvas.flush()
        expect(pixel()).toBe(0)
        canvas.select(first)
        canvas.flush()
        expect(pixel()).toBeGreaterThan(0)
    })
    it('shows only the group hotline when a previously selected block is rotated with the group', () => {
        first.set({
            hotLines: true,
            rotatable: true,
            hotLineStrokeColor: '#0000ff',
        })
        second.set({
            hotLines: true,
            rotatable: true,
            hotLineStrokeColor: '#ff0000',
            hotCornerStrokeColor: '#ff0000',
        })
        canvas.flush()
        canvas.select(second)
        canvas.flush()
        const redPixels = () => {
            const data = canvas.context!.getImageData(
                0,
                0,
                canvas.canvas.width,
                canvas.canvas.height
            ).data
            let count = 0
            for (let i = 0; i < data.length; i += 4) {
                if (
                    data[i] > 200 &&
                    data[i + 1] < 50 &&
                    data[i + 2] < 50 &&
                    data[i + 3] > 0
                )
                    count++
            }
            return count
        }
        expect(redPixels()).toBeGreaterThan(0)
        canvas.selectAll()
        canvas.flush()
        expect(redPixels()).toBe(0)
        mouse('mousedown', 200, 90)
        mouse('mousemove', 194, 101)
        mouse('mouseup', 194, 101)
        expect(redPixels()).toBe(0)
        canvas.select(second)
        canvas.flush()
        expect(redPixels()).toBeGreaterThan(0)
    })
    it('draws a single group hotline without adding a scene block or changing the hierarchy', () => {
        selectGroup()
        const payload = JSON.parse(canvas.export())
        expect(payload.blocks).toHaveLength(2)
        expect(first.parentNode).toBe(second.parentNode)
        expect(first.__isRunningEventActive('selecting')).toBe(false)
        const ctx = canvas.context!
        const ratio = canvas.canvas.width / canvas.width
        expect(
            ctx.getImageData(115 * ratio, 30 * ratio, 1, 1).data[3]
        ).toBeGreaterThan(0)
        canvas.clearSelection()
        canvas.flush()
        expect(ctx.getImageData(115 * ratio, 30 * ratio, 1, 1).data[3]).toBe(0)
    })
    it('drags the group from the gap between blocks', () => {
        selectGroup()
        mouse('mousedown', 115, 55)
        mouse('mousemove', 135, 75)
        mouse('mouseup', 135, 75)
        expect([first.x(), first.y(), second.x(), second.y()]).toEqual([
            60, 50, 160, 30,
        ])
    })
    it.each([
        ['left', 40, 55, 10, 60, 10, 30, 60, 50, 130, 30],
        ['right', 190, 55, 220, 60, 40, 30, 60, 50, 160, 30],
        ['top', 115, 30, 120, 10, 40, 10, 50, 70, 140, 10],
        ['bottom', 115, 80, 120, 100, 40, 30, 50, 70, 140, 30],
    ] as const)(
        'resizes the %s edge along one axis and keeps the opposite edge fixed',
        (_, x, y, endX, endY, ...expected) => {
            selectGroup()
            mouse('mousedown', x, y)
            mouse('mousemove', endX, endY)
            mouse('mouseup', endX, endY)
            expect([
                first.x(),
                first.y(),
                first.width(),
                first.height(),
                second.x(),
                second.y(),
            ]).toEqual(expected)
            canvas.undo()
            canvas.flush()
            expect([
                first.x(),
                first.y(),
                first.width(),
                first.height(),
                second.x(),
                second.y(),
            ]).toEqual([40, 30, 50, 50, 140, 30])
        }
    )
    it('resizes along a rotated group edge', () => {
        selectGroup()
        mouse('mousedown', 200, 90)
        mouse('mousemove', 80, 140)
        mouse('mouseup', 80, 140)
        mouse('mousedown', 115, 130)
        mouse('mousemove', 115, 160)
        mouse('mouseup', 115, 160)
        expect(first.width()).toBeCloseTo(60)
        expect(first.height()).toBeCloseTo(50)
        expect(first.y() + first.height() / 2 - first.width() / 2).toBeCloseTo(
            -20
        )
        expect(
            second.y() + second.height() / 2 + second.width() / 2
        ).toBeCloseTo(160)
    })
    it('limits only the resized axis', () => {
        second.maxWidth(55)
        first.maxHeight(50)
        selectGroup()
        mouse('mousedown', 190, 55)
        mouse('mousemove', 340, 55)
        mouse('mouseup', 340, 55)
        expect(first.width()).toBeCloseTo(55)
        expect(second.width()).toBeCloseTo(55)
        expect(first.height()).toBe(50)
    })
    it('resizes proportionally from the opposite corner and records a single undo step', () => {
        selectGroup()
        mouse('mousedown', 190, 80)
        mouse('mousemove', 265, 105)
        mouse('mousemove', 340, 130)
        mouse('mouseup', 340, 130)
        expect([first.x(), first.y(), first.width(), first.height()]).toEqual([
            40, 30, 100, 100,
        ])
        expect([
            second.x(),
            second.y(),
            second.width(),
            second.height(),
        ]).toEqual([240, 30, 100, 100])
        canvas.undo()
        canvas.flush()
        expect([first.width(), second.width(), second.x()]).toEqual([
            50, 50, 140,
        ])
        canvas.redo()
        canvas.flush()
        expect([first.width(), second.width(), second.x()]).toEqual([
            100, 100, 240,
        ])
    })
    it('rotates the group around its center and undoes the whole rotation', () => {
        selectGroup()
        mouse('mousedown', 200, 90)
        mouse('mousemove', 80, 140)
        mouse('mouseup', 80, 140)
        expect(first.rotate()).toBeCloseTo(Math.PI / 2)
        expect(second.rotate()).toBeCloseTo(Math.PI / 2)
        expect(first.x()).toBeCloseTo(90)
        expect(first.y()).toBeCloseTo(-20)
        expect(second.x()).toBeCloseTo(90)
        expect(second.y()).toBeCloseTo(80)
        canvas.undo()
        canvas.flush()
        expect([
            first.rotate(),
            second.rotate(),
            first.x(),
            second.x(),
        ]).toEqual([0, 0, 40, 140])
    })
    it('keeps the group inside size limits and restores it on Escape', () => {
        second.maxWidth(65)
        selectGroup()
        canvas.canvas.focus()
        mouse('mousedown', 190, 80)
        mouse('mousemove', 340, 130)
        expect(first.width()).toBeCloseTo(65)
        expect(second.width()).toBeCloseTo(65)
        window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
        )
        canvas.flush()
        expect([first.width(), second.width(), second.x()]).toEqual([
            50, 50, 140,
        ])
        expect(canvas.selectedBlocks).toEqual([first, second])
    })
    it('uses the same handles after zoom and pan', () => {
        selectGroup()
        canvas.view = { tx: 10, ty: 20, scale: 2 }
        mouse('mousedown', 390, 180)
        mouse('mousemove', 240, 130)
        mouse('mouseup', 240, 130)
        expect(first.width()).toBeCloseTo(25)
        expect(second.x()).toBeCloseTo(90)
    })
    it('preserves single selection by default', () => {
        const plain = new Canvas('plain', 400, 300)
        const block = new Block({
            x: 20,
            y: 20,
            width: 50,
            height: 50,
            selectable: true,
        })
        plain.add(block)
        plain.flush()
        allowMouse(plain)
        const rect = plain.canvas.getBoundingClientRect()
        plain.canvas.dispatchEvent(
            new MouseEvent('mousedown', {
                clientX: rect.left + 30,
                clientY: rect.top + 30,
                shiftKey: true,
            })
        )
        expect(block.__isRunningEventActive('selecting')).toBe(true)
        expect(plain.multiSelect).toBe(false)
        plain.destroy()
    })
    it('uses the highest painted block for overlapping hits', () => {
        second.set({ x: 40, zIndex: 5 })
        canvas.flush()
        click(60, 50)
        expect(canvas.selectedBlocks).toEqual([second])
    })
    it('skips the empty corner of a rotated block and selects its visible edge', () => {
        first.rotate(Math.PI / 4)
        canvas.flush()
        const left = 65 - 25 * Math.SQRT2
        const top = 55 - 25 * Math.SQRT2
        mouse('mousedown', 5, 5)
        mouse('mousemove', left + 2, top + 2)
        expect(canvas.selectedBlocks).toEqual([])
        mouse('mousemove', 65, 55)
        expect(canvas.selectedBlocks).toEqual([first])
        mouse('mouseup', 65, 55)
    })
    it('selects touching edges in a transformed viewport and clears on a blank click', () => {
        canvas.view = { tx: 10, ty: 20, scale: 2 }
        mouse('mousedown', 20, 25)
        mouse('mousemove', 290, 80)
        mouse('mouseup', 290, 80)
        expect(canvas.selectedBlocks).toEqual([first, second])
        click(25, 25)
        expect(canvas.selectedBlocks).toEqual([])
    })
    it('toggles the topmost block with Shift and extends the selection with a marquee', () => {
        click(60, 50)
        click(160, 50, true)
        expect(canvas.selectedBlocks).toEqual([first, second])
        click(60, 50, true)
        expect(canvas.selectedBlocks).toEqual([second])
        mouse('mousedown', 10, 10, true)
        mouse('mousemove', 45, 40, true)
        mouse('mouseup', 45, 40, true)
        expect(canvas.selectedBlocks).toEqual([second, first])
    })
    it('moves the group once, respects axis locks and undoes the entire drag', () => {
        canvas.selectAll()
        mouse('mousedown', 60, 50)
        mouse('mousemove', 80, 70)
        mouse('mousemove', 90, 80)
        mouse('mouseup', 90, 80)
        expect([first.x(), first.y(), second.x(), second.y()]).toEqual([
            70, 60, 170, 30,
        ])
        canvas.undo()
        canvas.flush()
        expect([first.x(), first.y(), second.x(), second.y()]).toEqual([
            40, 30, 140, 30,
        ])
        canvas.redo()
        canvas.flush()
        expect([first.x(), first.y(), second.x(), second.y()]).toEqual([
            70, 60, 170, 30,
        ])
    })
    it('selects visible eligible blocks only and drops removed entries', () => {
        second.hidden(true)
        canvas.add(new Block({ width: 20, height: 20 }))
        canvas.flush()
        canvas.selectAll()
        expect(canvas.selectedBlocks).toEqual([first])
        canvas.remove(first)
        canvas.flush()
        expect(canvas.selectedBlocks).toEqual([])
    })
    it('moves a selected child only through its selected parent', () => {
        const child = new Block({
            position: 'relative',
            width: 20,
            height: 20,
            selectable: true,
            draggable: true,
        })
        first.addChild(child)
        canvas.flush()
        canvas.selectAll()
        const x = child.x()
        mouse('mousedown', 75, 65)
        mouse('mousemove', 95, 65)
        mouse('mouseup', 95, 65)
        expect(child.x()).toBe(x + 20)
    })
    it('handles Select All only while focused and Escape cancels a marquee', () => {
        const key = (key: string) =>
            window.dispatchEvent(
                new KeyboardEvent('keydown', {
                    key,
                    ctrlKey: key === 'a',
                    cancelable: true,
                })
            )
        key('a')
        expect(canvas.selectedBlocks).toEqual([])
        canvas.canvas.focus()
        key('a')
        expect(canvas.selectedBlocks).toEqual([first, second])
        mouse('mousedown', 10, 10)
        mouse('mousemove', 45, 40)
        key('Escape')
        expect(canvas.selectedBlocks).toEqual([first, second])
        key('Escape')
        expect(canvas.selectedBlocks).toEqual([])
    })
})
