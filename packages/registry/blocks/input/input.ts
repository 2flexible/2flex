/**
 * A field of text that can be edited on the canvas.
 *
 * A field of numbers holds a stepper, the arrows of it are drawn with lines
 * of the canvas, so the block needs no image and no asset of its own.
 */
import {
    RectangleBlock,
    TextBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
    type TextBlockOptions,
} from '@2flexible/2flex'

export type InputType = 'text' | 'number'

export interface InputBlockOptions extends RectangleBlockOptions {
    /**
     * The text of the field.
     */
    value?: string
    /**
     * The kind of the field.
     *
     * The value is `text` or `number`, a field of numbers holds a stepper.
     */
    inputType?: InputType
    /**
     * The colour of the text.
     */
    textColor?: ColorType
    /**
     * The size of the font of the text.
     */
    fontSize?: TextBlockOptions['fontSize']
    /**
     * Whether the text can be edited on the canvas.
     */
    editable?: boolean
}

/**
 * Turns a value into a text.
 *
 * The library reads a text that starts with a digit as a length, the blocks
 * keep their texts with this helper.
 */
const toText = (value: unknown): string => {
    if (typeof value === 'string') return value
    if (typeof value === 'number' || typeof value === 'boolean')
        return String(value)
    return ''
}

const DEFAULT_WIDTH = 200
const DEFAULT_HEIGHT = 32
const DEFAULT_VALUE: string = ''
const DEFAULT_INPUT_TYPE: InputType = 'text'
const DEFAULT_TEXT_COLOR: ColorType = '#ffffff'
const DEFAULT_FONT_SIZE: number = 14
const DEFAULT_EDITABLE: boolean = true
const STEPPER_WIDTH = 20
const CHEVRON_WIDTH = 10
const CHEVRON_HEIGHT = 5
const TEXT_MARGIN: [number, number, number, number] = [8, 0, 0, 10]

export class InputBlock extends RectangleBlock<InputBlockOptions> {
    #text?: TextBlock

    constructor(options: InputBlockOptions) {
        super(options)
        this.addProperty(
            'value',
            DEFAULT_VALUE,
            false,
            (block: InputBlock, opt?: string) => block.#applyValue(opt),
            // a text that starts with a digit is a length for the library,
            // the converter keeps the value of the field a text
            (block: InputBlock, val: unknown) =>
                val === undefined
                    ? toText(block.getOptionCurrent('value'))
                    : toText(val)
        )
        this.addProperty('inputType', DEFAULT_INPUT_TYPE)
        this.addProperty(
            'textColor',
            DEFAULT_TEXT_COLOR,
            false,
            (block: InputBlock, opt?: ColorType) => block.#applyText(opt)
        )
        this.addProperty(
            'fontSize',
            DEFAULT_FONT_SIZE,
            false,
            (block: InputBlock, opt?: TextBlockOptions['fontSize']) =>
                block.#applyFontSize(opt)
        )
        this.addProperty(
            'editable',
            DEFAULT_EDITABLE,
            false,
            (block: InputBlock, opt?: boolean) => block.#applyEditable(opt)
        )
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.#buildText()
        this.#applyValue(this.getOptionCurrent('value'))
        this.#applyText(this.getOptionCurrent('textColor'))
        this.#applyFontSize(this.getOptionCurrent('fontSize'))
        this.#applyEditable(this.getOptionCurrent('editable'))
        this.click((event) => this.#click(event))
    }

    draw(): void {
        super.draw()
        if (this.getOptionCurrent('inputType') !== 'number') return
        const context = this.context
        if (!context) return
        const left = this.#stepperLeft()
        const top = this.y()
        const half = this.height() / 2
        context.save()
        context.strokeStyle = this.textColor()
        context.lineWidth = 1.5
        context.lineCap = 'round'
        context.lineJoin = 'round'
        // the arrow that steps the value up
        context.beginPath()
        context.moveTo(left, top + half - CHEVRON_HEIGHT / 2)
        context.lineTo(left + CHEVRON_WIDTH / 2, top + half - CHEVRON_HEIGHT)
        context.lineTo(left + CHEVRON_WIDTH, top + half - CHEVRON_HEIGHT / 2)
        context.stroke()
        // the arrow that steps the value down
        context.beginPath()
        context.moveTo(left, top + half + CHEVRON_HEIGHT / 2)
        context.lineTo(left + CHEVRON_WIDTH / 2, top + half + CHEVRON_HEIGHT)
        context.lineTo(left + CHEVRON_WIDTH, top + half + CHEVRON_HEIGHT / 2)
        context.stroke()
        context.restore()
    }

    #buildText() {
        const text = new TextBlock({
            color: DEFAULT_TEXT_COLOR,
            fontSize: DEFAULT_FONT_SIZE,
            editable: true,
            margin: TEXT_MARGIN,
            onEditable: (block: TextBlock) => {
                this.value(block.text() ?? '')
            },
        })
        this.#text = text
        this.addChild(text)
    }

    #applyValue(value?: string) {
        if (value === undefined) return
        // the text is the source of the value while it is edited, writing it
        // again would break the caret of the editor
        if (this.#text?.text() === value) return
        this.#text?.text(value)
    }

    #applyText(color?: ColorType) {
        if (color === undefined) return
        this.#text?.color(color)
    }

    #applyFontSize(size?: TextBlockOptions['fontSize']) {
        if (size === undefined) return
        this.#text?.fontSize(size)
    }

    #applyEditable(editable?: boolean) {
        if (editable === undefined) return
        this.#text?.editable(editable)
    }

    #stepperLeft(): number {
        return (
            this.x() +
            this.width() -
            STEPPER_WIDTH +
            (STEPPER_WIDTH - CHEVRON_WIDTH) / 2
        )
    }

    // a click on an arrow of the stepper steps the value, a click on the
    // field itself belongs to the text
    #click(event: MouseEvent) {
        if (this.getOptionCurrent('inputType') !== 'number') return
        const position = this.canvas?.getCursorPosition(event)
        if (!position) return
        const left = this.x() + this.width() - STEPPER_WIDTH
        if (position.x < left || position.x > left + STEPPER_WIDTH) return
        const top = this.y()
        if (position.y < top || position.y > top + this.height()) return
        if (position.y < top + this.height() / 2) this.#stepBy(1)
        else this.#stepBy(-1)
    }

    #stepBy(delta: number) {
        const current = Number(this.value())
        const next = (Number.isFinite(current) ? current : 0) + delta
        this.value(String(next))
    }
}

export interface InputBlock extends OwnOptionAccessors<
    InputBlockOptions,
    RectangleBlockOptions
> {}
