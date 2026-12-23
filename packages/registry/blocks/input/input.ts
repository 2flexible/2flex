/**
 * A field of text that can be edited on the canvas.
 *
 * A field of numbers holds a stepper drawn on the canvas, so the block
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

export type InputType = 'text' | 'number'

export interface InputBlockOptions extends RectangleBlockOptions {
    /**
     * The text of the field.
     */
    value?: TextType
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
    /** The amount added or subtracted by the numeric stepper. */
    step?: number
    /** Optional numeric bounds. */
    min?: number
    max?: number
    /** Delay before a held arrow repeats, in milliseconds. */
    repeatDelay?: number
    /** Time between repeated steps, in milliseconds. */
    repeatInterval?: number
    /** Width reserved for the numeric arrows. */
    stepperWidth?: number
    /** Arrow and divider colours. When omitted they follow the text colour. */
    stepperColor?: ColorType
    stepperBorderColor?: ColorType
    /** Arrow colour while the pointer is over either button. */
    stepperHoverColor?: ColorType
    /** Optional background applied to the hovered or pressed button. */
    stepperHoverBackgroundColor?: ColorType
    stepperPressedBackgroundColor?: ColorType
    /** The font family and position of the text. */
    fontFamily?: TextBlockOptions['fontFamily']
    textMargin?: TextBlockOptions['margin']
    /** Colours used while editing to contrast with the canvas caret. */
    editingBackgroundColor?: ColorType
    editingTextColor?: ColorType
    /** When true, typing is committed on Enter or leaving the field. */
    commitOnBlur?: boolean
    /** Called for changes made by the user, including repeated steps. */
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
const DEFAULT_INPUT_TYPE: InputType = 'text'
const DEFAULT_TEXT_COLOR: ColorType = '#ffffff'
const DEFAULT_FONT_SIZE: number = 14
const DEFAULT_EDITABLE: boolean = true
const STEPPER_WIDTH = 20
const TEXT_MARGIN: [number, number, number, number] = [8, 0, 0, 10]

export class InputBlock extends RectangleBlock<InputBlockOptions> {
    #text?: TextBlock
    #editEvents?: AbortController
    #holdEvents?: AbortController
    #repeatTimer?: ReturnType<typeof setTimeout>
    #initialValue = ''
    #hoveredDirection?: -1 | 1
    #pressedDirection?: -1 | 1

