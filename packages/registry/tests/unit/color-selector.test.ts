import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { ColorSelectorBlock } from '../../blocks/color-selector/color-selector'
import { allowMouse, flush, removeCanvasElements } from './helpers'

describe('ColorSelectorBlock', () => {
    afterEach(removeCanvasElements)

    it('commits a color once per gesture and closes on Escape', async () => {
        const canvas = new Canvas('picker', 400, 400)
        const changes: string[] = []
        const picker = new ColorSelectorBlock({
            x: 20,
            y: 20,
            value: '#ff0000',
            onValueChange: (color) => changes.push(color),
        })
        canvas.add(picker)
        await flush()
        allowMouse(canvas)
        picker.open()
        await flush()
        const bounds = canvas.canvas.getBoundingClientRect()
        const mouse = (type: string, x: number, y: number) =>
            canvas.canvas.dispatchEvent(
                new MouseEvent(type, {
                    bubbles: true,
                    clientX: bounds.left + x,
                    clientY: bounds.top + y,
                })
            )
        mouse('mousedown', 60, 90)
        mouse('mousemove', 32, 68)
        expect(changes).toEqual([])
        mouse('mouseup', 32, 68)
        expect(changes).toEqual(['#ffffff'])
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        expect(picker.opened).toBe(false)
        canvas.destroy()
    })

    it('keeps programmatic updates silent and respects editable', async () => {
        const canvas = new Canvas('picker', 400, 400)
        const changes: string[] = []
        const picker = new ColorSelectorBlock({
            editable: false,
            onValueChange: (color) => changes.push(color),
        })
        canvas.add(picker)
        await flush()
        picker.set({ value: '#ff00ff' })
        picker.open()
        expect(picker.opened).toBe(false)
        expect(changes).toEqual([])
        canvas.destroy()
    })
})
