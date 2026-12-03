/**
 * The deaerator of the mimic board.
 *
 * The vessel is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. The level of the vessel is an option of the
 * block, the water of it follows the level.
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

export interface DeaeratorBlockOptions extends ShapeBlockOptions {
    /**
     * The level of the vessel, in percent.
     */
    level?: number
    /**
     * The temperature of the water of the vessel.
     */
    temperature?: TextType
    /**
     * The text under the vessel.
     */
    label?: TextType
    /**
     * The size of the font of the text under the vessel.
     */
    labelSize?: number
    /**
     * The colour of the level of the vessel.
     */
    valueColor?: ColorType
}

const DEFAULT_WIDTH = 78
const DEFAULT_HEIGHT = 158
const LABEL_HEIGHT = 18
const DEFAULT_LABEL_SIZE = 13
const DOME_HEIGHT = 22
const BOTTOM_RADIUS = 12
const DISPLAY_WIDTH = 58
const DISPLAY_HEIGHT = 46
const WATER_TOP_INSET = 6

/**
 * The deaerator of the mimic board.
 */
export class DeaeratorBlock extends ShapeBlock<DeaeratorBlockOptions> {
    constructor(options: DeaeratorBlockOptions) {
        super(options)
        this.addProperty('level', 68.2)
        addTextProperty(this, 'temperature', '92.4')
        addTextProperty(this, 'label', 'DEAERATOR')
        this.addProperty('labelSize', DEFAULT_LABEL_SIZE)
        this.addProperty('valueColor', scadaTheme.text)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT + LABEL_HEIGHT)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const height = this.height() - LABEL_HEIGHT
        const bottom = y + height

        context.save()
        context.lineJoin = 'round'

        // the shell of the vessel
        const shell = context.createLinearGradient(x, 0, x + width, 0)
        shell.addColorStop(0, '#3f464e')
        shell.addColorStop(0.22, '#c3cad2')
        shell.addColorStop(0.5, '#9aa3ad')
        shell.addColorStop(0.78, '#6d757e')
        shell.addColorStop(1, '#333a41')
        context.fillStyle = shell
        context.beginPath()
        context.moveTo(x, y + DOME_HEIGHT)
        context.quadraticCurveTo(x, y, x + width / 2, y)
        context.quadraticCurveTo(x + width, y, x + width, y + DOME_HEIGHT)
        context.lineTo(x + width, bottom - BOTTOM_RADIUS)
        context.quadraticCurveTo(
            x + width,
            bottom,
            x + width - BOTTOM_RADIUS,
            bottom
        )
        context.lineTo(x + BOTTOM_RADIUS, bottom)
        context.quadraticCurveTo(x, bottom, x, bottom - BOTTOM_RADIUS)
        context.closePath()
        context.fill()

        // the water of the vessel, it is held by the shell
        const level = Math.min(100, Math.max(0, this.level()))
        const waterTop =
            y + DOME_HEIGHT + (height - DOME_HEIGHT) * (1 - level / 100)
        context.save()
        context.clip()
        const water = context.createLinearGradient(0, waterTop, 0, bottom)
        water.addColorStop(0, scadaTheme.waterLight)
        water.addColorStop(1, scadaTheme.water)
        context.fillStyle = water
        context.fillRect(
            x,
            waterTop,
            width,
            bottom - waterTop + WATER_TOP_INSET
        )
        // the light on the water
        context.fillStyle = 'rgba(255, 255, 255, 0.18)'
        context.fillRect(x, waterTop, width, 2)
        context.restore()

        // the level of the vessel
        context.strokeStyle = 'rgba(255, 255, 255, 0.8)'
        context.lineWidth = 1
        context.beginPath()
        context.moveTo(x + 2, waterTop)
        context.lineTo(x + width - 2, waterTop)
        context.stroke()

        // the display of the level and of the temperature
        const displayX = x + (width - DISPLAY_WIDTH) / 2
        const displayY = y + DOME_HEIGHT + 34
        context.fillStyle = 'rgba(12, 16, 21, 0.82)'
        context.beginPath()
        context.roundRect(displayX, displayY, DISPLAY_WIDTH, DISPLAY_HEIGHT, 4)
        context.fill()
        context.strokeStyle = 'rgba(230, 237, 245, 0.25)'
        context.lineWidth = 1
        context.stroke()

        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillStyle = this.valueColor()
        context.font = `bold 14px ${scadaFont}`
        context.fillText(
            `${level.toFixed(1)}%`,
            displayX + DISPLAY_WIDTH / 2,
            displayY + 14
        )
        context.fillStyle = scadaTheme.value
        context.font = `bold 14px ${scadaFont}`
        context.fillText(
            `${this.temperature()}°C`,
            displayX + DISPLAY_WIDTH / 2,
            displayY + 32
        )
        context.restore()

        // the text under the vessel
        const label = this.label()
        if (!label) return
        context.save()
        context.fillStyle = scadaTheme.text
        context.font = `${this.labelSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'top'
        context.fillText(label, x + width / 2, bottom + 2)
        context.restore()
    }
}

export interface DeaeratorBlock extends OwnOptionAccessors<
    DeaeratorBlockOptions,
    ShapeBlockOptions
> {}
