/**
 * The tags of the boiler and the values they show.
 *
 * The values are the ones of the mimic board, a project reads them from its
 * own source and writes them into the screen.
 */

/**
 * A tag of the boiler.
 */
export interface BoilerTag {
    /**
     * The name of the tag, it is the name the screen shows.
     */
    tag: string
    /**
     * The value of the tag.
     */
    value: string
    /**
     * The unit of the value.
     */
    unit?: string
    /**
     * The colour of the value.
     */
    color?: string
}

/**
 * The tags of the boiler with the values of the mimic board.
 */
export const boilerTags: Record<string, BoilerTag> = {
    'FT-101': { tag: 'FT-101', value: '12.5', unit: 't/h' },
    'PT-104': { tag: 'PT-104', value: '12.4', unit: 'bar' },
    'TT-105': { tag: 'TT-105', value: '232', unit: '°C' },
    'LT-101': { tag: 'LT-101', value: '51.2', unit: '%' },
    'LIC-101': { tag: 'LIC-101', value: '51.2', unit: '%' },
    'DA-LEVEL': { tag: 'DA LEVEL', value: '68.2', unit: '%' },
    'DA-TEMP': { tag: 'DA TEMP', value: '92.4', unit: '°C' },
    'STEAM-PRESSURE': {
        tag: 'STEAM PRESSURE',
        value: '12.4',
        unit: 'bar',
        color: '#3ddc84',
    },
    'FIRING-RATE': { tag: 'FIRING RATE', value: '76.4', unit: '%' },
    VFBR: { tag: 'VFBR', value: '48', unit: '%' },
    VFD: { tag: 'VFD', value: 'OPEN' },
    'FD-SPEED': { tag: '45.2', value: '45.2', unit: 'Hz', color: '#7fd6e8' },
    'ECON-IN': { tag: 'IN', value: '195', unit: '°C' },
    'ECON-OUT': { tag: 'OUT', value: '132', unit: '°C' },
    O2: { tag: 'O2', value: '3.2', unit: '%', color: '#3ddc84' },
    'STK-01': { tag: 'STK-01', value: '' },
}
