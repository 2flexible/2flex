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
} from './PipeEndpoints'
import {
    CAST_PIPE_STOPS,
    drawBeveledPipeFlange,
    drawPipeFlange,
    pipeGradient,
    SOLID_PIPE_STOPS,
    type GradientStop,
    type PipeBodyLighting,
} from './PipeFittingDrawing'

export interface PipeFittingOptions {
    /** The metal finish or animated water cutaway. */
    finish?: PipeFinish
    /** The position within the water animation cycle. */
    phase?: number
    /** The duration of one water animation cycle in milliseconds. */
    flowDuration?: number
    /** Highlights available flanges during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipePortSide, number>>
    /** Stable identity for restoring saved pipe joins. */
    endpointId?: string
}

type PipeFittingBlockOptions = PipeJoinOptions & PipeFittingOptions

type DrawingContext = OffscreenCanvasRenderingContext2D
type Flange = PipeFlange & {
    half: number
    depth: number
    direction?: number
    neckHalf?: number
    lighting?: PipeBodyLighting
}

export interface PipeFittingGeometry {
    bounds: { x: number; y: number; width: number; height: number }
    flanges: Partial<Record<PipePortSide, Flange>>
    lighting?: PipeBodyLighting
    solidBodyIncludesNecks?: boolean
    water: {
        opening: string
        bounds: { left: number; top: number; right: number; bottom: number }
        level: number
        current: [
            number,
            number,
            number,
            number,
            number,
            number,
            number,
            number,
        ]
    }
}

const DEFAULT_WIDTH = 220
const DEFAULT_FLOW_DURATION = 5800
const WATER: GradientStop[] = [
    [0, '#86c1ce'],
    [0.24, '#4c9fbe'],
    [0.53, '#308ab4'],
    [0.83, '#267ca8'],
    [1, '#235881'],
]

/** Shares flange geometry and water previews across fixed pipe fittings. */
export abstract class PipeFittingBlock extends PipeJoinBlock<PipeFittingBlockOptions> {
    #geometry: PipeFittingGeometry
    #opening: Path2D
    #waterAnimation?: string
    #flowing = false

    constructor(
        options: PipeFittingBlockOptions,
        geometry: PipeFittingGeometry
    ) {
        super(options)
        this.#geometry = geometry
        this.#opening = new Path2D(geometry.water.opening)

        this.addProperty('phase', 0)
        this.addProperty('flowDuration', DEFAULT_FLOW_DURATION)
        this.addProperty<PipeFittingBlock, PipeFinish>(
            'finish',
            'current',
            false,
            (block, finish) => block.#setFlowing(finish === 'water-flow')
        )
        if (options.width === undefined) this.width(DEFAULT_WIDTH)
        if (options.height === undefined)
            this.height(
                (DEFAULT_WIDTH * geometry.bounds.height) / geometry.bounds.width
            )

        this.finish(options.finish ?? 'current')
    }

