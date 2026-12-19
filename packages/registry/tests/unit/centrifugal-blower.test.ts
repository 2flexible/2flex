import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { CentrifugalBlowerBlock } from '../../blocks/centrifugal-blower/centrifugal-blower'
import { flush, removeCanvasElements } from './helpers'

describe('CentrifugalBlowerBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('draws the flanges and pauses and resumes the visible impeller', async () => {
        const canvas = new Canvas('myCanvas', 330, 350)
        const blower = new CentrifugalBlowerBlock({
            position: 'absolute',
            running: false,
            phase: 0.25,
            rotationDuration: 640,
        })
        canvas.add(blower)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const alphaAt = (x: number, y: number) =>
            context.getImageData(x, y, 1, 1).data[3]
        expect(alphaAt(74, 18)).toBe(255)
        expect(alphaAt(14, 170)).toBe(255)
        expect(alphaAt(286, 170)).toBe(255)

        const impeller = () => context.getImageData(125, 140, 54, 42).data
        const initial = impeller()
        expect(blower.phase()).toBe(0.25)
        blower.set({ running: true })
        await flush(6)
        expect(blower.phase()).not.toBe(0.25)
        expect(impeller()).not.toEqual(initial)

        blower.set({ running: false })
        await flush(4)
        const paused = blower.phase()
        const pausedPixels = impeller()
        await flush(6)
        expect(blower.phase()).toBe(paused)
        expect(impeller()).toEqual(pausedPixels)

        blower.set({ running: true })
        await flush(6)
        expect(blower.phase()).not.toBe(paused)
        expect(impeller()).not.toEqual(pausedPixels)
    })

    it('restores the registered blower and its stopped impeller settings', async () => {
        const canvas = new Canvas('myCanvas', 330, 350)
        const blower = new CentrifugalBlowerBlock({
            position: 'absolute',
            running: false,
            phase: 0.37,
            rotationDuration: 1800,
        })
        canvas.add(blower)
        await flush(4)
        const restoredCanvas = new Canvas('restoredCanvas', 330, 350)
        restoredCanvas.registerBlocks(CentrifugalBlowerBlock)
        restoredCanvas.load(canvas.export())
        await flush(4)

        const [restored] = restoredCanvas.find({ nodeId: blower.nodeId })
        expect(restored).toBeInstanceOf(CentrifugalBlowerBlock)
        if (!(restored instanceof CentrifugalBlowerBlock)) return
        expect(restored.running()).toBe(false)
        expect(restored.phase()).toBe(0.37)
        expect(restored.rotationDuration()).toBe(1800)
    })
})
