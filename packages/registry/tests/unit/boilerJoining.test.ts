import { describe, expect, it } from 'vite-plus/test'
import { Canvas, type BaseBlock } from '@2flexible/2flex'
import {
    StraightPipeBlock,
    type StraightPipeBlockOptions,
} from '../../blocks/straight-pipe/straight-pipe'
import {
    BoilerDrumBlock,
    type BoilerDrumBlockOptions,
} from '../../blocks/boiler-drum/boiler-drum'
import {
    PipeJoinBlock,
    pipePortPreview,
    type PipePoint,
} from '../../blocks/utilities/PipeEndpoints'
import { VerticalDrumBlock } from '../../blocks/vertical-drum/vertical-drum'
import { TopCylinderOutputBlock } from '../../blocks/top-cylinder-output/top-cylinder-output'
import { HeatingSprayCutawayBlock } from '../../blocks/heating-and-spray-cutaway/heating-and-spray-cutaway'
import { DualInletSprayChamberBlock } from '../../blocks/dual-inlet-spray-chamber/dual-inlet-spray-chamber'
import { WaterSoftenerTreatmentPlantBlock } from '../../blocks/water-softener-treatment-plant/water-softener-treatment-plant'
import { TaperedStackBlock } from '../../blocks/tapered-stack/tapered-stack'
import { FourWayCrossBlock } from '../../blocks/four-way-cross/four-way-cross'
import { YBranchBlock } from '../../blocks/y-branch/y-branch'
import { SBendOffsetBlock } from '../../blocks/s-bend-offset/s-bend-offset'
import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import { PressureRegulatorBlock } from '../../blocks/pressure-regulator/pressure-regulator'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { GearedValveBlock } from '../../blocks/geared-valve/geared-valve'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { LeverReliefValveBlock } from '../../blocks/lever-relief-valve/lever-relief-valve'
import { DualLeverValveAssemblyBlock } from '../../blocks/dual-lever-valve-assembly/dual-lever-valve-assembly'
import { FuelSelectorValveBlock } from '../../blocks/fuel-selector-valve/fuel-selector-valve'
import { PilotGasTrainBlock } from '../../blocks/pilot-gas-train/pilot-gas-train'
import { CentrifugalBlowerBlock } from '../../blocks/centrifugal-blower/centrifugal-blower'
import { SideOutletBlowerBlock } from '../../blocks/side-outlet-blower/side-outlet-blower'
import { AirDamperBlock } from '../../blocks/air-damper-with-position-feedback/air-damper-with-position-feedback'
import { CappedExhaustPipeBlock } from '../../blocks/capped-exhaust-pipe/capped-exhaust-pipe'
import { IgnitionTransformerBlock } from '../../blocks/ignition-transformer/ignition-transformer'
import { InlineGaugeBlock } from '../../blocks/inline-gauge/inline-gauge'
import { FeedwaterFlowMeterBlock } from '../../blocks/feedwater-flow-meter/feedwater-flow-meter'
import { MakeupWaterFlowMeterBlock } from '../../blocks/make-up-water-flow-meter/make-up-water-flow-meter'
import { PressureIndicatorControllerBlock } from '../../blocks/pressure-indicator-controller/pressure-indicator-controller'
import { allowMouse, expectPoint, flush } from './helpers'

