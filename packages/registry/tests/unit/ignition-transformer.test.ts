import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { IgnitionTransformerBlock } from '../../blocks/ignition-transformer/ignition-transformer'
import { flush, removeCanvasElements } from './helpers'

describe('IgnitionTransformerBlock', () => {
    afterEach(removeCanvasElements)

    it('draws a blue discharge between quiet frames', async () => {
        const canvas = new Canvas('myCanvas', 370, 260)
        const transformer = new IgnitionTransformerBlock({
            x: 20,
            y: 20,
            width: 305,
            height: 199,
            running: false,
        })
        canvas.add(transformer)
        await flush(4)

        const ctx = canvas.canvas.getContext('2d')!
        const blueIntensity = () => {
            const pixels = ctx.getImageData(143, 58, 134, 103).data
            let intensity = 0
            for (let index = 0; index < pixels.length; index += 4)
                intensity += Math.max(0, pixels[index + 2] - pixels[index])
            return intensity
        }
        const quiet = blueIntensity()
        transformer.set({ phase: 0.0074 })
        await flush(4)
        expect(blueIntensity()).toBeGreaterThan(quiet)
        transformer.set({ phase: 0.026 })
        await flush(4)
        expect(blueIntensity()).toBe(quiet)
    })
})
