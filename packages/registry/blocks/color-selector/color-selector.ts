import {
    RectangleBlock,
    ShapeBlock,
    type ColorType,
    type RectangleBlockOptions,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import { InputBlock } from '../input/input'

export interface ColorSelectorBlockOptions extends RectangleBlockOptions {
    /** The selected CSS color. */
    value?: ColorType
    /** The color of the hex value displayed beside the swatch. */
    textColor?: ColorType
    /** The background of the expanded picker. */
    panelColor?: ColorType
    /** Whether the user can open the picker. */
    editable?: boolean
    /** Called when the user commits a new color. */
    onValueChange?: (value: string) => void
}

const panelWidth = 224
const panelHeight = 218
const inset = 12
const trackWidth = panelWidth - 2 * inset
const planeHeight = 112
const spectrum = ['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#f00']
const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** A canvas color picker with a saturation plane, hue slider and hex input. */
export class ColorSelectorBlock extends RectangleBlock<ColorSelectorBlockOptions> {
    #panel: ShapeBlock
    #hex: InputBlock
    #events?: AbortController
    #drag?: 'plane' | 'hue'
    #hue = 0
    #saturation = 0
    #brightness = 0
    #alpha = 255
    #preview = '#000000'

    constructor(options: ColorSelectorBlockOptions) {
        super({
            width: 144,
            height: 32,
            backgroundColor: '#f1f5f9',
            borderRadius: 7,
            ...options,
        })
        this.addProperty(
            'value',
            '#000000',
            false,
            undefined,
            (block: ColorSelectorBlock, value: unknown) => {
                if (typeof value === 'string' && CSS.supports('color', value))
                    return value
                return block.getOptionCurrent('value') ?? '#000000'
            }
        )
        this.addProperty('textColor', '#18212f')
        this.addProperty('panelColor', '#ffffff')
        this.addProperty('editable', true)
        this.addProperty('onValueChange', undefined)
        this.#panel = new ShapeBlock({
            position: 'absolute',
            width: panelWidth,
            height: panelHeight,
            hidden: true,
            zIndex: 1000,
        })
        this.#panel.draw((context) => this.#drawPanel(context))
        this.#hex = new InputBlock({
            position: 'absolute',
            width: trackWidth,
            height: 32,
            hidden: true,
            zIndex: 1001,
            fontSize: 13,
            fontFamily: 'monospace',
            backgroundColor: '#f1f5f9',
            textColor: '#18212f',
            borderRadius: 6,
            commitOnBlur: true,
            onValueChange: (value) => {
                if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) {
                    this.#commit(value)
                }
                this.#readColor()
            },
        })
        this.addChild(this.#panel)
        this.addChild(this.#hex)
        this.click((event) => {
            if (this.#events && this.#panel.checkInBound(event)) return
            if (this.#events) this.close()
            else this.open()
            if (!this.selectable()) {
                queueMicrotask(() => {
                    if (this.nodeId !== undefined)
                        this.canvas?.unregisterZIndex(this.nodeId)
                })
            }
        })
    }

    /** Whether the pointer is over the expanded color panel. */
    containsPanel(event: MouseEvent) {
        return this.opened && this.#panel.checkInBound(event)
    }

    get opened() {
        return !!this.#events
    }

    draw() {
        super.draw()
        const context = this.context
        if (!context) return
        const height = this.height()
        const size = Math.min(height - 10, this.width() - 10, 22)
        if (size <= 0) return
        const x = this.x() + 6
        const y = this.y() + (height - size) / 2
        const color = this.#drag ? this.#preview : this.value()
        context.save()
        context.beginPath()
        context.roundRect(x, y, size, size, 4)
        context.fillStyle = color
        context.fill()
        context.strokeStyle = '#94a3b866'
        context.stroke()
        if (this.width() > size + 32) {
            context.fillStyle = this.textColor()
            context.textBaseline = 'middle'
            context.font = '12px monospace'
            context.fillText(
                color,
                x + size + 8,
                y + size / 2,
                this.width() - size - 22
            )
        }
        context.restore()
    }

    #readColor() {
        const context = new OffscreenCanvas(1, 1).getContext('2d')!
        context.fillStyle = this.value()
        context.fillRect(0, 0, 1, 1)
        const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data
        const max = Math.max(red, green, blue)
        const delta = max - Math.min(red, green, blue)
        this.#brightness = max / 255
        this.#saturation = max ? delta / max : 0
        this.#alpha = alpha
        if (delta) {
            const sector =
                max === red
                    ? (green - blue) / delta
                    : max === green
                      ? 2 + (blue - red) / delta
                      : 4 + (red - green) / delta
            this.#hue = ((sector + 6) % 6) / 6
        }
        this.#preview = this.#color()
        this.#hex.value(this.#preview)
        this.canvas?.demandInvoke(this.#panel)
    }

    #color() {
        const channel = (offset: number) => {
            const k = (offset + this.#hue * 6) % 6
            const value =
                this.#brightness *
                (1 - this.#saturation * clamp(Math.min(k, 4 - k)))
            return Math.round(value * 255)
        }
        const bytes = [channel(5), channel(3), channel(1)]
        if (this.#alpha !== 255) bytes.push(this.#alpha)
        return (
            '#' +
            bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')
        )
    }

    #drawPanel(context: OffscreenCanvasRenderingContext2D) {
        context.save()
        context.translate(this.#panel.x(), this.#panel.y())
        context.fillStyle = this.panelColor()
        context.beginPath()
        context.roundRect(0, 0, panelWidth, panelHeight, 10)
        context.fill()
        context.strokeStyle = '#94a3b877'
        context.stroke()
        context.translate(inset, inset)
        context.fillStyle = 'hsl(' + this.#hue * 360 + ' 100% 50%)'
        context.fillRect(0, 0, trackWidth, planeHeight)
        const white = context.createLinearGradient(0, 0, trackWidth, 0)
        white.addColorStop(0, '#fff')
        white.addColorStop(1, '#fff0')
        context.fillStyle = white
        context.fillRect(0, 0, trackWidth, planeHeight)
        const black = context.createLinearGradient(0, 0, 0, planeHeight)
        black.addColorStop(0, '#0000')
        black.addColorStop(1, '#000')
        context.fillStyle = black
        context.fillRect(0, 0, trackWidth, planeHeight)
        const hue = context.createLinearGradient(0, 0, trackWidth, 0)
        spectrum.forEach((color, i) => hue.addColorStop(i / 6, color))
        context.fillStyle = hue
        context.fillRect(0, 124, trackWidth, 16)
        this.#marker(
            context,
            this.#saturation * trackWidth,
            (1 - this.#brightness) * planeHeight
        )
        this.#marker(context, this.#hue * trackWidth, 132)
        context.fillStyle = this.textColor()
        context.font = '11px system-ui'
        context.fillText('Hex', 0, 158)
        context.restore()
    }

    #marker(context: OffscreenCanvasRenderingContext2D, x: number, y: number) {
        context.beginPath()
        context.arc(x, y, 6, 0, Math.PI * 2)
        context.lineWidth = 3
        context.strokeStyle = '#0008'
        context.stroke()
        context.lineWidth = 2
        context.strokeStyle = '#fff'
        context.stroke()
    }

    #commit(color: string) {
        if (color === this.value()) return
        this.set({ value: color })
        this.onValueChange()?.(color)
    }

    #move(event: MouseEvent) {
        const point = this.canvas?.getCursorPosition(event)
        if (!point || !this.#drag) return
        const x = clamp((point.x - this.#panel.x() - inset) / trackWidth)
        if (this.#drag === 'hue') this.#hue = x
        else {
            this.#saturation = x
            this.#brightness =
                1 - clamp((point.y - this.#panel.y() - inset) / planeHeight)
        }
        this.#preview = this.#color()
        this.#hex.value(this.#preview)
        this.canvas?.demandInvoke(this.#panel)
        this.canvas?.demandInvoke(this)
    }

    /** Opens the picker within the visible canvas viewport. */
    open() {
        const canvas = this.canvas
        if (!canvas || this.#events || !this.editable()) return
        const { tx, ty, scale } = canvas.view
        const left = -tx / scale
        const top = -ty / scale
        const right = left + canvas.width / scale
        const bottom = top + canvas.height / scale
        const x = Math.max(left, Math.min(this.x(), right - panelWidth))
        const below = this.y() + this.height() + 4
        const y =
            below + panelHeight <= bottom
                ? below
                : Math.max(top, this.y() - panelHeight - 4)
        this.#readColor()
        this.#panel.set({ x, y, hidden: false })
        this.#hex.set({ x: x + inset, y: y + 174, hidden: false })
        this.#events = new AbortController()
        const options = { capture: true, signal: this.#events.signal }
        window.addEventListener(
            'mousedown',
            (event) => {
                if (
                    event.target !== canvas.canvas ||
                    !this.#panel.checkInBound(event)
                ) {
                    if (
                        event.target !== canvas.canvas ||
                        !this.checkInBound(event)
                    )
                        this.close()
                    return
                }
                if (this.#hex.checkInBound(event)) return
                this.#hex.finishEditing(true)
                event.stopImmediatePropagation()
                const point = canvas.getCursorPosition(event)
                const offset = point.y - this.#panel.y() - inset
                if (offset >= 0 && offset <= planeHeight) this.#drag = 'plane'
                if (offset >= 120 && offset <= 144) this.#drag = 'hue'
                this.#move(event)
            },
            options
        )
        window.addEventListener(
            'mousemove',
            (event) => {
                if (!this.#drag) return
                event.stopImmediatePropagation()
                this.#move(event)
            },
            options
        )
        window.addEventListener(
            'mouseup',
            () => {
                if (!this.#drag) return
                this.#drag = undefined
                this.#commit(this.#preview)
                canvas.demandInvoke(this)
            },
            options
        )
        window.addEventListener(
            'keydown',
            (event) => {
                if (event.key !== 'Escape' || this.#hex.editing) return
                event.preventDefault()
                event.stopImmediatePropagation()
                this.close()
            },
            options
        )
        window.addEventListener('blur', () => this.close(), options)
    }

    /** Closes the picker and releases its temporary mouse listeners. */
    close() {
        if (!this.#events) return
        this.#events.abort()
        this.#events = undefined
        this.#drag = undefined
        this.#hex.finishEditing(true)
        this.#panel.set({ hidden: true })
        this.#hex.set({ hidden: true })
        this.canvas?.demandInvoke(this)
    }
}

export interface ColorSelectorBlock extends OwnOptionAccessors<
    ColorSelectorBlockOptions,
    RectangleBlockOptions
> {}
