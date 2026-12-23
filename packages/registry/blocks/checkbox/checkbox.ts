/**
 * A box that is checked and unchecked with a click.
 *
 * The check mark is drawn with a line of the canvas, so the block needs no
 * image and no asset of its own.
 */
import {
    RectangleBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
} from '@2flexible/2flex'

export interface CheckboxBlockOptions extends RectangleBlockOptions {
    /**
     * Whether the box holds a check mark.
     */
    checked?: boolean
    /**
     * The colour of the check mark.
     */
    checkColor?: ColorType
    /**
     * The colour of the box while it is checked.
     */
    checkedBackgroundColor?: ColorType
    /**
     * Whether a click checks and unchecks the box.
     */
    checkable?: boolean
    /** Renders the checked state as a check mark or a sliding switch. */
    appearance?: 'checkbox' | 'switch'
    /** Called when the user toggles the checked state. */
    onCheckedChange?: (checked: boolean) => void
}

const DEFAULT_SIZE = 20
const DEFAULT_CHECKED: boolean = false
const DEFAULT_CHECKABLE: boolean = true
const DEFAULT_CHECK_COLOR: ColorType = '#ffffff'
const DEFAULT_CHECKED_BACKGROUND: ColorType = '#2563eb'
const CHECK_LINE_WIDTH = 2
// the points of the check mark, they are a part of the box of the block
const MARK_POINTS = [
    { x: 0.24, y: 0.52 },
    { x: 0.43, y: 0.71 },
    { x: 0.78, y: 0.29 },
]

export class CheckboxBlock extends RectangleBlock<CheckboxBlockOptions> {
    #uncheckedBackground: string
    #appliedBackground?: string

    constructor(options: CheckboxBlockOptions) {
        super(options)
        const given = this.options.get('backgroundColor')
        const isSwitch = options.appearance === 'switch'
        this.#uncheckedBackground =
            typeof given === 'string'
                ? given
                : isSwitch
                  ? '#cbd5e1'
                  : 'transparent'
        this.addProperty(
            'checked',
            DEFAULT_CHECKED,
            false,
            (block: CheckboxBlock, opt?: boolean) =>
                block.#applyState(opt === true)
        )
        this.addProperty(
            'checkedBackgroundColor',
            DEFAULT_CHECKED_BACKGROUND,
            false,
            (block: CheckboxBlock) =>
                block.#applyState(block.getOptionCurrent('checked') === true)
        )
        this.addProperty('checkColor', DEFAULT_CHECK_COLOR)
        this.addProperty('checkable', DEFAULT_CHECKABLE)
        this.addProperty('appearance', 'checkbox')
        this.addProperty('onCheckedChange', undefined)
        if (this.options.get('width') === undefined)
            this.width(isSwitch ? 36 : DEFAULT_SIZE)
        if (this.options.get('height') === undefined) this.height(DEFAULT_SIZE)
        if (isSwitch && options.borderRadius === undefined)
            this.borderRadius(DEFAULT_SIZE / 2)
        // the colour of the checked box is read, so it is known when the
        // state of the block is applied
        const checkedBackground = this.checkedBackgroundColor()
        this.#applyState(
            this.getOptionCurrent('checked') === true,
            checkedBackground
        )
        if (options.selectable === undefined) this.selectable(true)
        this.click(() => {
            this.toggle()
            if (!this.selectable())
                queueMicrotask(() => {
                    if (this.nodeId !== undefined)
                        this.canvas?.unregisterZIndex(this.nodeId)
                })
        })
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        if (this.appearance() === 'switch') {
            this.#drawSwitchThumb(context)
            return
        }
        if (this.getOptionCurrent('checked') !== true) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const height = this.height()
        const [first, second, third] = MARK_POINTS
        context.save()
        context.strokeStyle = this.checkColor()
        context.lineWidth = CHECK_LINE_WIDTH
        context.lineCap = 'round'
        context.lineJoin = 'round'
        context.beginPath()
        context.moveTo(x + width * first.x, y + height * first.y)
        context.lineTo(x + width * second.x, y + height * second.y)
        context.lineTo(x + width * third.x, y + height * third.y)
        context.stroke()
        context.restore()
    }

    #drawSwitchThumb(context: OffscreenCanvasRenderingContext2D) {
        const height = this.height()
        const radius = Math.min(height, this.width()) / 2
        const x = this.checked()
            ? this.x() + this.width() - radius
            : this.x() + radius
        context.save()
        context.fillStyle = this.checkColor()
        context.beginPath()
        context.arc(x, this.y() + height / 2, radius * 0.72, 0, Math.PI * 2)
        context.fill()
        context.restore()
    }

    /** Inverts the checked state and notifies the user change callback. */
    toggle() {
        if (!this.checkable()) return
        const checked = !this.checked()
        this.checked(checked)
        this.onCheckedChange()?.(checked)
    }

    #applyState(checked: boolean, background?: string) {
        const color = checked
            ? (background ?? this.getOptionCurrent('checkedBackgroundColor'))
            : this.#uncheckedBackground
        if (typeof color === 'string' && color !== this.#appliedBackground) {
            this.#appliedBackground = color
            this.backgroundColor(color)
        }
    }
}

export interface CheckboxBlock extends OwnOptionAccessors<
    CheckboxBlockOptions,
    RectangleBlockOptions
> {}
