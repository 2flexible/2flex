import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { VerticalDrumBlock } from '../../blocks/vertical-drum/vertical-drum'
import { flush, removeCanvasElements } from './helpers'

describe('VerticalDrumBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('raises the water to the top of the cutaway and clears it at zero', async () => {
        const canvas = new Canvas('myCanvas', 260, 480)
        const drum = new VerticalDrumBlock({
            position: 'absolute',
            level: 0,
        })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const blueAt = (x: number, y: number) =>
            context.getImageData(x, y, 1, 1).data[2]

        const emptyTop = blueAt(118, 80)
        const emptyBottom = blueAt(118, 345)
        expect(emptyTop).toBeLessThan(60)
        expect(emptyBottom).toBeLessThan(60)
        expect(context.getImageData(0, 0, 1, 1).data[3]).toBe(0)

        drum.level(55)
        await flush(4)
        expect(blueAt(118, 80)).toBe(emptyTop)
        expect(blueAt(118, 345)).toBeGreaterThan(emptyBottom + 35)

        drum.level(150)
        await flush(4)
        expect(blueAt(118, 80)).toBeGreaterThan(emptyTop + 60)
        expect(blueAt(50, 110)).toBeGreaterThan(110)

        drum.level(-20)
        await flush(4)
        expect(blueAt(118, 80)).toBe(emptyTop)
        expect(blueAt(118, 345)).toBe(emptyBottom)
    })

    it('animates the water surface through the 2flex phase option', async () => {
        const canvas = new Canvas('myCanvas', 260, 480)
        const drum = new VerticalDrumBlock({
            position: 'absolute',
            waveDuration: 480,
        })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const phase = drum.phase()
        const first = context.getImageData(70, 150, 96, 36).data
        await flush(6)

        expect(drum.phase()).not.toBe(phase)
        expect(context.getImageData(70, 150, 96, 36).data).not.toEqual(first)
    })

    it('shows side pipes independently and preserves their visibility on reload', async () => {
        const canvas = new Canvas('myCanvas', 430, 480)
        const drum = new VerticalDrumBlock({
            position: 'absolute',
            x: 10,
            width: 400,
            upperLeftPort: true,
            lowerRightPort: true,
        })
        canvas.add(drum)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const alphaAt = (x: number, y: number) =>
            context.getImageData(x, y, 1, 1).data[3]

        expect(alphaAt(35, 125)).toBe(255)
        expect(alphaAt(385, 125)).toBe(0)
        expect(alphaAt(35, 342)).toBe(0)
        expect(alphaAt(385, 342)).toBe(255)

        drum.upperRightPort(true)
        drum.upperLeftPort(false)
        await flush(4)
        expect(alphaAt(35, 125)).toBe(0)
        expect(alphaAt(385, 125)).toBe(255)

        const target = new Canvas('restoredCanvas', 430, 480)
        target.registerBlocks(VerticalDrumBlock)
        target.load(canvas.export())
        await flush(4)

        const [restored] = target.find({ nodeId: drum.nodeId })
        expect(restored).toBeInstanceOf(VerticalDrumBlock)
        if (!(restored instanceof VerticalDrumBlock)) return
        expect(restored.upperLeftPort()).toBe(false)
        expect(restored.upperRightPort()).toBe(true)
        expect(restored.lowerLeftPort()).toBe(false)
        expect(restored.lowerRightPort()).toBe(true)
    })

    it('restores a registered drum with its water level and wave duration', async () => {
        const canvas = new Canvas('myCanvas', 260, 480)
        const drum = new VerticalDrumBlock({
            position: 'absolute',
            level: 40,
            waveDuration: 1700,
        })
        canvas.add(drum)
        await flush(4)

        const target = new Canvas('restoredCanvas', 260, 480)
        target.registerBlocks(VerticalDrumBlock)
        target.load(canvas.export())
        await flush(4)
        const [restored] = target.find({ nodeId: drum.nodeId })

        expect(restored).toBeInstanceOf(VerticalDrumBlock)
        if (!(restored instanceof VerticalDrumBlock)) return
        expect(restored.level()).toBe(40)
        expect(restored.waveDuration()).toBe(1700)
    })
})
