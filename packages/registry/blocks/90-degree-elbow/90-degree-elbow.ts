import { type ShapeBlockOptions } from '@2flexible/2flex'
import {
    PipeFittingBlock,
    type PipeFittingGeometry,
    type PipeFittingOptions,
} from '../utilities/PipeFittingBlock'
import {
    curvedPipeBody,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface NinetyDegreeElbowBlockOptions
    extends ShapeBlockOptions, PipeFittingOptions {
    /** Preview brightness by flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<'right' | 'bottom', number>>
}

const GEOMETRY = {
    bounds: { x: 714, y: 91, width: 1354, height: 1355 },
    flanges: {
        bottom: {
            x: 1095,
            y: 1444,
            angle: Math.PI / 2,
            half: 378,
            depth: 232,
            neckHalf: 278.5,
            direction: -1,
        },
        right: {
            x: 2065,
            y: 463,
            angle: 0,
            half: 369,
            depth: 225,
            neckHalf: 270,
        },
    },
    water: {
        opening:
            'M881 1112 C866 658 1084 296 1553 254 H1737 L1801 458 L1724 668 H1620 C1405 676 1307 801 1307 1059 V1112 L1096 1197 Z',
        bounds: { left: 878, top: 254, right: 1801, bottom: 1197 },
        level: 493,
        current: [1700, 492, 1278, 511, 1061, 643, 1080, 1149],
    },
} satisfies PipeFittingGeometry

const drawBody = curvedPipeBody(
    {
        start: [817, 1232],
        segments: [
            [817, 1170, 816, 1113, 817, 1048],
            [821, 484, 1126, 193, 1607, 193],
            [1691, 193, 1774, 193, 1856, 193],
        ],
    },
    {
        start: [1374, 1232],
        segments: [
            [1374, 1164, 1374, 1113, 1374, 1054],
            [1375, 810, 1478, 733, 1690, 733],
            [1748, 732, 1802, 733, 1856, 733],
        ],
    }
)

/** Draws a flanged 90-degree elbow with an optional animated water cutaway. */
export class NinetyDegreeElbowBlock extends PipeFittingBlock {
    constructor(options: NinetyDegreeElbowBlockOptions) {
        super(options, GEOMETRY)
    }

    drawFittingBody(
        context: OffscreenCanvasRenderingContext2D,
        stops: GradientStop[]
    ): void {
        drawBody(context, stops)
    }
}