const boilerBlocks: {
    id: string
    title: string
    block: typeof BaseBlock
    options?: Partial<BoilerDrumBlockOptions & StraightPipeBlockOptions>
}[] = [
    {
        id: 'boiler-drum',
        title: 'Boiler Drum',
        block: BoilerDrumBlock,
        options: {
            topLeftPort: true,
            topRightPort: true,
            upperLeftPort: true,
            upperRightPort: true,
            lowerLeftPort: true,
            lowerRightPort: true,
        },
    },
    {
        id: 'vertical-drum',
        title: 'Vertical Drum',
        block: VerticalDrumBlock,
        options: {
            upperLeftPort: true,
            upperRightPort: true,
            lowerLeftPort: true,
            lowerRightPort: true,
        },
    },
    {
        id: 'top-cylinder-output',
        title: 'Top Cylinder Output',
        block: TopCylinderOutputBlock,
    },
    {
        id: 'heating-and-spray-cutaway',
        title: 'Heating and Spray Cutaway',
        block: HeatingSprayCutawayBlock,
    },
    {
        id: 'dual-inlet-spray-chamber',
        title: 'Dual-Inlet Spray Chamber',
        block: DualInletSprayChamberBlock,
    },
    {
        id: 'water-softener-treatment-plant',
        title: 'Water Softener Treatment Plant',
        block: WaterSoftenerTreatmentPlantBlock,
    },
    { id: 'tapered-stack', title: 'Tapered Stack', block: TaperedStackBlock },
    {
        id: 'straight-pipe',
        title: 'Straight Pipe',
        block: StraightPipeBlock,
        options: { finish: 'current', showPorts: true },
    },
    {
        id: 'four-way-cross',
        title: 'Four-Way Cross',
        block: FourWayCrossBlock,
        options: { finish: 'current', showPorts: true },
    },
    {
        id: 'y-branch',
        title: 'Y-Branch',
        block: YBranchBlock,
        options: { finish: 'current', showPorts: true },
    },
    {
        id: 's-bend-offset',
        title: 'S-Bend Offset',
        block: SBendOffsetBlock,
        options: { finish: 'current', showPorts: true },
    },
    {
        id: '90-degree-elbow',
        title: '90-Degree Elbow',
        block: NinetyDegreeElbowBlock,
        options: { finish: 'current', showPorts: true },
    },
    {
        id: 'tee-junction',
        title: 'Tee Junction',
        block: TeeJunctionBlock,
        options: { finish: 'current', showPorts: true },
    },
    {
        id: 'pressure-regulator',
        title: 'Pressure Regulator',
        block: PressureRegulatorBlock,
    },
    {
        id: 'red-handwheel-valve',
        title: 'Red Handwheel Valve',
        block: RedHandwheelValveBlock,
    },
    { id: 'geared-valve', title: 'Geared Valve', block: GearedValveBlock },
    {
        id: 'green-handwheel-valve',
        title: 'Green Handwheel Valve',
        block: GreenHandwheelValveBlock,
    },
    {
        id: 'lever-relief-valve',
        title: 'Lever Relief Valve',
        block: LeverReliefValveBlock,
    },
    {
        id: 'dual-lever-valve-assembly',
        title: 'Dual-Lever Valve Assembly',
        block: DualLeverValveAssemblyBlock,
    },
    {
        id: 'fuel-selector-valve',
        title: 'Fuel Selector Valve',
        block: FuelSelectorValveBlock,
    },
    {
        id: 'pilot-gas-train',
        title: 'Pilot Gas Train',
        block: PilotGasTrainBlock,
    },
    {
        id: 'centrifugal-blower',
        title: 'Centrifugal Blower',
        block: CentrifugalBlowerBlock,
    },
    {
        id: 'side-outlet-blower',
        title: 'Side-Outlet Blower',
        block: SideOutletBlowerBlock,
    },
    {
        id: 'air-damper-with-position-feedback',
        title: 'Air Damper with Position Feedback',
        block: AirDamperBlock,
    },
    {
        id: 'capped-exhaust-pipe',
        title: 'Capped Exhaust Pipe',
        block: CappedExhaustPipeBlock,
    },
    {
        id: 'ignition-transformer',
        title: 'Ignition Transformer',
        block: IgnitionTransformerBlock,
    },
    { id: 'inline-gauge', title: 'Inline Gauge', block: InlineGaugeBlock },
    {
        id: 'feedwater-flow-meter',
        title: 'Feedwater Flow Meter',
        block: FeedwaterFlowMeterBlock,
    },
    {
        id: 'make-up-water-flow-meter',
        title: 'Make-up Water Flow Meter',
        block: MakeupWaterFlowMeterBlock,
    },
    {
        id: 'pressure-indicator-controller',
        title: 'Pressure Indicator Controller',
        block: PressureIndicatorControllerBlock,
    },
]
const equipment = boilerBlocks.filter(
    (shape) => shape.block.prototype instanceof PipeJoinBlock
)

const mouse = (canvas: Canvas, type: string, point: PipePoint) => {
    const rect = canvas.canvas.getBoundingClientRect()
    canvas.canvas.dispatchEvent(
        new MouseEvent(type, {
            bubbles: true,
            button: 0,
            buttons: type === 'mouseup' ? 0 : 1,
            clientX: rect.left + (point.x * rect.width) / canvas.width,
            clientY: rect.top + (point.y * rect.height) / canvas.height,
        })
    )
}

