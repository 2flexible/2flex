import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { allowMouse, expectPoint, flush, removeCanvasElements } from './helpers'

describe('StraightPipeBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('renders both flanges and switches between the three reference finishes', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const pipe = new StraightPipeBlock({
            position: 'absolute',
            flowDuration: 650,
        })
        canvas.add(pipe)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        const pixel = (x: number, y: number) => [
            ...context.getImageData(x, y, 1, 1).data,
        ]
        expect(pipe.finish()).toBe('current')
        const flangeFaces = () => [pixel(6, 12), pixel(474, 12)]
        const faces = flangeFaces()
        expect(faces.every((face) => face[3] === 255)).toBe(true)
        expect(pixel(14, 2)[3]).toBe(0)
        expect(pixel(466, 2)[3]).toBe(0)
        const steel = pixel(240, 28)

        pipe.set({ finish: 'solid-metal' })
        await flush(4)
        expect(pixel(240, 28)[0]).toBeGreaterThan(steel[0] + 20)
        const [leftHighlight, rightHighlight] = [
            pixel(6, 28)[0],
            pixel(474, 28)[0],
        ]
        expect(leftHighlight).toBeGreaterThan(pixel(6, 60)[0] + 65)
        expect(Math.abs(leftHighlight - rightHighlight)).toBeLessThan(5)
        expect(Math.abs(leftHighlight - pixel(240, 28)[0])).toBeLessThan(25)
        expect(pipe.phase()).toBe(0)

        pipe.set({ finish: 'water-flow' })
        await flush(4)
        expect(flangeFaces()).toEqual(faces)
        const [red, , blue] = pixel(240, 62)
        expect(blue).toBeGreaterThan(red + 50)
        const phase = pipe.phase()
        const flow = context.getImageData(180, 36, 100, 36).data
        await flush(6)
        expect(pipe.phase()).not.toBe(phase)
        expect(context.getImageData(180, 36, 100, 36).data).not.toEqual(flow)

        pipe.set({ finish: 'current' })
        await flush(4)
        const stopped = pipe.phase()
        await flush(4)
        expect(pipe.phase()).toBe(stopped)
        expect(pixel(240, 28)).toEqual(steel)
    })

    it('moves and joins a rotated pipe as a rigid native shape, with native sizing', async () => {
        const canvas = new Canvas('rigidPipe', 680, 420)
        const pipe = new StraightPipeBlock({
            x: 40,
            y: 170,
            width: 150,
            height: 44,
            rotate: Math.PI / 6,
            draggable: true,
            selectable: true,
            resizable: true,
            rotatable: true,
            position: 'absolute',
            showPorts: true,
        })
        const target = new StraightPipeBlock({
            x: 420,
            y: 115,
            width: 160,
            height: 44,
            position: 'absolute',
        })
        canvas.add(pipe, target)
        await flush(4)
        allowMouse(canvas)
        const mouse = (type: string, point: { x: number; y: number }) => {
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
        const start = { x: pipe.realCenterX, y: pipe.realCenterY }
        const right = pipe.pipePort('right')
        const joint = target.pipePort('left')
        const end = {
            x: start.x + joint.x - right.x - 8,
            y: start.y + joint.y - right.y,
        }
        mouse('mousedown', start)
        mouse('mousemove', end)
        await flush(4)
        expect(pipe.width()).toBe(150)
        expect(pipe.height()).toBe(44)
        expect(Math.abs(pipe.pipePort('right').x - (joint.x - 8))).toBeLessThan(
            1
        )
        expect(Math.abs(pipe.pipePort('right').y - joint.y)).toBeLessThan(1)
        mouse('mouseup', end)
        await flush(4)
        expect(pipe.connectionAt('right')?.block).toBe(target)
        expectPoint(pipe.pipePort('right'), joint)
        expect(pipe.width()).toBe(150)
        expect(pipe.height()).toBe(44)
        expect(pipe.boundingBox.topLeft.x).toBeCloseTo(pipe.x())
        expect(pipe.boundingBox.bottomRight.x).toBeCloseTo(pipe.x() + 150)
        expect(pipe.boundingBox.topLeft.y).toBeCloseTo(pipe.y())
        expect(pipe.boundingBox.bottomRight.y).toBeCloseTo(pipe.y() + 44)

        pipe.unstickEndpoint('right')
        pipe.set({ x: 60, y: 220, width: 210, height: 55 })
        await flush(4)
        expect(pipe.width()).toBe(210)
        expect(pipe.height()).toBe(55)
        expect(pipe.pipePort('right').x - pipe.pipePort('left').x).toBeCloseTo(
            210
        )
        expect(
            pipe.boundingBox.bottomRight.y - pipe.boundingBox.topLeft.y
        ).toBeCloseTo(55)
        const edge = pipe.pipePort('right')
        mouse('mousemove', edge)
        mouse('mousedown', edge)
        mouse('mousemove', { x: edge.x + 35, y: edge.y })
        mouse('mouseup', { x: edge.x + 35, y: edge.y })
        await flush(4)
        expect(pipe.width()).toBeCloseTo(245, 0)
        expect(pipe.height()).toBe(55)
        expect(pipe.pipePort('right').x - pipe.pipePort('left').x).toBeCloseTo(
            pipe.width()
        )
        canvas.destroy()
    })

    it('migrates an old saved endpoint axis to native geometry once', async () => {
        const source = new Canvas('legacyPipe', 500, 300)
        source.add(
            new StraightPipeBlock({ x: 10, y: 20, width: 80, height: 20 })
        )
        await flush(4)
        const snapshot = JSON.parse(source.export())
        const left = { x: 40, y: 100 }
        const right = { x: 160, y: 160 }
        Object.assign(snapshot.blocks[0].options, {
            freeLeft: left,
            freeRight: right,
            editableEndpoints: true,
        })
        const target = new Canvas('migratedPipe', 500, 300)
        target.registerBlocks(StraightPipeBlock)
        target.load(JSON.stringify(snapshot))
        await flush(4)
        const [pipe] = target.find({})
        expect(pipe).toBeInstanceOf(StraightPipeBlock)
        if (!(pipe instanceof StraightPipeBlock)) return
        expectPoint(pipe.pipePort('left'), left)
        expectPoint(pipe.pipePort('right'), right)
        expect(pipe.width()).toBeCloseTo(Math.hypot(120, 60))
        expect(pipe.height()).toBe(20)
        expect(target.export()).not.toContain('freeLeft')
        expect(target.export()).not.toContain('editableEndpoints')
        source.destroy()
        target.destroy()
    })

    it('restores the registered pipe with its finish and flow duration', async () => {
        const canvas = new Canvas('myCanvas', 520, 130)
        const pipe = new StraightPipeBlock({
            position: 'absolute',
            finish: 'water-flow',
            flowDuration: 1700,
        })
        canvas.add(pipe)
        await flush(4)

        const target = new Canvas('restoredCanvas', 520, 130)
        target.registerBlocks(StraightPipeBlock)
        target.load(canvas.export())
        await flush(4)

        const [restored] = target.find({ nodeId: pipe.nodeId })
        expect(restored).toBeInstanceOf(StraightPipeBlock)
        if (!(restored instanceof StraightPipeBlock)) return
        expect(restored.finish()).toBe('water-flow')
        expect(restored.flowDuration()).toBe(1700)
    })
})
