import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { LeverReliefValveBlock } from '../../blocks/lever-relief-valve/lever-relief-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { type PipePoint } from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('LeverReliefValveBlock', () => {
    afterEach(removeCanvasElements)

    it('keeps a shallow rim around the discharge outlet', async () => {
        const canvas = new Canvas('myCanvas', 280, 300)
        const valve = new LeverReliefValveBlock({ x: 30, y: 20 })
        canvas.add(valve)
        await flush(4)

        const { x, y } = valve.pipePort('right')
        const ctx = canvas.canvas.getContext('2d')!
        expect(ctx.getImageData(x - 4, y - 30, 1, 1).data[3]).toBe(255)
        expect(ctx.getImageData(x - 4, y - 39, 1, 1).data[3]).toBe(0)
    })

    it.each([
        { side: 'bottom', otherSide: 'right', intensity: 0.6 },
        { side: 'right', otherSide: 'bottom', intensity: -0.5 },
    ] as const)(
        'shades only the $side flange while dragging within range',
        async ({ side, otherSide, intensity }) => {
            const canvas = new Canvas('myCanvas', 650, 460)
            const valve = new LeverReliefValveBlock({
                x: 230,
                y: 60,
                flangeHighlightIntensity: { bottom: 0.6, right: -0.5 },
            })
            const pipe = new StraightPipeBlock({
                draggable: true,
                selectable: true,
                x: 30,
                y: 48,
                width: 100,
                height: 34,
            })
            canvas.add(valve, pipe)
            await flush(4)

            const element = canvas.canvas
            const ctx = element.getContext('2d')!
            const flangePixel = (portSide: typeof side | typeof otherSide) => {
                const { x, y } = valve.pipePort(portSide)
                return ctx.getImageData(
                    // Sample the inlet rim beside the path of the dragged pipe.
                    portSide === 'right' ? x - 5 : x + 25,
                    portSide === 'bottom' ? y - 5 : y,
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
            const flange = valve.pipeFlange(side)
            const alongFlange = (distance: number) => ({
                x: flange.x + distance * Math.cos(flange.angle),
                y: flange.y + distance * Math.sin(flange.angle),
            })

            const end = side === 'right' ? 'left' : 'right'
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
            expect(pipe.connectionAt(end)).toEqual({ block: valve, side })
            expectPoint(pipe.pipePort(end), { x: flange.x, y: flange.y })
            expect(flangePixel(side)).toBe(idle)
        }
    )

    it('restores both flange joins and aligns the pipes after rotating and flipping the valve', async () => {
        const valve = new LeverReliefValveBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-lever-relief-valve',
            x: 410,
            y: 1275,
            width: 102,
            height: 200,
        })
        const pipes = connectTestPipes(valve, 'lever-relief-valve', 64, 78)
        expect(pipes.map((pipe) => pipe.connectionAt('left')?.side)).toEqual([
            'bottom',
            'right',
        ])
        expect(pipes[0].joinEndpoint('left', valve, 'top')).toBe(false)

        const source = new Canvas('myCanvas', 680, 620)
        valve.set({ x: 235, y: 185 })
        source.add(valve, ...pipes)
        await flush(4)

        const target = new Canvas('restoredCanvas', 680, 620)
        target.registerBlocks(LeverReliefValveBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: valve.nodeId })
        if (!(restored instanceof LeverReliefValveBlock))
            throw new Error('[2flex] Failed to restore the relief valve.')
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
                        '[2flex] Failed to restore a relief valve pipe.'
                    )
                return block
            })
        )
    })
})

function expectAlignedJoins(
    valve: LeverReliefValveBlock,
    pipes: StraightPipeBlock[]
): void {
    for (const [index, side] of valve.pipeSides().entries()) {
        const pipe = pipes[index]
        expect(pipe.connectionAt('left')).toEqual({ block: valve, side })
        expectPoint(pipe.pipePort('left'), valve.pipePort(side))
        expect(
            Math.cos(
                pipe.pipeFlange('left').angle - valve.pipeFlange(side).angle
            )
        ).toBeCloseTo(-1)
    }
}
