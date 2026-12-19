import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { FuelSelectorValveBlock } from '../../blocks/fuel-selector-valve/fuel-selector-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { type PipePoint } from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('FuelSelectorValveBlock', () => {
    afterEach(removeCanvasElements)

    it.each([
        { side: 'fuel-a', intensity: 0.6 },
        { side: 'fuel-b', intensity: -0.5 },
        { side: 'outlet', intensity: 0.4 },
    ] as const)(
        'shades only the $side flange while dragging within range',
        async ({ side, intensity }) => {
            const canvas = new Canvas('myCanvas', 650, 460)
            const valve = new FuelSelectorValveBlock({
                x: 230,
                y: 60,
                flangeHighlightIntensity: {
                    'fuel-a': 0.6,
                    'fuel-b': -0.5,
                    outlet: 0.4,
                },
            })
            const end = side === 'outlet' ? 'left' : 'right'
            const pipe = new StraightPipeBlock({
                draggable: true,
                selectable: true,
                x: side === 'outlet' ? 535 : 32,
                y: valve.pipePort(side).y - 17,
                width: 90,
                height: 34,
            })
            canvas.add(valve, pipe)
            await flush(4)

            const element = canvas.canvas
            const ctx = element.getContext('2d')!
            const flangePixel = (
                portSide: ReturnType<
                    FuelSelectorValveBlock['pipeSides']
                >[number]
            ) => {
                const { x, y } = valve.pipePort(portSide)
                return ctx.getImageData(
                    portSide === 'outlet' ? x - 4 : x + 5,
                    y,
                    1,
                    1
                ).data[0]
            }
            const idle = flangePixel(side)
            const otherSides = valve.pipeSides().filter((port) => port !== side)
            const otherIdle = otherSides.map(flangePixel)
            expect(idle).toBeGreaterThan(0)
            expect(otherIdle.every((pixel) => pixel > 0)).toBe(true)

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
            expect(otherSides.map(flangePixel)).toEqual(otherIdle)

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

    it('restores all three flange joins and aligns the pipes after rotating and flipping the valve', async () => {
        const valve = new FuelSelectorValveBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-fuel-selector-valve',
            x: 900,
            y: 1608,
            width: 235,
            height: 162,
        })
        const pipes = connectTestPipes(valve, 'fuel-selector-valve', 66, 47)
        expect(pipes.map((pipe) => pipe.connectionAt('left')?.side)).toEqual([
            'fuel-a',
            'fuel-b',
            'outlet',
        ])
        expect(pipes[0].joinEndpoint('left', valve, 'top')).toBe(false)

        const source = new Canvas('myCanvas', 680, 620)
        valve.set({ x: 235, y: 185 })
        source.add(valve, ...pipes)
        await flush(4)

        const target = new Canvas('restoredCanvas', 680, 620)
        target.registerBlocks(FuelSelectorValveBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: valve.nodeId })
        if (!(restored instanceof FuelSelectorValveBlock))
            throw new Error(
                '[2flex] Failed to restore the fuel selector valve.'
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
                        '[2flex] Failed to restore a pipe attached to the valve.'
                    )
                return block
            })
        )
    })
})

function expectAlignedJoins(
    valve: FuelSelectorValveBlock,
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
