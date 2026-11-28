/**
 * A box that holds a list of values, one of them is selected.
 *
 * The arrow of the box is drawn with a line of the canvas, so the block
 * needs no image and no asset of its own.
 */
import {
    RectangleBlock,
    TextBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
    type TextBlockOptions,
} from '@2flexible/2flex'

export interface SelectboxBlockOptions extends RectangleBlockOptions {
    /**
     * The values of the list.
     *
     * The name is `items` and not `options`, a block holds the options of
     * itself in a field of that name.
     */
    items?: string[]
    /**
     * The value that is selected.
     */
    value?: string
    /**
     * The colour of the text.
     */
    textColor?: ColorType
    /**
     * The size of the font of the text.
     */
    fontSize?: TextBlockOptions['fontSize']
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
const DEFAULT_TEXT_COLOR: ColorType = '#ffffff'
const DEFAULT_FONT_SIZE: number = 14
const CHEVRON_WIDTH = 10
const CHEVRON_HEIGHT = 5
const CHEVRON_GAP = 10
const ROW_HEIGHT = 30
const LIST_BACKGROUND: ColorType = '#1f2937'
const ROW_HOVER_COLOR: ColorType = '#374151'
const TEXT_MARGIN: [number, number, number, number] = [8, 0, 0, 10]

export class SelectboxBlock extends RectangleBlock<SelectboxBlockOptions> {
    #text?: TextBlock
    #list?: RectangleBlock
    #rows: RectangleBlock[] = []
    #rowTexts: TextBlock[] = []
    #builtItems = ''
    #open = false

    constructor(options: SelectboxBlockOptions) {
        super(options)
        this.addProperty(
            'items',
            [],
            false,
            (block: SelectboxBlock) => block.#applyItems(),
            // a text that starts with a digit is a length for the library,
            // the converter keeps the values of the list texts
            (block: SelectboxBlock, val: unknown) =>
                val === undefined
                    ? ((block.getOptionCurrent('items') as string[]) ?? [])
                    : Array.isArray(val)
                      ? val.map((item) => toText(item))
                      : []
        )
        this.addProperty(
            'value',
            DEFAULT_VALUE,
            false,
            (block: SelectboxBlock, opt?: string) => block.#applyValue(opt),
            // a text that starts with a digit is a length for the library,
            // the converter keeps the value of the box a text
            (block: SelectboxBlock, val: unknown) =>
                val === undefined
                    ? toText(block.getOptionCurrent('value'))
                    : toText(val)
        )
        this.addProperty(
            'textColor',
            DEFAULT_TEXT_COLOR,
            false,
            (block: SelectboxBlock, opt?: ColorType) => block.#applyText(opt)
        )
        this.addProperty(
            'fontSize',
            DEFAULT_FONT_SIZE,
            false,
            (block: SelectboxBlock, opt?: TextBlockOptions['fontSize']) =>
                block.#applyFontSize(opt)
        )
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.#buildContent()
        this.#applyValue(this.getOptionCurrent('value'))
        this.#applyText(this.getOptionCurrent('textColor'))
        this.#applyFontSize(this.getOptionCurrent('fontSize'))
        this.#applyItems()
        this.selectable(true)
        // the text is drawn above the box, a click on it never reaches the
        // box, so both of them open the list
        this.click(() => this.#toggle())
        this.#text?.click(() => this.#toggle())
    }

    updateCords(): void {
        super.updateCords()
        this.#syncList()
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x() + this.width() - CHEVRON_GAP - CHEVRON_WIDTH
        const y = this.y() + (this.height() - CHEVRON_HEIGHT) / 2
        context.save()
        context.strokeStyle = this.textColor()
        context.lineWidth = 1.5
        context.lineCap = 'round'
        context.lineJoin = 'round'
        context.beginPath()
        context.moveTo(x, y)
        context.lineTo(x + CHEVRON_WIDTH / 2, y + CHEVRON_HEIGHT)
        context.lineTo(x + CHEVRON_WIDTH, y)
        context.stroke()
        context.restore()
    }

    #buildContent() {
        const text = new TextBlock({
            color: DEFAULT_TEXT_COLOR,
            fontSize: DEFAULT_FONT_SIZE,
            margin: TEXT_MARGIN,
        })
        this.#text = text
        this.addChild(text)

        const list = new RectangleBlock({
            position: 'absolute',
            backgroundColor: LIST_BACKGROUND,
            borderRadius: 6,
            width: '100%',
            height: 0,
            hidden: true,
            overflow: 'hidden',
        })
        this.#list = list
        this.addChild(list)
    }

    #applyValue(value?: string) {
        if (value === undefined) return
        // the text is the source of the value while the list is written, the
        // text is only written when it is a different one
        if (this.#text?.text() === value) return
        this.#text?.text(value)
    }

    #applyText(color?: ColorType) {
        if (color === undefined) return
        this.#text?.color(color)
        for (const text of this.#rowTexts) text.color(color)
    }

    #applyFontSize(size?: TextBlockOptions['fontSize']) {
        if (size === undefined) return
        this.#text?.fontSize(size)
        for (const text of this.#rowTexts) text.fontSize(size)
    }

    #applyItems() {
        const items = this.getOptionCurrent('items')
        if (!Array.isArray(items)) return
        const values = items.map((item) => String(item))
        const key = values.join('\u0000')
        if (key !== this.#builtItems) {
            this.#builtItems = key
            this.#buildRows(values)
        }
        const value = this.getOptionCurrent('value')
        if (typeof value === 'string' && values.includes(value)) return
        this.value(values[0] ?? '')
    }

    #buildRows(values: string[]) {
        const list = this.#list
        if (!list) return
        for (const row of this.#rows) list.removeChild(row)
        this.#rows = []
        this.#rowTexts = []
        list.height(values.length * ROW_HEIGHT)
        for (const value of values) {
            const row = new RectangleBlock({
                width: '100%',
                height: ROW_HEIGHT,
                backgroundColor: 'transparent',
                padding: [7, 10],
            })
            const text = new TextBlock({
                text: value,
                color: this.textColor(),
                fontSize: this.fontSize(),
            })
            row.addChild(text)
            // the text is drawn above the row, a click on it never reaches
            // the row, so both of them select the value
            const select = () => this.#select(value)
            const enter = () => row.backgroundColor(ROW_HOVER_COLOR)
            const leave = () => row.backgroundColor('transparent')
            row.click(select)
            row.mouseenter(enter)
            row.mouseleave(leave)
            text.click(select)
            text.mouseenter(enter)
            text.mouseleave(leave)
            list.addChild(row)
            this.#rows.push(row)
            this.#rowTexts.push(text)
        }
    }

    #select(value: string) {
        this.value(value)
        this.#setOpen(false)
    }

    #setOpen(open: boolean) {
        this.#open = open
        this.#list?.hidden(!open)
    }

    #toggle() {
        this.#setOpen(!this.#open)
    }

    // the list is placed below the box, it is an absolute child, so it keeps
    // the position it is given
    #syncList() {
        const list = this.#list
        if (!list) return
        list.setOptionCurrent('x', this.x())
        list.setOptionCurrent('y', this.y() + this.height())
        // the list is drawn by itself, it has to be told that its position is
        // written
        this.canvas?.demandInvoke(list)
    }
}

export interface SelectboxBlock extends OwnOptionAccessors<
    SelectboxBlockOptions,
    RectangleBlockOptions
> {}
