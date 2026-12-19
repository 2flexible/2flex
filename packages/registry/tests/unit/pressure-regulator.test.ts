import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { PressureRegulatorBlock } from '../../blocks/pressure-regulator/pressure-regulator'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { setPipePortPreview } from '../../blocks/utilities/PipeEndpoints'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('PressureRegulatorBlock', () => {
    afterEach(removeCanvasElements)

    it('renders the brass handle and previews only the active flange face', async () => {
        const canvas = new Canvas('myCanvas', 310, 260)
        const regulator = new PressureRegulatorBlock({
            x: 30,
            y: 20,
            showPorts: true,
        })
        canvas.add(regulator)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        const [red, , blue, alpha] = pixel(151, 24)
        expect(alpha).toBeGreaterThan(230)
        expect(red).toBeGreaterThan(blue + 20)
        const left = regulator.pipePort('left')
        const right = regulator.pipePort('right')
        const leftFace = () => pixel(left.x + 4, left.y)
        const rightFace = () => pixel(right.x - 4, right.y)
        const leftIdle = leftFace()
        const rightIdle = rightFace()
        expect(leftIdle[3]).toBeGreaterThan(230)
        expect(rightIdle[3]).toBeGreaterThan(230)

        setPipePortPreview(regulator, 'left', 'target')
        await flush(4)
        expect(leftFace()[0]).toBeGreaterThan(leftIdle[0])
        expect(rightFace()).toEqual(rightIdle)

        setPipePortPreview(regulator, 'left')
        await flush(4)
        expect(leftFace()).toEqual(leftIdle)
    })

    it('restores both pipe joins and realigns them as the regulator rotates', async () => {
        const canvas = new Canvas('myCanvas', 740, 480)
        const regulator = new PressureRegulatorBlock({
            x: 240,
            y: 100,
            name: 'regulator',
        })
        const left = new StraightPipeBlock({
            x: 75,
            y: 238,
            height: 32,
            name: 'left-pipe',
        })
        const right = new StraightPipeBlock({
            x: 490,
            y: 238,
            height: 32,
            name: 'right-pipe',
        })
        expect(left.joinEndpoint('right', regulator, 'left')).toBe(true)
        expect(right.joinEndpoint('left', regulator, 'right')).toBe(true)
        canvas.add(regulator, left, right)
        await flush(4)

        const target = new Canvas('restoredCanvas', 740, 480)
        target.registerBlocks(PressureRegulatorBlock, StraightPipeBlock)
        target.load(canvas.export())
        await flush(4)
        const [restored] = target.find({ name: 'regulator' })
        if (!(restored instanceof PressureRegulatorBlock))
            throw new Error('[2flex] Failed to restore the pressure regulator.')
        restored.set({ x: 255, y: 118, rotate: Math.PI / 6 })
        await flush(4)
        for (const [name, pipeSide, regulatorSide] of [
            ['left-pipe', 'right', 'left'],
            ['right-pipe', 'left', 'right'],
        ] as const) {
            const [pipe] = target.find({ name })
            if (!(pipe instanceof StraightPipeBlock))
                throw new Error('[2flex] Failed to restore the regulator pipe.')
            expect(pipe.connectionAt(pipeSide)?.block).toBe(restored)
            expect(pipe.connectionAt(pipeSide)?.side).toBe(regulatorSide)
            expectPoint(
                pipe.pipePort(pipeSide),
                restored.pipePort(regulatorSide)
            )
            expect(
                Math.cos(
                    pipe.pipeFlange(pipeSide).angle -
                        restored.pipeFlange(regulatorSide).angle
                )
            ).toBeCloseTo(-1)
        }
    })
})
