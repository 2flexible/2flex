import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { WaterSoftenerTreatmentPlantBlock } from '../../blocks/water-softener-treatment-plant/water-softener-treatment-plant'
import { flush, removeCanvasElements } from './helpers'

describe('WaterSoftenerTreatmentPlantBlock', () => {
    afterEach(removeCanvasElements)

    it('moves water through the sight glass as the animation advances', async () => {
        const canvas = new Canvas('myCanvas', 450, 255)
        const softener = new WaterSoftenerTreatmentPlantBlock({
            x: 20,
            y: 25,
            width: 390,
            height: 209,
            running: false,
        })
        canvas.add(softener)
        await flush(4)
        const context = canvas.canvas.getContext('2d')!
        const glass = () => [...context.getImageData(273, 91, 33, 8).data]
        const still = glass()
        expect(still.some((channel) => channel > 180)).toBe(true)
        softener.set({ phase: 0.13 })
        await flush(4)
        expect(glass()).not.toEqual(still)
        softener.set({ phase: 1 })
        await flush(4)
        expect(glass()).toEqual(still)
    })
})
