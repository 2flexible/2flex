import { NinetyDegreeElbowBlock } from '../90-degree-elbow/90-degree-elbow'

/**
 * Draws the 90 degree elbow in water flow.
 *
 * The pipe is drawn with an animated water cutaway, the water runs through it.
 */
export class NinetyDegreeElbowWaterFlowBlock extends NinetyDegreeElbowBlock {
    constructor(
        options: ConstructorParameters<typeof NinetyDegreeElbowBlock>[0]
    ) {
        super({ ...options, finish: 'water-flow' })
    }
}
