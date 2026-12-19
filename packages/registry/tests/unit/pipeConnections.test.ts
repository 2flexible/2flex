import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas, RectangleBlock } from '@2flexible/2flex'
import { CentrifugalBlowerBlock } from '../../blocks/centrifugal-blower/centrifugal-blower'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { flush, removeCanvasElements, expectPoint } from './helpers'

describe('boiler pipe connections', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('follows both blower flanges and keeps the pipes aligned as the blower moves', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const { root, blower, leftPipe, rightPipe } =
            createPipeConnectionFixture()
        canvas.add(root)
        await flush(4)

        expectPoint(leftPipe.pipePort('right'), blower.pipePort('left'))
        expectPoint(rightPipe.pipePort('left'), blower.pipePort('right'))
        blower.set({ x: 720, y: 255 })
        await flush(4)

        const moved = blower.pipePort('left')
        expectPoint(leftPipe.pipePort('right'), moved)
        expectPoint(rightPipe.pipePort('left'), blower.pipePort('right'))
        expect(leftPipe.pipePort('left').y).toBeCloseTo(moved.y)
        expect(rightPipe.pipePort('right').y).toBeCloseTo(moved.y)
        const context = canvas.canvas.getContext('2d')!
        const water = context.getImageData(
            (leftPipe.pipePort('left').x + moved.x) / 2,
            moved.y + 8,
            1,
            1
        ).data
        expect(water[2]).toBeGreaterThan(water[0] + 35)
    })

    it('allows two facing flanges, rejects occupied or misaligned ports, and releases the right joint if alignment is lost', async () => {
        const canvas = new Canvas('myCanvas', 900, 440)
        const pipe = new StraightPipeBlock({
            x: 200,
            y: 170,
            width: 340,
            height: 60,
        })
        const first = new StraightPipeBlock({
            x: 20,
            y: 170,
            width: 180,
            height: 60,
        })
        const last = new StraightPipeBlock({
            x: 600,
            y: 220,
            width: 160,
            height: 60,
        })
        const spare = new StraightPipeBlock({
            x: 200,
            y: 280,
            width: 200,
            height: 60,
        })
        canvas.add(first, pipe, last, spare)
        await flush(4)
        expect(pipe.joinEndpoint('left', first, 'right')).toBe(true)
        expect(spare.joinEndpoint('left', first, 'right')).toBe(false)
        expect(first.joinEndpoint('left', pipe, 'right')).toBe(false)
        expect(pipe.joinEndpoint('right', last, 'left')).toBe(false)
        last.set({ x: 540, y: 170 })
        await flush(4)
        expect(pipe.joinEndpoint('right', last, 'left')).toBe(true)
        await flush(4)
        expectPoint(pipe.pipePort('right'), last.pipePort('left'))

        last.set({ y: 210 })
        await flush(4)
        expect(pipe.connectionAt('right')).toBeUndefined()
        expectPoint(pipe.pipePort('left'), first.pipePort('right'))
        expect(pipe.pipePort('right').y).toBeCloseTo(first.pipePort('right').y)
    })

    it('restores both blower joins and a pipe-to-pipe join on a fresh canvas', async () => {
        const source = new Canvas('myCanvas', 1280, 520)
        const { root, leftPipe, sparePipe } = createPipeConnectionFixture()
        source.add(root)
        await flush(4)
        expect(sparePipe.joinEndpoint('right', leftPipe, 'left')).toBe(true)
        await flush(4)

        const target = new Canvas('restoredCanvas', 1280, 520)
        target.registerBlocks(StraightPipeBlock, CentrifugalBlowerBlock)
        const saved = source.export()
        expect(saved).toContain('"pipeConnections"')
        expect(saved).not.toContain('"endpointConnections"')
        target.load(saved)
        await flush(4)

        const [blower] = target.find({ name: 'pipe-connections-blower' })
        const [left] = target.find({ name: 'pipe-connections-left' })
        const [right] = target.find({ name: 'pipe-connections-right' })
        const [spare] = target.find({ name: 'pipe-connections-spare' })
        if (
            !(blower instanceof CentrifugalBlowerBlock) ||
            !(left instanceof StraightPipeBlock) ||
            !(right instanceof StraightPipeBlock) ||
            !(spare instanceof StraightPipeBlock)
        )
            throw new Error('The registered blocks were not restored')
        expect(left.connectionAt('right')).toEqual({
            block: blower,
            side: 'left',
        })
        expect(right.connectionAt('left')).toEqual({
            block: blower,
            side: 'right',
        })
        expect(spare.connectionAt('right')).toEqual({
            block: left,
            side: 'left',
        })
        expect(spare.width()).toBe(215)
        expect(spare.pipePort('left').x).toBeCloseTo(
            sparePipe.pipePort('left').x
        )
        blower.set({ x: 620, y: 170 })
        await flush(4)
        expectPoint(spare.pipePort('right'), left.pipePort('left'))
        expect(spare.pipePort('left').y).toBeCloseTo(blower.pipePort('left').y)
        expectPoint(right.pipePort('left'), blower.pipePort('right'))
    })
})

function createPipeConnectionFixture() {
    const WIDTH = 1280
    const HEIGHT = 520
    const root = new RectangleBlock({
        name: 'boiler-pipe-connections',
        width: WIDTH,
        height: HEIGHT,
        backgroundColor: '#20272e',
        position: 'absolute',
    })
    const blower = new CentrifugalBlowerBlock({
        name: 'pipe-connections-blower',
        draggable: true,
        selectable: true,
        x: 530,
        y: 110,
        width: 220,
        height: 235,
        showPorts: true,
        position: 'absolute',
    })
    const pipeOptions = {
        width: 350,
        height: 62,
        showPorts: true,
        position: 'absolute',
        finish: 'water-flow',
    } as const
    const pipeY = blower.pipePort('left').y - pipeOptions.height / 2
    const leftPipe = new StraightPipeBlock({
        ...pipeOptions,
        name: 'pipe-connections-left',
        x: 306,
        y: pipeY,
        draggable: true,
        selectable: true,
    })
    const rightPipe = new StraightPipeBlock({
        ...pipeOptions,
        name: 'pipe-connections-right',
        draggable: true,
        selectable: true,
        x: 789,
        y: pipeY,
    })
    const sparePipe = new StraightPipeBlock({
        ...pipeOptions,
        name: 'pipe-connections-spare',
        x: 32,
        y: 390,
        width: 215,
        draggable: true,
        selectable: true,
    })
    leftPipe.joinEndpoint('right', blower, 'left')
    rightPipe.joinEndpoint('left', blower, 'right')

    for (const block of [leftPipe, rightPipe, sparePipe, blower])
        root.addChild(block)
    return { root, blower, leftPipe, rightPipe, sparePipe }
}
