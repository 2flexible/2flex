import { NinetyDegreeElbowBlock } from '../90-degree-elbow/90-degree-elbow'

/**
 * Draws the 90 degree elbow in solid metal.
 *
 * The pipe is drawn in solid metal, the water of the cutaway is left out.
 */
export class NinetyDegreeElbowSolidMetalBlock extends NinetyDegreeElbowBlock {
    constructor(
        options: ConstructorParameters<typeof NinetyDegreeElbowBlock>[0]
    ) {
        super({ ...options, finish: 'solid-metal' })
    }
}
