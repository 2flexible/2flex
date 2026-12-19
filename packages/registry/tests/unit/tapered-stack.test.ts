import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { TaperedStackBlock } from '../../blocks/tapered-stack/tapered-stack'
import { flush, removeCanvasElements } from './helpers'

describe('TaperedStackBlock', () => {
    afterEach(removeCanvasElements)

    it('draws two flanged pipes alongside the tapered shell, collar, and base', async () => {
        const canvas = new Canvas('myCanvas', 240, 450)
        canvas.add(
            new TaperedStackBlock({
                position: 'absolute',
                x: 20,
                y: 10,
                width: 197.7,
                height: 408,
            })
        )
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) =>
            context.getImageData(x, y, 1, 1).data

        expect(pixel(135, 75)[3]).toBe(0)
        expect(pixel(135, 380)[3]).toBe(255)
        expect(pixel(123, 380)[3]).toBe(0)
        expect(pixel(123, 410)[3]).toBe(255)
        expect(pixel(159, 28)[0]).toBeGreaterThan(pixel(159, 100)[0])

        for (const [x, y] of [
            [28, 92],
            [26, 341],
        ]) {
            expect(pixel(x, y - 19)[3]).toBe(255)
            expect(pixel(x + 45, y - 19)[3]).toBe(0)
            expect(pixel(x + 45, y)[3]).toBe(255)
        }
        expect(pixel(80, 215)[3]).toBe(0)
    })
})
