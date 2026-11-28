import { afterEach, describe, expect, it } from 'vite-plus/test'
import { page, userEvent } from 'vite-plus/test/browser'
import { Canvas, RectangleBlock, TextBlock } from '@2flexible/2flex'
import { SelectboxBlock } from '../../blocks/selectbox/selectbox'
import { allowMouse, flush, removeCanvasElements } from './helpers'

const listOf = (selectbox: SelectboxBlock): RectangleBlock | undefined => {
    let list: RectangleBlock | undefined
    selectbox.listAllChilds((child) => {
        // the box itself is a rectangle as well, the list is the one that is
        // placed below it
        if (!list && child !== selectbox && child instanceof RectangleBlock)
            list = child
    })
    return list
}

const textOf = (selectbox: SelectboxBlock): string | undefined => {
    let text: string | undefined
    selectbox.listAllChilds((child) => {
        if (child instanceof TextBlock && text === undefined)
            text = child.text()
    })
    return text
}

describe('SelectboxBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should have the size of a box', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const selectbox = new SelectboxBlock({ x: 20, y: 30 })
        canvas.add(selectbox)
        await flush()
        expect(selectbox.width()).toBe(200)
        expect(selectbox.height()).toBe(32)
    })

    it('should select the first item of the list', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const selectbox = new SelectboxBlock({
            x: 20,
            y: 30,
            items: ['one', 'two'],
        })
        canvas.add(selectbox)
        await flush()
        expect(selectbox.value()).toBe('one')
        expect(textOf(selectbox)).toBe('one')
    })

    it('should keep the value that was given', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const selectbox = new SelectboxBlock({
            x: 20,
            y: 30,
            items: ['one', 'two'],
            value: 'two',
        })
        canvas.add(selectbox)
        await flush()
        expect(selectbox.value()).toBe('two')
    })

    it('should open the list when the box is clicked', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const selectbox = new SelectboxBlock({
            x: 20,
            y: 30,
            items: ['one', 'two'],
        })
        canvas.add(selectbox)
        allowMouse(canvas)
        await flush()
        expect(listOf(selectbox)?.hidden()).toBe(true)
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 120, y: 46 } })
        await flush()
        expect(listOf(selectbox)?.hidden()).toBe(false)
    })

    it('should place the list below the box', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const selectbox = new SelectboxBlock({
            x: 20,
            y: 30,
            items: ['one', 'two'],
        })
        canvas.add(selectbox)
        await flush()
        const list = listOf(selectbox)
        expect(list?.x()).toBe(20)
        expect(list?.y()).toBe(62)
    })

    it('should select a value when an item of the list is clicked', async () => {
        const canvas = new Canvas('myCanvas', 400, 500)
        const selectbox = new SelectboxBlock({
            x: 20,
            y: 30,
            items: ['one', 'two'],
        })
        canvas.add(selectbox)
        allowMouse(canvas)
        await flush()
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 120, y: 46 } })
        await flush()
        await userEvent.click(target, { position: { x: 40, y: 62 + 30 + 15 } })
        await flush()
        expect(selectbox.value()).toBe('two')
        expect(listOf(selectbox)?.hidden()).toBe(true)
    })
})
