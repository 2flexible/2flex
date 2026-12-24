import { YBranchBlock } from '../y-branch/y-branch'

/**
 * Draws the y branch in water flow.
 *
 * The pipe is drawn with an animated water cutaway, the water runs through it.
 */
export class YBranchWaterFlowBlock extends YBranchBlock {
    constructor(options: ConstructorParameters<typeof YBranchBlock>[0]) {
        super({ ...options, finish: 'water-flow' })
    }
}