    get editing(): boolean {
        return this.#editEvents !== undefined
    }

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
        this.addProperty('step', 1)
        this.addProperty('min', undefined)
        this.addProperty('max', undefined)
        this.addProperty('repeatDelay', 350)
        this.addProperty('repeatInterval', 75)
        this.addProperty('stepperWidth', STEPPER_WIDTH)
        this.addProperty('stepperColor', undefined)
        this.addProperty('stepperBorderColor', undefined)
        this.addProperty('stepperHoverColor', undefined)
        this.addProperty('stepperHoverBackgroundColor', undefined)
        this.addProperty('stepperPressedBackgroundColor', undefined)
        this.addProperty('fontFamily', 'sans-serif')
        this.addProperty('textMargin', TEXT_MARGIN)
        this.addProperty('editingBackgroundColor', '#334155')
        this.addProperty('editingTextColor', '#ffffff')
        this.addProperty('commitOnBlur', false)
        this.addProperty('onValueChange', undefined)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.#buildText()
        this.#applyValue(this.getOptionCurrent('value'))
        this.#applyText(this.getOptionCurrent('textColor'))
        this.#applyFontSize(this.getOptionCurrent('fontSize'))
        this.#applyEditable(this.getOptionCurrent('editable'))
        this.mousedown((event) => this.#startStep(event))
        this.mousemove((event) => this.#updateHover(this.#stepDirection(event)))
        this.mouseleave(() => this.#updateHover(undefined))
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        if (this.editing) {
            context.save()
            context.fillStyle = this.editingBackgroundColor()
            context.beginPath()
            context.roundRect(
                this.x(),
                this.y(),
                this.width(),
                this.height(),
                3
            )
            context.fill()
            context.restore()
        }
        if (this.getOptionCurrent('inputType') !== 'number') return
        this.#drawStepper(context)
    }

    #stepperBounds() {
        const width = Math.max(0, Math.min(this.stepperWidth(), this.width()))
        return {
            x: this.x() + this.width() - width,
            y: this.y(),
            width,
            height: this.height() / 2,
        }
    }

    #drawStepper(context: OffscreenCanvasRenderingContext2D) {
        const { x, y, width, height } = this.#stepperBounds()
        if (width === 0 || height <= 0) return
        const color = this.editing
            ? this.editingTextColor()
            : (this.stepperColor() ?? this.textColor())
        const hoverColor = this.editing
            ? color
            : (this.stepperHoverColor() ?? color)
        const dividerColor = this.editing
            ? undefined
            : this.stepperBorderColor()
        context.save()

        for (const direction of [1, -1] as const) {
            const top = direction === 1 ? y : y + height
            const pressed = direction === this.#pressedDirection
            const hovered = direction === this.#hoveredDirection
            if (pressed || hovered) {
                const background = this.editing
                    ? undefined
                    : pressed
                      ? (this.stepperPressedBackgroundColor() ??
                        this.stepperHoverBackgroundColor())
                      : this.stepperHoverBackgroundColor()
                context.save()
                context.fillStyle = background ?? hoverColor
                if (!background) context.globalAlpha *= pressed ? 0.2 : 0.12
                context.fillRect(x, top, width, height)
                context.restore()
            }

            const centerX = x + width / 2
            const centerY = top + height / 2
            const halfWidth = Math.min(5, width * 0.22)
            const baseOffset = Math.min(2, height * 0.13)
            const tipOffset = Math.min(3, height * 0.19)
            context.fillStyle = hovered || pressed ? hoverColor : color
            context.beginPath()
            context.moveTo(
                centerX - halfWidth,
                centerY + direction * baseOffset
            )
            context.lineTo(centerX, centerY - direction * tipOffset)
            context.lineTo(
                centerX + halfWidth,
                centerY + direction * baseOffset
            )
            context.closePath()
            context.fill()
        }

        context.strokeStyle = dividerColor ?? color
        if (!dividerColor) context.globalAlpha *= 0.24
        context.lineWidth = 0.6
        context.beginPath()
        context.moveTo(x, y)
        context.lineTo(x, y + height * 2)
        context.moveTo(x, y + height)
        context.lineTo(x + width, y + height)
        context.stroke()
        context.restore()
    }

