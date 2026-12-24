import { SBendOffsetBlock } from '../s-bend-offset/s-bend-offset'

/**
 * Draws the s bend offset in solid metal.
 *
 * The pipe is drawn in solid metal, the water of the cutaway is left out.
 */
export class SBendOffsetSolidMetalBlock extends SBendOffsetBlock {
    constructor(options: ConstructorParameters<typeof SBendOffsetBlock>[0]) {
        super({ ...options, finish: 'solid-metal' })
    }
}
