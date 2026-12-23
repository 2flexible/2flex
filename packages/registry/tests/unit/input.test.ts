import { afterEach, describe, expect, it } from 'vite-plus/test'
import { page, userEvent } from 'vite-plus/test/browser'
import { Canvas, TextBlock } from '@2flexible/2flex'
import { InputBlock } from '../../blocks/input/input'
import { allowMouse, flush, removeCanvasElements } from './helpers'

const textOf = (input: InputBlock): string | undefined => {
    let text: string | undefined
    input.listAllChilds((child) => {
        if (child instanceof TextBlock) text = child.text()
    })
    return text
}

describe('InputBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should have the size of a field', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const input = new InputBlock({ x: 20, y: 30 })
        canvas.add(input)
        await flush()
        expect(input.width()).toBe(200)
        expect(input.height()).toBe(32)
    })

    it('should show the value it was created with', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const input = new InputBlock({ x: 20, y: 30, value: 'hello' })
        canvas.add(input)
        await flush()
        expect(input.value()).toBe('hello')
        expect(textOf(input)).toBe('hello')
    })

    it('should show the value that is written', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const input = new InputBlock({ x: 20, y: 30 })
        canvas.add(input)
        await flush()
        input.value('world')
        await flush()
        expect(textOf(input)).toBe('world')
    })

    it('should step the value up when the arrow is clicked', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const input = new InputBlock({
            x: 20,
            y: 30,
            inputType: 'number',
            value: '3',
        })
        canvas.add(input)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, {
            position: { x: 20 + 200 - 10, y: 30 + 8 },
        })
        await flush()
        expect(input.value()).toBe('4')
    })

    it('should step the value down when the arrow is clicked', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const input = new InputBlock({
            x: 20,
            y: 30,
            inputType: 'number',
            value: '3',
        })
        canvas.add(input)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, {
            position: { x: 20 + 200 - 10, y: 30 + 24 },
        })
        await flush()
        expect(input.value()).toBe('2')
    })

    it('repeats a held numeric step and stops on release', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const values: string[] = []
        const input = new InputBlock({
            x: 20,
            y: 30,
            inputType: 'number',
            value: '3',
            step: 2,
            repeatDelay: 25,
            repeatInterval: 25,
            max: 11,
            onValueChange: (value) => values.push(value),
        })
        canvas.add(input)
        allowMouse(canvas)
        await flush()
        const bounds = canvas.canvas.getBoundingClientRect()
        canvas.canvas.dispatchEvent(
            new MouseEvent('mousedown', {
                clientX: bounds.left + 210,
                clientY: bounds.top + 38,
                button: 0,
                buttons: 1,
                bubbles: true,
            })
        )
        await new Promise((resolve) => setTimeout(resolve, 160))
        window.dispatchEvent(new MouseEvent('mouseup'))
        expect(input.value()).toBe('11')
        expect(values).toEqual(['5', '7', '9', '11'])
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(values).toHaveLength(4)
    })

    it('should not step the value when the field is clicked', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const input = new InputBlock({
            x: 20,
            y: 30,
            inputType: 'number',
            value: '3',
        })
        canvas.add(input)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 40, y: 46 } })
        await flush()
        expect(input.value()).toBe('3')
    })

    it('should not step the value of a field of text', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const input = new InputBlock({
            x: 20,
            y: 30,
            value: '3',
        })
        canvas.add(input)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, {
            position: { x: 20 + 200 - 10, y: 30 + 8 },
        })
        await flush()
        expect(input.value()).toBe('3')
    })
})
