/**
 * The coil of the economizer of the mimic board.
 *
 * The coil is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'

export interface EconomizerCoilBlockOptions extends ShapeBlockOptions {
    /**
     * The number of the runs of the coil.
     */
    turns?: number
    /**
     * The thickness of the tube of the coil.
     */
    tubeWidth?: number
    /**
     * The colour of the hot end of the coil.
     */
    hotColor?: ColorType
    /**
     * The colour of the cold end of the coil.
     */
    coldColor?: ColorType
}

const DEFAULT_TURNS = 6
const DEFAULT_TUBE_WIDTH = 5

/**
 * The coil of the economizer of the mimic board.
 */
export class EconomizerCoilBlock extends ShapeBlock<EconomizerCoilBlockOptions> {
    constructor(options: EconomizerCoilBlockOptions) {
        super(options)
        this.addProperty('turns', DEFAULT_TURNS)
        this.addProperty('tubeWidth', DEFAULT_TUBE_WIDTH)
        this.addProperty('hotColor', '#e8433c')
        this.addProperty('coldColor', '#3aa0ea')
        if (this.options.get('width') === undefined) this.width(64)
        if (this.options.get('height') === undefined) this.height(120)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const height = this.height()
        const turns = this.turns()
        if (turns < 1) return
        const runHeight = height / turns
        const bend = runHeight / 2

        const gradient = context.createLinearGradient(x, y, x, y + height)
        gradient.addColorStop(0, this.hotColor())
        gradient.addColorStop(0.55, '#f0801c')
        gradient.addColorStop(1, this.coldColor())

        context.save()
        context.lineCap = 'round'
        context.lineJoin = 'round'
        context.lineWidth = this.tubeWidth()
        context.strokeStyle = gradient
        context.beginPath()
        let currentY = y + runHeight / 2
        context.moveTo(x, currentY)
        for (let turn = 0; turn < turns; turn++) {
            const rightward = turn % 2 === 0
            const endX = rightward ? x + width : x
            context.lineTo(endX, currentY)
            if (turn === turns - 1) break
            context.quadraticCurveTo(
                endX + (rightward ? bend : -bend),
                currentY + bend,
                endX,
                currentY + runHeight
            )
            currentY += runHeight
        }
        context.stroke()
        context.restore()
    }
}

export interface EconomizerCoilBlock extends OwnOptionAccessors<
    EconomizerCoilBlockOptions,
    ShapeBlockOptions
> {}
