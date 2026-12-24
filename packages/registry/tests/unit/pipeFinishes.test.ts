import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { StraightPipeSolidMetalBlock } from '../../blocks/straight-pipe-solid-metal/straight-pipe-solid-metal'
import { StraightPipeWaterFlowBlock } from '../../blocks/straight-pipe-water-flow/straight-pipe-water-flow'
import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { NinetyDegreeElbowSolidMetalBlock } from '../../blocks/90-degree-elbow-solid-metal/90-degree-elbow-solid-metal'
import { NinetyDegreeElbowWaterFlowBlock } from '../../blocks/90-degree-elbow-water-flow/90-degree-elbow-water-flow'
import { YBranchSolidMetalBlock } from '../../blocks/y-branch-solid-metal/y-branch-solid-metal'
import { YBranchWaterFlowBlock } from '../../blocks/y-branch-water-flow/y-branch-water-flow'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import { TeeJunctionSolidMetalBlock } from '../../blocks/tee-junction-solid-metal/tee-junction-solid-metal'
import { TeeJunctionWaterFlowBlock } from '../../blocks/tee-junction-water-flow/tee-junction-water-flow'
import { FourWayCrossSolidMetalBlock } from '../../blocks/four-way-cross-solid-metal/four-way-cross-solid-metal'
import { FourWayCrossWaterFlowBlock } from '../../blocks/four-way-cross-water-flow/four-way-cross-water-flow'
import { SBendOffsetSolidMetalBlock } from '../../blocks/s-bend-offset-solid-metal/s-bend-offset-solid-metal'
import { SBendOffsetWaterFlowBlock } from '../../blocks/s-bend-offset-water-flow/s-bend-offset-water-flow'
import { flush, removeCanvasElements } from './helpers'

describe('the pipes of the finishes', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('keeps the finish of the pipe it was made from', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const pipe = new StraightPipeSolidMetalBlock({
            position: 'absolute',
        })
        canvas.add(pipe)
        await flush(4)

        expect(pipe).toBeInstanceOf(StraightPipeBlock)
        expect(pipe.finish()).toBe('solid-metal')

        const flowing = new StraightPipeWaterFlowBlock({
            position: 'absolute',
        })
        canvas.add(flowing)
        await flush(4)

        expect(flowing.finish()).toBe('water-flow')
    })

    it('sets the finish of every pipe of the registry', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const pipes = [
            new StraightPipeSolidMetalBlock({ position: 'absolute' }),
            new StraightPipeWaterFlowBlock({ position: 'absolute' }),
            new NinetyDegreeElbowSolidMetalBlock({ position: 'absolute' }),
            new NinetyDegreeElbowWaterFlowBlock({ position: 'absolute' }),
            new YBranchSolidMetalBlock({ position: 'absolute' }),
            new YBranchWaterFlowBlock({ position: 'absolute' }),
            new TeeJunctionSolidMetalBlock({ position: 'absolute' }),
            new TeeJunctionWaterFlowBlock({ position: 'absolute' }),
            new FourWayCrossSolidMetalBlock({ position: 'absolute' }),
            new FourWayCrossWaterFlowBlock({ position: 'absolute' }),
            new SBendOffsetSolidMetalBlock({ position: 'absolute' }),
            new SBendOffsetWaterFlowBlock({ position: 'absolute' }),
        ]
        canvas.add(...pipes)
        await flush(4)

        for (const pipe of pipes) {
            expect(['solid-metal', 'water-flow']).toContain(pipe.finish())
        }
    })

    it('draws the solid metal pipe without the water of the cutaway', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const pipe = new StraightPipeSolidMetalBlock({
            position: 'absolute',
            flowDuration: 650,
        })
        canvas.add(pipe)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]

        // the water of the cutaway is blue, the solid metal is not
        const [red, , blue] = pixel(240, 62)
        expect(blue).toBeLessThan(red + 50)

        // the pipe of the solid metal does not flow, its phase stays
        const phase = pipe.phase()
        await flush(6)
        expect(pipe.phase()).toBe(phase)
    })

    it('draws the pipe of the water flow with the water running through it', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const pipe = new StraightPipeWaterFlowBlock({
            position: 'absolute',
            flowDuration: 650,
        })
        canvas.add(pipe)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]

        // the water of the cutaway is blue
        const [red, , blue] = pixel(240, 62)
        expect(blue).toBeGreaterThan(red + 50)

        // the pipe of the water flow runs, its phase moves
        const phase = pipe.phase()
        const flow = context.getImageData(180, 36, 100, 36).data
        await flush(6)
        expect(pipe.phase()).not.toBe(phase)
        expect(context.getImageData(180, 36, 100, 36).data).not.toEqual(flow)
    })

    it('restores the pipe of a finish with its finish', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const pipe = new StraightPipeWaterFlowBlock({
            position: 'absolute',
            flowDuration: 1700,
        })
        canvas.add(pipe)
        await flush(4)

        const target = new Canvas('restoredCanvas', 520, 130)
        target.registerBlocks(StraightPipeWaterFlowBlock)
        target.load(canvas.export())
        await flush(4)

        const [restored] = target.find({ nodeId: pipe.nodeId })
        expect(restored).toBeInstanceOf(StraightPipeWaterFlowBlock)
        if (!(restored instanceof StraightPipeWaterFlowBlock)) return
        expect(restored.finish()).toBe('water-flow')
        expect(restored.flowDuration()).toBe(1700)
    })

    it('keeps the pipes of the fittings apart from the pipes they are made from', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const fitting = new TeeJunctionSolidMetalBlock({
            position: 'absolute',
        })
        canvas.add(fitting)
        await flush(4)

        expect(fitting).toBeInstanceOf(TeeJunctionBlock)
        expect(fitting.finish()).toBe('solid-metal')

        const elbow = new NinetyDegreeElbowWaterFlowBlock({
            position: 'absolute',
        })
        canvas.add(elbow)
        await flush(4)

        expect(elbow).toBeInstanceOf(NinetyDegreeElbowBlock)
        expect(elbow.finish()).toBe('water-flow')
    })
})
