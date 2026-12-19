import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { BoilerDrumBlock } from '../../blocks/boiler-drum/boiler-drum'
import { flush, removeCanvasElements } from './helpers'

describe('the drum of the boiler', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should restore a registered boiler drum from a saved canvas', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({
            position: 'absolute',
            level: 38.5,
            waveDuration: 1800,
        })
        canvas.add(drum)
        await flush(4)

        const restoredCanvas = new Canvas('restoredCanvas', 520, 300)
        restoredCanvas.registerBlocks(BoilerDrumBlock)
        restoredCanvas.load(canvas.export())
        await flush(4)

        const [restored] = restoredCanvas.find({ nodeId: drum.nodeId })
        expect(restored).toBeInstanceOf(BoilerDrumBlock)
        if (!(restored instanceof BoilerDrumBlock)) return
        expect(restored.level()).toBe(38.5)
        expect(restored.waveDuration()).toBe(1800)
    })

    it('shows the six optional pipes independently and saves their visibility', async () => {
        const canvas = new Canvas('myCanvas', 640, 340)
        const drum = new BoilerDrumBlock({
            position: 'absolute',
            topLeftPort: true,
            topRightPort: true,
            upperLeftPort: true,
            upperRightPort: true,
            lowerLeftPort: true,
            lowerRightPort: true,
        })
        canvas.add(drum)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const alphaAt = (x: number, y: number) =>
            context.getImageData(x, y, 1, 1).data[3]
        const pipePixels = [
            [175, 35],
            [431, 35],
            [25, 115],
            [580, 115],
            [25, 230],
            [580, 230],
        ] as const
        for (const [x, y] of pipePixels) expect(alphaAt(x, y)).toBe(255)

        drum.topRightPort(false)
        drum.lowerLeftPort(false)
        await flush(4)
        expect(alphaAt(431, 35)).toBe(0)
        expect(alphaAt(25, 230)).toBe(0)
        expect(alphaAt(175, 35)).toBe(255)
        expect(alphaAt(580, 230)).toBe(255)

        const restoredCanvas = new Canvas('restoredCanvas', 640, 340)
        restoredCanvas.registerBlocks(BoilerDrumBlock)
        restoredCanvas.load(canvas.export())
        await flush(4)
        const [restored] = restoredCanvas.find({ nodeId: drum.nodeId })
        expect(restored).toBeInstanceOf(BoilerDrumBlock)
        if (!(restored instanceof BoilerDrumBlock)) return
        expect(restored.topLeftPort()).toBe(true)
        expect(restored.topRightPort()).toBe(false)
        expect(restored.upperLeftPort()).toBe(true)
        expect(restored.upperRightPort()).toBe(true)
        expect(restored.lowerLeftPort()).toBe(false)
        expect(restored.lowerRightPort()).toBe(true)
    })

    it('should draw no text on the drum', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({ position: 'absolute' })
        canvas.add(drum)
        await flush(4)
        // the drum is drawn with lines only, it holds no child block that
        // would put a text on it
        let children = 0
        drum.listOnlyChilds(() => children++)
        expect(children).toBe(0)
        // and it draws no text of its own
        const context = canvas.canvas.getContext('2d')!
        const fillText = context.fillText.bind(context)
        let texts = 0
        context.fillText = (...args: Parameters<typeof fillText>) => {
            texts++
            fillText(...args)
        }
        drum.draw()
        expect(texts).toBe(0)
    })

    it('should paint the dark shell of the drum', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({ position: 'absolute' })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        expect(
            context.getImageData(drum.x() + 3, drum.y() + 110, 1, 1).data[3]
        ).toBe(0)
        // the shell of the drum is a dark charcoal
        const shell = [
            ...context.getImageData(drum.x() + 40, drum.y() + 5, 1, 1).data,
        ]
        expect(shell[0]).toBeLessThan(140)
        expect(shell[0]).toBeGreaterThan(30)
    })

    it('should light the shell of the drum from the top of it', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({ position: 'absolute' })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        // the top of the shell is brighter than the bottom of it
        const top = [
            ...context.getImageData(drum.x() + 40, drum.y() + 6, 1, 1).data,
        ][0]
        const bottom = [
            ...context.getImageData(drum.x() + 40, drum.y() + 170, 1, 1).data,
        ][0]
        expect(top).toBeGreaterThan(bottom)
        // and the bottom of the shell is nearly black
        expect(bottom).toBeLessThan(70)
    })

    it('should paint the water of the drum', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({ position: 'absolute' })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        // the water of the drum is a light cyan
        const water = [
            ...context.getImageData(drum.x() + 200, drum.y() + 110, 1, 1).data,
        ]
        expect(water[2]).toBeGreaterThan(water[0])
        expect(water[0]).toBeGreaterThan(60)
    })

    it('should follow the level of the drum', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({ position: 'absolute' })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        // the surface of the water stands higher when the level is higher
        drum.level(90)
        await flush(2)
        const high = [
            ...context.getImageData(drum.x() + 200, drum.y() + 40, 1, 1).data,
        ]
        expect(high[2]).toBeGreaterThan(high[0])
    })

    it('should keep the level of the drum inside its limits', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({ position: 'absolute' })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        // a level above the top of the drum holds no water above the window,
        // the steam of the drum stands there and it is dark
        drum.level(500)
        await flush(2)
        const above = [
            ...context.getImageData(drum.x() + 240, drum.y() + 10, 1, 1).data,
        ]
        expect(above[0] + above[1] + above[2]).toBeLessThan(200)
        // and a level below the bottom of the drum holds no water at all
        drum.level(-100)
        await flush(2)
        const below = [
            ...context.getImageData(drum.x() + 240, drum.y() + 190, 1, 1).data,
        ]
        expect(below[0] + below[1] + below[2]).toBeLessThan(200)
    })

    it('should fill the entire window and clear it at zero level', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({
            position: 'absolute',
            level: 100,
        })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const greenAt = (x: number, y: number) =>
            context.getImageData(drum.x() + x, drum.y() + y, 1, 1).data[1]

        expect(greenAt(57, 50)).toBeGreaterThan(105)
        expect(greenAt(430, 50)).toBeGreaterThan(105)
        expect(greenAt(240, 176)).toBeGreaterThan(105)

        drum.level(0)
        await flush(2)
        expect(greenAt(57, 50)).toBeLessThan(65)
        expect(greenAt(430, 50)).toBeLessThan(65)
        expect(greenAt(240, 176)).toBeLessThan(40)
    })

    it('should move the wave on the surface of the water', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({
            position: 'absolute',
            waveDuration: 400,
        })
        canvas.add(drum)
        await flush(4)
        // the phase of the vessel moves the wave along the surface
        const first = drum.phase()
        await flush(30)
        expect(drum.phase()).not.toBe(first)
    })

    it('should clip the water to the steps of the window', async () => {
        const canvas = new Canvas('myCanvas', 520, 300)
        const drum = new BoilerDrumBlock({
            position: 'absolute',
            level: 50,
        })
        canvas.add(drum)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        // the water of the drum stands against the wall of the window near
        // the top of it
        const side = [
            ...context.getImageData(drum.x() + 100, drum.y() + 140, 1, 1).data,
        ]
        expect(side[1]).toBeGreaterThan(105)
        // and the steps of the window cut into it near the bottom of it, so
        // the shell of the vessel stands there and it is dark
        const below = [
            ...context.getImageData(drum.x() + 100, drum.y() + 170, 1, 1).data,
        ]
        expect(below[0] + below[1] + below[2]).toBeLessThan(
            side[0] + side[1] + side[2]
        )
    })
})
