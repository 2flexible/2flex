import { YBranchBlock } from '../y-branch/y-branch'

/**
 * Draws the y branch in solid metal.
 *
 * The pipe is drawn in solid metal, the water of the cutaway is left out.
 */
export class YBranchSolidMetalBlock extends YBranchBlock {
    constructor(options: ConstructorParameters<typeof YBranchBlock>[0]) {
        super({ ...options, finish: 'solid-metal' })
    }
}
