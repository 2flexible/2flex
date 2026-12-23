/**
 * A box that holds a list of values, one of them is selected.
 *
 * The arrow of the box is drawn on the canvas, so the block
 * needs no image and no asset of its own.
 */
import {
    RectangleBlock,
    TextBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
    type TextBlockOptions,
    type TextType,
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
    value?: TextType
    /**
     * The colour of the text.
     */
    textColor?: ColorType
    /** The dropdown arrow colour; defaults to the text colour. */
    arrowColor?: ColorType
    /**
     * The size of the font of the text.
     */
    fontSize?: TextBlockOptions['fontSize']
    /** The font family and position of the selected text. */
    fontFamily?: TextBlockOptions['fontFamily']
    textMargin?: TextBlockOptions['margin']
    /** Height of each dropdown option. */
    rowHeight?: number
    /** Colours of the dropdown and hovered item. */
    listBackgroundColor?: ColorType
    rowHoverColor?: ColorType
    /** Optional stacking level while the dropdown is open. */
    openZIndex?: number
    /** Called when the user selects an item. */
    onValueChange?: (value: string) => void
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
    #selectionPending = false
    #openEvents?: AbortController
    #previousZIndex?: number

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
        this.addProperty('fontFamily', 'sans-serif')
        this.addProperty('textMargin', TEXT_MARGIN)
        this.addProperty(
            'rowHeight',
            ROW_HEIGHT,
            false,
            (block: SelectboxBlock) => {
                block.#applyItems()
            }
        )
        this.addProperty('listBackgroundColor', LIST_BACKGROUND)
        this.addProperty('rowHoverColor', ROW_HOVER_COLOR)
        this.addProperty('arrowColor', undefined)
        this.addProperty('openZIndex', undefined)
        this.addProperty('onValueChange', undefined)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.#buildContent()
        this.#applyValue(this.getOptionCurrent('value'))
        this.#applyText(this.getOptionCurrent('textColor'))
        this.#applyFontSize(this.getOptionCurrent('fontSize'))
        this.#applyItems()
        if (options.selectable === undefined) this.selectable(true)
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
        const arrowWidth = Math.min(8, this.height() * 0.25)
        const arrowHeight = Math.min(5, this.height() * 0.16)
        const centerX =
            this.x() + this.width() - Math.min(10, this.height() * 0.36)
        const centerY = this.y() + this.height() / 2
        context.save()
        context.fillStyle = this.arrowColor() ?? this.textColor()
        context.beginPath()
        context.moveTo(centerX - arrowWidth / 2, centerY - arrowHeight / 2)
        context.lineTo(centerX + arrowWidth / 2, centerY - arrowHeight / 2)
        context.lineTo(centerX, centerY + arrowHeight / 2)
        context.closePath()
        context.fill()
        context.restore()
    }

    #buildContent() {
        const text = new TextBlock({
            color: DEFAULT_TEXT_COLOR,
            fontSize: DEFAULT_FONT_SIZE,
            margin: this.textMargin(),
            fontFamily: this.fontFamily(),
            wrap: 'nowrap',
        })
        this.#text = text
        this.addChild(text)

        const list = new RectangleBlock({
            position: 'absolute',
            backgroundColor: this.listBackgroundColor(),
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
        const key = JSON.stringify([
            values,
            this.getOptionCurrent('rowHeight') ?? ROW_HEIGHT,
        ])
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
        const rowHeight = Number(
            this.getOptionCurrent('rowHeight') ?? ROW_HEIGHT
        )
        this.#rows = []
        this.#rowTexts = []
        list.height(values.length * rowHeight)
        for (const value of values) {
            const row = new RectangleBlock({
                width: '100%',
                height: rowHeight,
                backgroundColor: 'transparent',
            })
            const text = new TextBlock({
                text: value,
                color: this.textColor(),
                fontSize: this.fontSize(),
                fontFamily: this.fontFamily(),
                margin: [
                    Math.max(0, (rowHeight - Number(this.fontSize())) / 2 - 2),
                    0,
                    0,
                    5,
                ],
                wrap: 'nowrap',
            })
            row.addChild(text)
            // the text is drawn above the row, a click on it never reaches
            // the row, so both of them select the value
            const select = () => this.#select(value)
            const enter = () => row.backgroundColor(this.rowHoverColor())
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
        if (!this.#open || this.#selectionPending) return
        this.#selectionPending = true
        // Keep the open list above overlapping controls until this click has
        // been delivered to every canvas block.
        queueMicrotask(() => {
            this.#selectionPending = false
            if (!this.#open) return
            const changed = value !== toText(this.value())
            this.value(value)
            this.close()
            if (changed) this.onValueChange()?.(value)
        })
    }

    #setOpen(open: boolean) {
        if (open === this.#open) return
        this.#open = open
        this.#list?.hidden(!open)
        if (!open) {
            this.#openEvents?.abort()
            this.#openEvents = undefined
            if (this.openZIndex() !== undefined)
                this.set({ zIndex: this.#previousZIndex })
            return
        }
        if (this.openZIndex() !== undefined) {
            this.#previousZIndex = this.zIndex()
            this.zIndex(this.openZIndex())
        }
        const canvas = this.canvas
        if (!canvas) return
        const events = new AbortController()
        this.#openEvents = events
        const options = { capture: true, signal: events.signal }
        window.addEventListener(
            'mousedown',
            (event) => {
                if (
                    event.target !== canvas.canvas ||
                    (!this.checkInBound(event) &&
                        !this.#list?.checkInBound(event))
                )
                    this.close()
            },
            options
        )
        window.addEventListener(
            'keydown',
            (event) => {
                if (event.key === 'Escape') this.close()
            },
            options
        )
        window.addEventListener('blur', () => this.close(), options)
    }

    /** Closes the list, for example when its containing panel is hidden. */
    close() {
        this.#setOpen(false)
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
        const below = this.y() + this.height()
        const view = this.canvas?.view
        const viewportBottom =
            view && this.canvas
                ? (this.canvas.height - view.ty) / view.scale
                : Infinity
        const viewportTop = view ? -view.ty / view.scale : -Infinity
        const above = this.y() - list.height()
        list.setOptionCurrent(
            'y',
            below + list.height() > viewportBottom && above >= viewportTop
                ? above
                : below
        )
        // the list is drawn by itself, it has to be told that its position is
        // written
        this.canvas?.demandInvoke(list)
    }
}

export interface SelectboxBlock extends OwnOptionAccessors<
    SelectboxBlockOptions,
    RectangleBlockOptions
> {}
