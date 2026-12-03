/**
 * The boiler drum of the mimic board.
 *
 * The vessel is drawn with the lines of the canvas, so the block needs no
 * image and no asset of its own. The level of the drum is an option of the
 * block, the water of it follows the level.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { LevelScaleBlock } from '../shapes/LevelScaleBlock'
import { addTextProperty } from '../text'
import { scadaFont, scadaTheme } from '../theme'

export interface BoilerDrumBlockOptions extends ShapeBlockOptions {
    /**
     * The level of the drum, in percent.
     */
    level?: number
    /**
     * The pressure of the steam of the drum.
     */
    pressure?: TextType
    /**
     * The level of the setpoint of the drum, in percent.
     */
    setpoint?: number
    /**
     * The level of the high point of the drum, in percent.
     */
    high?: number
    /**
     * The level of the low point of the drum, in percent.
     */
    low?: number
    /**
     * The colour of the value of the level.
     */
    valueColor?: ColorType
}

const DEFAULT_WIDTH = 400
const DEFAULT_HEIGHT = 205
const WINDOW_LEFT = 38
const WINDOW_RIGHT = 372
const WINDOW_TOP = 26
const WINDOW_BOTTOM = 160
const CAP_RADIUS = 18
const LEG_WIDTH = 26
const LEG_HEIGHT = 30
const LEG_INSET = 52
const TEXT_SIZE = 11
const BADGE_HEIGHT = 20
const SCALE_WIDTH = 74

/**
 * The boiler drum of the mimic board.
 */
export class BoilerDrumBlock extends ShapeBlock<BoilerDrumBlockOptions> {
    #scale: LevelScaleBlock

    constructor(options: BoilerDrumBlockOptions) {
        super(options)
        this.addProperty('level', 51.2)
        addTextProperty(this, 'pressure', '12.4')
        this.addProperty('setpoint', 50)
        this.addProperty('high', 80)
        this.addProperty('low', 20)
        this.addProperty('valueColor', scadaTheme.text)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)

