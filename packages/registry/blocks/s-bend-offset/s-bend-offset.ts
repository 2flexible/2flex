import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    PIPE_SIDES,
    pipePortPreview,
    type PipeFinish,
    type PipeFlange,
    type PipePoint,
    type PipeSide,
} from '../utilities/PipeEndpoints'
import {
    CAST_PIPE_STOPS,
    curvedPipeBody,
    drawBeveledPipeFlange,
    pipeGradient,
    SOLID_PIPE_STOPS,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export type SBendOffsetFinish = PipeFinish

export interface SBendOffsetBlockOptions extends PipeJoinOptions {
    /** The metal finish or animated water cutaway. */
    finish?: SBendOffsetFinish
    /** The position within the water animation cycle. */
    phase?: number
    /** The duration of one water animation cycle in milliseconds. */
    flowDuration?: number
    /** Highlights a compatible flange while a pipe is within joining range. */
    showPorts?: boolean
    /** Preview brightness adjustment for each flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring saved pipe joins. */
    endpointId?: string
}

type DrawingContext = OffscreenCanvasRenderingContext2D
const DESIGN_LEFT = 506
const DESIGN_TOP = 53
const DESIGN_WIDTH = 1760
const DESIGN_HEIGHT = 1459
const DEFAULT_WIDTH = 220
const DEFAULT_HEIGHT = (DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH
const DEFAULT_FLOW_DURATION = 5800
const WATER_LEFT = 724
const WATER_RIGHT = 2074
const FLANGES = {
    left: {
        x: 508,
        y: 1187,
        angle: Math.PI,
        half: 323,
        depth: 210,
        neckHalf: 246,
    },
    right: { x: 2264, y: 378, angle: 0, half: 322, depth: 207, neckHalf: 248 },
} satisfies Record<
    PipeSide,
    PipeFlange & { half: number; depth: number; neckHalf: number }
>

const drawTube = curvedPipeBody(
    {
        start: [696, 941],
        segments: [
            [1022, 943, 1115, 741, 1268, 533],
            [1457, 253, 1740, 131, 2075, 133],
        ],
    },
    {
        start: [696, 1434],
        segments: [
            [1117, 1443, 1422, 1293, 1610, 978],
            [1742, 760, 1814, 640, 2075, 629],
        ],
    }
)
const FLOW_PROFILE: [x: number, y: number][] = [
    [724, 1184],
    [973, 1139],
    [1210, 992],
    [1425, 740],
    [1635, 516],
    [1875, 387],
    [2074, 366],
]
const WATER: GradientStop[] = [
    [0, '#86c1ce'],
    [0.24, '#4c9fbe'],
    [0.53, '#308ab4'],
    [0.83, '#267ca8'],
    [1, '#235881'],
]

/** Draws a flanged S-bend with an optional animated water cutaway. */
export class SBendOffsetBlock extends PipeJoinBlock<SBendOffsetBlockOptions> {
    #waterAnimation?: string
    #flowing = false
    #opening = new Path2D(
        'M724 1187 L789 1004 C1064 983 1167 798 1322 583 C1477 360 1666 223 2002 204 L2074 378 L2007 567 C1757 595 1708 721 1551 947 C1381 1192 1160 1354 790 1370 Z'
    )

    constructor(options: SBendOffsetBlockOptions) {
        super(options)

        this.addProperty('phase', 0)
        this.addProperty('flowDuration', DEFAULT_FLOW_DURATION)
        this.addProperty<SBendOffsetBlock, SBendOffsetFinish>(
            'finish',
            'current',
            false,
            (block, finish) => block.#setFlowing(finish === 'water-flow')
        )
        if (options.width === undefined) this.width(DEFAULT_WIDTH)
        if (options.height === undefined) this.height(DEFAULT_HEIGHT)

        this.finish(options.finish ?? 'current')
    }

    /** Returns the flange center in canvas coordinates. */
    pipePort(side: PipeSide): PipePoint {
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
    pipeFlange(side: PipeSide): PipeFlange {
        const facesLeft = (side === 'left') !== this.horizontalFlip()
        return {
            ...this.pipePort(side),
            angle: this.__rotation() + (facesLeft ? Math.PI : 0),
        }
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
        drawTube(context, stops)
        for (const side of PIPE_SIDES) {
            const preview = this.showPorts() && pipePortPreview(this, side)
            drawBeveledPipeFlange(
                context,
                FLANGES[side],
                stops,
                side === 'left' ? -1 : 1,
                preview ? (this.flangeHighlightIntensity()?.[side] ?? 0.34) : 0,
                stops === SOLID_PIPE_STOPS ? stops : undefined
            )
        }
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

    #flowY(x: number): number {
        for (let index = 1; index < FLOW_PROFILE.length; index++) {
            const [right, end] = FLOW_PROFILE[index]
            if (x > right) continue
            const [left, start] = FLOW_PROFILE[index - 1]
            return start + (end - start) * ((x - left) / (right - left))
        }
        return FLOW_PROFILE.at(-1)![1]
    }

    #waterLine(yAt: (x: number) => number): Path2D {
        const line = new Path2D()
        line.moveTo(WATER_LEFT, yAt(WATER_LEFT))
        for (let x = WATER_LEFT + 10; x <= WATER_RIGHT; x += 10)
            line.lineTo(x, yAt(x))
        return line
    }

    #drawWater(context: DrawingContext): void {
        const phase = this.phase() * Math.PI * 2
        const wave = (x: number) =>
            this.#flowY(x) +
            17 * Math.sin(x / 94 - phase) +
            7 * Math.sin(x / 44 - phase * 2)
        const surface = this.#waterLine(wave)
        const liquid = new Path2D(surface)
        liquid.lineTo(WATER_RIGHT, 1410)
        liquid.lineTo(WATER_LEFT, 1410)
        liquid.closePath()

        context.save()
        context.clip(this.#opening)
        context.fillStyle = pipeGradient(context, 0, 204, 0, 1370, [
            [0, '#11171f'],
            [0.4, '#263741'],
            [0.68, '#344953'],
            [1, '#141e2a'],
        ])
        context.fill(this.#opening)
        context.fillStyle = pipeGradient(context, 0, 370, 0, 1370, WATER)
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
}

export interface SBendOffsetBlock extends OwnOptionAccessors<
    SBendOffsetBlockOptions,
    PipeJoinOptions
> {}
