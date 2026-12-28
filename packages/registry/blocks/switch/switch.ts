import {
    RectangleBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
} from '@2flexible/2flex'

export interface SwitchBlockOptions extends RectangleBlockOptions {
    /**
     * Whether the switch holds the on state.
     */
    checked?: boolean
    /**
     * The colour of the thumb.
     */
    thumbColor?: ColorType
    /**
     * The colour of the switch while it is checked.
     */
    checkedBackgroundColor?: ColorType
    /**
     * Whether a click checks and unchecks the switch.
     */
    checkable?: boolean
    /** Called when the user toggles the checked state. */
    onCheckedChange?: (checked: boolean) => void
}

const DEFAULT_CHECKED: boolean = false
const DEFAULT_CHECKABLE: boolean = true
const DEFAULT_CHECK_COLOR: ColorType = '#ffffff'
const DEFAULT_CHECKED_BACKGROUND: ColorType = '#2563eb'
export class SwitchBlock extends RectangleBlock<SwitchBlockOptions> {
    #uncheckedBackground: string
    #appliedBackground?: string

    constructor(options: SwitchBlockOptions) {
        super({
            width: 36,
            height: 20,
            borderRadius: 10,
            backgroundColor: '#cbd5e1',
            ...options,
        })
        const given = this.options.get('backgroundColor')
        this.#uncheckedBackground =
            typeof given === 'string' ? given : '#cbd5e1'
        this.addProperty(
            'checked',
            DEFAULT_CHECKED,
            false,
            (block: SwitchBlock, opt?: boolean) =>
                block.#applyState(opt === true)
        )
        this.addProperty(
            'checkedBackgroundColor',
            DEFAULT_CHECKED_BACKGROUND,
            false,
            (block: SwitchBlock) =>
                block.#applyState(block.getOptionCurrent('checked') === true)
        )
        this.addProperty('thumbColor', DEFAULT_CHECK_COLOR)
        this.addProperty('checkable', DEFAULT_CHECKABLE)
        this.addProperty('onCheckedChange', undefined)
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
        const height = this.height()
        const radius = Math.min(height, this.width()) / 2
        const x = this.checked()
            ? this.x() + this.width() - radius
            : this.x() + radius
        context.save()
        context.fillStyle = this.thumbColor()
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

export interface SwitchBlock extends OwnOptionAccessors<
    SwitchBlockOptions,
    RectangleBlockOptions
> {}
