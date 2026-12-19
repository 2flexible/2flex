import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { CappedExhaustPipeBlock } from '../../blocks/capped-exhaust-pipe/capped-exhaust-pipe'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { type PipePoint } from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('CappedExhaustPipeBlock', () => {
    afterEach(removeCanvasElements)

    it('animates the exhaust and can pause the wisps', async () => {
        const canvas = new Canvas('myCanvas', 380, 350)
        const exhaust = new CappedExhaustPipeBlock({
            x: 80,
            y: 40,
            running: false,
        })
        canvas.add(exhaust)
        await flush(4)

        const ctx = canvas.canvas.getContext('2d')!
        const wisps = () => [...ctx.getImageData(200, 44, 98, 43).data]
        const paused = wisps()
        expect(paused.some((channel) => channel > 0)).toBe(true)
        exhaust.running(true)
        await flush(6)
        expect(wisps()).not.toEqual(paused)
        exhaust.running(false)
        await flush(4)
        const stopped = exhaust.phase()
        await flush(4)
        expect(exhaust.phase()).toBe(stopped)
    })

    it('shades the inlet within joining range and clears the shade on drop', async () => {
        const canvas = new Canvas('myCanvas', 620, 360)
        const exhaust = new CappedExhaustPipeBlock({
            x: 235,
            y: 28,
            running: false,
            leftFlangeHighlightIntensity: 0.65,
        })
        const pipe = new StraightPipeBlock({
            draggable: true,
            selectable: true,
            x: 30,
            y: 239,
            width: 125,
            height: 36,
        })
        canvas.add(exhaust, pipe)
        await flush(4)

        const element = canvas.canvas
        const inlet = exhaust.pipePort('left')
        const ctx = element.getContext('2d')!
        const pixel = (x: number, y: number) =>
            ctx.getImageData(x, y, 1, 1).data[0]
        const flange = () => pixel(inlet.x + 4, inlet.y)
        const shaft = () => pixel(inlet.x + 78, inlet.y)
        const idleFlange = flange()
        const idleShaft = shaft()
        expect(idleFlange).toBeGreaterThan(0)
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
                        ((y * view.z + view.y) * rect.height) / canvas.height,
                })
            )
        }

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
        pointer('mousemove', bodyAt({ x: inlet.x - 8, y: inlet.y }))
        await flush(4)
        expect(flange()).toBeGreaterThan(idleFlange)
        expect(shaft()).toBe(idleShaft)
        pointer('mousemove', bodyAt({ x: inlet.x - 52, y: inlet.y }))
        await flush(4)
        expect(flange()).toBe(idleFlange)
        pointer('mousemove', bodyAt({ x: inlet.x - 8, y: inlet.y }))
        await flush(4)
        expect(flange()).toBeGreaterThan(idleFlange)
        pointer('mouseup', bodyAt(inlet))
        await flush(4)
        expect(pipe.connectionAt('right')?.block).toBe(exhaust)
        expectPoint(pipe.pipePort('right'), inlet)
        expect(flange()).toBe(idleFlange)
    })

    it('starts with a pipe joined to the inlet and restores the join after reload', async () => {
        const exhaust = new CappedExhaustPipeBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-capped-exhaust-pipe',
            x: 105,
            y: 1280,
            width: 162,
            height: 176,
        })
        const [feed] = connectTestPipes(exhaust, 'capped-exhaust-pipe', 74, 42)
        expect(exhaust.pipeSides()).toEqual(['left'])
        expect(feed.connectionAt('left')?.block).toBe(exhaust)
        expectPoint(feed.pipePort('left'), exhaust.pipePort('left'))
        expect(feed.joinEndpoint('left', exhaust, 'right')).toBe(false)

        const source = new Canvas('myCanvas', 620, 360)
        exhaust.set({ x: 235, y: 28, running: false })
        source.add(exhaust, feed)
        await flush(4)
        const target = new Canvas('restoredCanvas', 620, 360)
        target.registerBlocks(CappedExhaustPipeBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: exhaust.nodeId })
        const [restoredPipe] = target.find({ nodeId: feed.nodeId })
        expect(restored).toBeInstanceOf(CappedExhaustPipeBlock)
        expect(restoredPipe).toBeInstanceOf(StraightPipeBlock)
        if (
            !(restored instanceof CappedExhaustPipeBlock) ||
            !(restoredPipe instanceof StraightPipeBlock)
        )
            throw new Error('[2flex] Failed to restore the exhaust inlet join.')
        restored.set({ x: 210, rotate: Math.PI / 6, horizontalFlip: true })
        await flush(4)
        expect(restoredPipe.connectionAt('left')?.block).toBe(restored)
        expectPoint(restoredPipe.pipePort('left'), restored.pipePort('left'))
        expect(
            Math.cos(
                restoredPipe.pipeFlange('left').angle -
                    restored.pipeFlange('left').angle
            )
        ).toBeCloseTo(-1)
    })
})
