import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { InlineGaugeBlock } from '../../blocks/inline-gauge/inline-gauge'
import { flush, removeCanvasElements } from './helpers'

describe('InlineGaugeBlock', () => {
    afterEach(() => {
        removeCanvasElements()
    })

    it('renders both flanges and animates the waveform inside the dial', async () => {
        const canvas = new Canvas('myCanvas', 520, 260)
        const gauge = new InlineGaugeBlock({
            position: 'absolute',
            pulseDuration: 650,
        })
        canvas.add(gauge)
        await flush(4)

        const context = canvas.canvas.getContext('2d')!
        expect(context.getImageData(40, 110, 1, 1).data[3]).toBe(255)
        expect(context.getImageData(440, 110, 1, 1).data[3]).toBe(255)
        expect(context.getImageData(40, 20, 1, 1).data[3]).toBe(0)

        const waveform = () => context.getImageData(190, 88, 98, 48).data
        const initial = waveform()
        expect(
            initial.some((channel, index) => index % 4 === 0 && channel > 200)
        ).toBe(true)
        const phase = gauge.phase()
        await flush(6)
        expect(gauge.phase()).not.toBe(phase)
        expect(waveform()).not.toEqual(initial)
    })

    it('restores the registered gauge and its pulse duration', async () => {
        const canvas = new Canvas('myCanvas', 520, 260)
        const gauge = new InlineGaugeBlock({
            position: 'absolute',
            pulseDuration: 1450,
        })
        canvas.add(gauge)
        await flush(4)

        const target = new Canvas('restoredCanvas', 520, 260)
        target.registerBlocks(InlineGaugeBlock)
        target.load(canvas.export())
        await flush(4)

        const [restored] = target.find({ nodeId: gauge.nodeId })
        expect(restored).toBeInstanceOf(InlineGaugeBlock)
        if (!(restored instanceof InlineGaugeBlock)) return
        expect(restored.pulseDuration()).toBe(1450)
    })
})