    #stepDirection(event: MouseEvent): -1 | 1 | undefined {
        if (
            this.getOptionCurrent('inputType') !== 'number' ||
            this.getOptionCurrent('editable') === false
        )
            return
        const position = this.canvas?.getCursorPosition(event)
        const { x, y, width, height } = this.#stepperBounds()
        if (
            !position ||
            position.x < x ||
            position.x > x + width ||
            position.y < y ||
            position.y > y + height * 2
        )
            return
        return position.y < y + height ? 1 : -1
    }

    #updateHover(direction?: -1 | 1) {
        if (this.#hoveredDirection === direction) return
        this.#hoveredDirection = direction
        this.canvas?.demandInvoke(this)
    }

    #buildText() {
        const text = new TextBlock({
            color: DEFAULT_TEXT_COLOR,
            fontSize: DEFAULT_FONT_SIZE,
            editable: true,
            margin: this.textMargin(),
            fontFamily: this.fontFamily(),
            wrap: 'nowrap',
            onEditable: (block: TextBlock) => {
                if (!this.commitOnBlur()) this.#changeValue(block.text() ?? '')
            },
        })
        this.#text = text
        text.dblclick(() => this.#beginEditing())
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
        this.#text?.color(this.editing ? this.editingTextColor() : color)
    }

    #applyFontSize(size?: TextBlockOptions['fontSize']) {
        if (size === undefined) return
        this.#text?.fontSize(size)
    }

    #applyEditable(editable?: boolean) {
        if (editable === undefined) return
        if (!editable) {
            this.finishEditing(true)
            this.stopRepeating()
        }
        this.#text?.editable(editable)
    }

    #beginEditing() {
        if (!this.editable() || this.editing || !this.canvas) return
        this.#initialValue = toText(this.value())
        const events = new AbortController()
        this.#editEvents = events
        this.#text?.color(this.editingTextColor())
        this.canvas.demandInvoke(this)
        const surface = this.canvas.canvas
        const options = { capture: true, signal: events.signal }
        window.addEventListener(
            'mousedown',
            (event) => {
                if (
                    event.target !== surface ||
                    !this.#text?.checkInBound(event)
                )
                    this.finishEditing(true)
            },
            options
        )
        surface.addEventListener(
            'keydown',
            (event) => {
                if (event.key !== 'Enter' && event.key !== 'Escape') return
                event.preventDefault()
                event.stopImmediatePropagation()
                this.finishEditing(event.key === 'Enter')
            },
            options
        )
        surface.addEventListener(
            'blur',
            () => this.finishEditing(true),
            options
        )
        window.addEventListener('blur', () => this.finishEditing(true), options)
    }

    /** Finishes the current text edit, committing or discarding the draft. */
    finishEditing(commit = true) {
        if (!this.#editEvents) return
        this.#editEvents.abort()
        this.#editEvents = undefined
        const draft = this.#text?.text() ?? ''
        this.#text?.editable(false)
        if (commit) this.#changeValue(draft)
        else this.#changeValue(this.#initialValue)
        this.#text?.text(toText(this.value()))
        this.#text?.color(this.textColor())
        this.#text?.editable(this.editable())
        this.canvas?.demandInvoke(this)
    }

    #changeValue(value: string) {
        // Reading the accessor invokes its setter callback, which would replace
        // the draft while the native text editor still owns the caret.
        if (value === toText(this.getOptionCurrent('value'))) return
        this.value(value)
        this.canvas?.demandInvoke(this)
        this.onValueChange()?.(value)
    }

    #startStep(event: MouseEvent) {
        if (event.button !== 0) return
        const canvas = this.canvas
        const delta = this.#stepDirection(event)
        if (!canvas || delta === undefined) return
        this.finishEditing(true)
        this.stopRepeating()
        this.#pressedDirection = delta
        this.#updateHover(delta)
        canvas.demandInvoke(this)
        this.#stepBy(delta)
        const events = new AbortController()
        this.#holdEvents = events
        const options = { signal: events.signal }
        const stop = () => this.stopRepeating()
        window.addEventListener('mouseup', stop, options)
        window.addEventListener('blur', stop, options)
        window.addEventListener('pointercancel', stop, options)
        canvas.canvas.addEventListener(
            'mouseleave',
            () => {
                this.#updateHover(undefined)
                stop()
            },
            options
        )
        const repeat = () => {
            if (
                !canvas.canvas.isConnected ||
                !this.editable() ||
                this.hidden() ||
                this.inputType() !== 'number' ||
                this.canvas !== canvas ||
                !canvas.find({ nodeId: this.nodeId }).includes(this)
            ) {
                stop()
                return
            }
            this.#stepBy(delta)
            this.#repeatTimer = setTimeout(
                repeat,
                Math.max(16, this.repeatInterval())
            )
        }
        this.#repeatTimer = setTimeout(repeat, Math.max(0, this.repeatDelay()))
    }

    /** Stops a held stepper, for example when a containing panel closes. */
    stopRepeating() {
        clearTimeout(this.#repeatTimer)
        this.#repeatTimer = undefined
        if (this.#pressedDirection !== undefined) {
            this.#pressedDirection = undefined
            this.canvas?.demandInvoke(this)
        }
        if (this.#holdEvents) {
            this.#holdEvents.abort()
            if (this.nodeId !== undefined)
                this.canvas?.unregisterZIndex(this.nodeId)
            this.#holdEvents = undefined
        }
    }

    #stepBy(delta: number) {
        const current = Number(this.value())
        const next =
            (Number.isFinite(current) ? current : 0) + delta * this.step()
        const bounded = Math.max(
            this.min() ?? -Infinity,
            Math.min(this.max() ?? Infinity, next)
        )
        this.#changeValue(String(Number(bounded.toPrecision(15))))
    }
}

export interface InputBlock extends OwnOptionAccessors<
    InputBlockOptions,
    RectangleBlockOptions
> {}
