import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { SBendOffsetBlock } from '../../blocks/s-bend-offset/s-bend-offset'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('SBendOffsetBlock', () => {
    afterEach(removeCanvasElements)

    it('draws the staggered flanges and supports all three pipe finishes', async () => {
        const canvas = new Canvas('myCanvas', 280, 240)
        const offset = new SBendOffsetBlock({
            x: 25,
            y: 25,
            position: 'absolute',
        })
        canvas.add(offset)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const color = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        const left = offset.pipePort('left')
        const right = offset.pipePort('right')
        expect(left.y).toBeGreaterThan(right.y)
        const flangeFaces = () => [
            color(left.x + 4, left.y),
            color(right.x - 4, right.y),
        ]
        const faces = flangeFaces()
        expect(faces.every((face) => face[3] === 255)).toBe(true)
        const current = color(left.x + 31, left.y - 20)
        offset.set({ finish: 'solid-metal' })
        await flush(4)
        expect(color(left.x + 31, left.y - 20)).not.toEqual(current)
        for (const [index, face] of flangeFaces().entries()) {
            expect(face[3]).toBe(255)
            expect(face[0]).toBeGreaterThan(faces[index][0])
        }

        offset.set({ finish: 'water-flow' })
        await flush(4)
        expect(flangeFaces()).toEqual(faces)
        const [red, , blue] = color(120, 152)
        expect(blue).toBeGreaterThan(red + 45)
        const phase = offset.phase()
        await flush(6)
        expect(offset.phase()).not.toBe(phase)
    })

    it('keeps both joins after a fresh load and when the fitting rotates', async () => {
        const canvas = new Canvas('myCanvas', 720, 390)
        const offset = new SBendOffsetBlock({
            x: 240,
            y: 80,
            position: 'absolute',
        })
        const left = new StraightPipeBlock({
            x: 40,
            y: 200,
            width: 200,
            height: 55,
        })
        const right = new StraightPipeBlock({
            x: 460,
            y: 110,
            width: 200,
            height: 55,
        })
        expect(left.joinEndpoint('right', offset, 'left')).toBe(true)
        expect(right.joinEndpoint('left', offset, 'right')).toBe(true)
        canvas.add(offset, left, right)
        await flush(4)

        const target = new Canvas('restoredCanvas', 720, 390)
        target.registerBlocks(SBendOffsetBlock, StraightPipeBlock)
        target.load(canvas.export())
        await flush(4)

        const [fitting] = target.find({ nodeId: offset.nodeId })
        const [leftPipe] = target.find({ nodeId: left.nodeId })
        const [rightPipe] = target.find({ nodeId: right.nodeId })
        if (
            !(fitting instanceof SBendOffsetBlock) ||
            !(leftPipe instanceof StraightPipeBlock) ||
            !(rightPipe instanceof StraightPipeBlock)
        )
            throw new Error(
                '[2flex] Failed to restore the fitting and its pipes.'
            )
        fitting.set({ x: 245, y: 92, rotate: Math.PI / 6 })
        await flush(4)
        expectPoint(leftPipe.pipePort('right'), fitting.pipePort('left'))
        expectPoint(rightPipe.pipePort('left'), fitting.pipePort('right'))
        for (const [pipe, end, port] of [
            [leftPipe, 'right', 'left'],
            [rightPipe, 'left', 'right'],
        ] as const) {
            expect(pipe.connectionAt(end)?.block).toBe(fitting)
            expect(pipe.connectionAt(end)?.side).toBe(port)
            expect(
                Math.cos(
                    pipe.pipeFlange(end).angle - fitting.pipeFlange(port).angle
                )
            ).toBeCloseTo(-1)
        }
    })
})
