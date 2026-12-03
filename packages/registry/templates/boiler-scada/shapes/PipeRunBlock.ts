/**
 * A pipe of the mimic board.
 *
 * The pipe runs through the points it is given, it carries the colour of its
 * medium and it shows the direction of the flow with arrows. The flow itself
 * is a dash that travels along the pipe, the dash offset of the pipe is
 * animated.
 */
import {
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'

/**
 * A point of a pipe.
 */
export interface PipePoint {
    /**
     * The horizontal place of the point.
     */
    x: number
    /**
     * The vertical place of the point.
     */
    y: number
}

export interface PipeRunBlockOptions extends ShapeBlockOptions {
    /**
     * The points the pipe runs through.
     *
     * The points are relative to the place of the pipe.
     */
    points?: PipePoint[]
    /**
     * The colour of the pipe.
     */
    color?: ColorType
    /**
     * The thickness of the pipe.
     */
    pipeWidth?: number
    /**
     * Whether the arrows of the flow are drawn.
     */
    arrows?: boolean
    /**
     * Whether the flow of the pipe is shown.
     */
    flow?: boolean
    /**
     * The length of a dash of the flow.
     */
    dashSize?: number
    /**
     * The gap between two dashes of the flow.
     */
    dashGap?: number
}

const DEFAULT_PIPE_WIDTH = 5
const DEFAULT_DASH_SIZE = 8
const DEFAULT_DASH_GAP = 14
const OUTLINE_EXTRA = 2
const ARROW_LENGTH_RATIO = 2.1
const ARROW_WIDTH_RATIO = 1.7
const FLOW_ALPHA = 0.32

/**
 * Builds a pipe that runs through the given points of the screen.
 *
 * The points are the places of the screen, the pipe takes the box of them
 * and the points of the pipe are relative to the box.
 *
 * @param points - The places the pipe runs through.
 * @param options - The options of the pipe.
 * @returns The pipe that runs through the points.
 */
export const pipeThrough = (
    points: PipePoint[],
    options: PipeRunBlockOptions = {}
): PipeRunBlock => {
    if (points.length < 2)
        throw new Error(
            '[2flex] A pipe needs at least two points to run through.'
        )
    const xs = points.map((point) => point.x)
    const ys = points.map((point) => point.y)
    const left = Math.min(...xs)
    const top = Math.min(...ys)
    const local = points.map((point) => ({
        x: point.x - left,
        y: point.y - top,
    }))
    return new PipeRunBlock({
        ...options,
        x: left,
        y: top,
        width: Math.max(...xs) - left,
        height: Math.max(...ys) - top,
        points: local,
    })
}

/**
 * A pipe of the mimic board.
 */
export class PipeRunBlock extends ShapeBlock<PipeRunBlockOptions> {
    constructor(options: PipeRunBlockOptions) {
        super(options)
        this.addProperty('points', [])
        this.addProperty('color', '#9aa3ad')
        this.addProperty('pipeWidth', DEFAULT_PIPE_WIDTH)
        this.addProperty('arrows', true)
        this.addProperty('flow', false)
        this.addProperty('dashSize', DEFAULT_DASH_SIZE)
        this.addProperty('dashGap', DEFAULT_DASH_GAP)
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return
        const points = this.points()
        if (!Array.isArray(points) || points.length < 2) return
        const originX = this.x()
        const originY = this.y()
        const thickness = this.pipeWidth()
        const color = this.color()

        context.save()
        context.lineJoin = 'round'
        context.lineCap = 'round'
        context.beginPath()
        context.moveTo(originX + points[0].x, originY + points[0].y)
        for (const point of points.slice(1))
            context.lineTo(originX + point.x, originY + point.y)

        // the shadow of the pipe, it gives the pipe its depth
        context.strokeStyle = 'rgba(0, 0, 0, 0.45)'
        context.lineWidth = thickness + OUTLINE_EXTRA
        context.stroke()

        // the pipe itself
        context.strokeStyle = color
        context.lineWidth = thickness
        context.stroke()

        // the flow of the pipe, it is a dash that travels along the pipe
        if (this.flow()) {
            context.setLineDash([this.dashSize(), this.dashGap()])
            context.lineDashOffset = this.lineDashOffset() ?? 0
            context.globalAlpha = FLOW_ALPHA
            context.strokeStyle = '#ffffff'
            context.lineWidth = Math.max(1, thickness - 3)
            context.stroke()
            context.setLineDash([])
            context.globalAlpha = 1
        }
        context.restore()

        if (!this.arrows()) return
        this.#drawArrows(context, points, originX, originY)
    }

    /**
     * Draws the arrows that show the direction of the flow.
     */
    #drawArrows(
        context: OffscreenCanvasRenderingContext2D,
        points: PipePoint[],
        originX: number,
        originY: number
    ) {
        const thickness = this.pipeWidth()
        context.save()
        context.fillStyle = this.color()
        context.strokeStyle = this.color()
        context.lineWidth = 1.5
        context.lineJoin = 'round'
        for (let index = 0; index < points.length - 1; index++) {
            const from = points[index]
            const to = points[index + 1]
            const dx = to.x - from.x
            const dy = to.y - from.y
            const length = Math.hypot(dx, dy)
            const arrowLength = thickness * ARROW_LENGTH_RATIO
            const arrowWidth = thickness * ARROW_WIDTH_RATIO
            if (length < arrowLength * 1.6) continue
            const angle = Math.atan2(dy, dx)
            const centerX = originX + from.x + dx / 2
            const centerY = originY + from.y + dy / 2
            context.save()
            context.translate(centerX, centerY)
            context.rotate(angle)
            context.beginPath()
            context.moveTo(arrowLength / 2, 0)
            context.lineTo(-arrowLength / 2, -arrowWidth / 2)
            context.lineTo(-arrowLength / 2, arrowWidth / 2)
            context.closePath()
            context.fill()
            context.restore()
        }
        context.restore()
    }
}

export interface PipeRunBlock extends OwnOptionAccessors<
    PipeRunBlockOptions,
    ShapeBlockOptions
> {}
