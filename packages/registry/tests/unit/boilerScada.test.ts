import { describe, expect, it } from 'vite-plus/test'
import { Canvas, TextBlock, type BaseBlock } from '@2flexible/2flex'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import registry from '../../registry.json'
import {
    createBoilerScada,
    SCADA_WIDTH,
    SCADA_HEIGHT,
} from '../../templates/boiler-scada/BoilerScada'
import { flush } from './helpers'

describe('Boiler SCADA', () => {
    it('renders the equipment, aligns the pipe flanges, and saves the native join references', async () => {
        const source = new Canvas('boilerPlantSource', 1380, 770, {
            positionZ: 0.5,
        })
        const target = new Canvas('boilerPlantTarget', 1380, 770, {
            positionZ: 0.5,
        })
        try {
            expect(
                registry.items
                    .filter((item) => item.type === 'template')
                    .map((item) => item.name)
            ).toEqual(['boiler-scada'])
            const plant = createBoilerScada(source)
            expect(plant.root.width()).toBe(SCADA_WIDTH)
            expect(plant.root.height()).toBe(SCADA_HEIGHT)
            await flush(4)

            expect(plant.drum.level()).toBe(51.2)
            expect(plant.deaerator.level()).toBe(68.2)
            expect(source.find({ name: 'fwp-01' })).toHaveLength(1)
            expect(source.find({ name: 'fwp-02' })).toHaveLength(1)
            const labels: string[] = []
            plant.root.listOnlyChilds((block) => {
                if (block instanceof TextBlock) labels.push(block.text())
            })
            expect(labels).toContain('NATURAL GAS')
            expect(labels).toContain('STK-01')
            const context = source.canvas.getContext('2d')!
            expect(
                context.getImageData(900, 375, 1, 1).data[2]
            ).toBeGreaterThan(90)

            const joins = plant.pipes.flatMap((pipe) =>
                (['left', 'right'] as const).flatMap((end) => {
                    const target = pipe.connectionAt(end)
                    return target ? [{ pipe, end, target }] : []
                })
            )
            expect(joins.length).toBe(136)
            expect(
                joins
                    .filter(({ target }) => target.block === plant.burner)
                    .map(({ target }) => target.side)
                    .sort()
            ).toEqual(['bottom-left', 'bottom-right', 'left', 'top'])
            for (const { pipe, end, target: connection } of joins) {
                const actual = pipe.pipeFlange(end)
                const expected = connection.block.pipeFlange(connection.side)
                expect(actual.x).toBeCloseTo(expected.x)
                expect(actual.y).toBeCloseTo(expected.y)
                expect(Math.cos(actual.angle - expected.angle)).toBeCloseTo(-1)
            }

            const classes = new Set<typeof BaseBlock>()
            plant.root.listAllChilds((block) => {
                classes.add(block.constructor as typeof BaseBlock)
            })
            target.registerBlocks(...classes)
            target.load(source.export())
            await flush(4)
            for (const { pipe, end, target: expected } of joins) {
                const [restored] = target.find({ nodeId: pipe.nodeId })
                expect(restored).toBeInstanceOf(StraightPipeBlock)
                if (!(restored instanceof StraightPipeBlock)) return
                expect(restored.connectionAt(end)?.block.nodeId).toBe(
                    expected.block.nodeId
                )
                expect(restored.connectionAt(end)?.side).toBe(expected.side)
            }
        } finally {
            source.destroy()
            target.destroy()
        }
    })
})
