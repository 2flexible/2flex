import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { HeatingSprayCutawayBlock } from '../../blocks/heating-and-spray-cutaway/heating-and-spray-cutaway'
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

describe('HeatingSprayCutawayBlock', () => {
    afterEach(removeCanvasElements)

    it('animates the flames and spray and can pause both chambers', async () => {
        const canvas = new Canvas('myCanvas', 390, 215)
        const cutaway = new HeatingSprayCutawayBlock({
            x: 24,
            y: 20,
            running: false,
        })
        canvas.add(cutaway)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const flames = () => [...context.getImageData(80, 57, 90, 65).data]
        const spray = () => [...context.getImageData(245, 55, 59, 79).data]
        const stillFlames = flames()
        const stillSpray = spray()
        expect(cutaway.phase()).toBe(0)
        cutaway.running(true)
        await flush(9)
        expect(cutaway.phase()).toBeGreaterThan(0)
        expect(flames()).not.toEqual(stillFlames)
        expect(spray()).not.toEqual(stillSpray)
        cutaway.running(false)
        await flush(4)
        const paused = cutaway.phase()
        await flush(4)
        expect(cutaway.phase()).toBe(paused)
    })

    it.each([
        { side: 'left', otherSide: 'right', intensity: 0.6 },
        { side: 'right', otherSide: 'left', intensity: -0.5 },
    ] as const)(
        'shades only the $side flange while dragging within range',
        async ({ side, otherSide, intensity }) => {
            const canvas = new Canvas('myCanvas', 650, 460)
            const cutaway = new HeatingSprayCutawayBlock({
                x: 230,
                y: 60,
                running: false,
                flangeHighlightIntensity: { left: 0.6, right: -0.5 },
            })
            const end = side === 'left' ? 'right' : 'left'
            const pipe = new StraightPipeBlock({
                draggable: true,
                selectable: true,
                x: side === 'left' ? 32 : 555,
                y: cutaway.pipePort(side).y - 17,
                width: 90,
                height: 34,
            })
            canvas.add(cutaway, pipe)
            await flush(4)

            const element = canvas.canvas
            const ctx = element.getContext('2d')!
            const flangePixel = (portSide: PipeSide) => {
                const { x, y } = cutaway.pipePort(portSide)
                return ctx.getImageData(
                    portSide === 'right' ? x - 3 : x + 4,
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
            const flange = cutaway.pipeFlange(side)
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
            expect(pipe.connectionAt(end)).toEqual({ block: cutaway, side })
            expectPoint(pipe.pipePort(end), { x: flange.x, y: flange.y })
            expect(flangePixel(side)).toBe(idle)
        }
    )

    it('restores both flange joins and aligns the pipes after rotating and flipping the cutaway', async () => {
        const cutaway = new HeatingSprayCutawayBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-heating-and-spray-cutaway',
            x: 870,
            y: 1888,
            width: 261,
            height: 127,
        })
        const pipes = connectTestPipes(
            cutaway,
            'heating-and-spray-cutaway',
            62,
            51
        )
        expect(pipes.map((pipe) => pipe.connectionAt('left')?.side)).toEqual([
            'left',
            'right',
        ])
        expect(pipes[0].joinEndpoint('left', cutaway, 'top')).toBe(false)

        const source = new Canvas('myCanvas', 680, 620)
        cutaway.set({ x: 235, y: 185, running: false })
        source.add(cutaway, ...pipes)
        await flush(4)

        const target = new Canvas('restoredCanvas', 680, 620)
        target.registerBlocks(HeatingSprayCutawayBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: cutaway.nodeId })
        if (!(restored instanceof HeatingSprayCutawayBlock))
            throw new Error(
                '[2flex] Failed to restore the heating and spray cutaway.'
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
                        '[2flex] Failed to restore a pipe attached to the cutaway.'
                    )
                return block
            })
        )
    })
})

function expectAlignedJoins(
    cutaway: HeatingSprayCutawayBlock,
    pipes: StraightPipeBlock[]
): void {
    for (const [index, side] of cutaway.pipeSides().entries()) {
        const pipe = pipes[index]
        expect(pipe.connectionAt('left')).toEqual({ block: cutaway, side })
        expectPoint(pipe.pipePort('left'), cutaway.pipePort(side))
        expect(
            Math.cos(
                pipe.pipeFlange('left').angle - cutaway.pipeFlange(side).angle
            )
        ).toBeCloseTo(-1)
    }
}
