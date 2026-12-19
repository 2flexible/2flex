import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { FourWayCrossBlock } from '../../blocks/four-way-cross/four-way-cross'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { GearedValveBlock } from '../../blocks/geared-valve/geared-valve'
import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { PressureRegulatorBlock } from '../../blocks/pressure-regulator/pressure-regulator'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { SBendOffsetBlock } from '../../blocks/s-bend-offset/s-bend-offset'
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
import { YBranchBlock } from '../../blocks/y-branch/y-branch'
import { setPipePortPreview } from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('GearedValveBlock', () => {
    afterEach(removeCanvasElements)

    it('draws the handwheel and gearbox and highlights each flange independently', async () => {
        const canvas = new Canvas('myCanvas', 320, 220)
        const valve = new GearedValveBlock({ x: 30, y: 24, showPorts: true })
        canvas.add(valve)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const alphaAt = (x: number, y: number) =>
            context.getImageData(x, y, 1, 1).data[3]
        const left = valve.pipePort('left')
        const right = valve.pipePort('right')
        expect(alphaAt(151, 30)).toBeGreaterThan(230)
        expect(alphaAt(152, 81)).toBeGreaterThan(230)
        const leftFace = () =>
            context.getImageData(left.x + 5, left.y, 1, 1).data
        const rightFace = () =>
            context.getImageData(right.x - 5, right.y, 1, 1).data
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

    it('restores both joins on each valve in the connection example', async () => {
        const source = new Canvas('myCanvas', 1280, 1280)
        const gearedValve = new GearedValveBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-geared-valve',
            x: 720,
            y: 1099,
            width: 160,
            height: 97,
        })
        const gearedValvePipes = connectTestPipes(
            gearedValve,
            'geared-valve',
            60,
            36
        )
        const redValve = new RedHandwheelValveBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-red-handwheel-valve',
            x: 105,
            y: 1072,
            width: 146,
            height: 124,
        })
        const redValvePipes = connectTestPipes(redValve, 'red-valve', 62, 37)
        source.add(gearedValve, ...gearedValvePipes, redValve, ...redValvePipes)
        await flush(4)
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
            FourWayCrossBlock,
            GearedValveBlock,
            NinetyDegreeElbowBlock,
            PressureRegulatorBlock,
            RedHandwheelValveBlock,
            SBendOffsetBlock,
            StraightPipeBlock,
            YBranchBlock
        )
        target.load(source.export())
        await flush(4)

        for (const [valve, pipes] of [
            [gearedValve, gearedValvePipes],
            [redValve, redValvePipes],
        ] as const) {
            const [restored] = target.find({ name: valve.name() })
            if (
                !(
                    restored instanceof GearedValveBlock ||
                    restored instanceof RedHandwheelValveBlock
                )
            )
                throw new Error('[2flex] Failed to restore a valve.')
            restored.set({ y: restored.y() - 20, rotate: Math.PI / 12 })
            await flush(4)
            for (const [index, side] of ['left', 'right'].entries()) {
                const [pipe] = target.find({ name: pipes[index].name() })
                if (!(pipe instanceof StraightPipeBlock))
                    throw new Error('[2flex] Failed to restore the valve pipe.')
                expect(pipe.connectionAt('left')?.block).toBe(restored)
                expect(pipe.connectionAt('left')?.side).toBe(side)
                expectPoint(
                    pipe.pipePort('left'),
                    restored.pipePort(side as 'left' | 'right')
                )
            }
        }
    })
})
