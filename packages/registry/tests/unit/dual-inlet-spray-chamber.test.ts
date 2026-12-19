import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { DualInletSprayChamberBlock } from '../../blocks/dual-inlet-spray-chamber/dual-inlet-spray-chamber'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { type PipePoint } from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('DualInletSprayChamberBlock', () => {
    afterEach(removeCanvasElements)

    it('animates the spray cutaway and can pause it', async () => {
        const canvas = new Canvas('myCanvas', 350, 240)
        const chamber = new DualInletSprayChamberBlock({
            x: 28,
            y: 20,
            running: false,
        })
        canvas.add(chamber)
        await flush(4)

        const ctx = canvas.canvas.getContext('2d')!
        const spray = () => [...ctx.getImageData(213, 66, 74, 61).data]
        const still = spray()
        expect(chamber.phase()).toBe(0)
        chamber.running(true)
        await flush(6)
        expect(chamber.phase()).toBeGreaterThan(0)
        expect(spray()).not.toEqual(still)
        chamber.running(false)
        await flush(4)
        const paused = chamber.phase()
        await flush(4)
        expect(chamber.phase()).toBe(paused)
    })

    it.each([
        { side: 'upper-inlet', otherSide: 'lower-inlet', intensity: 0.6 },
        { side: 'lower-inlet', otherSide: 'upper-inlet', intensity: -0.5 },
    ] as const)(
        'shades only the $side flange while dragging within range',
        async ({ side, otherSide, intensity }) => {
            const canvas = new Canvas('myCanvas', 650, 460)
            const chamber = new DualInletSprayChamberBlock({
                x: 230,
                y: 60,
                running: false,
                flangeHighlightIntensity: {
                    'upper-inlet': 0.6,
                    'lower-inlet': -0.5,
                },
            })
            const pipe = new StraightPipeBlock({
                draggable: true,
                selectable: true,
                x: 32,
                y: chamber.pipePort(side).y - 17,
                width: 90,
                height: 34,
            })
            canvas.add(chamber, pipe)
            await flush(4)

            const element = canvas.canvas
            const ctx = element.getContext('2d')!
            const flangePixel = (
                portSide: ReturnType<
                    DualInletSprayChamberBlock['pipeSides']
                >[number]
            ) => {
                const { x, y } = chamber.pipePort(portSide)
                return ctx.getImageData(x + 2, y, 1, 1).data[0]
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
            const flange = chamber.pipeFlange(side)
            const alongFlange = (distance: number) => ({
                x: flange.x + distance * Math.cos(flange.angle),
                y: flange.y + distance * Math.sin(flange.angle),
            })

            const port = pipe.pipePort('right')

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
            expect(pipe.connectionAt('right')).toEqual({ block: chamber, side })
            expectPoint(pipe.pipePort('right'), { x: flange.x, y: flange.y })
            expect(flangePixel(side)).toBe(idle)
        }
    )

    it('restores both flange joins and aligns the pipes after rotating and flipping the chamber', async () => {
        const chamber = new DualInletSprayChamberBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-dual-inlet-spray-chamber',
            x: 470,
            y: 1880,
            width: 235,
            height: 159,
        })
        const pipes = connectTestPipes(
            chamber,
            'dual-inlet-spray-chamber',
            68,
            33
        )
        expect(pipes.map((pipe) => pipe.connectionAt('left')?.side)).toEqual([
            'upper-inlet',
            'lower-inlet',
        ])
        expect(pipes[0].joinEndpoint('left', chamber, 'top')).toBe(false)

        const source = new Canvas('myCanvas', 680, 620)
        chamber.set({ x: 235, y: 185, running: false })
        source.add(chamber, ...pipes)
        await flush(4)

        const target = new Canvas('restoredCanvas', 680, 620)
        target.registerBlocks(DualInletSprayChamberBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: chamber.nodeId })
        if (!(restored instanceof DualInletSprayChamberBlock))
            throw new Error(
                '[2flex] Failed to restore the dual-inlet spray chamber.'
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
                        '[2flex] Failed to restore a pipe attached to the chamber.'
                    )
                return block
            })
        )
    })
})

function expectAlignedJoins(
    chamber: DualInletSprayChamberBlock,
    pipes: StraightPipeBlock[]
): void {
    for (const [index, side] of chamber.pipeSides().entries()) {
        const pipe = pipes[index]
        expect(pipe.connectionAt('left')).toEqual({ block: chamber, side })
        expectPoint(pipe.pipePort('left'), chamber.pipePort(side))
        expect(
            Math.cos(
                pipe.pipeFlange('left').angle - chamber.pipeFlange(side).angle
            )
        ).toBeCloseTo(-1)
    }
}
