/**
 * A badge that holds a value of the mimic board.
 *
 * The badge is a dark box with a value in it, it is a rectangle of the
 * canvas, so the block needs no image and no asset of its own.
 */
import {
    RectangleBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { addTextProperty } from '../text'
import { scadaFont, scadaTheme } from '../theme'

export interface ValueBadgeBlockOptions extends RectangleBlockOptions {
    /**
     * The value of the badge.
     */
    value?: TextType
    /**
     * The unit of the value of the badge.
     */
    unit?: TextType
    /**
     * The colour of the value of the badge.
     */
    valueColor?: ColorType
    /**
     * The size of the font of the value.
     */
    valueSize?: number
}

const DEFAULT_WIDTH = 64
const DEFAULT_HEIGHT = 22
const DEFAULT_VALUE_SIZE = 13

/**
 * A badge that holds a value of the mimic board.
 */
export class ValueBadgeBlock extends RectangleBlock<ValueBadgeBlockOptions> {
    constructor(options: ValueBadgeBlockOptions) {
        super(options)
        addTextProperty(this, 'value')
        addTextProperty(this, 'unit')
        this.addProperty('valueColor', scadaTheme.text)
        this.addProperty('valueSize', DEFAULT_VALUE_SIZE)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const value = this.value()
        const unit = this.unit()
        if (!value && !unit) return
        const text = unit ? `${value} ${unit}` : value
        context.save()
        context.fillStyle = this.valueColor()
        context.font = `${this.valueSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText(
            text,
            this.x() + this.width() / 2,
            this.y() + this.height() / 2 + 1
        )
        context.restore()
    }
}

export interface ValueBadgeBlock extends OwnOptionAccessors<
    ValueBadgeBlockOptions,
    RectangleBlockOptions
> {}
