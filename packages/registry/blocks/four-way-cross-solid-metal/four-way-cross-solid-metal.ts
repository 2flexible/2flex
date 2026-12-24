import { FourWayCrossBlock } from '../four-way-cross/four-way-cross'

/**
 * Draws the four way cross in solid metal.
 *
 * The pipe is drawn in solid metal, the water of the cutaway is left out.
 */
export class FourWayCrossSolidMetalBlock extends FourWayCrossBlock {
    constructor(options: ConstructorParameters<typeof FourWayCrossBlock>[0]) {
        super({ ...options, finish: 'solid-metal' })
    }
}
