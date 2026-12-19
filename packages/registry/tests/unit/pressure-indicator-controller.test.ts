import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { PressureIndicatorControllerBlock } from '../../blocks/pressure-indicator-controller/pressure-indicator-controller'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import {
    type PipePoint,
    type PipeSide,
} from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('PressureIndicatorControllerBlock', () => {
    afterEach(removeCanvasElements)

    it('draws matching inlet and outlet flange faces', async () => {
        const canvas = new Canvas('myCanvas', 280, 270)
        const controller = new PressureIndicatorControllerBlock({
            x: 20,
            y: 20,
        })
        canvas.add(controller)
        await flush(4)

        const { x: leftX, y } = controller.pipePort('left')
        const { x: rightX } = controller.pipePort('right')
        const ctx = canvas.canvas.getContext('2d')!
        for (const offset of [-30, 0, 30]) {
            const left = ctx.getImageData(leftX + 4, y + offset, 1, 1).data
            const right = ctx.getImageData(rightX - 4, y + offset, 1, 1).data
            expect(left[3]).toBe(255)
            expect(right[3]).toBe(255)
            expect(Math.abs(left[0] - right[0])).toBeLessThan(4)
        }
    })

    it.each([
        { side: 'left', otherSide: 'right', intensity: 0.6 },
        { side: 'right', otherSide: 'left', intensity: -0.5 },
    ] as const)(
        'shades only the $side flange while dragging within range',
        async ({ side, otherSide, intensity }) => {
            const canvas = new Canvas('myCanvas', 650, 460)
            const controller = new PressureIndicatorControllerBlock({
                x: 230,
                y: 60,
                flangeHighlightIntensity: { left: 0.6, right: -0.5 },
            })
            const end = side === 'left' ? 'right' : 'left'
            const pipe = new StraightPipeBlock({
                draggable: true,
                selectable: true,
                x: side === 'left' ? 32 : 535,
                y: controller.pipePort(side).y - 17,
                width: 90,
                height: 34,
            })
            canvas.add(controller, pipe)
            await flush(4)

            const element = canvas.canvas
            const ctx = element.getContext('2d')!
            const flangePixel = (portSide: PipeSide) => {
                const { x, y } = controller.pipePort(portSide)
                return ctx.getImageData(
                    portSide === 'right' ? x - 4 : x + 5,
                    portSide === 'right' ? y + 25 : y,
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
            const flange = controller.pipeFlange(side)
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
            expect(pipe.connectionAt(end)).toEqual({ block: controller, side })
            expectPoint(pipe.pipePort(end), { x: flange.x, y: flange.y })
            expect(flangePixel(side)).toBe(idle)
        }
    )

    it('restores both flange joins and aligns the pipes after rotating and flipping the controller', async () => {
        const controller = new PressureIndicatorControllerBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-pressure-indicator-controller',
            x: 105,
            y: 1872,
            width: 180,
            height: 169,
        })
        const pipes = connectTestPipes(
            controller,
            'pressure-indicator-controller',
            68,
            57
        )
        expect(pipes.map((pipe) => pipe.connectionAt('left')?.side)).toEqual([
            'left',
            'right',
        ])
        expect(pipes[0].joinEndpoint('left', controller, 'top')).toBe(false)

        const source = new Canvas('myCanvas', 680, 620)
        controller.set({ x: 235, y: 185 })
        source.add(controller, ...pipes)
        await flush(4)

        const target = new Canvas('restoredCanvas', 680, 620)
        target.registerBlocks(
            PressureIndicatorControllerBlock,
            StraightPipeBlock
        )
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: controller.nodeId })
        if (!(restored instanceof PressureIndicatorControllerBlock))
            throw new Error(
                '[2flex] Failed to restore the pressure indicator controller.'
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
                        '[2flex] Failed to restore a pipe attached to the controller.'
                    )
                return block
            })
        )
    })
})

function expectAlignedJoins(
    controller: PressureIndicatorControllerBlock,
    pipes: StraightPipeBlock[]
): void {
    for (const [index, side] of controller.pipeSides().entries()) {
        const pipe = pipes[index]
        expect(pipe.connectionAt('left')).toEqual({ block: controller, side })
        expectPoint(pipe.pipePort('left'), controller.pipePort(side))
        expect(
            Math.cos(
                pipe.pipeFlange('left').angle -
                    controller.pipeFlange(side).angle
            )
        ).toBeCloseTo(-1)
    }
}
