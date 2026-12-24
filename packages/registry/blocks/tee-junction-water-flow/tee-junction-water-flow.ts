import { TeeJunctionBlock } from '../tee-junction/tee-junction'

/**
 * Draws the tee junction in water flow.
 *
 * The pipe is drawn with an animated water cutaway, the water runs through it.
 */
export class TeeJunctionWaterFlowBlock extends TeeJunctionBlock {
    constructor(options: ConstructorParameters<typeof TeeJunctionBlock>[0]) {
        super({ ...options, finish: 'water-flow' })
    }
}
