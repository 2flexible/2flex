import { type Canvas } from '@2flexible/2flex'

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
