import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { setPipePortPreview } from '../../blocks/utilities/PipeEndpoints'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('GreenHandwheelValveBlock', () => {
    afterEach(removeCanvasElements)

    it('draws the brass stem and highlights only the active flange face', async () => {
        const canvas = new Canvas('myCanvas', 330, 310)
        const valve = new GreenHandwheelValveBlock({
            x: 30,
            y: 20,
            showPorts: true,
        })
        canvas.add(valve)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        const [red, green, blue, alpha] = pixel(154, 35)
        expect(green).toBeGreaterThan(Math.max(red, blue) + 12)
        expect(alpha).toBeGreaterThan(230)
        const [brassRed, , brassBlue] = pixel(153, 91)
        expect(brassRed).toBeGreaterThan(brassBlue + 14)
        const left = valve.pipePort('left')
        const right = valve.pipePort('right')
        const leftFace = () => pixel(left.x + 5, left.y)
        const rightFace = () => pixel(right.x - 5, right.y)
        const leftIdle = leftFace()
        const rightIdle = rightFace()
        expect(leftIdle[3]).toBeGreaterThan(230)
        expect(rightIdle[3]).toBeGreaterThan(230)

        setPipePortPreview(valve, 'left', 'target')
        await flush(4)
        expect(leftFace()[0]).toBeGreaterThan(leftIdle[0])
        expect(rightFace()).toEqual(rightIdle)

        setPipePortPreview(valve, 'left')
        await flush(4)
        expect(leftFace()).toEqual(leftIdle)
    })

    it('restores both flange joins and moves attached pipes with the valve', async () => {
        const source = new Canvas('myCanvas', 740, 490)
        const valve = new GreenHandwheelValveBlock({
            x: 240,
            y: 100,
            name: 'green-valve',
        })
        const left = new StraightPipeBlock({
            x: 70,
            y: 260,
            height: 36,
            name: 'left-pipe',
        })
        const right = new StraightPipeBlock({
            x: 490,
            y: 260,
            height: 36,
            name: 'right-pipe',
        })
        expect(left.joinEndpoint('right', valve, 'left')).toBe(true)
        expect(right.joinEndpoint('left', valve, 'right')).toBe(true)
        source.add(valve, left, right)
        await flush(4)

        const target = new Canvas('restoredCanvas', 740, 490)
        target.registerBlocks(GreenHandwheelValveBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ name: 'green-valve' })
        if (!(restored instanceof GreenHandwheelValveBlock))
            throw new Error(
                '[2flex] Failed to restore the green handwheel valve.'
            )
        restored.set({ x: 265, y: 120, rotate: Math.PI / 6 })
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
        }
    })
})
