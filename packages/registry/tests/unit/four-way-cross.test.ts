import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { PressureRegulatorBlock } from '../../blocks/pressure-regulator/pressure-regulator'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { GearedValveBlock } from '../../blocks/geared-valve/geared-valve'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { FourWayCrossBlock } from '../../blocks/four-way-cross/four-way-cross'
import { SBendOffsetBlock } from '../../blocks/s-bend-offset/s-bend-offset'
import { YBranchBlock } from '../../blocks/y-branch/y-branch'
import { PilotGasTrainBlock } from '../../blocks/pilot-gas-train/pilot-gas-train'
import { HeatingSprayCutawayBlock } from '../../blocks/heating-and-spray-cutaway/heating-and-spray-cutaway'
import { DualInletSprayChamberBlock } from '../../blocks/dual-inlet-spray-chamber/dual-inlet-spray-chamber'
import { PressureIndicatorControllerBlock } from '../../blocks/pressure-indicator-controller/pressure-indicator-controller'
import { FuelSelectorValveBlock } from '../../blocks/fuel-selector-valve/fuel-selector-valve'
import { MakeupWaterFlowMeterBlock } from '../../blocks/make-up-water-flow-meter/make-up-water-flow-meter'
import { FeedwaterFlowMeterBlock } from '../../blocks/feedwater-flow-meter/feedwater-flow-meter'
import { DualLeverValveAssemblyBlock } from '../../blocks/dual-lever-valve-assembly/dual-lever-valve-assembly'
import { LeverReliefValveBlock } from '../../blocks/lever-relief-valve/lever-relief-valve'
import { CappedExhaustPipeBlock } from '../../blocks/capped-exhaust-pipe/capped-exhaust-pipe'
import { SideOutletBlowerBlock } from '../../blocks/side-outlet-blower/side-outlet-blower'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('FourWayCrossBlock', () => {
    afterEach(removeCanvasElements)

    it('draws four arms and three finishes with an animated water cutaway', async () => {
        const canvas = new Canvas('myCanvas', 220, 220)
        const cross = new FourWayCrossBlock({
            x: 20,
            y: 20,
            position: 'absolute',
        })
        canvas.add(cross)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        const flangeFaces = () =>
            [
                [24, 110],
                [196, 110],
                [110, 24],
                [110, 196],
            ].map(([x, y]) => pixel(x, y))
        const faces = flangeFaces()
        expect(faces.every((face) => face[3] === 255)).toBe(true)

        const cast = pixel(68, 81)
        cross.set({ finish: 'solid-metal' })
        await flush(4)
        expect(pixel(68, 81)[0]).toBeGreaterThan(cast[0] + 15)
        for (const [index, face] of flangeFaces().entries()) {
            expect(face[3]).toBe(255)
            expect(face[0]).toBeGreaterThan(faces[index][0])
        }
        cross.set({ finish: 'water-flow' })
        await flush(4)
        expect(flangeFaces()).toEqual(faces)
        const [red, , blue] = pixel(110, 150)
        expect(blue).toBeGreaterThan(red + 45)
        const phase = cross.phase()
        await flush(6)
        expect(cross.phase()).not.toBe(phase)
    })

    it('restores all four joins and updates their flange alignment when moved', async () => {
        const source = new Canvas('myCanvas', 1280, 1280)
        const cross = new FourWayCrossBlock({
            name: 'four-way-cross-water-flow',
            x: 558,
            y: 205,
            width: 164,
            height: 164,
            finish: 'water-flow',
            showPorts: true,
            position: 'absolute',
        })
        const pipes = connectTestPipes(cross, 'cross', 120, 52)
        source.add(cross, ...pipes)
        await flush(4)

        const sides = cross.pipeSides()
        for (const [index, side] of sides.entries())
            expect(pipes[index].pipePort('left')).toEqual(cross.pipePort(side))

        const target = new Canvas('restoredCanvas', 1280, 1280)
        target.registerBlocks(
            SideOutletBlowerBlock,
            CappedExhaustPipeBlock,
            LeverReliefValveBlock,
            DualLeverValveAssemblyBlock,
            FeedwaterFlowMeterBlock,
            MakeupWaterFlowMeterBlock,
            FuelSelectorValveBlock,
            PressureIndicatorControllerBlock,
            DualInletSprayChamberBlock,
            HeatingSprayCutawayBlock,
            PilotGasTrainBlock,
            GreenHandwheelValveBlock,
            GearedValveBlock,
            RedHandwheelValveBlock,
            PressureRegulatorBlock,
            NinetyDegreeElbowBlock,
            FourWayCrossBlock,
            StraightPipeBlock,
            YBranchBlock,
            SBendOffsetBlock
        )
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ name: 'four-way-cross-water-flow' })
        expect(restored).toBeInstanceOf(FourWayCrossBlock)
        if (!(restored instanceof FourWayCrossBlock)) return
        restored.set({ x: 575, y: 220 })
        await flush(4)
        for (const side of sides) {
            const [pipe] = target.find({ name: `cross-connection-${side}` })
            expect(pipe).toBeInstanceOf(StraightPipeBlock)
            if (!(pipe instanceof StraightPipeBlock)) continue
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
