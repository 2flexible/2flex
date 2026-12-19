import { type ShapeBlockOptions } from '@2flexible/2flex'
import {
    PipeFittingBlock,
    type PipeFittingGeometry,
    type PipeFittingOptions,
} from '../utilities/PipeFittingBlock'
import {
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface TeeJunctionBlockOptions
    extends ShapeBlockOptions, PipeFittingOptions {
    /** Preview brightness by flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<
        Record<'left' | 'right' | 'bottom', number>
    >
}

const RUN_LIGHTING = { start: [0, 467], end: [0, 962] } as const
const BRANCH_LIGHTING = { start: [1165, 0], end: [1673, 0] } as const

const GEOMETRY = {
    bounds: { x: 721, y: 383, width: 1415, height: 1083 },
    flanges: {
        left: {
            x: 723,
            y: 712,
            angle: Math.PI,
            half: 326,
            depth: 175,
            neckHalf: 247.5,
            lighting: RUN_LIGHTING,
            direction: -1,
        },
        right: {
            x: 2134,
            y: 712,
            angle: 0,
            half: 326,
            depth: 175,
            neckHalf: 247.5,
            lighting: RUN_LIGHTING,
        },
        bottom: {
            x: 1419,
            y: 1464,
            angle: Math.PI / 2,
            half: 330,
            depth: 172,
            neckHalf: 254,
            lighting: BRANCH_LIGHTING,
            direction: -1,
        },
    },
    water: {
        opening:
            'M1020 514 H1829 L1912 713 L1829 915 H1577 V1191 L1418 1253 L1260 1191 V915 H1020 L943 713 Z',
        bounds: { left: 943, top: 514, right: 1912, bottom: 1253 },
        level: 705,
        current: [1338, 697, 1368, 850, 1465, 982, 1406, 1222],
    },
} satisfies PipeFittingGeometry

/** Draws a tee junction with two run flanges and one branch flange. */
export class TeeJunctionBlock extends PipeFittingBlock {
    #main = new Path2D()
    #branch = new Path2D(
        'M1157 961 C1212 910 1310 827 1363 789 Q1419 749 1475 789 C1532 830 1623 912 1680 961 Q1673 962 1673 974 V1296 H1165 V974 Q1165 963 1157 961 Z'
    )

    constructor(options: TeeJunctionBlockOptions) {
        super(options, GEOMETRY)
        this.#main.roundRect(893, 467, 1070, 495, 18)
    }

    drawFittingBody(
        context: OffscreenCanvasRenderingContext2D,
        stops: GradientStop[]
    ): void {
        context.strokeStyle = '#15151b'
        context.lineWidth = 4
        context.fillStyle = pipeGradient(
            context,
            ...RUN_LIGHTING.start,
            ...RUN_LIGHTING.end,
            stops
        )
        context.fill(this.#main)
        context.stroke(this.#main)

        context.fillStyle = pipeGradient(
            context,
            ...BRANCH_LIGHTING.start,
            ...BRANCH_LIGHTING.end,
            stops
        )
        context.fill(this.#branch)
        context.stroke(this.#branch)

        context.save()
        context.clip(this.#branch)
        context.translate(1439, 829)
        context.scale(300, 89)
        const shade = context.createRadialGradient(0, 0, 0, 0, 0, 1)
        shade.addColorStop(0, 'rgba(11, 11, 17, 0.39)')
        shade.addColorStop(1, 'transparent')
        context.fillStyle = shade
        context.fillRect(-1, -1, 2, 2)
        context.restore()
    }
}
