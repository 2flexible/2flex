import { type ShapeBlockOptions } from '@2flexible/2flex'
import {
    HandwheelValveBlock,
    type HandwheelPalette,
    type HandwheelValveOptions,
} from '../utilities/HandwheelValveBlock'

export interface RedHandwheelValveBlockOptions
    extends ShapeBlockOptions, HandwheelValveOptions {}

const RED_WHEEL = {
    edge: '#3b080d',
    cap: [
        [0, '#650c10'],
        [0.25, '#830b10'],
        [0.43, '#c84c50'],
        [0.58, '#a32226'],
        [0.85, '#770b0d'],
        [1, '#6d0c10'],
    ],
    capHighlight: 'rgba(255,156,164,0.30)',
    hub: [
        [0, '#721416'],
        [0.13, '#65090c'],
        [0.41, '#991d21'],
        [0.66, '#7b0d10'],
        [0.91, '#5f080b'],
        [1, '#691115'],
    ],
    hubGlow: 'rgba(223,59,63,0.58)',
    hubShade: [
        [0, 'rgba(64,0,4,0.57)'],
        [1, 'rgba(64,0,4,0)'],
    ],
    hubSeam: '#43080d',
    rim: [
        [0, '#9d232b'],
        [0.015, '#ca3d46'],
        [0.044, '#a4171d'],
        [0.075, '#69090a'],
        [0.12, '#68090b'],
        [0.245, '#8a1114'],
        [0.32, '#ac1f23'],
        [0.4, '#d33e46'],
        [0.45, '#d7464c'],
        [0.48, '#eb7379'],
        [0.51, '#ed777b'],
        [0.545, '#d3444a'],
        [0.6, '#bc1b20'],
        [0.73, '#9a1316'],
        [0.84, '#8c1013'],
        [0.925, '#730c0d'],
        [0.974, '#af282f'],
        [1, '#c83b44'],
    ],
    rimShade: [
        [0, 'rgba(255,168,177,0.28)'],
        [0.18, 'rgba(81,0,4,0.29)'],
        [0.42, 'rgba(81,0,4,0)'],
        [0.76, 'rgba(81,0,4,0)'],
        [0.87, 'rgba(255,101,112,0.11)'],
        [0.91, 'rgba(81,0,4,0.55)'],
        [1, 'rgba(34,0,3,0.71)'],
    ],
    rimGlow: 'rgba(255,167,170,0.27)',
    rimHighlight: [
        [0, '#d5656d'],
        [0.18, '#ec858c'],
        [0.3, '#c35053'],
        [0.49, '#ef9399'],
        [0.64, '#c95056'],
        [0.79, '#e5828b'],
        [1, '#ad3238'],
    ],
    rimCrease: '#651014',
    rimSeam: 'rgba(61,0,4,0.73)',
} satisfies HandwheelPalette

/** Draws a red handwheel valve with a steel stem and two flanged ports. */
export class RedHandwheelValveBlock extends HandwheelValveBlock {
    constructor(options: RedHandwheelValveBlockOptions) {
        super(options, {
            bounds: { x: 769, y: 255, width: 1214, height: 1028 },
            stem: 'steel',
            wheel: RED_WHEEL,
        })
    }
}
