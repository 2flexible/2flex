import { FourWayCrossBlock } from '../four-way-cross/four-way-cross'

/**
 * Draws the four way cross in water flow.
 *
 * The pipe is drawn with an animated water cutaway, the water runs through it.
 */
export class FourWayCrossWaterFlowBlock extends FourWayCrossBlock {
    constructor(options: ConstructorParameters<typeof FourWayCrossBlock>[0]) {
        super({ ...options, finish: 'water-flow' })
    }
}
