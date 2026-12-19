import { type ShapeBlockOptions } from '@2flexible/2flex'
import {
    HandwheelValveBlock,
    type HandwheelPalette,
    type HandwheelValveOptions,
} from '../utilities/HandwheelValveBlock'

export interface GreenHandwheelValveBlockOptions
    extends ShapeBlockOptions, HandwheelValveOptions {}

const GREEN_WHEEL = {
    edge: '#14241a',
    cap: [
        [0, '#284830'],
        [0.19, '#31593a'],
        [0.43, '#659a70'],
        [0.55, '#4d805a'],
        [0.71, '#315f3c'],
        [0.87, '#294d32'],
        [1, '#446850'],
    ],
    capHighlight: 'rgba(171,210,185,0.42)',
    hub: [
        [0, '#3a6944'],
        [0.09, '#2d5536'],
        [0.33, '#3c7448'],
        [0.42, '#629569'],
        [0.59, '#3d7847'],
        [0.81, '#284f34'],
        [0.94, '#2b5536'],
        [1, '#4b7754'],
    ],
    hubGlow: 'rgba(139,184,143,0.33)',
    hubShade: [
        [0, 'rgba(13,35,21,0.69)'],
        [1, 'rgba(13,35,21,0)'],
    ],
    hubSeam: '#203d2c',
    rim: [
        [0, '#609269'],
        [0.02, '#518953'],
        [0.034, '#48834d'],
        [0.075, '#2b5032'],
        [0.127, '#2f5a37'],
        [0.232, '#376e41'],
        [0.3, '#3d7845'],
        [0.355, '#518b56'],
        [0.422, '#579060'],
        [0.46, '#72a778'],
        [0.487, '#83b58e'],
        [0.507, '#7eb087'],
        [0.535, '#689f70'],
        [0.605, '#427e49'],
        [0.7, '#3a7543'],
        [0.84, '#37663c'],
        [0.945, '#2c5437'],
        [0.981, '#4f8456'],
        [1, '#599264'],
    ],
    rimShade: [
        [0, 'rgba(212,242,218,0.31)'],
        [0.17, 'rgba(25,56,31,0.18)'],
        [0.38, 'rgba(25,56,31,0)'],
        [0.7, 'rgba(25,56,31,0)'],
        [0.87, 'rgba(174,215,182,0.12)'],
        [0.91, 'rgba(12,43,20,0.45)'],
        [1, 'rgba(13,35,21,0.72)'],
    ],
    rimGlow: 'rgba(179,213,182,0.20)',
    rimHighlight: [
        [0, '#709f77'],
        [0.18, '#96c09a'],
        [0.3, '#6d9b72'],
        [0.49, '#9dc4a3'],
        [0.64, '#6b9a72'],
        [0.79, '#a0c8ac'],
        [1, '#5c8764'],
    ],
    rimCrease: '#243f2b',
    rimSeam: 'rgba(15,38,22,0.78)',
} satisfies HandwheelPalette

/** Draws a green handwheel valve with a brass stem and two flanged ports. */
export class GreenHandwheelValveBlock extends HandwheelValveBlock {
    constructor(options: GreenHandwheelValveBlockOptions) {
        super(options, {
            bounds: { x: 801, y: 162, width: 1150, height: 1135 },
            stem: 'brass',
            wheel: GREEN_WHEEL,
        })
    }
}
