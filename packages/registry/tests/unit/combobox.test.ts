import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { ComboboxBlock } from '../../blocks/combobox/combobox'
import { flush, removeCanvasElements } from './helpers'

describe('ComboboxBlock', () => {
    afterEach(removeCanvasElements)

    it('filters on typing and commits only the chosen match', async () => {
        const canvas = new Canvas('choices', 400, 400)
        const changes: string[] = []
        const combo = new ComboboxBlock({
            items: ['Width', 'Background Color', 'Border Color'],
            value: 'Width',
            onValueChange: (value) => changes.push(value),
        })
        canvas.add(combo)
        await flush()
        const key = (key: string) =>
            window.dispatchEvent(new KeyboardEvent('keydown', { key }))
        combo.open()
        key('z')
        key('Enter')
        expect(changes).toEqual([])
        key('Backspace')
        key('c')
        key('ArrowDown')
        key('Enter')
        expect(changes).toEqual(['Border Color'])
        expect(combo.opened).toBe(false)
        combo.open()
        key('w')
        key('Escape')
        expect(changes).toEqual(['Border Color'])
        expect(combo.opened).toBe(false)
        canvas.destroy()
    })
})
