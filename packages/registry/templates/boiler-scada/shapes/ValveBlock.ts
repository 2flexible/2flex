/**
 * A valve of the mimic board.
 *
 * The valve is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. A click opens and closes it.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { addTextProperty } from '../text'
import { type Medium, mediumColors, scadaFont, scadaTheme } from '../theme'

/**
 * The kind of a valve.
 *
 * A manual valve has a handle, an actuated valve has a dome and a handwheel
 * valve has a wheel.
 */
export type ValveKind = 'manual' | 'actuated' | 'handwheel'

export interface ValveBlockOptions extends ShapeBlockOptions {
    /**
     * Whether the valve is open.
     */
    open?: boolean
    /**
     * The kind of the valve.
     */
    kind?: ValveKind
    /**
     * The medium the valve carries.
     *
     * The medium decides the colour of the valve while it is open.
     */
    medium?: Medium
    /**
     * The colour of the body of the valve.
     */
    bodyColor?: ColorType
    /**
     * The text under the valve.
     *
     * The text is the state of the valve when it is not given.
     */
    label?: TextType
    /**
     * The size of the font of the text under the valve.
     */
    labelSize?: number
    /**
     * Whether the text under the valve is drawn.
     */
    showLabel?: boolean
    /**
     * Whether a click opens and closes the valve.
     */
    toggleable?: boolean
}

const DEFAULT_WIDTH = 44
const BODY_RATIO = 0.55
const LABEL_HEIGHT = 16
const DEFAULT_LABEL_SIZE = 11
const MANUAL_HEIGHT = 10
const ACTUATED_HEIGHT = 22
const HANDWHEEL_HEIGHT = 26
const STEM_WIDTH = 3
const HANDLE_WIDTH = 14
const DOME_WIDTH = 22
const DOME_HEIGHT = 11
const WHEEL_RADIUS = 9
const OUTLINE_WIDTH = 1.4

/**
 * The height of the actuator of a kind of valve.
 */
const actuatorHeight = (kind: ValveKind, width: number): number => {
    const ratio = width / DEFAULT_WIDTH
    if (kind === 'actuated') return ACTUATED_HEIGHT * ratio
    if (kind === 'handwheel') return HANDWHEEL_HEIGHT * ratio
    return MANUAL_HEIGHT * ratio
}

/**
 * A valve of the mimic board.
 */
export class ValveBlock extends ShapeBlock<ValveBlockOptions> {
    constructor(options: ValveBlockOptions) {
        super(options)
        this.addProperty('open', false)
        this.addProperty('kind', 'manual')
        this.addProperty('medium', 'feedwater')
        this.addProperty('bodyColor', scadaTheme.steel)
        addTextProperty(this, 'label')
        this.addProperty('labelSize', DEFAULT_LABEL_SIZE)
        this.addProperty('showLabel', true)
        this.addProperty('toggleable', true)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(this.#height())
        this.click(() => this.#toggle())
    }

    /**
     * The height the valve needs for its body, its actuator and its text.
     */
    #height(): number {
        const width = this.width()
        const body = width * BODY_RATIO
        const actuator = actuatorHeight(this.kind(), width)
        return actuator + body + (this.showLabel() ? LABEL_HEIGHT : 0)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const kind = this.kind()
        const bodyHeight = width * BODY_RATIO
        const top = y + actuatorHeight(kind, width)
        const middle = top + bodyHeight / 2
        const center = x + width / 2
        const open = this.open()
        const accent = this.#accentColor()

        context.save()
        context.lineJoin = 'round'
        context.lineCap = 'round'

        // the body of the valve, it is two triangles that meet in the middle
        context.fillStyle = this.bodyColor()
        context.strokeStyle = open ? accent : scadaTheme.steelDark
        context.lineWidth = OUTLINE_WIDTH
        context.beginPath()
        context.moveTo(x, top)
        context.lineTo(center, middle)
        context.lineTo(x, top + bodyHeight)
        context.closePath()
        context.fill()
        context.stroke()
        context.beginPath()
        context.moveTo(x + width, top)
        context.lineTo(center, middle)
        context.lineTo(x + width, top + bodyHeight)
        context.closePath()
        context.fill()
        context.stroke()

        // the stem of the valve and its actuator
        context.strokeStyle = accent
        context.fillStyle = accent
        context.lineWidth = STEM_WIDTH
        context.beginPath()
        context.moveTo(center, top)
        context.lineTo(center, y + 2)
        context.stroke()

        if (kind === 'manual') {
            context.lineWidth = 2
            context.beginPath()
            context.moveTo(center - HANDLE_WIDTH / 2, y + 2)
            context.lineTo(center + HANDLE_WIDTH / 2, y + 2)
            context.stroke()
        } else if (kind === 'actuated') {
            // the dome of the diaphragm actuator
            context.beginPath()
            context.ellipse(
                center,
                y + 2,
                DOME_WIDTH / 2,
                DOME_HEIGHT,
                0,
                Math.PI,
                Math.PI * 2
            )
            context.fill()
            context.stroke()
        } else {
            // the wheel of a handwheel valve
            context.lineWidth = 2.5
            context.beginPath()
            context.arc(center, y + WHEEL_RADIUS, WHEEL_RADIUS, 0, Math.PI * 2)
            context.stroke()
            context.lineWidth = 1.5
            context.beginPath()
            for (const angle of [0, Math.PI / 2]) {
                const dx = Math.cos(angle) * WHEEL_RADIUS
                const dy = Math.sin(angle) * WHEEL_RADIUS
                context.moveTo(center - dx, y + WHEEL_RADIUS - dy)
                context.lineTo(center + dx, y + WHEEL_RADIUS + dy)
            }
            context.stroke()
        }

        // the text under the valve
        if (!this.showLabel()) {
            context.restore()
            return
        }
        const label = this.label() ?? (open ? 'OPEN' : 'CLOSED')
        context.fillStyle = accent
        context.font = `${this.labelSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'top'
        context.fillText(label, center, top + bodyHeight + 1)
        context.restore()
    }

    /**
     * The colour of the actuator and of the text of the valve.
     */
    #accentColor(): string {
        if (!this.open()) return scadaTheme.steelDark
        return mediumColors[this.medium()]
    }

    #toggle() {
        if (!this.toggleable()) return
        this.set({ open: !this.open() })
    }
}

export interface ValveBlock extends OwnOptionAccessors<
    ValveBlockOptions,
    ShapeBlockOptions
> {}
