/**
 * The faceplate of the level controller of the mimic board.
 *
 * The faceplate is a panel of the mimic board, it is a rectangle of the
 * canvas with the blocks of the controls in it, so it needs no image and no
 * asset of its own. The panel can be dragged, the mode of the controller and
 * the setpoint of it can be changed.
 */
import {
    RectangleBlock,
    TextBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { PanelButtonBlock } from './PanelButtonBlock'
import { addTextProperty } from '../text'
import { scadaFont, scadaMonoFont, scadaTheme } from '../theme'

/**
 * The mode of a controller.
 */
export type ControlMode = 'auto' | 'manual'

export interface PidFaceplateBlockOptions extends RectangleBlockOptions {
    /**
     * The mode of the controller.
     */
    mode?: ControlMode
    /**
     * The setpoint of the controller, in percent.
     */
    setpoint?: number
    /**
     * The value the controller measures, in percent.
     */
    processValue?: number
    /**
     * The output of the controller, in percent.
     */
    output?: number
    /**
     * Whether the valve of the controller is open.
     */
    open?: boolean
    /**
     * The title of the faceplate.
     */
    title?: TextType
    /**
     * The name of the tag of the controller.
     */
    tag?: TextType
    /**
     * The function that is called when the mode of the controller changes.
     */
    onModeChange?: (mode: ControlMode) => void
    /**
     * The function that is called when the valve of the controller changes.
     */
    onOpenChange?: (open: boolean) => void
    /**
     * The function that is called when the setpoint of the controller
     * changes.
     */
    onSetpointChange?: (setpoint: number) => void
}

const PANEL_WIDTH = 150
const PANEL_HEIGHT = 172
const MARGIN = 10
const TITLE_TOP = 5
const TITLE_LINE = 15
const TITLE_SIZE = 11
const BUTTON_TOP = 36
const BUTTON_HEIGHT = 20
const BUTTON_GAP = 4
const ROW_TOP = 64
const ROW_STEP = 24
const LABEL_WIDTH = 24
const FIELD_WIDTH = 66
const FIELD_HEIGHT = 19
const OPEN_TOP = 140
const OPEN_WIDTH = 130
const VALUE_SIZE = 12
const LABEL_SIZE = 12

/**
 * A row of the faceplate, it holds a name and a value.
 */
interface FaceplateRow {
    /**
     * The name of the row.
     */
    label: TextBlock
    /**
     * The value of the row.
     */
    value: TextBlock
}

/**
 * The faceplate of the level controller of the mimic board.
 */
export class PidFaceplateBlock extends RectangleBlock<PidFaceplateBlockOptions> {
    #autoButton: PanelButtonBlock
    #manButton: PanelButtonBlock
    #openButton: PanelButtonBlock
    #rows: FaceplateRow[] = []

    constructor(options: PidFaceplateBlockOptions) {
        super(options)
        this.addProperty('mode', 'auto')
        this.addProperty('setpoint', 50)
        this.addProperty('processValue', 51.2)
        this.addProperty('output', 42.5)
        this.addProperty('open', true)
        addTextProperty(this, 'title', 'PID FACEPLATE:')
        addTextProperty(this, 'tag', 'LIC-101 (DRUM LEVEL)')
        this.addProperty('onModeChange', undefined)
        this.addProperty('onOpenChange', undefined)
        this.addProperty('onSetpointChange', undefined)
        if (this.options.get('width') === undefined) this.width(PANEL_WIDTH)
        if (this.options.get('height') === undefined) this.height(PANEL_HEIGHT)
        this.backgroundColor(scadaTheme.panel)
        this.borderRadius(4)

        // the mode of the controller
        const autoButton = new PanelButtonBlock({
            width: (PANEL_WIDTH - MARGIN * 2 - BUTTON_GAP) / 2,
            height: BUTTON_HEIGHT,
            label: 'AUTO',
            active: this.mode() === 'auto',
            position: 'absolute',
            onPress: () => this.#setMode('auto'),
        })
        const manButton = new PanelButtonBlock({
            width: (PANEL_WIDTH - MARGIN * 2 - BUTTON_GAP) / 2,
            height: BUTTON_HEIGHT,
            label: 'MAN',
            active: this.mode() === 'manual',
            position: 'absolute',
            onPress: () => this.#setMode('manual'),
        })
        this.#autoButton = autoButton
        this.#manButton = manButton
        this.addChild(autoButton)
        this.addChild(manButton)

        // the values of the controller
        const names = ['SP:', 'PV:', 'MV:']
        for (let index = 0; index < names.length; index++) {
            const label = new TextBlock({
                text: names[index],
                color: scadaTheme.text,
                fontFamily: scadaFont,
                fontSize: LABEL_SIZE,
                width: LABEL_WIDTH,
                height: 16,
                position: 'absolute',
            })
            const value = new TextBlock({
                text: '0.0%',
                color: scadaTheme.value,
                fontFamily: scadaMonoFont,
                fontSize: VALUE_SIZE,
                width: FIELD_WIDTH - 10,
                height: 16,
                position: 'absolute',
                editable: index === 0,
                onEditable: (block: TextBlock) =>
                    this.#applySetpoint(Number(block.text())),
            })
            this.addChild(label)
            this.addChild(value)
            this.#rows.push({ label, value })
        }

        // the valve of the controller
        const openButton = new PanelButtonBlock({
            width: OPEN_WIDTH,
            height: BUTTON_HEIGHT,
            label: 'OPEN',
            active: this.open(),
            position: 'absolute',
            onPress: () => this.#setOpen(!this.open()),
        })
        this.#openButton = openButton
        this.addChild(openButton)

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

        // the title of the faceplate
        context.save()
        context.fillStyle = scadaTheme.text
        context.font = `${TITLE_SIZE}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'top'
        context.fillText(this.title(), x + this.width() / 2, y + TITLE_TOP)
        context.fillText(
            this.tag(),
            x + this.width() / 2,
            y + TITLE_TOP + TITLE_LINE
        )
        context.restore()

        // the fields of the values
        context.save()
        context.fillStyle = scadaTheme.field
        for (let index = 0; index < this.#rows.length; index++) {
            const row = this.#rows[index]
            const fieldX = x + MARGIN + LABEL_WIDTH + 2
            const fieldY = y + ROW_TOP + index * ROW_STEP - 2
            context.beginPath()
            context.roundRect(fieldX, fieldY, FIELD_WIDTH, FIELD_HEIGHT, 3)
            context.fill()
        }
        context.restore()
    }

    updateCords(): void {
        super.updateCords()
        this.#placeChildren()
        this.#applyState()
    }

    /**
     * Places the controls of the faceplate in the panel.
     */
    #placeChildren() {
        const x = this.x()
        const y = this.y()
        const buttonWidth = (this.width() - MARGIN * 2 - BUTTON_GAP) / 2
        this.#autoButton.setOptionCurrent('x', x + MARGIN)
        this.#autoButton.setOptionCurrent('y', y + BUTTON_TOP)
        this.#autoButton.setOptionCurrent('width', buttonWidth)
        this.#manButton.setOptionCurrent(
            'x',
            x + MARGIN + buttonWidth + BUTTON_GAP
        )
        this.#manButton.setOptionCurrent('y', y + BUTTON_TOP)
        this.#manButton.setOptionCurrent('width', buttonWidth)
        for (let index = 0; index < this.#rows.length; index++) {
            const row = this.#rows[index]
            const rowY = y + ROW_TOP + index * ROW_STEP
            row.label.setOptionCurrent('x', x + MARGIN)
            row.label.setOptionCurrent('y', rowY)
            row.value.setOptionCurrent('x', x + MARGIN + LABEL_WIDTH + 8)
            row.value.setOptionCurrent('y', rowY)
        }
        this.#openButton.setOptionCurrent('x', x + MARGIN)
        this.#openButton.setOptionCurrent('y', y + OPEN_TOP)
        this.#openButton.setOptionCurrent('width', this.width() - MARGIN * 2)
    }

    /**
     * Sets the mode of the controller.
     */
    #setMode(mode: ControlMode) {
        if (this.mode() === mode) return
        this.set({ mode })
        this.onModeChange()?.(mode)
    }

    /**
     * Sets the valve of the controller.
     */
    #setOpen(open: boolean) {
        this.set({ open })
        this.onOpenChange()?.(open)
    }

    /**
     * Writes the setpoint of the controller.
     */
    #applySetpoint(setpoint: number) {
        if (!Number.isFinite(setpoint)) return
        const value = Math.min(100, Math.max(0, setpoint))
        if (this.setpoint() === value) return
        this.set({ setpoint: value })
        this.onSetpointChange()?.(value)
    }

    /**
     * Writes the state of the controller into the blocks of the faceplate.
     */
    #applyState() {
        const mode = this.mode()
        this.#autoButton.active(mode === 'auto')
        this.#manButton.active(mode === 'manual')
        const open = this.open()
        this.#openButton.active(open)
        this.#openButton.label(open ? 'OPEN' : 'CLOSED')
        const values = [
            `${this.setpoint().toFixed(1)}%`,
            `${this.processValue().toFixed(1)}%`,
            `${this.output().toFixed(1)}%`,
        ]
        for (let index = 0; index < this.#rows.length; index++)
            this.#writeText(this.#rows[index].value, values[index])
    }

    /**
     * Writes a text into a text block.
     *
     * The text of a block that is edited is the source of its value, so it
     * is only written when it is another one.
     */
    #writeText(block: TextBlock, text: string) {
        if (block.text() === text) return
        block.text(text)
    }
}

export interface PidFaceplateBlock extends OwnOptionAccessors<
    PidFaceplateBlockOptions,
    RectangleBlockOptions
> {}
