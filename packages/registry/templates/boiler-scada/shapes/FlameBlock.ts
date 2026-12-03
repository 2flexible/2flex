/**
 * The flame of the burner of the mimic board.
 *
 * The flame is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. The flame flickers, the flicker is an
 * animation of the flicker of the flame.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'

export interface FlameBlockOptions extends ShapeBlockOptions {
    /**
     * Whether the flame burns.
     */
    lit?: boolean
    /**
     * The colour of the outer flame.
     */
    outerColor?: ColorType
    /**
     * The colour of the inner flame.
     */
    innerColor?: ColorType
    /**
     * The flicker of the flame.
     *
     * The value is between zero and one, the animation of the flame moves it.
     */
    flicker?: number
    /**
     * The duration of one flicker of the flame.
     */
    flickerDuration?: number
}

const DEFAULT_WIDTH = 96
const DEFAULT_HEIGHT = 40
const DEFAULT_FLICKER_DURATION = 620
const BASE_RATIO = 0.24

/**
 * The flame of the burner of the mimic board.
 */
export class FlameBlock extends ShapeBlock<FlameBlockOptions> {
    constructor(options: FlameBlockOptions) {
        super(options)
        this.addProperty('lit', true)
        this.addProperty('outerColor', '#f0801c')
        this.addProperty('innerColor', '#3aa0ea')
        this.addProperty('flicker', 0.6)
        this.addProperty('flickerDuration', DEFAULT_FLICKER_DURATION)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.#startFlicker()
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        if (!this.lit()) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const height = this.height()
        const flicker = this.flicker()
        // the flame grows and shrinks with the flicker
        const stretch = 0.86 + flicker * 0.18
        const baseY = y + height
        const baseHalf = width * BASE_RATIO
        const centerX = x + width / 2
        // the flame leans to the side with the flicker
        const sway = (flicker - 0.5) * width * 0.12

        context.save()
        context.globalAlpha = this.globalAlpha() ?? 1

        // the outer flame
        const outer = context.createLinearGradient(
            centerX,
            baseY,
            centerX,
            y + height * (1 - stretch)
        )
        outer.addColorStop(0, '#f5c518')
        outer.addColorStop(0.45, this.outerColor())
        outer.addColorStop(1, 'rgba(224, 67, 28, 0.15)')
        context.fillStyle = outer
        context.beginPath()
        context.moveTo(centerX - baseHalf, baseY)
        context.quadraticCurveTo(
            centerX - baseHalf * 1.5,
            baseY - height * 0.5 * stretch,
            centerX + sway,
            baseY - height * stretch
        )
        context.quadraticCurveTo(
            centerX + baseHalf * 1.5,
            baseY - height * 0.5 * stretch,
            centerX + baseHalf,
            baseY
        )
        context.closePath()
        context.fill()

        // the inner flame
        const inner = context.createLinearGradient(
            centerX,
            baseY,
            centerX,
            baseY - height * 0.7 * stretch
        )
        inner.addColorStop(0, '#dff3ff')
        inner.addColorStop(0.5, this.innerColor())
        inner.addColorStop(1, 'rgba(58, 160, 234, 0)')
        context.fillStyle = inner
        context.beginPath()
        context.moveTo(centerX - baseHalf * 0.45, baseY)
        context.quadraticCurveTo(
            centerX - baseHalf * 0.8,
            baseY - height * 0.32 * stretch,
            centerX + sway * 0.6,
            baseY - height * 0.68 * stretch
        )
        context.quadraticCurveTo(
            centerX + baseHalf * 0.8,
            baseY - height * 0.32 * stretch,
            centerX + baseHalf * 0.45,
            baseY
        )
        context.closePath()
        context.fill()
        context.restore()
    }

    /**
     * Starts the flicker of the flame.
     */
    #startFlicker() {
        this.animate({
            flicker: [0.15, 1, 0.45, 0.85, 0.3],
            duration: this.flickerDuration(),
            iterations: Infinity,
            direction: 'alternate',
            easing: 'ease-in-out',
            autoStart: true,
        })
    }
}

export interface FlameBlock extends OwnOptionAccessors<
    FlameBlockOptions,
    ShapeBlockOptions
> {}
