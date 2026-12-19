import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { TopCylinderOutputBlock } from '../../blocks/top-cylinder-output/top-cylinder-output'
import { flush, removeCanvasElements } from './helpers'
import { setPipePortPreview } from '../../blocks/utilities/PipeEndpoints'

describe('TopCylinderOutputBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('paints four independent flange faces and the animated cutaway', async () => {
        const canvas = new Canvas('myCanvas', 580, 300)
        const output = new TopCylinderOutputBlock({
            position: 'absolute',
            cycleDuration: 400,
        })
        canvas.add(output)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        expect(output.pipeSides()).toEqual([
            'left',
            'top',
            'bottom-left',
            'bottom-right',
        ])
        expect(output.width() / output.height()).toBeGreaterThan(3.2)
        expect(output.pipeFlange('left').angle).toBeCloseTo(Math.PI)
        expect(output.pipeFlange('top').angle).toBeCloseTo(-Math.PI / 2)
        expect(output.pipeFlange('bottom-left').angle).toBeCloseTo(Math.PI / 2)
        expect(output.pipeFlange('bottom-right').angle).toBeCloseTo(Math.PI / 2)
        expect(output.pipePort('bottom-left').x).toBeLessThan(
            output.pipePort('bottom-right').x
        )
        expect(output.pipePort('bottom-left').y).toBeCloseTo(
            output.pipePort('bottom-right').y
        )

        const facePixel = (
            side: ReturnType<typeof output.pipeSides>[number]
        ) => {
            const flange = output.pipeFlange(side)
            return context.getImageData(
                Math.round(flange.x - Math.cos(flange.angle) * 2),
                Math.round(flange.y - Math.sin(flange.angle) * 2),
                1,
                1
            ).data
        }
        for (const side of output.pipeSides()) {
            const before = [...facePixel(side)]
            expect(before[3]).toBe(255)
            setPipePortPreview(output, side, 'target')
            await flush(3)
            expect(facePixel(side)[0]).toBeGreaterThan(before[0])
            setPipePortPreview(output, side)
            await flush(3)
            expect([...facePixel(side)]).toEqual(before)
        }
        expect(context.getImageData(20, 20, 1, 1).data[3]).toBe(0)
        expect(context.getImageData(535, 100, 1, 1).data[3]).toBe(0)

        const plume = () => context.getImageData(145, 88, 45, 18).data
        const first = plume()
        let bluePixels = 0
        for (let index = 0; index < first.length; index += 4) {
            if (first[index + 2] > first[index] + 50) bluePixels++
        }
        expect(bluePixels).toBeGreaterThan(100)
        await flush(6)
        expect(plume()).not.toEqual(first)

        output.firing(false)
        await flush(4)
        expect([...context.getImageData(170, 102, 1, 1).data]).toEqual([
            36, 31, 36, 255,
        ])
    })

    it('restores the registered output block and its options', async () => {
        const canvas = new Canvas('myCanvas', 580, 300)
        const output = new TopCylinderOutputBlock({
            position: 'absolute',
            firing: false,
            cycleDuration: 1400,
        })
        canvas.add(output)
        await flush(4)

        const restoredCanvas = new Canvas('restoredCanvas', 520, 300)
        restoredCanvas.registerBlocks(TopCylinderOutputBlock)
        restoredCanvas.load(canvas.export())
        await flush(4)

        const [restored] = restoredCanvas.find({ nodeId: output.nodeId })
        expect(restored).toBeInstanceOf(TopCylinderOutputBlock)
        if (!(restored instanceof TopCylinderOutputBlock)) return
        expect(restored.firing()).toBe(false)
        expect(restored.cycleDuration()).toBe(1400)
    })
})
