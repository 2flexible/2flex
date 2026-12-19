import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { setPipePortPreview } from '../../blocks/utilities/PipeEndpoints'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('RedHandwheelValveBlock', () => {
    afterEach(removeCanvasElements)

    it('renders the red handwheel and previews only the active flange face', async () => {
        const canvas = new Canvas('myCanvas', 320, 270)
        const valve = new RedHandwheelValveBlock({
            x: 35,
            y: 21,
            showPorts: true,
        })
        canvas.add(valve)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        const [red, green, blue, alpha] = pixel(155, 36)
        expect(red).toBeGreaterThan(Math.max(green, blue) + 35)
        expect(alpha).toBeGreaterThan(230)
        const left = valve.pipePort('left')
        const right = valve.pipePort('right')
        const leftFace = () => pixel(left.x + 5, left.y)
        const rightFace = () => pixel(right.x - 5, right.y)
        const leftIdle = leftFace()
        const rightIdle = rightFace()
        expect(leftIdle[3]).toBeGreaterThan(230)
        expect(rightIdle[3]).toBeGreaterThan(230)

        setPipePortPreview(valve, 'right', 'target')
        await flush(4)
        expect(rightFace()[0]).toBeGreaterThan(rightIdle[0])
        expect(leftFace()).toEqual(leftIdle)

        setPipePortPreview(valve, 'right')
        await flush(4)
        expect(rightFace()).toEqual(rightIdle)
    })

    it('restores both joins and follows the flange faces when rotated', async () => {
        const source = new Canvas('myCanvas', 740, 480)
        const valve = new RedHandwheelValveBlock({
            x: 240,
            y: 100,
            name: 'valve',
        })
        const left = new StraightPipeBlock({
            x: 75,
            y: 238,
            height: 40,
            name: 'left-pipe',
        })
        const right = new StraightPipeBlock({
            x: 490,
            y: 238,
            height: 40,
            name: 'right-pipe',
        })
        expect(left.joinEndpoint('right', valve, 'left')).toBe(true)
        expect(right.joinEndpoint('left', valve, 'right')).toBe(true)
        source.add(valve, left, right)
        await flush(4)

        const target = new Canvas('restoredCanvas', 740, 480)
        target.registerBlocks(RedHandwheelValveBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ name: 'valve' })
        if (!(restored instanceof RedHandwheelValveBlock))
            throw new Error(
                '[2flex] Failed to restore the red handwheel valve.'
            )
        restored.set({ x: 255, y: 118, rotate: Math.PI / 6 })
        await flush(4)
        for (const [name, pipeSide, valveSide] of [
            ['left-pipe', 'right', 'left'],
            ['right-pipe', 'left', 'right'],
        ] as const) {
            const [pipe] = target.find({ name })
            if (!(pipe instanceof StraightPipeBlock))
                throw new Error('[2flex] Failed to restore the valve pipe.')
            expect(pipe.connectionAt(pipeSide)?.block).toBe(restored)
            expect(pipe.connectionAt(pipeSide)?.side).toBe(valveSide)
            expectPoint(pipe.pipePort(pipeSide), restored.pipePort(valveSide))
            expect(
                Math.cos(
                    pipe.pipeFlange(pipeSide).angle -
                        restored.pipeFlange(valveSide).angle
                )
            ).toBeCloseTo(-1)
        }
    })
})
