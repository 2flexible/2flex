import { afterEach, describe, expect, it } from 'vite-plus/test'
import { page, userEvent } from 'vite-plus/test/browser'
import { Canvas } from '@2flexible/2flex'
import { createBoilerScada } from '../../templates/boiler-scada/BoilerScada'
import { allowMouse, flush, removeCanvasElements } from './helpers'

describe('the boiler screen', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('should build the screen with its blocks', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        await flush(4)
        expect(scene.drum.level()).toBe(51.2)
        expect(scene.deaerator.level()).toBe(68.2)
        expect(scene.faceplate.mode()).toBe('auto')
        expect(scene.burnerPanel.firingRate()).toBe(76.4)
        expect(scene.valves.get('control')?.open()).toBe(true)
        expect(scene.valves.get('isolation')?.open()).toBe(false)
        expect(scene.instruments.get('LT-101')?.value()).toBe('51.2')
    })

    it('should paint the screen on the canvas', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        // the water of the drum of the boiler
        const water = [...context.getImageData(800, 220, 1, 1).data]
        expect(water[2]).toBeGreaterThan(water[0])
    })

    it('should open and close a valve when it is clicked', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        allowMouse(canvas)
        await flush(4)
        const valve = scene.valves.get('control')
        expect(valve?.open()).toBe(true)
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 360, y: 260 } })
        await flush()
        expect(valve?.open()).toBe(false)
    })

    it('should switch the mode of the controller when AUTO is pressed', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        allowMouse(canvas)
        await flush(4)
        const target = page.elementLocator(canvas.canvas)
        await userEvent.click(target, { position: { x: 975, y: 264 } })
        await flush()
        expect(scene.faceplate.mode()).toBe('auto')
        await userEvent.click(target, { position: { x: 1030, y: 264 } })
        await flush()
        expect(scene.faceplate.mode()).toBe('manual')
    })

    it('should drive the valve of the feedwater with the faceplate', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        await flush(4)
        const valve = scene.valves.get('control')
        scene.setControlValveOpen(false)
        await flush()
        expect(valve?.open()).toBe(false)
        expect(scene.faceplate.open()).toBe(false)
    })

    it('should write the level of the drum in every place it is shown', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        await flush(4)
        scene.setDrumLevel(64.5)
        await flush()
        expect(scene.drum.level()).toBe(64.5)
        expect(scene.instruments.get('LT-101')?.value()).toBe('64.5')
        expect(scene.faceplate.processValue()).toBe(64.5)
    })

    it('should write the load of the burner in the panel of it', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        await flush(4)
        scene.setFiringRate(30)
        await flush()
        expect(scene.burnerPanel.firingRate()).toBe(30)
        expect(scene.burner.firing()).toBe(true)
    })

    it('should let the panels of the screen be dragged', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        allowMouse(canvas)
        await flush(4)
        const before = scene.faceplate.x()
        const element = canvas.canvas
        const mouse = (type: string, x: number, y: number) =>
            element.dispatchEvent(
                new MouseEvent(type, {
                    clientX: x,
                    clientY: y,
                    bubbles: true,
                    cancelable: true,
                })
            )
        mouse('mousedown', 960, 230)
        mouse('mousemove', 930, 245)
        mouse('mousemove', 900, 260)
        mouse('mouseup', 900, 260)
        await flush()
        expect(scene.faceplate.x()).toBeLessThan(before)
    })

    it('should animate the flame of the burner', async () => {
        const canvas = new Canvas('myCanvas', 1280, 520)
        const scene = createBoilerScada()
        canvas.add(scene.root)
        await flush(4)
        const flames: { getOptionCurrent: (key: string) => unknown }[] = []
        scene.burner.listAllChilds((block) => {
            if (block.constructor.name === 'FlameBlock') flames.push(block)
        })
        const flame = flames[0]
        const first = flame?.getOptionCurrent('flicker')
        await flush(6)
        expect(flame?.getOptionCurrent('flicker')).not.toBe(first)
    })
})
