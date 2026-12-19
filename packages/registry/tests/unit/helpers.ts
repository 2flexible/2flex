import { expect } from 'vite-plus/test'
import { type Canvas } from '@2flexible/2flex'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { type PipeJoinBlock } from '../../blocks/utilities/PipeEndpoints'

// the canvas applies every queued change (block init, option recalculation,
// dom event registration, drawing) inside its render loop which is driven by
// requestAnimationFrame, so tests have to let frames pass before asserting
export const flush = async (frames = 2) => {
    for (let i = 0; i < frames; i++)
        await new Promise<void>((resolve) =>
            requestAnimationFrame(() => resolve())
        )
}

// mouse events are only dispatched to blocks while the pointer is considered
// inside the canvas, which is tracked by a real mouseenter event
export const allowMouse = (target: Canvas) =>
    target.canvas.dispatchEvent(new MouseEvent('mouseenter'))

// every test creates its own canvas element, they have to be dropped again
// so they do not pile up in the document and keep their render loops running
export const removeCanvasElements = () => {
    document.querySelectorAll('canvas').forEach((element) => element.remove())
}

/** Native rotated geometry can differ by floating-point rounding. */
export const expectPoint = (
    actual: { x: number; y: number },
    expected: { x: number; y: number }
) => {
    expect(actual.x).toBeCloseTo(expected.x, 6)
    expect(actual.y).toBeCloseTo(expected.y, 6)
}

/** Creates one connected pipe per available flange for isolated block tests. */
export function connectTestPipes(
    fitting: PipeJoinBlock,
    name: string,
    width: number,
    height: number
): StraightPipeBlock[] {
    return fitting.pipeSides().map((side) => {
        const flange = fitting.pipeFlange(side)
        const pipe = new StraightPipeBlock({
            name: `${name}-connection-${side}`,
            x: flange.x,
            y: flange.y,
            width,
            height,
            finish: 'water-flow',
            position: 'absolute',
            draggable: true,
            selectable: true,
            showPorts: true,
        })
        expect(pipe.joinEndpoint('left', fitting, side)).toBe(true)
        return pipe
    })
}
