/**
 * A pump of the mimic board.
 *
 * The pump is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. A click starts and stops it.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { addTextProperty } from '../text'
import { scadaFont, scadaTheme } from '../theme'

export interface PumpBlockOptions extends ShapeBlockOptions {
    /**
     * Whether the pump runs.
     */
    running?: boolean
    /**
     * Whether the pump is the duty pump.
     *
     * The duty pump is the one that runs, it is the one that glows.
     */
    duty?: boolean
    /**
     * The colour of the body of the pump.
     */
    color?: ColorType
    /**
     * The text under the pump.
     */
    label?: TextType
    /**
     * The size of the font of the text under the pump.
     */
    labelSize?: number
    /**
     * Whether a click starts and stops the pump.
     */
    toggleable?: boolean
}

const DEFAULT_WIDTH = 62
const BODY_HEIGHT = 56
const LABEL_HEIGHT = 17
const DEFAULT_LABEL_SIZE = 12
const VOLUTE_RADIUS = 21
const PIPE_WIDTH = 9
const FLANGE = 4
const STOP_RADIUS = 13
const TRIANGLE_SIZE = 9

/**
 * A pump of the mimic board.
 */
export class PumpBlock extends ShapeBlock<PumpBlockOptions> {
    constructor(options: PumpBlockOptions) {
        super(options)
        this.addProperty('running', false)
        this.addProperty('duty', false)
        this.addProperty('color', '#8f9aa6')
        addTextProperty(this, 'label')
        this.addProperty('labelSize', DEFAULT_LABEL_SIZE)
        this.addProperty('toggleable', true)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(BODY_HEIGHT + LABEL_HEIGHT)
        this.click(() => this.#toggle())
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const running = this.running()
        const color = this.color()
        const centerX = x + width / 2
        const centerY = y + BODY_HEIGHT / 2

        context.save()
        context.lineJoin = 'round'

        // the glow of a pump that runs, it marks the duty pump
        if (running && this.duty()) {
            const glow = context.createRadialGradient(
                centerX,
                centerY,
                VOLUTE_RADIUS * 0.4,
                centerX,
                centerY,
                VOLUTE_RADIUS * 1.9
            )
            glow.addColorStop(0, 'rgba(61, 220, 132, 0.55)')
            glow.addColorStop(1, 'rgba(61, 220, 132, 0)')
            context.fillStyle = glow
            context.beginPath()
            context.arc(centerX, centerY, VOLUTE_RADIUS * 1.9, 0, Math.PI * 2)
            context.fill()
        }

        // the base of the pump
        context.fillStyle = scadaTheme.steelDark
        context.beginPath()
        context.moveTo(centerX - VOLUTE_RADIUS * 0.9, y + BODY_HEIGHT - 8)
        context.lineTo(centerX + VOLUTE_RADIUS * 0.9, y + BODY_HEIGHT - 8)
        context.lineTo(centerX + VOLUTE_RADIUS * 0.7, y + BODY_HEIGHT)
        context.lineTo(centerX - VOLUTE_RADIUS * 0.7, y + BODY_HEIGHT)
        context.closePath()
        context.fill()

        // the suction of the pump
        context.fillStyle = color
        context.fillRect(
            x,
            centerY - PIPE_WIDTH / 2,
            centerX - VOLUTE_RADIUS + 2,
            PIPE_WIDTH
        )

        // the discharge of the pump
        const dischargeX = centerX - VOLUTE_RADIUS * 0.72
        context.fillRect(
            dischargeX,
            y,
            PIPE_WIDTH + 2,
            centerY - VOLUTE_RADIUS * 0.5 - y
        )
        // the flange of the discharge
        context.fillRect(dischargeX - FLANGE, y, PIPE_WIDTH + 2 + FLANGE * 2, 4)

        // the body of the pump
        context.fillStyle = color
        context.strokeStyle = scadaTheme.steelDark
        context.lineWidth = 1.5
        context.beginPath()
        context.arc(centerX, centerY, VOLUTE_RADIUS, 0, Math.PI * 2)
        context.fill()
        context.stroke()
        // the light on the body of the pump
        context.strokeStyle = 'rgba(255, 255, 255, 0.35)'
        context.lineWidth = 3
        context.beginPath()
        context.arc(
            centerX,
            centerY,
            VOLUTE_RADIUS - 5,
            Math.PI * 0.9,
            Math.PI * 1.7
        )
        context.stroke()

        // the sign of the pump, a triangle when it runs and a ring when it
        // stands still
        const signColor = running ? scadaTheme.ok : scadaTheme.alarm
        context.strokeStyle = signColor
        context.fillStyle = signColor
        context.lineWidth = 2
        context.beginPath()
        context.arc(centerX, centerY, STOP_RADIUS, 0, Math.PI * 2)
        context.stroke()
        if (running) {
            context.beginPath()
            context.moveTo(centerX - TRIANGLE_SIZE / 2, centerY - TRIANGLE_SIZE)
            context.lineTo(centerX + TRIANGLE_SIZE, centerY)
            context.lineTo(centerX - TRIANGLE_SIZE / 2, centerY + TRIANGLE_SIZE)
            context.closePath()
            context.fill()
        } else {
            context.fillRect(
                centerX - TRIANGLE_SIZE / 2,
                centerY - TRIANGLE_SIZE / 2,
                TRIANGLE_SIZE,
                TRIANGLE_SIZE
            )
        }
        context.restore()

        // the text under the pump
        const label = this.label()
        if (!label) return
        context.save()
        context.fillStyle = running ? scadaTheme.text : scadaTheme.textDim
        context.font = `${this.labelSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'top'
        context.fillText(label, centerX, y + BODY_HEIGHT + 1)
        context.restore()
    }

    #toggle() {
        if (!this.toggleable()) return
        this.set({ running: !this.running() })
    }
}

export interface PumpBlock extends OwnOptionAccessors<
    PumpBlockOptions,
    ShapeBlockOptions
> {}
