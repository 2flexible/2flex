import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { PressureRegulatorBlock } from '../../blocks/pressure-regulator/pressure-regulator'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { GearedValveBlock } from '../../blocks/geared-valve/geared-valve'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { FourWayCrossBlock } from '../../blocks/four-way-cross/four-way-cross'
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
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('YBranchBlock', () => {
    afterEach(removeCanvasElements)

    it('renders all three beveled flanges with finish-specific lighting', async () => {
        const canvas = new Canvas('myCanvas', 260, 240)
        const branch = new YBranchBlock({ x: 20, y: 20, position: 'absolute' })
        canvas.add(branch)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const flangeFaces = () =>
            branch.pipeSides().map((side) => {
                const { x, y, angle } = branch.pipeFlange(side)
                return context.getImageData(
                    x - Math.cos(angle) * 4,
                    y - Math.sin(angle) * 4,
                    1,
                    1
                ).data
            })
        const current = flangeFaces()
        expect(current.every((face) => face[3] === 255)).toBe(true)

        branch.set({ finish: 'solid-metal' })
        await flush(4)
        expect(flangeFaces()).not.toEqual(current)

        branch.set({ finish: 'water-flow' })
        await flush(4)
        expect(flangeFaces()).toEqual(current)
    })

    it('aligns both diagonal branches and the stem, with the offset, elbow, and regulator joins in the same saved scene', async () => {
        const canvas = new Canvas('myCanvas', 1280, 1280)
        const branch = new YBranchBlock({
            name: 'connections-y-branch',
            x: 104,
            y: 710,
            width: 164,
            height: 149,
            finish: 'water-flow',
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
        })
        const branchPipes = connectTestPipes(branch, 'branch', 90, 44)
        const offset = new SBendOffsetBlock({
            name: 'connections-s-bend-offset',
            x: 410,
            y: 707,
            width: 160,
            height: 133,
            finish: 'water-flow',
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
        })
        const offsetPipes = connectTestPipes(offset, 'offset', 82, 43)
        const elbow = new NinetyDegreeElbowBlock({
            name: 'connections-90-degree-elbow',
            x: 725,
            y: 700,
            width: 145,
            height: 145,
            finish: 'water-flow',
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
        })
        const elbowPipes = connectTestPipes(elbow, 'elbow', 86, 44)
        const regulator = new PressureRegulatorBlock({
            name: 'connections-pressure-regulator',
            x: 1020,
            y: 712,
            width: 162,
            height: 133,
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
        })
        const regulatorPipes = connectTestPipes(regulator, 'regulator', 65, 33)
        canvas.add(
            branch,
            ...branchPipes,
            offset,
            ...offsetPipes,
            elbow,
            ...elbowPipes,
            regulator,
            ...regulatorPipes
        )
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
            GearedValveBlock,
            RedHandwheelValveBlock,
            PressureRegulatorBlock,
            NinetyDegreeElbowBlock,
            FourWayCrossBlock,
            SBendOffsetBlock,
            StraightPipeBlock,
            YBranchBlock
        )
        target.load(canvas.export())
        await flush(4)

        for (const [fitting, pipes] of [
            [branch, branchPipes],
            [offset, offsetPipes],
            [elbow, elbowPipes],
            [regulator, regulatorPipes],
        ] as const) {
            const [restored] = target.find({ name: fitting.name() })
            if (
                !(
                    restored instanceof YBranchBlock ||
                    restored instanceof SBendOffsetBlock ||
                    restored instanceof NinetyDegreeElbowBlock ||
                    restored instanceof PressureRegulatorBlock
                )
            )
                throw new Error('[2flex] Failed to restore the fitting.')
            restored.set({ x: restored.x() + 18, y: restored.y() - 15 })
            await flush(4)
            for (const original of pipes) {
                const [pipe] = target.find({ name: original.name() })
                if (!(pipe instanceof StraightPipeBlock))
                    throw new Error(
                        '[2flex] Failed to restore the fitting pipe.'
                    )
                const connection = pipe.connectionAt('left')
                expect(connection?.block).toBe(restored)
                if (!connection)
                    throw new Error('[2flex] Failed to restore the pipe join.')
                const flange = connection.block.pipeFlange(connection.side)
                expectPoint(pipe.pipePort('left'), {
                    x: flange.x,
                    y: flange.y,
                })
                expect(
                    Math.cos(pipe.pipeFlange('left').angle - flange.angle)
                ).toBeCloseTo(-1)
            }
        }
    })
})
