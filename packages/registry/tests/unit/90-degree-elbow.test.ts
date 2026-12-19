import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('NinetyDegreeElbowBlock', () => {
    afterEach(removeCanvasElements)

    it('renders the three finishes and animates only the water cutaway', async () => {
        const canvas = new Canvas('myCanvas', 270, 270)
        const elbow = new NinetyDegreeElbowBlock({
            x: 20,
            y: 20,
            position: 'absolute',
        })
        canvas.add(elbow)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        const current = pixel(53, 179)
        expect(current[3]).toBeGreaterThan(240)
        const flangeFaces = () => [pixel(234, 81), pixel(82, 234)]
        const faces = flangeFaces()
        expect(faces.every((face) => face[3] === 255)).toBe(true)

        elbow.set({ finish: 'solid-metal' })
        await flush(4)
        expect(pixel(53, 179)).not.toEqual(current)
        for (const [index, face] of flangeFaces().entries()) {
            expect(face[3]).toBe(255)
            expect(face[0]).toBeGreaterThan(faces[index][0])
        }
        expect(elbow.phase()).toBe(0)
        elbow.set({ finish: 'water-flow' })
        await flush(4)
        expect(flangeFaces()).toEqual(faces)
        const [red, , blue] = pixel(83, 179)
        expect(blue).toBeGreaterThan(red + 40)
        const phase = elbow.phase()
        await flush(6)
        expect(elbow.phase()).not.toBe(phase)
    })

    it('restores the right and bottom joins and keeps both flange faces aligned', async () => {
        const canvas = new Canvas('myCanvas', 700, 550)
        const elbow = new NinetyDegreeElbowBlock({
            x: 230,
            y: 70,
            position: 'absolute',
        })
        const right = new StraightPipeBlock({ x: 450, y: 80, height: 50 })
        const bottom = new StraightPipeBlock({ x: 290, y: 310, height: 50 })
        expect(right.joinEndpoint('left', elbow, 'right')).toBe(true)
        expect(bottom.joinEndpoint('left', elbow, 'bottom')).toBe(true)
        canvas.add(elbow, right, bottom)
        await flush(4)

        const restored = new Canvas('restoredCanvas', 700, 550)
        restored.registerBlocks(NinetyDegreeElbowBlock, StraightPipeBlock)
        restored.load(canvas.export())
        await flush(4)
        const [fitting] = restored.find({ nodeId: elbow.nodeId })
        if (!(fitting instanceof NinetyDegreeElbowBlock))
            throw new Error('[2flex] Failed to restore the elbow.')
        fitting.set({ rotate: Math.PI / 6 })
        await flush(4)
        for (const [original, side] of [
            [right, 'right'],
            [bottom, 'bottom'],
        ] as const) {
            const [pipe] = restored.find({ nodeId: original.nodeId })
            if (!(pipe instanceof StraightPipeBlock))
                throw new Error('[2flex] Failed to restore the elbow pipe.')
            expect(pipe.connectionAt('left')?.side).toBe(side)
            expectPoint(pipe.pipePort('left'), fitting.pipePort(side))
            expect(
                Math.cos(
                    pipe.pipeFlange('left').angle -
                        fitting.pipeFlange(side).angle
                )
            ).toBeCloseTo(-1)
        }
    })
})
