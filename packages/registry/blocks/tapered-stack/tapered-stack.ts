import {
    PipeJoinBlock,
    type PipeJoinOptions,
    type PipePortId,
    type PipeFlange,
} from '../utilities/PipeEndpoints'
import { drawBeveledPipeFlange } from '../utilities/PipeFittingDrawing'

/** Options for sizing and positioning the tapered stack. */
export interface TaperedStackBlockOptions extends PipeJoinOptions {}

const DESIGN_LEFT = 894
const DESIGN_TOP = 58
const DESIGN_WIDTH = 659
const DESIGN_HEIGHT = 1360
const DEFAULT_HEIGHT = (90 * DESIGN_HEIGHT) / 354
const DEFAULT_WIDTH = (DEFAULT_HEIGHT * DESIGN_WIDTH) / DESIGN_HEIGHT
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type GradientStop = [offset: number, color: string]

const PIPE_STEEL: GradientStop[] = [
    [0, '#33333d'],
    [0.19, '#4d4d57'],
    [0.34, '#595963'],
    [0.59, '#3d3d47'],
    [0.86, '#2c2c35'],
    [1, '#393943'],
]

/** Draws a tapered steel stack with a metallic collar and round base. */
export class TaperedStackBlock extends PipeJoinBlock<TaperedStackBlockOptions> {
    static #base = new Path2D(
        'M1202 1365 C1202 1338 1550 1338 1550 1365 V1397 C1550 1424 1202 1424 1202 1397 Z'
    )
    static #baseRim = new Path2D('M1202 1365 C1202 1392 1550 1392 1550 1365')
    static #shell = new Path2D(
        'M1300 181 H1452 L1494 1360 C1492 1379 1260 1379 1258 1360 Z'
    )
    static #collar = new Path2D(
        'M1293 77 Q1299 65 1306 64 Q1376 55 1447 64 Q1454 65 1460 77 V181 L1452 192 Q1376 177 1301 192 L1293 181 Z'
    )
    static #collarRims = new Path2D(
        'M1294 76 Q1376 63 1459 76 M1294 183 Q1376 170 1459 183'
    )

    constructor(options: TaperedStackBlockOptions) {
        super(options)
        if (this.getOptionCurrent('width') === undefined)
            this.width(DEFAULT_WIDTH)
        if (this.getOptionCurrent('height') === undefined)
            this.height(DEFAULT_HEIGHT)
    }

    pipeSides(): readonly PipePortId[] {
        return ['upper-left', 'lower-left']
    }

    pipeFlange(side: PipePortId): PipeFlange {
        const ports: Partial<Record<PipePortId, PipeFlange>> = {
            'upper-left': { x: 907, y: 330, angle: Math.PI },
            'lower-left': { x: 900, y: 1163, angle: Math.PI },
        }
        const flange = ports[side]
        if (!flange)
            throw new RangeError(`[2flex] This block has no ${side} flange.`)
        return this.designFlange(
            {
                x: DESIGN_LEFT,
                y: DESIGN_TOP,
                width: DESIGN_WIDTH,
                height: DESIGN_HEIGHT,
            },
            flange
        )
    }

    override draw(): void {
        super.draw()
        const context = this.context
        const width = this.width()
        const height = this.height()
        if (!context || width <= 0 || height <= 0) return

        context.save()
        context.translate(this.x(), this.y())
        context.scale(width / DESIGN_WIDTH, height / DESIGN_HEIGHT)
        context.translate(-DESIGN_LEFT, -DESIGN_TOP)
        this.#drawBase(context)
        this.#drawShell(context)
        this.#drawPipe(context, 907, 330, 1295, 'upper-left')
        this.#drawPipe(context, 900, 1163, 1265, 'lower-left')
        this.#drawCollar(context)
        context.restore()
    }

    #drawBase(context: DrawingContext): void {
        this.#paint(
            context,
            TaperedStackBlock.#base,
            this.#gradient(context, 1202, 0, 1550, 0, [
                [0, '#32323a'],
                [0.13, '#494952'],
                [0.34, '#7b7b84'],
                [0.57, '#4f4f57'],
                [0.82, '#303038'],
                [1, '#45454e'],
            ])
        )
        context.strokeStyle = 'rgba(187, 187, 199, 0.44)'
        context.lineWidth = 3
        context.stroke(TaperedStackBlock.#baseRim)

        const top = new Path2D()
        top.ellipse(1376, 1365, 174, 21, 0, 0, Math.PI * 2)
        this.#paint(
            context,
            top,
            this.#gradient(context, 0, 1344, 0, 1386, [
                [0, '#272730'],
                [1, '#45454e'],
            ])
        )
    }

    #drawShell(context: DrawingContext): void {
        const shell = TaperedStackBlock.#shell
        this.#paint(
            context,
            shell,
            this.#gradient(context, 1258, 0, 1494, 0, [
                [0, '#34343e'],
                [0.2, '#4c4d58'],
                [0.41, '#777783'],
                [0.6, '#565663'],
                [0.8, '#373740'],
                [1, '#3e3e48'],
            ]),
            4.5
        )

        context.save()
        context.clip(shell)
        this.#glow(context, 1357, 639, 43, 604, 'rgba(210, 210, 223, 0.40)')
        this.#glow(context, 1463, 804, 50, 516, 'rgba(17, 17, 27, 0.29)')
        context.restore()
    }

    #drawPipe(
        context: DrawingContext,
        flangeX: number,
        centerY: number,
        shellX: number,
        side: PipePortId
    ): void {
        const radius = 45
        const top = centerY - radius
        const bottom = centerY + radius
        const pipeStart = flangeX + 55
        const pipe = new Path2D()
        pipe.moveTo(pipeStart, top)
        pipe.lineTo(shellX, top)
        pipe.quadraticCurveTo(shellX + 31, centerY, shellX, bottom)
        pipe.lineTo(pipeStart, bottom)
        pipe.closePath()
        this.#paint(
            context,
            pipe,
            this.#gradient(context, 0, top, 0, bottom, PIPE_STEEL),
            3
        )
        drawBeveledPipeFlange(
            context,
            {
                x: flangeX,
                y: centerY,
                angle: Math.PI,
                half: 74,
                depth: 91,
                neckHalf: radius,
                collarHalf: 51,
                drawNeck: false,
            },
            PIPE_STEEL,
            -1,
            this.flangePreviewIntensity(side),
            PIPE_STEEL
        )
    }

    #drawCollar(context: DrawingContext): void {
        this.#paint(
            context,
            TaperedStackBlock.#collar,
            this.#gradient(context, 1293, 0, 1460, 0, [
                [0, '#474751'],
                [0.22, '#777781'],
                [0.37, '#c0c0c8'],
                [0.6, '#787882'],
                [0.87, '#41414a'],
                [1, '#797983'],
            ])
        )
        context.strokeStyle = '#383840'
        context.lineWidth = 3
        context.stroke(TaperedStackBlock.#collarRims)
    }

    #gradient(
        context: DrawingContext,
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        stops: GradientStop[]
    ): CanvasGradient {
        const gradient = context.createLinearGradient(x1, y1, x2, y2)
        for (const [offset, color] of stops)
            gradient.addColorStop(offset, color)
        return gradient
    }

    #glow(
        context: DrawingContext,
        x: number,
        y: number,
        radiusX: number,
        radiusY: number,
        color: string
    ): void {
        context.save()
        context.translate(x, y)
        context.scale(radiusX, radiusY)
        const glow = context.createRadialGradient(0, 0, 0, 0, 0, 1)
        glow.addColorStop(0, color)
        glow.addColorStop(1, 'transparent')
        context.fillStyle = glow
        context.fillRect(-1, -1, 2, 2)
        context.restore()
    }

    #paint(
        context: DrawingContext,
        path: Path2D,
        fill: CanvasGradient,
        width = 4
    ): void {
        context.fillStyle = fill
        context.fill(path)
        context.strokeStyle = EDGE
        context.lineWidth = width
        context.stroke(path)
    }
}
