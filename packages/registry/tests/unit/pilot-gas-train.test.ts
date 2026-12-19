import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { PilotGasTrainBlock } from '../../blocks/pilot-gas-train/pilot-gas-train'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { type PipePoint } from '../../blocks/utilities/PipeEndpoints'
import {
    flush,
    removeCanvasElements,
    expectPoint,
    connectTestPipes,
} from './helpers'

describe('PilotGasTrainBlock', () => {
    afterEach(removeCanvasElements)

    it('highlights the left collar only during a compatible drag in range', async () => {
        const canvas = new Canvas('myCanvas', 780, 340)
        const train = new PilotGasTrainBlock({
            x: 230,
            y: 42,
            leftFlangeHighlightIntensity: 0.65,
        })
        const inlet = train.pipePort('left')
        const pipe = new StraightPipeBlock({
            draggable: true,
            selectable: true,
            x: 28,
            y: inlet.y - 13,
            width: 105,
            height: 26,
        })
        canvas.add(train, pipe)
        await flush(4)

        const element = canvas.canvas
        const context = element.getContext('2d')!
        const collarPixel = () =>
            context.getImageData(inlet.x + 2, inlet.y, 1, 1).data[0]
        const rightPixel = () =>
            context.getImageData(train.x() + train.width() - 9, inlet.y, 1, 1)
                .data[0]
        const idle = collarPixel()
        const rightIdle = rightPixel()
        expect(idle).toBeGreaterThan(0)
        expect(rightIdle).toBeGreaterThan(0)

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
        expect(collarPixel()).toBeGreaterThan(idle)
        expect(rightPixel()).toBe(rightIdle)
        pointer('mousemove', bodyAt({ x: inlet.x - 52, y: inlet.y }))
        await flush(4)
        expect(collarPixel()).toBe(idle)
        pointer('mousemove', bodyAt({ x: inlet.x - 8, y: inlet.y }))
        await flush(4)
        expect(collarPixel()).toBeGreaterThan(idle)
        pointer('mouseup', bodyAt(inlet))
        await flush(4)
        expect(pipe.connectionAt('right')).toEqual({
            block: train,
            side: 'left',
        })
        expectPoint(pipe.pipePort('right'), inlet)
        expect(collarPixel()).toBe(idle)
    })

    it('rejects a right-side join and restores the inlet join after reload', async () => {
        const train = new PilotGasTrainBlock({
            showPorts: true,
            draggable: true,
            selectable: true,
            position: 'absolute',
            name: 'connections-pilot-gas-train',
            x: 110,
            y: 2145,
            width: 350,
            height: 164,
        })
        const [pipe] = connectTestPipes(train, 'pilot-gas-train', 72, 27)
        expect(train.pipeSides()).toEqual(['left'])
        expect(pipe.connectionAt('left')).toEqual({
            block: train,
            side: 'left',
        })
        expect(pipe.joinEndpoint('left', train, 'right')).toBe(false)

        const source = new Canvas('myCanvas', 720, 400)
        train.set({ x: 235, y: 75 })
        source.add(train, pipe)
        await flush(4)

        const target = new Canvas('restoredCanvas', 720, 400)
        target.registerBlocks(PilotGasTrainBlock, StraightPipeBlock)
        target.load(source.export())
        await flush(4)
        const [restored] = target.find({ nodeId: train.nodeId })
        const [restoredPipe] = target.find({ nodeId: pipe.nodeId })
        if (
            !(restored instanceof PilotGasTrainBlock) ||
            !(restoredPipe instanceof StraightPipeBlock)
        )
            throw new Error(
                '[2flex] Failed to restore the pilot gas train inlet join.'
            )

        restored.set({ x: 245, rotate: Math.PI / 8, horizontalFlip: true })
        await flush(4)
        expect(restoredPipe.connectionAt('left')).toEqual({
            block: restored,
            side: 'left',
        })
        expectPoint(restoredPipe.pipePort('left'), restored.pipePort('left'))
        const angle =
            restoredPipe.pipeFlange('left').angle -
            restored.pipeFlange('left').angle
        expect(Math.cos(angle)).toBeCloseTo(-1)
    })
})
