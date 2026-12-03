/**
 * A button of a panel of the mimic board.
 *
 * The button is a rectangle of the canvas with a text in it, so the block
 * needs no image and no asset of its own. A click presses it.
 */
import {
    RectangleBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
    type TextType,
} from '@2flexible/2flex'
import { addTextProperty } from '../text'
import { scadaFont, scadaTheme } from '../theme'

export interface PanelButtonBlockOptions extends RectangleBlockOptions {
    /**
     * The text of the button.
     */
    label?: TextType
    /**
     * The colour of the text of the button.
     */
    labelColor?: ColorType
    /**
     * The size of the font of the text of the button.
     */
    labelSize?: number
    /**
     * Whether the button is pressed.
     *
     * A pressed button is the one that is active, it is the one the screen
     * shows with the colour of the active state.
     */
    active?: boolean
    /**
     * The colour of the background of a pressed button.
     */
    activeColor?: ColorType
    /**
     * The colour of the background of a button that is not pressed.
     */
    inactiveColor?: ColorType
    /**
     * The function that is called when the button is pressed.
     */
    onPress?: () => void
}

const DEFAULT_LABEL_SIZE = 13

/**
 * A button of a panel of the mimic board.
 */
export class PanelButtonBlock extends RectangleBlock<PanelButtonBlockOptions> {
    constructor(options: PanelButtonBlockOptions) {
        super(options)
        addTextProperty(this, 'label')
        this.addProperty('onPress', undefined)
        this.addProperty('labelColor', scadaTheme.text)
        this.addProperty('labelSize', DEFAULT_LABEL_SIZE)
        this.addProperty('active', false)
        this.addProperty('activeColor', '#25c8e8')
        this.addProperty('inactiveColor', '#242a31')
        this.click(() => this.#press())
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const label = this.label()
        if (!label) return
        const active = this.active()
        context.save()
        context.fillStyle = active ? this.activeColor() : this.inactiveColor()
        context.beginPath()
        context.roundRect(this.x(), this.y(), this.width(), this.height(), 3)
        context.fill()
        context.fillStyle = active ? '#0d1116' : this.labelColor()
        context.font = `${this.labelSize()}px ${scadaFont}`
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText(
            label,
            this.x() + this.width() / 2,
            this.y() + this.height() / 2 + 1
        )
        context.restore()
    }

    #press() {
        this.onPress()?.()
    }
}

export interface PanelButtonBlock extends OwnOptionAccessors<
    PanelButtonBlockOptions,
    RectangleBlockOptions
> {}
