import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { FeedwaterFlowMeterBlock } from '../../blocks/feedwater-flow-meter/feedwater-flow-meter'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { type PipePoint } from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('FeedwaterFlowMeterBlock', () => {
    afterEach(removeCanvasElements)

    it('draws the cyan segmented display', async () => {
        const canvas = new Canvas('myCanvas', 350, 220)
        canvas.add(new FeedwaterFlowMeterBlock({ x: 25, y: 20 }))
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const digits = context.getImageData(157, 56, 32, 13).data
        expect(
            digits.some(
                (value, index) =>
                    index % 4 === 1 &&
                    value > 200 &&
                    digits[index - 1] < 170 &&
                    digits[index + 1] > 210
            )
        ).toBe(true)
    })

    it.each([
        { side: 'left', otherSide: 'right', intensity: 0.6 },
        { side: 'right', otherSide: 'left', intensity: -0.5 },
    ] as const)(
        'shades only the $side flange while dragging within range',
        async ({ side, otherSide, intensity }) => {
            const canvas = new Canvas('myCanvas', 650, 460)
            const meter = new FeedwaterFlowMeterBlock({
                x: 230,
                y: 60,
                flangeHighlightIntensity: { left: 0.6, right: -0.5 },
            })
            const end = side === 'left' ? 'right' : 'left'
            const pipe = new StraightPipeBlock({
                draggable: true,
                selectable: true,
                x: side === 'left' ? 32 : 535,
                y: meter.pipePort(side).y - 17,
                width: 90,
                height: 34,
            })
            canvas.add(meter, pipe)
            await flush(4)

            const element = canvas.canvas
            const ctx = element.getContext('2d')!
            const flangePixel = (portSide: typeof side | typeof otherSide) => {
                const { x, y } = meter.pipePort(portSide)
                return ctx.getImageData(
                    portSide === 'right' ? x - 4 : x + 5,
                    y,
                    1,
                    1
                ).data[0]
            }
            const idle = flangePixel(side)
            const otherIdle = flangePixel(otherSide)
            expect(idle).toBeGreaterThan(0)
            expect(otherIdle).toBeGreaterThan(0)

            const pointer = (type: string, { x, y }: PipePoint) => {
                const rect = element.getBoundingClientRect()
                const view = canvas.currentPosition
                element.dispatchEvent(
                    new MouseEvent(type, {
                        bubbles: true,
                        cancelable: true,
                        buttons: type === 'mouseup' ? 0 : 1,
                        clientX:
                            rect.left +
                            ((x * view.z + view.x) * rect.width) / canvas.width,
                        clientY:
                            rect.top +
                            ((y * view.z + view.y) * rect.height) /
                                canvas.height,
                    })
                )
            }
            const flange = meter.pipeFlange(side)
            const alongFlange = (distance: number) => ({
                x: flange.x + distance * Math.cos(flange.angle),
                y: flange.y + distance * Math.sin(flange.angle),
            })

            const port = pipe.pipePort(end)

            const grab = {
                x: pipe.x() + pipe.width() / 2,
                y: pipe.y() + pipe.height() / 2,
            }

            const bodyAt = (point: PipePoint) => ({
                x: point.x + grab.x - port.x,
                y: point.y + grab.y - port.y,
            })

            element.dispatchEvent(new MouseEvent('mouseenter'))

            pointer('mousedown', grab)
            pointer('mousemove', bodyAt(alongFlange(8)))
            await flush(4)
            expect((flangePixel(side) - idle) * intensity).toBeGreaterThan(0)
            expect(flangePixel(otherSide)).toBe(otherIdle)

            pointer('mousemove', bodyAt(alongFlange(50)))
            await flush(4)
            expect(flangePixel(side)).toBe(idle)
            pointer('mousemove', bodyAt(alongFlange(8)))
            await flush(4)
            expect((flangePixel(side) - idle) * intensity).toBeGreaterThan(0)
            pointer('mouseup', bodyAt(flange))
            await flush(4)
            expect(pipe.connectionAt(end)).toEqual({ block: meter, side })
            expectPoint(pipe.pipePort(end), { x: flange.x, y: flange.y })
            expect(flangePixel(side)).toBe(idle)
        }
    )

    it('restores both flange joins and aligns the pipes after rotating and flipping the meter', async () => {
        const meter = new FeedwaterFlowMeterBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-feedwater-flow-meter',
            x: 105,
            y: 1616,
            width: 248,
            height: 141,
        })
        const pipes = connectTestPipes(meter, 'feedwater-flow-meter', 73, 79)
        expect(pipes.map((pipe) => pipe.connectionAt('left')?.side)).toEqual([
            'left',
            'right',
        ])
        expect(pipes[0].joinEndpoint('left', meter, 'top')).toBe(false)

        const source = new Canvas('myCanvas', 680, 620)
        meter.set({ x: 235, y: 185 })
        source.add(meter, ...pipes)
        await flush(4)

        const target = new Canvas('restoredCanvas', 680, 620)
        target.registerBlocks(FeedwaterFlowMeterBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: meter.nodeId })
        if (!(restored instanceof FeedwaterFlowMeterBlock))
            throw new Error(
                '[2flex] Failed to restore the feedwater flow meter.'
            )
        restored.set({
            x: 258,
            rotate: Math.PI / 6,
            horizontalFlip: true,
            verticalFlip: true,
        })
        await flush(4)

        expectAlignedJoins(
            restored,
            pipes.map((pipe) => {
                const [block] = target.find({ nodeId: pipe.nodeId })
                if (!(block instanceof StraightPipeBlock))
                    throw new Error(
                        '[2flex] Failed to restore a pipe attached to the meter.'
                    )
                return block
            })
        )
    })
})

function expectAlignedJoins(
    meter: FeedwaterFlowMeterBlock,
    pipes: StraightPipeBlock[]
): void {
    for (const [index, side] of meter.pipeSides().entries()) {
        const pipe = pipes[index]
        expect(pipe.connectionAt('left')).toEqual({ block: meter, side })
        expectPoint(pipe.pipePort('left'), meter.pipePort(side))
        expect(
            Math.cos(
                pipe.pipeFlange('left').angle - meter.pipeFlange(side).angle
            )
        ).toBeCloseTo(-1)
    }
}
