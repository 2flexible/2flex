import { StraightPipeBlock } from '../straight-pipe/straight-pipe'

/**
 * Draws the straight pipe in solid metal.
 *
 * The pipe is drawn in solid metal, the water of the cutaway is left out.
 */
export class StraightPipeSolidMetalBlock extends StraightPipeBlock {
    constructor(options: ConstructorParameters<typeof StraightPipeBlock>[0]) {
        super({ ...options, finish: 'solid-metal' })
    }
}