        // the scale of the level is a block of its own, the drum places it
        const scale = new LevelScaleBlock({
            width: SCALE_WIDTH,
            height: WINDOW_BOTTOM - WINDOW_TOP,
            position: 'absolute',
        })
        this.#scale = scale
        this.addChild(scale)
    }

    updateCords(): void {
        super.updateCords()
        this.#placeScale()
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const width = this.width()
        const height = this.height()
        const windowLeft = x + WINDOW_LEFT
        const windowRight = x + WINDOW_RIGHT
        const windowTop = y + WINDOW_TOP
        const windowBottom = y + WINDOW_BOTTOM
        const windowHeight = windowBottom - windowTop

        context.save()
        context.lineJoin = 'round'

        // the shell of the drum
        const shell = context.createLinearGradient(x, 0, x + width, 0)
        shell.addColorStop(0, '#6f7880')
        shell.addColorStop(0.06, '#c8cfd6')
        shell.addColorStop(0.2, '#98a1ab')
        shell.addColorStop(0.5, '#7d868f')
        shell.addColorStop(0.82, '#6a737c')
        shell.addColorStop(0.95, '#b3bac2')
        shell.addColorStop(1, '#4a5158')
        context.fillStyle = shell
        context.beginPath()
        context.roundRect(x, y, width, height, [CAP_RADIUS, CAP_RADIUS, 8, 8])
        context.fill()

        // the legs of the drum
        context.fillStyle = '#3c434a'
        context.fillRect(x + LEG_INSET, y + height - 4, LEG_WIDTH, LEG_HEIGHT)
        context.fillRect(
            x + width - LEG_INSET - LEG_WIDTH,
            y + height - 4,
            LEG_WIDTH,
            LEG_HEIGHT
        )

        // the window of the drum, it shows the water and the steam
        context.fillStyle = '#0d1116'
        context.beginPath()
        context.roundRect(
            windowLeft,
            windowTop,
            windowRight - windowLeft,
            windowHeight,
            6
        )
        context.fill()

        // the water of the drum
        const level = Math.min(100, Math.max(0, this.level()))
        const waterTop = windowBottom - windowHeight * (level / 100)
        context.save()
        context.beginPath()
        context.roundRect(
            windowLeft,
            windowTop,
            windowRight - windowLeft,
            windowHeight,
            6
        )
        context.clip()
        const water = context.createLinearGradient(0, waterTop, 0, windowBottom)
        water.addColorStop(0, scadaTheme.waterLight)
        water.addColorStop(0.35, scadaTheme.water)
        water.addColorStop(1, '#123f7d')
        context.fillStyle = water
        context.fillRect(
            windowLeft,
            waterTop,
            windowRight - windowLeft,
            windowBottom - waterTop
        )
        context.restore()

        // the cap of the right end of the drum, it holds the tubes
        const capX = x + width - 30
        const cap = context.createLinearGradient(
            capX - 30,
            y,
            capX + 30,
            y + height
        )
        cap.addColorStop(0, '#5c3d24')
        cap.addColorStop(0.45, '#a8703f')
        cap.addColorStop(1, '#6b4527')
        context.fillStyle = cap
        context.beginPath()
        context.ellipse(
            capX,
            y + height / 2,
            30,
            (height - 16) / 2,
            0,
            0,
            Math.PI * 2
        )
        context.fill()

        // the line of the level of the drum
        context.strokeStyle = 'rgba(255, 255, 255, 0.85)'
        context.lineWidth = 1
        context.beginPath()
        context.moveTo(windowLeft, waterTop)
        context.lineTo(windowRight, waterTop)
        context.stroke()

        // the name of the pressure and its value
        context.textBaseline = 'middle'
        context.textAlign = 'left'
        context.fillStyle = scadaTheme.text
        context.font = `${TEXT_SIZE}px ${scadaFont}`
        const pressureLabel = 'STEAM PRESSURE:'
        context.fillText(pressureLabel, windowLeft + 14, windowTop + 14)
        const labelWidth = context.measureText(pressureLabel).width
        this.#drawBadge(
            context,
            windowLeft + 14 + labelWidth + 6,
            windowTop + 4,
            `${this.pressure()} bar`,
            scadaTheme.ok
        )

        // the name of the level and the arrow of it
        context.fillStyle = scadaTheme.waterLight
        context.font = `${TEXT_SIZE}px ${scadaFont}`
        context.fillText('DRUM LEVEL', windowLeft + 60, windowTop + 46)
        context.strokeStyle = scadaTheme.waterLight
        context.lineWidth = 1.4
        context.beginPath()
        context.moveTo(windowLeft + 148, windowTop + 52)
        context.lineTo(windowLeft + 148, windowTop + 30)
        context.stroke()
        context.fillStyle = scadaTheme.waterLight
        context.beginPath()
        context.moveTo(windowLeft + 148, windowTop + 26)
        context.lineTo(windowLeft + 144, windowTop + 34)
        context.lineTo(windowLeft + 152, windowTop + 34)
        context.closePath()
        context.fill()

        // the value of the level
        this.#drawBadge(
            context,
            windowLeft + 148,
            waterTop - 10,
            `${level.toFixed(1)}%`,
            this.valueColor(),
            'center'
        )

        // the setpoint of the level
        const setpoint = Math.min(100, Math.max(0, this.setpoint()))
        const setpointY = windowBottom - windowHeight * (setpoint / 100)
        context.fillStyle = scadaTheme.text
        context.font = `${TEXT_SIZE}px ${scadaFont}`
        context.fillText('SETPOINT', windowRight - 52, setpointY - 12)
        context.fillStyle = scadaTheme.alarm
        context.beginPath()
        context.moveTo(windowRight - 58, setpointY - 6)
        context.lineTo(windowRight - 48, setpointY)
        context.lineTo(windowRight - 58, setpointY + 6)
        context.closePath()
        context.fill()
        context.restore()
    }

    /**
     * Draws a badge that holds a value of the drum.
     */
    #drawBadge(
        context: OffscreenCanvasRenderingContext2D,
        x: number,
        y: number,
        text: string,
        color: string,
        align: 'left' | 'center' = 'left'
    ) {
        context.save()
        context.font = `bold ${TEXT_SIZE + 1}px ${scadaFont}`
        const width = context.measureText(text).width + 12
        const left = align === 'center' ? x - width / 2 : x
        context.fillStyle = 'rgba(12, 16, 21, 0.85)'
        context.beginPath()
        context.roundRect(left, y, width, BADGE_HEIGHT, 3)
        context.fill()
        context.fillStyle = color
        context.textAlign = 'left'
        context.textBaseline = 'middle'
        context.fillText(text, left + 6, y + BADGE_HEIGHT / 2 + 1)
        context.restore()
    }

    /**
     * Places the scale of the level in the window of the drum.
     */
    #placeScale() {
        this.#scale.setOptionCurrent('x', this.x() + WINDOW_RIGHT - 52)
        this.#scale.setOptionCurrent('y', this.y() + WINDOW_TOP)
        this.#scale.setOptionCurrent('high', this.high())
        this.#scale.setOptionCurrent('low', this.low())
        this.#scale.setOptionCurrent('value', this.level())
    }
}

export interface BoilerDrumBlock extends OwnOptionAccessors<
    BoilerDrumBlockOptions,
    ShapeBlockOptions
> {}
