/**
 * A dial gauge of the mimic board.
 *
 * The gauge is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. The needle follows the value of the gauge.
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

export interface GaugeBlockOptions extends ShapeBlockOptions {
    /**
     * The value the needle shows.
     */
    value?: number
    /**
     * The value of the gauge when its needle is at the start of the scale.
     */
    min?: number
    /**
     * The value of the gauge when its needle is at the end of the scale.
     */
    max?: number
    /**
     * The colour of the face of the gauge.
     */
    faceColor?: ColorType
    /**
     * The colour of the needle of the gauge.
     */
    needleColor?: ColorType
    /**
     * The text under the gauge.
     */
    label?: TextType
    /**
     * The size of the font of the text under the gauge.
     */
    labelSize?: number
}

const DEFAULT_SIZE = 42
const STEM_HEIGHT = 12
const LABEL_HEIGHT = 16
const DEFAULT_LABEL_SIZE = 11
const TICK_COUNT = 9
const BEZEL_WIDTH = 3
const START_ANGLE = Math.PI * 0.75
const SWEEP_ANGLE = Math.PI * 1.5

/**
 * A dial gauge of the mimic board.
 */
export class GaugeBlock extends ShapeBlock<GaugeBlockOptions> {
    constructor(options: GaugeBlockOptions) {
        super(options)
        this.addProperty('value', 0)
        this.addProperty('min', 0)
        this.addProperty('max', 16)
        this.addProperty('faceColor', '#e8e6df')
        this.addProperty('needleColor', '#d8342c')
        addTextProperty(this, 'label')
        this.addProperty('labelSize', DEFAULT_LABEL_SIZE)
        if (this.options.get('width') === undefined) this.width(DEFAULT_SIZE)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_SIZE + STEM_HEIGHT + LABEL_HEIGHT)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const size = this.width()
        const centerX = x + size / 2
        const centerY = y + size / 2
        const radius = size / 2 - BEZEL_WIDTH

        context.save()
        context.lineCap = 'butt'

        // the stem of the gauge
        context.fillStyle = scadaTheme.steel
        context.fillRect(centerX - 3, y + size - 2, 6, STEM_HEIGHT)
        context.fillStyle = scadaTheme.steelDark
        context.fillRect(centerX - 5, y + size + STEM_HEIGHT - 4, 10, 4)

        // the bezel of the gauge
        context.fillStyle = scadaTheme.steelDark
        context.beginPath()
        context.arc(centerX, centerY, radius + BEZEL_WIDTH, 0, Math.PI * 2)
        context.fill()

        // the face of the gauge
        context.fillStyle = this.faceColor()
        context.beginPath()
        context.arc(centerX, centerY, radius, 0, Math.PI * 2)
        context.fill()

        // the scale of the gauge
        context.strokeStyle = '#2b3038'
        context.lineWidth = 1.2
        context.beginPath()
        for (let tick = 0; tick < TICK_COUNT; tick++) {
            const angle = START_ANGLE + (SWEEP_ANGLE * tick) / (TICK_COUNT - 1)
            const inner = radius - (tick % 2 === 0 ? 7 : 4)
            context.moveTo(
                centerX + Math.cos(angle) * inner,
                centerY + Math.sin(angle) * inner
            )
            context.lineTo(
                centerX + Math.cos(angle) * (radius - 2),
                centerY + Math.sin(angle) * (radius - 2)
            )
        }
        context.stroke()

        // the needle of the gauge
        const angle = this.#needleAngle()
        context.strokeStyle = this.needleColor()
        context.lineWidth = 2
        context.lineCap = 'round'
        context.beginPath()
        context.moveTo(
            centerX - Math.cos(angle) * radius * 0.2,
            centerY - Math.sin(angle) * radius * 0.2
        )
        context.lineTo(
            centerX + Math.cos(angle) * (radius - 4),
            centerY + Math.sin(angle) * (radius - 4)
        )
        context.stroke()
        context.fillStyle = this.needleColor()
        context.beginPath()
        context.arc(centerX, centerY, 3, 0, Math.PI * 2)
        context.fill()
        context.restore()

        // the text under the gauge
        const label = this.label()
        if (!label) return
        context.save()
        context.fillStyle = scadaTheme.text
        context.font = `${this.labelSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'top'
        context.fillText(label, centerX, y + size + STEM_HEIGHT + 1)
        context.restore()
    }

    /**
     * The angle of the needle of the gauge.
     */
    #needleAngle(): number {
        const min = this.min()
        const max = this.max()
        const value = this.value()
        const range = max - min
        const ratio = range === 0 ? 0 : (value - min) / range
        const clamped = Math.min(1, Math.max(0, ratio))
        return START_ANGLE + SWEEP_ANGLE * clamped
    }
}

export interface GaugeBlock extends OwnOptionAccessors<
    GaugeBlockOptions,
    ShapeBlockOptions
> {}
