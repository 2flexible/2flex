import { afterEach, describe, expect, it } from 'vite-plus/test'
import { page, userEvent } from 'vite-plus/test/browser'
import { Canvas } from '@2flexible/2flex'
import { CheckboxBlock } from '../../blocks/checkbox/checkbox'
import { allowMouse, flush, removeCanvasElements } from './helpers'

const pixelAt = (canvas: Canvas, x: number, y: number) => {
    const context = canvas.canvas.getContext('2d')!
    return [...context.getImageData(x, y, 1, 1).data]
}

describe('CheckboxBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should have the size of a checkbox', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({ x: 20, y: 30 })
        canvas.add(checkbox)
        await flush()
        expect(checkbox.width()).toBe(20)
        expect(checkbox.height()).toBe(20)
    })

    it('should keep the size it was given', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({
            x: 20,
            y: 30,
            width: 40,
            height: 40,
        })
        canvas.add(checkbox)
        await flush()
        expect(checkbox.width()).toBe(40)
        expect(checkbox.height()).toBe(40)
    })

    it('should be checked when it is created with a check', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({ x: 20, y: 30, checked: true })
        canvas.add(checkbox)
        await flush()
        expect(checkbox.checked()).toBe(true)
        expect(checkbox.backgroundColor()).toBe('rgba(37, 99, 235, 1)')
    })

    it('should check the box when it is clicked', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({ x: 20, y: 30 })
        canvas.add(checkbox)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 30, y: 40 } })
        await flush()
        expect(checkbox.checked()).toBe(true)
    })

    it('should uncheck the box when it is clicked again', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({ x: 20, y: 30 })
        canvas.add(checkbox)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 30, y: 40 } })
        await flush()
        await userEvent.click(target, { position: { x: 30, y: 40 } })
        await flush()
        expect(checkbox.checked()).toBe(false)
    })

    it('should support a reusable switch appearance and notify user toggles', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const values: boolean[] = []
        const checkbox = new CheckboxBlock({
            x: 20,
            y: 30,
            appearance: 'switch',
            selectable: false,
            onCheckedChange: (checked) => values.push(checked),
        })
        canvas.add(checkbox)
        allowMouse(canvas)
        await flush()
        expect(checkbox.width()).toBe(36)
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 30, y: 40 } })
        await flush()
        expect(checkbox.checked()).toBe(true)
        expect(values).toEqual([true])
        checkbox.checked(false)
        expect(values).toEqual([true])
    })

    it('should not check the box when it is not checkable', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({
            x: 20,
            y: 30,
            checkable: false,
        })
        canvas.add(checkbox)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 30, y: 40 } })
        await flush()
        expect(checkbox.checked()).toBe(false)
    })

    it('should check the box when the check is written', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({ x: 20, y: 30 })
        canvas.add(checkbox)
        await flush()
        checkbox.checked(true)
        await flush()
        expect(checkbox.checked()).toBe(true)
        expect(checkbox.backgroundColor()).toBe('rgba(37, 99, 235, 1)')
    })

    it('should paint the check mark of a checked box', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({
            x: 20,
            y: 30,
            checked: true,
            checkColor: '#ffffff',
        })
        canvas.add(checkbox)
        await flush(4)
        // the middle of the first line of the check mark
        const pixel = pixelAt(canvas, 27, 42)
        expect(pixel[3]).toBeGreaterThan(0)
    })

    it('should not paint a check mark of an unchecked box', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const checkbox = new CheckboxBlock({
            x: 20,
            y: 30,
            checkColor: '#ffffff',
        })
        canvas.add(checkbox)
        await flush(4)
        const pixel = pixelAt(canvas, 27, 42)
        expect(pixel[3]).toBe(0)
    })
})
