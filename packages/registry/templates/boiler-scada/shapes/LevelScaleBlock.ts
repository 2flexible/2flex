/**
 * The scale of the level of the boiler drum.
 *
 * The scale is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. It shows the high point, the low point and
 * the level of the drum.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'
import { scadaFont, scadaTheme } from '../theme'

export interface LevelScaleBlockOptions extends ShapeBlockOptions {
    /**
     * The level of the high point, in percent.
     */
    high?: number
    /**
     * The level of the low point, in percent.
     */
    low?: number
    /**
     * The level of the drum, in percent.
     */
    value?: number
    /**
     * The colour of the high point and of the low point.
     */
    markColor?: ColorType
    /**
     * The colour of the level of the drum.
     */
    valueColor?: ColorType
    /**
     * Whether the names of the points are drawn.
     */
    labels?: boolean
}

const DEFAULT_WIDTH = 74
const MARK_SIZE = 7
const LINE_OFFSET = 12
const DEFAULT_LABEL_SIZE = 12
const DOT_GAP = 5

/**
 * The scale of the level of the boiler drum.
 */
export class LevelScaleBlock extends ShapeBlock<LevelScaleBlockOptions> {
    constructor(options: LevelScaleBlockOptions) {
        super(options)
        this.addProperty('high', 80)
        this.addProperty('low', 20)
        this.addProperty('value', 50)
        this.addProperty('markColor', scadaTheme.ok)
        this.addProperty('valueColor', scadaTheme.waterLight)
        this.addProperty('labels', true)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined) this.height(150)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const height = this.height()
        const lineX = x + LINE_OFFSET

        context.save()
        context.lineCap = 'butt'

        // the dotted line of the scale
        context.strokeStyle = 'rgba(230, 237, 245, 0.55)'
        context.lineWidth = 1.5
        context.setLineDash([2, DOT_GAP])
        context.beginPath()
        context.moveTo(lineX, y)
        context.lineTo(lineX, y + height)
        context.stroke()
        context.setLineDash([])

        // the high point and the low point
        this.#drawMark(
            context,
            this.#place(this.high()),
            this.markColor(),
            'HIGH'
        )
        this.#drawMark(
            context,
            this.#place(this.low()),
            this.markColor(),
            'LOW'
        )

        // the level of the drum
        const valueY = this.#place(this.value())
        context.fillStyle = this.valueColor()
        context.beginPath()
        context.moveTo(lineX - 1, valueY)
        context.lineTo(lineX - MARK_SIZE - 1, valueY - MARK_SIZE / 2)
        context.lineTo(lineX - MARK_SIZE - 1, valueY + MARK_SIZE / 2)
        context.closePath()
        context.fill()
        context.restore()
    }

    /**
     * Draws a point of the scale with its name.
     */
    #drawMark(
        context: OffscreenCanvasRenderingContext2D,
        place: number,
        color: string,
        name: string
    ) {
        const x = this.x()
        const lineX = x + LINE_OFFSET
        context.fillStyle = color
        context.beginPath()
        context.moveTo(lineX - 1, place)
        context.lineTo(lineX - MARK_SIZE - 1, place - MARK_SIZE / 2)
        context.lineTo(lineX - MARK_SIZE - 1, place + MARK_SIZE / 2)
        context.closePath()
        context.fill()
        if (!this.labels()) return
        context.fillStyle = color
        context.font = `${DEFAULT_LABEL_SIZE}px ${scadaFont}`
        context.textAlign = 'left'
        context.textBaseline = 'middle'
        context.fillText(name, lineX + 4, place)
    }

    /**
     * The place of a level on the scale.
     */
    #place(level: number): number {
        const height = this.height()
        const ratio = Math.min(100, Math.max(0, level)) / 100
        return this.y() + height - height * ratio
    }
}

export interface LevelScaleBlock extends OwnOptionAccessors<
    LevelScaleBlockOptions,
    ShapeBlockOptions
> {}
