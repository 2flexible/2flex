/**
 * The stack of the mimic board.
 *
 * The stack is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { addTextProperty } from '../text'
import { scadaFont, scadaTheme } from '../theme'

export interface StackBlockOptions extends ShapeBlockOptions {
    /**
     * The name of the stack.
     */
    tag?: TextType
    /**
     * The colour of the stack.
     */
    color?: ColorType
    /**
     * The size of the font of the name of the stack.
     */
    tagSize?: number
}

const DEFAULT_WIDTH = 46
const DEFAULT_HEIGHT = 330
const TAG_HEIGHT = 22
const DEFAULT_TAG_SIZE = 11

/**
 * The stack of the mimic board.
 */
export class StackBlock extends ShapeBlock<StackBlockOptions> {
    constructor(options: StackBlockOptions) {
        super(options)
        addTextProperty(this, 'tag', 'STK-01')
        this.addProperty('color', '#b9c0c8')
        this.addProperty('tagSize', DEFAULT_TAG_SIZE)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const height = this.height()

        context.save()
        context.lineJoin = 'round'

        // the shaft of the stack
        const gradient = context.createLinearGradient(x, 0, x + width, 0)
        gradient.addColorStop(0, '#5d666f')
        gradient.addColorStop(0.28, '#e2e7ec')
        gradient.addColorStop(0.6, '#aeb6be')
        gradient.addColorStop(1, '#4b535b')
        context.fillStyle = gradient
        context.beginPath()
        context.moveTo(x, y + 10)
        context.quadraticCurveTo(x, y, x + width / 2, y)
        context.quadraticCurveTo(x + width, y, x + width, y + 10)
        context.lineTo(x + width, y + height)
        context.lineTo(x, y + height)
        context.closePath()
        context.fill()

        // the mouth of the stack
        context.fillStyle = '#2f353c'
        context.beginPath()
        context.ellipse(
            x + width / 2,
            y + 2,
            width / 2 - 1,
            5,
            0,
            0,
            Math.PI * 2
        )
        context.fill()

        // the base of the stack
        context.fillStyle = scadaTheme.steelDark
        context.fillRect(x - 3, y + height - 8, width + 6, 8)
        context.restore()

        // the name of the stack
        const tag = this.tag()
        if (!tag) return
        context.save()
        context.fillStyle = scadaTheme.text
        context.font = `${this.tagSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText(tag, x + width / 2, y + TAG_HEIGHT / 2 + 3)
        context.restore()
    }
}

export interface StackBlock extends OwnOptionAccessors<
    StackBlockOptions,
    ShapeBlockOptions
> {}
