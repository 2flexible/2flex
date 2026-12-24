import { TeeJunctionBlock } from '../tee-junction/tee-junction'

/**
 * Draws the tee junction in solid metal.
 *
 * The pipe is drawn in solid metal, the water of the cutaway is left out.
 */
export class TeeJunctionSolidMetalBlock extends TeeJunctionBlock {
    constructor(options: ConstructorParameters<typeof TeeJunctionBlock>[0]) {
        super({ ...options, finish: 'solid-metal' })
    }
}
