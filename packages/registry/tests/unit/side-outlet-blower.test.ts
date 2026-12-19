import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { SideOutletBlowerBlock } from '../../blocks/side-outlet-blower/side-outlet-blower'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { setPipePortPreview } from '../../blocks/utilities/PipeEndpoints'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('SideOutletBlowerBlock', () => {
    afterEach(removeCanvasElements)

    it('draws its swept impeller and can pause and resume it', async () => {
        const canvas = new Canvas('myCanvas', 330, 310)
        const blower = new SideOutletBlowerBlock({
            x: 20,
            y: 20,
            running: false,
            showPorts: true,
        })
        canvas.add(blower)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const port = blower.pipePort('right')
        const flange = () => context.getImageData(port.x - 4, port.y, 1, 1).data
        const restingFlange = flange()
        expect(restingFlange[3]).toBeGreaterThan(230)
        expect(
            context.getImageData(port.x - 40, port.y - 39, 1, 1).data[3]
        ).toBe(0)
        expect(
            context.getImageData(port.x - 4, port.y - 39, 1, 1).data[3]
        ).toBe(255)
        setPipePortPreview(blower, 'right', 'target')
        await flush(4)
        expect(flange()[0]).toBeGreaterThan(restingFlange[0])
        setPipePortPreview(blower, 'right')
        await flush(4)
        expect(flange()).toEqual(restingFlange)
        const rotor = () => [...context.getImageData(93, 118, 41, 39).data]
        const stationary = rotor()
        expect(blower.phase()).toBe(0)
        blower.set({ running: true })
        await flush(6)
        expect(blower.phase()).not.toBe(0)
        expect(rotor()).not.toEqual(stationary)
        blower.set({ running: false })
        await flush(4)
        const stopped = blower.phase()
        await flush(4)
        expect(blower.phase()).toBe(stopped)
    })

    it('restores a right outlet join and follows the rotated discharge', async () => {
        const source = new Canvas('myCanvas', 740, 480)
        const blower = new SideOutletBlowerBlock({
            x: 160,
            y: 100,
            name: 'outlet-blower',
            running: false,
        })
        const pipe = new StraightPipeBlock({
            x: 430,
            y: 116,
            height: 45,
            name: 'discharge-pipe',
        })
        expect(blower.pipeSides()).toEqual(['right'])
        expect(pipe.joinEndpoint('left', blower, 'left')).toBe(false)
        expect(pipe.joinEndpoint('left', blower, 'right')).toBe(true)
        source.add(blower, pipe)
        await flush(4)

        const target = new Canvas('restoredCanvas', 740, 480)
        target.registerBlocks(SideOutletBlowerBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ name: 'outlet-blower' })
        const [restoredPipe] = target.find({ name: 'discharge-pipe' })
        if (
            !(
                restored instanceof SideOutletBlowerBlock &&
                restoredPipe instanceof StraightPipeBlock
            )
        )
            throw new Error(
                '[2flex] Failed to restore the blower and discharge pipe.'
            )
        restored.set({ x: 190, y: 115, rotate: Math.PI / 6 })
        await flush(4)
        expect(restoredPipe.connectionAt('left')?.block).toBe(restored)
        expect(restoredPipe.connectionAt('left')?.side).toBe('right')
        expectPoint(restoredPipe.pipePort('left'), restored.pipePort('right'))
        expect(
            Math.cos(
                restoredPipe.pipeFlange('left').angle -
                    restored.pipeFlange('right').angle
            )
        ).toBeCloseTo(-1)
    })
})