describe('whole-block boiler flange joining', () => {
    it('includes every boiler block with an external flange', () => {
        const excluded = boilerBlocks
            .filter((shape) => !equipment.includes(shape))
            .map((shape) => shape.id)
        expect(excluded.sort()).toEqual([
            'ignition-transformer',
            'water-softener-treatment-plant',
        ])
    })

    it.each(equipment)(
        'drags $title onto a stationary pipe at each available flange',
        async ({ block, options }) => {
            const makeMoving = () => {
                const blockOptions = {
                    position: 'absolute',
                    ...options,
                    x: 50,
                    y: 150,
                    width: 180,
                    height: 150,
                    draggable: true,
                    selectable: true,
                } as const
                return new block(blockOptions) as PipeJoinBlock
            }
            const sides = makeMoving().pipeSides()
            expect(sides.length).toBeGreaterThan(0)
            for (const side of sides) {
                const canvas = new Canvas('movingEquipment', 900, 490)
                const restoredCanvas = new Canvas('restoredEquipment', 900, 490)
                try {
                    const moving = makeMoving()
                    moving.name('moving')
                    const pipe = new StraightPipeBlock({
                        name: 'stationary',
                        position: 'absolute',
                        x: 520,
                        y: 245,
                        width: 240,
                        height: 36,
                    })
                    canvas.add(moving, pipe)
                    await flush(3)
                    allowMouse(canvas)
                    const start = {
                        x: moving.realCenterX,
                        y: moving.realCenterY,
                    }
                    const source = moving.pipePort(side)
                    const target = pipe.pipePort('left')
                    const near = {
                        x: start.x + target.x - source.x - 2,
                        y: start.y + target.y - source.y,
                    }
                    mouse(canvas, 'mousedown', start)
                    mouse(canvas, 'mousemove', near)
                    await flush(2)
                    expect(pipePortPreview(moving, side)).toBe('moving')
                    expect(pipePortPreview(pipe, 'left')).toBe('target')
                    expect(moving.width()).toBe(180)
                    expect(moving.height()).toBe(150)

                    mouse(canvas, 'mousemove', {
                        x: start.x + 12,
                        y: start.y + 12,
                    })
                    await flush(2)
                    expect(pipePortPreview(moving, side)).toBeUndefined()
                    expect(pipePortPreview(pipe, 'left')).toBeUndefined()
                    mouse(canvas, 'mousemove', near)
                    await flush(2)
                    mouse(canvas, 'mouseup', near)
                    await flush(3)
                    expect(moving.connectionAt(side)).toEqual({
                        block: pipe,
                        side: 'left',
                    })
                    expectPoint(moving.pipePort(side), pipe.pipePort('left'))
                    expect(
                        Math.cos(
                            moving.pipeFlange(side).angle -
                                pipe.pipeFlange('left').angle
                        )
                    ).toBeCloseTo(-1)
                    expect(moving.width()).toBe(180)
                    expect(moving.height()).toBe(150)
                    expect(pipePortPreview(moving, side)).toBeUndefined()
                    expect(pipePortPreview(pipe, 'left')).toBeUndefined()

                    restoredCanvas.registerBlocks(
                        block as typeof BaseBlock,
                        StraightPipeBlock
                    )
                    restoredCanvas.load(canvas.export())
                    await flush(3)
                    const [restored] = restoredCanvas.find({ name: 'moving' })
                    const [restoredPipe] = restoredCanvas.find({
                        name: 'stationary',
                    })
                    expect(restored).toBeInstanceOf(PipeJoinBlock)
                    if (
                        !(restored instanceof PipeJoinBlock) ||
                        !(restoredPipe instanceof StraightPipeBlock)
                    )
                        throw new Error('[2flex] Missing restored equipment.')
                    expect(restored.connectionAt(side)?.block).toBe(
                        restoredPipe
                    )
                    expectPoint(
                        restored.pipePort(side),
                        restoredPipe.pipePort('left')
                    )
                    expect(restored.width()).toBe(180)
                    expect(restored.height()).toBe(150)
                } finally {
                    canvas.destroy()
                    restoredCanvas.destroy()
                }
            }
        },
        15000
    )

    it('joins both available sides when a fitting fits the gap and releases them on its next drag', async () => {
        const canvas = new Canvas('rigidFittingGap', 900, 490)
        try {
            const moving = new FourWayCrossBlock({
                position: 'absolute',
                finish: 'current',
                showPorts: true,
                x: 80,
                y: 80,
                width: 160,
                height: 160,
                draggable: true,
                selectable: true,
            }) as PipeJoinBlock
            const left = moving.pipePort('left')
            const right = moving.pipePort('right')
            const shift = { x: 310, y: 100 }
            const first = new StraightPipeBlock({
                x: left.x + shift.x - 100,
                y: left.y + shift.y - 18,
                width: 100,
                height: 36,
            })
            const second = new StraightPipeBlock({
                x: right.x + shift.x,
                y: right.y + shift.y - 18,
                width: 100,
                height: 36,
            })
            canvas.add(moving, first, second)
            await flush(3)
            allowMouse(canvas)
            const start = { x: moving.realCenterX, y: moving.realCenterY }
            const near = { x: start.x + shift.x - 5, y: start.y + shift.y }
            mouse(canvas, 'mousedown', start)
            mouse(canvas, 'mousemove', near)
            await flush(2)
            mouse(canvas, 'mouseup', near)
            await flush(3)
            expect(moving.connectionAt('left')?.block).toBe(first)
            expect(moving.connectionAt('right')?.block).toBe(second)
            expectPoint(moving.pipePort('left'), first.pipePort('right'))
            expectPoint(moving.pipePort('right'), second.pipePort('left'))
            const center = { x: moving.realCenterX, y: moving.realCenterY }
            const away = { x: center.x + 20, y: center.y - 100 }
            mouse(canvas, 'mousedown', center)
            mouse(canvas, 'mousemove', away)
            await flush(2)
            mouse(canvas, 'mouseup', away)
            await flush(3)
            expect(moving.connectionAt('left')).toBeUndefined()
            expect(moving.connectionAt('right')).toBeUndefined()
            expect(moving.width()).toBe(160)
            expect(moving.height()).toBe(160)
        } finally {
            canvas.destroy()
        }
    })

    it('starts snapping when native dragging is enabled after initialization', async () => {
        const canvas = new Canvas('lateDrag', 900, 490)
        try {
            const moving = new InlineGaugeBlock({
                position: 'absolute',
                x: 40,
                y: 120,
                width: 180,
                height: 80,
                selectable: true,
            }) as PipeJoinBlock
            const pipe = new StraightPipeBlock({
                x: 520,
                y: 245,
                width: 240,
                height: 36,
            })
            canvas.add(moving, pipe)
            await flush(3)
            moving.set({ draggable: true })
            await flush(3)
            allowMouse(canvas)
            const start = { x: moving.realCenterX, y: moving.realCenterY }
            const source = moving.pipePort('right')
            const target = pipe.pipePort('left')
            const near = {
                x: start.x + target.x - source.x - 4,
                y: start.y + target.y - source.y,
            }
            mouse(canvas, 'mousedown', start)
            mouse(canvas, 'mousemove', near)
            await flush(2)
            expect(pipePortPreview(moving, 'right')).toBe('moving')
            mouse(canvas, 'mouseup', near)
            await flush(3)
            expect(moving.connectionAt('right')?.block).toBe(pipe)
            expectPoint(moving.pipePort('right'), target)
        } finally {
            canvas.destroy()
        }
    })

    it('only accepts enabled optional drum ports', async () => {
        const canvas = new Canvas('optionalPorts', 600, 420)
        try {
            const drum = new BoilerDrumBlock({
                position: 'absolute',
                upperLeftPort: true,
            })
            const pipe = new StraightPipeBlock({
                position: 'absolute',
                x: 20,
                y: 90,
            })
            canvas.add(drum, pipe)
            await flush(3)
            expect(drum.pipeSides()).toEqual(['upper-left'])
            expect(drum.joinEndpoint('lower-left', pipe, 'right')).toBe(false)
            expect(drum.joinEndpoint('upper-left', pipe, 'right')).toBe(true)
            await flush(3)
            drum.set({ upperLeftPort: false })
            await flush(3)
            expect(drum.connectionAt('upper-left')).toBeUndefined()
            expect(drum.pipeSides()).toEqual([])
        } finally {
            canvas.destroy()
        }
    })
})
