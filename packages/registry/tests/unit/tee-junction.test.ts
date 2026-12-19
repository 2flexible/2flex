import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('TeeJunctionBlock', () => {
    afterEach(removeCanvasElements)

    it('distinguishes the two metal finishes and animates the water cutaway', async () => {
        const canvas = new Canvas('myCanvas', 260, 220)
        const tee = new TeeJunctionBlock({ x: 20, y: 20, position: 'absolute' })
        canvas.add(tee)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        const flangeFaces = () =>
            tee.pipeSides().map((side) => {
                const { x, y, angle } = tee.pipeFlange(side)
                return context.getImageData(
                    x - Math.cos(angle) * 4,
                    y - Math.sin(angle) * 4,
                    1,
                    1
                ).data
            })
        const faces = flangeFaces()
        expect(faces.every((face) => face[3] === 255)).toBe(true)
        const cast = pixel(57, 57)
        expect(cast[3]).toBeGreaterThan(230)
        tee.set({ finish: 'solid-metal' })
        await flush(4)
        expect(pixel(57, 57)).not.toEqual(cast)
        for (const [index, face] of flangeFaces().entries()) {
            expect(face[0]).toBeGreaterThan(faces[index][0])
        }
        expect(tee.phase()).toBe(0)

        tee.set({ finish: 'water-flow' })
        await flush(4)
        expect(flangeFaces()).toEqual(faces)
        const [red, , blue] = pixel(127, 140)
        expect(blue).toBeGreaterThan(red + 35)
        const phase = tee.phase()
        await flush(6)
        expect(tee.phase()).not.toBe(phase)
    })

    it('restores the two run joins and the branch join from a saved scene', async () => {
        const source = new Canvas('myCanvas', 680, 490)
        const tee = new TeeJunctionBlock({ name: 'tee', x: 230, y: 100 })
        const sides = tee.pipeSides()
        const runs = sides.map((side) => {
            const pipe = new StraightPipeBlock({
                name: SIDE_PREFIX + side,
                width: 100,
                height: 48,
            })
            expect(pipe.joinEndpoint('left', tee, side)).toBe(true)
            return pipe
        })
        source.add(tee, ...runs)
        await flush(4)
        const target = new Canvas('restoredCanvas', 680, 490)
        target.registerBlocks(TeeJunctionBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ name: 'tee' })
        if (!(restored instanceof TeeJunctionBlock))
            throw new Error('[2flex] Failed to restore the tee.')
        restored.set({ x: 240, y: 112 })
        await flush(4)
        for (const side of sides) {
            const [pipe] = target.find({ name: SIDE_PREFIX + side })
            if (!(pipe instanceof StraightPipeBlock))
                throw new Error('[2flex] Failed to restore the tee pipe.')
            expect(pipe.connectionAt('left')?.block).toBe(restored)
            expect(pipe.connectionAt('left')?.side).toBe(side)
            expectPoint(pipe.pipePort('left'), restored.pipePort(side))
            expect(
                Math.cos(
                    pipe.pipeFlange('left').angle -
                        restored.pipeFlange(side).angle
                )
            ).toBeCloseTo(-1)
        }
    })
})

const SIDE_PREFIX = 'tee-pipe-'
