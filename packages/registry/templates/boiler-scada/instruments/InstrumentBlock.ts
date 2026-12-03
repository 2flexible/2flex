/**
 * An instrument of the mimic board.
 *
 * The instrument is a dark tile that holds the name of a tag and the value
 * of it. The tile is a rectangle of the canvas, so the block needs no image
 * and no asset of its own.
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

export interface InstrumentBlockOptions extends RectangleBlockOptions {
    /**
     * The name of the tag of the instrument.
     */
    tag?: TextType
    /**
     * The value of the instrument.
     */
    value?: TextType
    /**
     * The unit of the value of the instrument.
     */
    unit?: TextType
    /**
     * The colour of the value of the instrument.
     */
    valueColor?: ColorType
    /**
     * The size of the font of the name of the tag.
     */
    tagSize?: number
    /**
     * The size of the font of the value.
     */
    valueSize?: number
}

const DEFAULT_WIDTH = 96
const DEFAULT_HEIGHT = 44
const DEFAULT_TAG_SIZE = 12
const DEFAULT_VALUE_SIZE = 15
const PADDING = 8
const LINE_GAP = 2

/**
 * An instrument of the mimic board.
 */
export class InstrumentBlock extends RectangleBlock<InstrumentBlockOptions> {
    constructor(options: InstrumentBlockOptions) {
        super(options)
        addTextProperty(this, 'tag')
        addTextProperty(this, 'value')
        addTextProperty(this, 'unit')
        this.addProperty('valueColor', scadaTheme.value)
        this.addProperty('tagSize', DEFAULT_TAG_SIZE)
        this.addProperty('valueSize', DEFAULT_VALUE_SIZE)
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
        const tagSize = this.tagSize()
        const valueSize = this.valueSize()

        context.save()
        context.textAlign = 'left'
        context.textBaseline = 'top'

        // the name of the tag
        const tag = this.tag()
        if (tag) {
            context.fillStyle = scadaTheme.text
            context.font = `${tagSize}px ${scadaFont}`
            context.fillText(tag, x + PADDING, y + PADDING - 1)
        }

        // the value of the instrument
        const unit = this.unit()
        const value = this.value()
        if (value || unit) {
            const text = unit ? `${value} ${unit}` : value
            context.fillStyle = this.valueColor()
            context.font = `${valueSize}px ${scadaFont}`
            context.fillText(
                text,
                x + PADDING,
                y + PADDING + tagSize + LINE_GAP
            )
        }
        context.restore()
    }
}

export interface InstrumentBlock extends OwnOptionAccessors<
    InstrumentBlockOptions,
    RectangleBlockOptions
> {}
