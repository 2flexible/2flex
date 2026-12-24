import { SBendOffsetBlock } from '../s-bend-offset/s-bend-offset'

/**
 * Draws the s bend offset in water flow.
 *
 * The pipe is drawn with an animated water cutaway, the water runs through it.
 */
export class SBendOffsetWaterFlowBlock extends SBendOffsetBlock {
    constructor(options: ConstructorParameters<typeof SBendOffsetBlock>[0]) {
        super({ ...options, finish: 'water-flow' })
    }
}
