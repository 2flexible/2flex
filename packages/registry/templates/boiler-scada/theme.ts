/**
 * The colours, the fonts and the sizes of the boiler screen.
 *
 * The screen is a dark mimic board, every colour of it comes from here, so a
 * project can change the look of the whole screen in one place.
 */

/**
 * The medium a pipe carries.
 *
 * The value is the name of the line colour key of the mimic board.
 */
export type Medium = 'coldWater' | 'feedwater' | 'steam' | 'fuel' | 'flueGas'

/**
 * The colour of every medium.
 */
export const mediumColors: Record<Medium, string> = {
    coldWater: '#25c8e8',
    feedwater: '#3ddc84',
    steam: '#e8433c',
    fuel: '#f2c437',
    flueGas: '#f08a3c',
}

/**
 * The colour of a medium that carries nothing.
 */
export const idleMediumColors: Record<Medium, string> = {
    coldWater: '#2b6f7d',
    feedwater: '#2c6b45',
    steam: '#7d3733',
    fuel: '#7a6722',
    flueGas: '#7a4c26',
}

/**
 * The palette of the screen.
 */
export const scadaTheme = {
    /**
     * The colour of the background of the screen.
     */
    background: '#0b0f14',
    /**
     * The colour of the background of a panel.
     */
    panel: '#39404a',
    /**
     * The colour of the background of the header of a panel.
     */
    panelHeader: '#2c323a',
    /**
     * The colour of the border of a panel.
     */
    panelBorder: '#4d5762',
    /**
     * The colour of the field of a value.
     */
    field: '#1c2128',
    /**
     * The colour of the text of a tag.
     */
    text: '#e6edf5',
    /**
     * The colour of the text that is not important.
     */
    textDim: '#8d99a6',
    /**
     * The colour of the value of an instrument.
     */
    value: '#d8cd72',
    /**
     * The colour of a line that is open.
     */
    ok: '#3ddc84',
    /**
     * The colour of a line that needs attention.
     */
    warn: '#f2a03c',
    /**
     * The colour of a line that is closed.
     */
    alarm: '#e8433c',
    /**
     * The colour of the steel of a vessel.
     */
    steel: '#9aa3ad',
    /**
     * The colour of the shadow of the steel of a vessel.
     */
    steelDark: '#5d666f',
    /**
     * The colour of the light on the steel of a vessel.
     */
    steelLight: '#d3d9df',
    /**
     * The colour of the water of a vessel.
     */
    water: '#1f6fd0',
    /**
     * The colour of the light on the water of a vessel.
     */
    waterLight: '#3aa0ea',
} as const

/**
 * The family of the font of the screen.
 *
 * The mimic board uses a narrow sans, the stack falls back to the fonts of
 * the system when the narrow one is not there.
 */
export const scadaFont =
    "'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif"

/**
 * The family of the font of a value of a panel.
 */
export const scadaMonoFont =
    "'Consolas', 'Roboto Mono', 'SF Mono', Menlo, monospace"

/**
 * The size of the text of a tag.
 */
export const TAG_FONT_SIZE = 13

/**
 * The size of the text of a value.
 */
export const VALUE_FONT_SIZE = 14

/**
 * The size of the text of a label of the screen.
 */
export const LABEL_FONT_SIZE = 13
