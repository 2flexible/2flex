import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
    type PipeFinish,
    type PipeFlange,
    type PipePoint,
    type PipePortSide,
} from '../utilities/PipeEndpoints'
import {
    CAST_PIPE_STOPS,
    drawBeveledPipeFlange,
    pipeGradient,
    SOLID_PIPE_STOPS,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export type FourWayCrossSide = PipePortSide
export type FourWayCrossFinish = PipeFinish

export interface FourWayCrossBlockOptions extends PipeJoinOptions {
    /** The metal finish or animated water cutaway. */
    finish?: FourWayCrossFinish
    /** The position within the water animation cycle. */
    phase?: number
    /** The duration of one water animation cycle in milliseconds. */
    flowDuration?: number
    /** Highlights compatible flanges while a pipe is within joining range. */
    showPorts?: boolean
    /** Preview brightness adjustment for each flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<FourWayCrossSide, number>>
    /** Stable identity for restoring saved pipe joins. */
    endpointId?: string
}

type DrawingContext = OffscreenCanvasRenderingContext2D

const DESIGN_LEFT = 686
const DESIGN_TOP = 76
const DESIGN_WIDTH = 1380
const DESIGN_HEIGHT = 1384
const DEFAULT_SIZE = 180
const DEFAULT_FLOW_DURATION = 5800
const OUTLINE = '#15151b'
const TURN = Math.PI / 2
const SIDES: readonly FourWayCrossSide[] = ['left', 'right', 'top', 'bottom']
const FLANGES = {
    left: {
        x: 688,
        y: 756,
        angle: Math.PI,
        half: 318,
        depth: 186,
        neckHalf: 245,
    },
    right: { x: 2064, y: 756, angle: 0, half: 318, depth: 186, neckHalf: 245 },
    top: { x: 1376, y: 78, angle: -TURN, half: 322, depth: 191, neckHalf: 245 },
    bottom: {
        x: 1376,
        y: 1458,
        angle: TURN,
        half: 321,
        depth: 182,
        neckHalf: 245,
    },
} satisfies Record<
    FourWayCrossSide,
    PipeFlange & { half: number; depth: number; neckHalf: number }
>

const WATER: GradientStop[] = [
    [0, '#86c1ce'],
    [0.24, '#4c9fbe'],
    [0.53, '#308ab4'],
    [0.83, '#267ca8'],
    [1, '#235881'],
]

/** Draws a four-way fitting with independent flanges and an optional water cutaway. */
export class FourWayCrossBlock extends PipeJoinBlock<FourWayCrossBlockOptions> {
    #waterAnimation?: string
    #flowing = false
    #upperBranch = new Path2D(
        'M1131 242 H1621 V488 Q1621 510 1645 512 C1550 563 1467 683 1376 742 C1284 682 1193 552 1108 512 Q1131 510 1131 488 Z'
    )
    #lowerBranch = new Path2D(
        'M1108 1000 C1201 923 1303 829 1376 780 C1453 825 1559 938 1645 1000 Q1621 1002 1621 1025 V1300 H1131 V1025 Q1131 1000 1108 1000 Z'
    )
    #opening = new Path2D(
        'M1190 359 L1377 295 L1561 359 V573 H1790 L1867 756 L1790 935 H1561 V1199 L1377 1263 L1190 1199 V935 H962 L885 756 L962 573 H1190 Z'
    )

    constructor(options: FourWayCrossBlockOptions) {
        super(options)

        this.addProperty('phase', 0)
        this.addProperty('flowDuration', DEFAULT_FLOW_DURATION)
        this.addProperty<FourWayCrossBlock, FourWayCrossFinish>(
            'finish',
            'current',
            false,
            (block, finish) => block.#setFlowing(finish === 'water-flow')
        )
        if (options.width === undefined) this.width(DEFAULT_SIZE)
        if (options.height === undefined) this.height(DEFAULT_SIZE)

        this.finish(options.finish ?? 'current')
    }

    /** Returns all four flanges in the fitting's local orientation. */
    pipeSides(): readonly FourWayCrossSide[] {
        return SIDES
    }

    /** Returns the center of a flange in canvas coordinates. */
    pipePort(side: FourWayCrossSide): PipePoint {
        const port = FLANGES[side]
        const x =
            this.x() + ((port.x - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
        const y =
            this.y() + ((port.y - DESIGN_TOP) / DESIGN_HEIGHT) * this.height()
        const centerX = this.rotationCenterX() ?? this.x() + this.width() / 2
        const centerY = this.rotationCenterY() ?? this.y() + this.height() / 2
        return rotateCordinatesByRadian(
            this.horizontalFlip() ? 2 * centerX - x : x,
            this.verticalFlip() ? 2 * centerY - y : y,
            centerX,
            centerY,
            this.__rotation()
        )
    }

    /** Returns the flange center and its outward direction in canvas coordinates. */
    pipeFlange(side: FourWayCrossSide): PipeFlange {
        let { angle } = FLANGES[side]
        if (this.horizontalFlip()) angle = Math.PI - angle
        if (this.verticalFlip()) angle = -angle
        return { ...this.pipePort(side), angle: angle + this.__rotation() }
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context || this.width() <= 0 || this.height() <= 0) return
        const finish = this.finish()
        const stops =
            finish === 'solid-metal' ? SOLID_PIPE_STOPS : CAST_PIPE_STOPS
        context.save()
        context.translate(this.x(), this.y())
        context.scale(
            this.width() / DESIGN_WIDTH,
            this.height() / DESIGN_HEIGHT
        )
        context.translate(-DESIGN_LEFT, -DESIGN_TOP)
        context.lineJoin = 'round'
        this.#drawBody(context, stops)
        for (const side of SIDES) this.#drawFlange(context, side, stops)
        if (finish === 'water-flow') this.#drawWater(context)
        context.restore()
    }

    #setFlowing(flowing: boolean): void {
        if (flowing === this.#flowing) return
        this.#flowing = flowing
        if (this.#waterAnimation) {
            if (flowing) this.animationStart(this.#waterAnimation)
            else this.animationStop(this.#waterAnimation)
            return
        }
        const phase = this.phase()
        const duration = this.flowDuration()
        this.#waterAnimation = this.animate({
            phase: [phase, phase + 1],
            duration:
                Number.isFinite(duration) && duration > 0
                    ? duration
                    : DEFAULT_FLOW_DURATION,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #drawBody(context: DrawingContext, stops: GradientStop[]): void {
        this.#paintRect(
            context,
            842,
            510,
            1068,
            491,
            25,
            pipeGradient(context, 0, 510, 0, 1001, stops)
        )
        const barrel = pipeGradient(context, 1130, 0, 1621, 0, stops)
        context.fillStyle = barrel
        context.strokeStyle = 'rgba(30, 29, 33, 0.65)'
        context.lineWidth = 4
        context.fill(this.#upperBranch)
        context.stroke(this.#upperBranch)
        context.fill(this.#lowerBranch)
        context.stroke(this.#lowerBranch)

        const blend = context.createRadialGradient(
            1376,
            758,
            10,
            1376,
            758,
            195
        )
        blend.addColorStop(0, 'rgba(31, 30, 35, 0.73)')
        blend.addColorStop(1, 'transparent')
        context.fillStyle = blend
        context.fillRect(1181, 563, 390, 390)
    }

    #drawFlange(
        context: DrawingContext,
        side: FourWayCrossSide,
        stops: GradientStop[]
    ): void {
        const preview = this.showPorts() && pipePortPreview(this, side)
        drawBeveledPipeFlange(
            context,
            FLANGES[side],
            stops,
            side === 'left' || side === 'bottom' ? -1 : 1,
            preview ? (this.flangeHighlightIntensity()?.[side] ?? 0.34) : 0,
            stops === SOLID_PIPE_STOPS ? stops : undefined
        )
    }

    #drawWater(context: DrawingContext): void {
        const phase = this.phase() * Math.PI * 2
        const wave = (x: number) =>
            744 +
            17 * Math.sin(x / 94 - phase) +
            7 * Math.sin(x / 44 - phase * 2)
        const surface = this.#waterLine(wave)
        const liquid = new Path2D(surface)
        liquid.lineTo(1870, 1280)
        liquid.lineTo(885, 1280)
        liquid.closePath()

        context.save()
        context.clip(this.#opening)
        context.fillStyle = pipeGradient(context, 0, 295, 0, 1263, [
            [0, '#11171f'],
            [0.4, '#263741'],
            [0.68, '#344953'],
            [1, '#141e2a'],
        ])
        context.fill(this.#opening)
        context.fillStyle = pipeGradient(context, 0, 730, 0, 1263, WATER)
        context.fill(liquid)

        context.save()
        context.clip(liquid)
        context.lineCap = 'round'
        context.strokeStyle = '#c4ebf433'
        context.lineWidth = 10
        for (const depth of [24, 52, 79, 104]) {
            context.stroke(
                this.#waterLine(
                    (x) =>
                        wave(x) + depth + 9 * Math.sin(x / 73 + depth - phase)
                )
            )
        }
        for (const offset of [-17, 0, 19]) {
            const flow = Math.sin(phase + offset) * 12
            context.beginPath()
            context.moveTo(1376 + offset, 747)
            context.bezierCurveTo(
                1320 + offset + flow,
                855,
                1405 + offset - flow,
                1000,
                1364 + offset,
                1232
            )
            context.stroke()
        }
        context.restore()
        context.strokeStyle = '#c8eff8b0'
        context.lineWidth = 8
        context.stroke(surface)
        context.restore()

        context.strokeStyle = '#191a20'
        context.lineWidth = 14
        context.stroke(this.#opening)
        context.strokeStyle = '#737681'
        context.lineWidth = 4
        context.stroke(this.#opening)
    }

    #waterLine(yAt: (x: number) => number): Path2D {
        const line = new Path2D()
        line.moveTo(885, yAt(885))
        for (let x = 895; x <= 1875; x += 10) line.lineTo(x, yAt(x))
        return line
    }

    #paintRect(
        context: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fill: CanvasGradient | string
    ): void {
        context.beginPath()
        context.roundRect(x, y, width, height, radius)
        context.fillStyle = fill
        context.fill()
        context.strokeStyle = OUTLINE
        context.lineWidth = 3
        context.stroke()
    }
}

export interface FourWayCrossBlock extends OwnOptionAccessors<
    FourWayCrossBlockOptions,
    PipeJoinOptions
> {}