    /** Returns the flange sides supported by this fitting. */
    pipeSides(): readonly PipePortSide[] {
        return Object.keys(this.#geometry.flanges) as PipePortSide[]
    }

    /** Returns the center of a flange in canvas coordinates. */
    pipePort(side: PipePortSide): PipePoint {
        const port = this.#flange(side)
        const bounds = this.#geometry.bounds
        const x = this.x() + ((port.x - bounds.x) / bounds.width) * this.width()
        const y =
            this.y() + ((port.y - bounds.y) / bounds.height) * this.height()
        const cx = this.rotationCenterX() ?? this.x() + this.width() / 2
        const cy = this.rotationCenterY() ?? this.y() + this.height() / 2
        return rotateCordinatesByRadian(
            this.horizontalFlip() ? 2 * cx - x : x,
            this.verticalFlip() ? 2 * cy - y : y,
            cx,
            cy,
            this.__rotation()
        )
    }

    /** Returns the flange center and the angle normal to its face. */
    pipeFlange(side: PipePortSide): PipeFlange {
        const { angle } = this.#flange(side)
        const { width, height } = this.#geometry.bounds
        const x = Math.cos(angle) * (this.horizontalFlip() ? -1 : 1)
        const y = Math.sin(angle) * (this.verticalFlip() ? -1 : 1)
        const direction = Math.atan2(
            y * height * this.width(),
            x * width * this.height()
        )
        return { ...this.pipePort(side), angle: direction + this.__rotation() }
    }

    #flange(side: PipePortSide): Flange {
        const flange = this.#geometry.flanges[side]
        if (!flange)
            throw new RangeError(`[2flex] This fitting has no ${side} flange.`)
        return flange
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context || this.width() <= 0 || this.height() <= 0) return
        const { x, y, width, height } = this.#geometry.bounds
        const finish = this.finish()
        const stops =
            finish === 'solid-metal' ? SOLID_PIPE_STOPS : CAST_PIPE_STOPS
        context.save()
        context.translate(this.x(), this.y())
        context.scale(this.width() / width, this.height() / height)
        context.translate(-x, -y)
        context.lineJoin = 'round'
        this.drawFittingBody(context, stops)
        for (const side of this.pipeSides()) {
            const flange = this.#flange(side)
            const preview = this.showPorts() && pipePortPreview(this, side)
            const intensity = preview
                ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
                : 0
            const direction = flange.direction ?? 1
            if (flange.neckHalf === undefined) {
                drawPipeFlange(context, flange, stops, direction, intensity)
            } else {
                drawBeveledPipeFlange(
                    context,
                    {
                        ...flange,
                        neckHalf: flange.neckHalf,
                        drawNeck: !(
                            finish === 'solid-metal' &&
                            this.#geometry.solidBodyIncludesNecks
                        ),
                    },
                    stops,
                    direction,
                    intensity,
                    finish === 'solid-metal' ? stops : undefined,
                    flange.lighting ?? this.#geometry.lighting
                )
            }
        }
        if (finish === 'water-flow') this.#drawWater(context)
        context.restore()
    }

    /** Draws the body inside the fitting's design coordinate space. */
    abstract drawFittingBody(
        context: DrawingContext,
        stops: GradientStop[]
    ): void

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

    #drawWater(context: DrawingContext): void {
        const {
            bounds: { left, top, right, bottom },
            level,
            current,
        } = this.#geometry.water
        const phase = this.phase() * Math.PI * 2
        const wave = (x: number) =>
            level +
            16 * Math.sin(x / 94 - phase) +
            7 * Math.sin(x / 44 - phase * 2)
        const surface = new Path2D()
        surface.moveTo(left, wave(left))
        for (let x = left + 10; x < right; x += 10) surface.lineTo(x, wave(x))
        surface.lineTo(right, wave(right))
        const liquid = new Path2D(surface)
        liquid.lineTo(right, bottom)
        liquid.lineTo(left, bottom)
        liquid.closePath()

        context.save()
        context.clip(this.#opening)
        context.fillStyle = pipeGradient(context, 0, top, 0, bottom, [
            [0, '#11171f'],
            [0.48, '#344953'],
            [1, '#141e2a'],
        ])
        context.fill(this.#opening)
        context.fillStyle = pipeGradient(context, 0, level, 0, bottom, WATER)
        context.fill(liquid)

        context.save()
        context.clip(liquid)
        context.strokeStyle = '#c4ebf433'
        context.lineCap = 'round'
        context.lineWidth = 13
        const [x1, y1, x2, y2, x3, y3, x4, y4] = current
        for (const offset of [-26, 0, 26]) {
            const flow = Math.sin(phase + offset) * 13
            context.beginPath()
            context.moveTo(x1 + offset, y1)
            context.bezierCurveTo(
                x2 + offset + flow,
                y2,
                x3 + offset - flow,
                y3,
                x4 + offset,
                y4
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
}

export interface PipeFittingBlock extends OwnOptionAccessors<
    PipeFittingBlockOptions,
    PipeJoinOptions
> {}
