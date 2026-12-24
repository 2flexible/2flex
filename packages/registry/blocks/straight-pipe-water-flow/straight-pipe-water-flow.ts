import { StraightPipeBlock } from '../straight-pipe/straight-pipe'

/**
 * Draws the straight pipe in water flow.
 *
 * The pipe is drawn with an animated water cutaway, the water runs through it.
 */
export class StraightPipeWaterFlowBlock extends StraightPipeBlock {
    constructor(options: ConstructorParameters<typeof StraightPipeBlock>[0]) {
        super({ ...options, finish: 'water-flow' })
    }
}
