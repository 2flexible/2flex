/**
 * The panel of the burner of the mimic board.
 *
 * The panel is a rectangle of the canvas with the blocks of the status of
 * the burner in it, so it needs no image and no asset of its own. The panel
 * can be dragged.
 */
import {
    RectangleBlock,
    TextBlock,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { addTextProperty } from '../text'
import { scadaFont, scadaMonoFont, scadaTheme } from '../theme'

export interface BurnerPanelBlockOptions extends RectangleBlockOptions {
    /**
     * Whether the burner fires.
     */
    firing?: boolean
    /**
     * Whether the pilot flame of the burner burns.
     */
    pilotFlame?: boolean
    /**
     * The load of the burner, in percent.
     */
    firingRate?: number
    /**
     * The name of the burner.
     */
    title?: TextType
}

const PANEL_WIDTH = 262
const PANEL_HEIGHT = 52
const MARGIN = 7
const STATUS_WIDTH = 174
const RATE_WIDTH = 74
const BOX_HEIGHT = 40
const NAME_SIZE = 11
const VALUE_SIZE = 13
const LINE_TOP = 9
const LINE_STEP = 18

/**
 * The panel of the burner of the mimic board.
 */
export class BurnerPanelBlock extends RectangleBlock<BurnerPanelBlockOptions> {
    #statusName: TextBlock
    #statusValue: TextBlock
    #pilotName: TextBlock
    #pilotValue: TextBlock
    #rateLabel: TextBlock
    #rateValue: TextBlock

    constructor(options: BurnerPanelBlockOptions) {
        super(options)
        this.addProperty('firing', true)
        this.addProperty('pilotFlame', true)
        this.addProperty('firingRate', 76.4)
        addTextProperty(this, 'title', 'BURNER 1')
        if (this.options.get('width') === undefined) this.width(PANEL_WIDTH)
        if (this.options.get('height') === undefined) this.height(PANEL_HEIGHT)
        this.backgroundColor(scadaTheme.panel)
        this.borderRadius(4)

        // the status of the burner and the status of its pilot flame
        const statusName = new TextBlock({
            text: this.title(),
            color: scadaTheme.text,
            fontFamily: scadaFont,
            fontSize: NAME_SIZE,
            width: 60,
            height: 14,
            position: 'absolute',
        })
        const statusValue = new TextBlock({
            text: 'FIRING',
            color: scadaTheme.ok,
            fontFamily: scadaFont,
            fontSize: NAME_SIZE,
            width: 80,
            height: 14,
            position: 'absolute',
        })
        const pilotName = new TextBlock({
            text: 'PILOT FLAME:',
            color: scadaTheme.text,
            fontFamily: scadaFont,
            fontSize: NAME_SIZE,
            width: 76,
            height: 14,
            position: 'absolute',
        })
        const pilotValue = new TextBlock({
            text: 'DETECTED (UV)',
            color: scadaTheme.ok,
            fontFamily: scadaFont,
            fontSize: NAME_SIZE,
            width: 80,
            height: 14,
            position: 'absolute',
        })
        this.#statusName = statusName
        this.#statusValue = statusValue
        this.#pilotName = pilotName
        this.#pilotValue = pilotValue
        this.addChild(statusName)
        this.addChild(statusValue)
        this.addChild(pilotName)
        this.addChild(pilotValue)

        // the load of the burner
        const rateLabel = new TextBlock({
            text: 'FIRING RATE',
            color: scadaTheme.text,
            fontFamily: scadaFont,
            fontSize: NAME_SIZE,
            width: 80,
            height: 14,
            position: 'absolute',
        })
        this.#rateLabel = rateLabel
        this.addChild(rateLabel)
        const rateValue = new TextBlock({
            text: '0.0%',
            color: scadaTheme.text,
            fontFamily: scadaMonoFont,
            fontSize: VALUE_SIZE,
            width: 80,
            height: 16,
            position: 'absolute',
        })
        this.#rateValue = rateValue
        this.addChild(rateValue)

        // a panel is dragged, so it has to be selectable
        this.selectable(true)
        this.draggable(true)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const x = this.x()
        const y = this.y()

        // the boxes of the status
        context.save()
        context.fillStyle = '#1b1f26'
        context.beginPath()
        context.roundRect(x, y, STATUS_WIDTH, BOX_HEIGHT, 3)
        context.fill()
        context.beginPath()
        context.roundRect(x + STATUS_WIDTH + 6, y, RATE_WIDTH, BOX_HEIGHT, 3)
        context.fill()
        context.restore()
    }

    updateCords(): void {
        super.updateCords()
        this.#placeChildren()
        this.#applyState()
    }

    /**
     * Places the texts of the panel.
     */
    #placeChildren() {
        const x = this.x()
        const y = this.y()
        this.#statusName.setOptionCurrent('x', x + MARGIN)
        this.#statusName.setOptionCurrent('y', y + LINE_TOP)
        this.#statusValue.setOptionCurrent(
            'x',
            x + MARGIN + this.#statusName.width() + 4
        )
        this.#statusValue.setOptionCurrent('y', y + LINE_TOP)
        this.#pilotName.setOptionCurrent('x', x + MARGIN)
        this.#pilotName.setOptionCurrent('y', y + LINE_TOP + LINE_STEP)
        this.#pilotValue.setOptionCurrent(
            'x',
            x + MARGIN + this.#pilotName.width() + 4
        )
        this.#pilotValue.setOptionCurrent('y', y + LINE_TOP + LINE_STEP)
        const rateX = x + STATUS_WIDTH + 6 + MARGIN
        this.#rateLabel.setOptionCurrent('x', rateX)
        this.#rateLabel.setOptionCurrent('y', y + LINE_TOP)
        this.#rateValue.setOptionCurrent('x', rateX)
        this.#rateValue.setOptionCurrent('y', y + LINE_TOP + LINE_STEP)
    }

    /**
     * Writes the state of the burner into the blocks of the panel.
     */
    #applyState() {
        const firing = this.firing()
        this.#statusValue.color(firing ? scadaTheme.ok : scadaTheme.alarm)
        this.#statusValue.text(firing ? 'FIRING' : 'OFF')
        const pilot = this.pilotFlame()
        this.#pilotValue.color(pilot ? scadaTheme.ok : scadaTheme.alarm)
        this.#pilotValue.text(pilot ? 'DETECTED (UV)' : 'LOST (UV)')
        this.#rateValue.text(`${this.firingRate().toFixed(1)}%`)
    }
}

export interface BurnerPanelBlock extends OwnOptionAccessors<
    BurnerPanelBlockOptions,
    RectangleBlockOptions
> {}
