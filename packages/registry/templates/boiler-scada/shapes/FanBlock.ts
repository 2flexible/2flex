/**
 * The forced draft fan of the mimic board.
 *
 * The fan is drawn with the lines of the canvas, so the block needs no image
 * and no asset of its own. The impeller of the fan turns while the fan runs,
 * the rotation of it is an animation.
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

export interface FanBlockOptions extends ShapeBlockOptions {
    /**
     * Whether the fan runs.
     */
    running?: boolean
    /**
     * The colour of the body of the fan.
     */
    color?: ColorType
    /**
     * The text under the fan.
     */
    label?: TextType
    /**
     * The size of the font of the text under the fan.
     */
    labelSize?: number
    /**
     * The number of turns of the impeller in a second.
     */
    rotationSpeed?: number
    /**
     * Whether a click starts and stops the fan.
     */
    toggleable?: boolean
}

const DEFAULT_WIDTH = 124
const BODY_HEIGHT = 80
const LABEL_HEIGHT = 17
const DEFAULT_LABEL_SIZE = 12
const HOUSING_CENTER_X = 44
const HOUSING_CENTER_Y = 38
const HOUSING_RADIUS = 24
const IMPELLER_SIZE = 34
const BLADE_COUNT = 6
const DUCT_TOP = 26
const DUCT_BOTTOM = 50
const DEFAULT_ROTATION_SPEED = 3

/**
 * The impeller of the fan, it is the part that turns.
 */
class FanImpellerBlock extends ShapeBlock {
    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const centerX = this.x() + this.width() / 2
        const centerY = this.y() + this.height() / 2
        const radius = this.width() / 2 - 2
        context.save()
        context.strokeStyle = scadaTheme.steelLight
        context.lineWidth = 2.5
        context.lineCap = 'round'
        for (let index = 0; index < BLADE_COUNT; index++) {
            const angle = (Math.PI * 2 * index) / BLADE_COUNT
            context.beginPath()
            context.moveTo(centerX, centerY)
            context.quadraticCurveTo(
                centerX + Math.cos(angle + 0.5) * radius * 0.6,
                centerY + Math.sin(angle + 0.5) * radius * 0.6,
                centerX + Math.cos(angle) * radius,
                centerY + Math.sin(angle) * radius
            )
            context.stroke()
        }
        context.fillStyle = scadaTheme.steelDark
        context.beginPath()
        context.arc(centerX, centerY, 4, 0, Math.PI * 2)
        context.fill()
        context.restore()
    }
}

/**
 * The forced draft fan of the mimic board.
 */
export class FanBlock extends ShapeBlock<FanBlockOptions> {
    #impeller: FanImpellerBlock
    #animation?: ReturnType<FanImpellerBlock['animate']>

    constructor(options: FanBlockOptions) {
        super(options)
        this.addProperty('running', true)
        this.addProperty('color', scadaTheme.steel)
        addTextProperty(this, 'label')
        this.addProperty('labelSize', DEFAULT_LABEL_SIZE)
        this.addProperty('rotationSpeed', DEFAULT_ROTATION_SPEED)
        this.addProperty('toggleable', true)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(BODY_HEIGHT + LABEL_HEIGHT)

        // the impeller is a child of the fan, so it turns around the centre
        // of the fan and it follows it when the fan is moved
        const impeller = new FanImpellerBlock({
            width: IMPELLER_SIZE,
            height: IMPELLER_SIZE,
            marginLeft: HOUSING_CENTER_X - IMPELLER_SIZE / 2,
            marginTop: HOUSING_CENTER_Y - IMPELLER_SIZE / 2,
        })
        this.#impeller = impeller
        this.addChild(impeller)
        this.#startImpeller()
        this.click(() => this.#toggle())
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()
        const centerX = x + HOUSING_CENTER_X
        const centerY = y + HOUSING_CENTER_Y
        const color = this.color()

        context.save()
        context.lineJoin = 'round'

        // the duct of the fan and the air preheater in it
        context.fillStyle = scadaTheme.steelDark
        context.fillRect(
            x + HOUSING_CENTER_X,
            y + DUCT_TOP,
            this.width() - HOUSING_CENTER_X,
            DUCT_BOTTOM - DUCT_TOP
        )
        context.fillStyle = color
        context.fillRect(
            x + HOUSING_CENTER_X + 4,
            y + DUCT_TOP + 4,
            this.width() - HOUSING_CENTER_X - 4,
            DUCT_BOTTOM - DUCT_TOP - 8
        )
        // the fins of the air preheater
        context.strokeStyle = scadaTheme.steelDark
        context.lineWidth = 1.5
        context.beginPath()
        for (let fin = 0; fin < 6; fin++) {
            const finX = x + HOUSING_CENTER_X + 12 + fin * 8
            context.moveTo(finX, y + DUCT_TOP + 5)
            context.lineTo(finX, y + DUCT_BOTTOM - 5)
        }
        context.stroke()

        // the base of the fan
        context.fillStyle = scadaTheme.steelDark
        context.beginPath()
        context.moveTo(centerX - HOUSING_RADIUS * 0.8, y + BODY_HEIGHT - 10)
        context.lineTo(centerX + HOUSING_RADIUS * 0.8, y + BODY_HEIGHT - 10)
        context.lineTo(centerX + HOUSING_RADIUS * 0.6, y + BODY_HEIGHT)
        context.lineTo(centerX - HOUSING_RADIUS * 0.6, y + BODY_HEIGHT)
        context.closePath()
        context.fill()

        // the housing of the fan
        context.fillStyle = color
        context.strokeStyle = scadaTheme.steelDark
        context.lineWidth = 1.5
        context.beginPath()
        context.arc(centerX, centerY, HOUSING_RADIUS, 0, Math.PI * 2)
        context.fill()
        context.stroke()
        // the mouth of the housing
        context.fillStyle = '#1b2027'
        context.beginPath()
        context.arc(centerX, centerY, HOUSING_RADIUS - 4, 0, Math.PI * 2)
        context.fill()

        // the intake of the fan, the arrow of the air that comes in
        context.fillStyle = scadaTheme.waterLight
        context.beginPath()
        context.moveTo(x, centerY - 6)
        context.lineTo(x + 16, centerY - 6)
        context.lineTo(x + 16, centerY - 12)
        context.lineTo(x + 30, centerY)
        context.lineTo(x + 16, centerY + 12)
        context.lineTo(x + 16, centerY + 6)
        context.lineTo(x, centerY + 6)
        context.closePath()
        context.fill()
        context.restore()

        // the text under the fan
        const label = this.label()
        if (!label) return
        context.save()
        context.fillStyle = scadaTheme.text
        context.font = `${this.labelSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'top'
        context.fillText(label, x + HOUSING_CENTER_X, y + BODY_HEIGHT + 1)
        context.restore()
    }

    /**
     * Starts the impeller of the fan.
     */
    #startImpeller() {
        const speed = this.rotationSpeed()
        const duration = speed > 0 ? 1000 / speed : 1000
        this.#animation = this.#impeller.animate({
            rotate: [0, Math.PI * 2],
            duration,
            iterations: Infinity,
            easing: 'linear',
            autoStart: this.running(),
        })
    }

    #toggle() {
        if (!this.toggleable()) return
        const running = !this.running()
        this.set({ running })
        const animation = this.#animation
        if (!animation) return
        if (running) this.#impeller.animationStart(animation)
        else this.#impeller.animationStop(animation)
    }
}

export interface FanBlock extends OwnOptionAccessors<
    FanBlockOptions,
    ShapeBlockOptions
> {}
