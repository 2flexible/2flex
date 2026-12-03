/**
 * The burner of the mimic board.
 *
 * The burner is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. The flame of it is a block of its own, it
 * burns while the burner fires.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { FlameBlock } from '../shapes/FlameBlock'
import { scadaFont, scadaTheme } from '../theme'

export interface BurnerBlockOptions extends ShapeBlockOptions {
    /**
     * Whether the burner fires.
     */
    firing?: boolean
    /**
     * The text under the burner.
     */
    label?: TextType
    /**
     * The size of the font of the text under the burner.
     */
    labelSize?: number
    /**
     * The colour of the body of the burner.
     */
    color?: ColorType
    /**
     * The colour of the fuel that comes into the burner.
     */
    fuelColor?: ColorType
}

const DEFAULT_WIDTH = 250
const DEFAULT_HEIGHT = 92
const LABEL_HEIGHT = 16
const DEFAULT_LABEL_SIZE = 12
const BODY_WIDTH = 58
const BODY_HEIGHT = 40
const TUBE_LEFT = 50
const TUBE_RIGHT = 150
const TUBE_HEIGHT = 36
const FLAME_MARGIN = 146
const FLAME_MARGIN_TOP = 2
const FUEL_ARROW = 26

/**
 * The burner of the mimic board.
 */
export class BurnerBlock extends ShapeBlock<BurnerBlockOptions> {
    #flame: FlameBlock

    constructor(options: BurnerBlockOptions) {
        super(options)
        this.addProperty('firing', true)
        this.addProperty('label', 'BURNER')
        this.addProperty('labelSize', DEFAULT_LABEL_SIZE)
        this.addProperty('color', scadaTheme.steel)
        this.addProperty('fuelColor', scadaTheme.value)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT + LABEL_HEIGHT)

        // the flame is a block of its own, it flickers while the burner fires
        const flame = new FlameBlock({
            width: 150,
            height: 48,
            marginLeft: FLAME_MARGIN,
            marginTop: FLAME_MARGIN_TOP,
        })
        this.#flame = flame
        this.addChild(flame)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const height = this.height() - LABEL_HEIGHT
        const color = this.color()

        context.save()
        context.lineJoin = 'round'

        // the fuel that comes into the burner
        const fuelY = y + height - 16
        context.fillStyle = this.fuelColor()
        context.beginPath()
        context.moveTo(x, fuelY - 5)
        context.lineTo(x + FUEL_ARROW - 8, fuelY - 5)
        context.lineTo(x + FUEL_ARROW - 8, fuelY - 11)
        context.lineTo(x + FUEL_ARROW, fuelY)
        context.lineTo(x + FUEL_ARROW - 8, fuelY + 11)
        context.lineTo(x + FUEL_ARROW - 8, fuelY + 5)
        context.lineTo(x, fuelY + 5)
        context.closePath()
        context.fill()

        // the tube of the burner
        const tubeTop = y + (height - TUBE_HEIGHT) / 2 - 10

        // the body of the burner, it hangs under the tube
        const bodyTop = tubeTop + TUBE_HEIGHT - 6
        const gradient = context.createLinearGradient(x, 0, x + BODY_WIDTH, 0)
        gradient.addColorStop(0, '#4c545c')
        gradient.addColorStop(0.3, '#b7bec6')
        gradient.addColorStop(0.65, '#818a94')
        gradient.addColorStop(1, '#3a4149')
        context.fillStyle = gradient
        context.beginPath()
        context.roundRect(x, bodyTop, BODY_WIDTH, BODY_HEIGHT, 6)
        context.fill()
        const tube = context.createLinearGradient(
            0,
            tubeTop,
            0,
            tubeTop + TUBE_HEIGHT
        )
        tube.addColorStop(0, '#3f464e')
        tube.addColorStop(0.25, '#c3cad2')
        tube.addColorStop(0.6, '#8d959e')
        tube.addColorStop(1, '#454c54')
        context.fillStyle = tube
        context.beginPath()
        context.roundRect(
            x + TUBE_LEFT,
            tubeTop,
            TUBE_RIGHT - TUBE_LEFT,
            TUBE_HEIGHT,
            8
        )
        context.fill()
        context.strokeStyle = scadaTheme.steelDark
        context.lineWidth = 1.2
        context.stroke()
        // the rings of the tube
        context.strokeStyle = 'rgba(40, 46, 53, 0.85)'
        context.lineWidth = 3
        context.beginPath()
        for (let ring = 1; ring <= 3; ring++) {
            const ringX = x + TUBE_LEFT + ((TUBE_RIGHT - TUBE_LEFT) * ring) / 4
            context.moveTo(ringX, tubeTop + 1)
            context.lineTo(ringX, tubeTop + TUBE_HEIGHT - 1)
        }
        context.stroke()

        // the flame of the burner
        this.#flame.hidden(!this.firing())
        context.restore()
        if (!this.firing()) return

        // the text under the burner
        const label = this.label()
        if (!label) return
        context.save()
        context.fillStyle = scadaTheme.text
        context.font = `${this.labelSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'top'
        context.fillText(
            label,
            x + (TUBE_LEFT + TUBE_RIGHT) / 2,
            y + height + 1
        )
        context.restore()
    }
}

export interface BurnerBlock extends OwnOptionAccessors<
    BurnerBlockOptions,
    ShapeBlockOptions
> {}
