import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { AirDamperBlock } from '../../blocks/air-damper-with-position-feedback/air-damper-with-position-feedback'
import { allowMouse, flush, removeCanvasElements } from './helpers'

describe('AirDamperBlock', () => {
    afterEach(removeCanvasElements)

    it('updates the blade, dial, and readout from the same position', async () => {
        const canvas = new Canvas('myCanvas', 460, 310)
        const damper = new AirDamperBlock({
            x: 30,
            y: 25,
            width: 400,
            height: 255,
            running: false,
        })
        canvas.add(damper)
        await flush(4)

        const ctx = canvas.canvas.getContext('2d')!
        const readout = () => [...ctx.getImageData(186, 43, 19, 12).data]
        const dial = () => [...ctx.getImageData(133, 42, 23, 43).data]
        const blade = () => [...ctx.getImageData(214, 88, 57, 124).data]
        damper.setPosition(0)
        await flush(4)
        const closed = [readout(), dial(), blade()]
        damper.setPosition(2)
        await flush(4)
        expect(damper.currentPosition()).toBe(1)
        expect(readout()).not.toEqual(closed[0])
        expect(dial()).not.toEqual(closed[1])
        expect(blade()).not.toEqual(closed[2])
        damper.setPosition(-1)
        expect(damper.currentPosition()).toBe(0)
    })

    it('keeps cycling when clicked and still supports programmatic position changes', async () => {
        const canvas = new Canvas('myCanvas', 410, 300)
        const damper = new AirDamperBlock({
            x: 30,
            y: 25,
            cycling: true,
            running: false,
        })
        canvas.add(damper)
        await flush(4)

        expect(damper.currentPosition()).toBe(1)
        damper.phase(0.06)
        expect(damper.currentPosition()).toBe(0)
        damper.phase(0.09)
        expect(damper.currentPosition()).toBeGreaterThan(0.5)
        damper.phase(0)

        const element = canvas.canvas
        const rect = element.getBoundingClientRect()
        allowMouse(canvas)
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
            element.dispatchEvent(
                new MouseEvent(type, {
                    bubbles: true,
                    clientX: rect.left + (165 * rect.width) / canvas.width,
                    clientY: rect.top + (115 * rect.height) / canvas.height,
                })
            )
        }
        await flush(4)
        expect(damper.cycling()).toBe(true)
        expect(damper.currentPosition()).toBe(1)

        damper.togglePosition()
        expect(damper.cycling()).toBe(false)
        expect(damper.currentPosition()).toBe(0)
        damper.togglePosition()
        expect(damper.currentPosition()).toBe(1)
    })
})
