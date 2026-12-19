import { shadeFlangeStops, type PipeFlange } from './PipeEndpoints'

type DrawingContext = OffscreenCanvasRenderingContext2D
export type GradientStop = [offset: number, color: string]

const OUTLINE = '#15151b'

export const CAST_PIPE_STOPS: GradientStop[] = [
    [0, '#333337'],
    [0.13, '#3e3e42'],
    [0.25, '#6a696c'],
    [0.45, '#414145'],
    [0.69, '#28282b'],
    [0.87, '#232325'],
    [1, '#373739'],
]
export const SOLID_PIPE_STOPS: GradientStop[] = [
    [0, '#303034'],
    [0.1, '#57565c'],
    [0.2, '#8c8b93'],
    [0.28, '#c1bfc8'],
    [0.36, '#9d9ba6'],
    [0.49, '#65646c'],
    [0.67, '#46454a'],
    [0.81, '#2d2c31'],
    [0.95, '#58575d'],
    [1, '#34343a'],
]

/** Draws a bolted flange and shades only its two lips during a join preview. */
export function drawPipeFlange(
    context: DrawingContext,
    { x, y, angle, half, depth }: PipeFlange & { half: number; depth: number },
    stops: GradientStop[],
    direction: number,
    intensity: number
): void {
    const radius = Math.min(half * 0.09, depth * 0.15)
    context.save()
    context.translate(x, y)
    context.rotate(angle + Math.PI / 2)
    const metal = pipeGradient(
        context,
        -half * direction,
        0,
        half * direction,
        0,
        stops
    )
    const rim = intensity
        ? pipeGradient(
              context,
              -half * direction,
              0,
              half * direction,
              0,
              shadeFlangeStops(stops, intensity)
          )
        : metal

    const collarHalf = half * 0.83
    paintRect(
        context,
        -collarHalf,
        depth * 0.62,
        collarHalf * 2,
        depth * 0.51,
        radius * 0.7,
        metal
    )
    for (const position of [-0.83, -0.56, -0.28, 0, 0.28, 0.56, 0.83]) {
        const width = half * 0.1
        const left = half * position - width / 2
        const top = depth * (0.7 + 0.12 * (1 - position * position))
        const bolt = pipeGradient(context, left, 0, left + width, 0, [
            [0, '#1f1f25'],
            [0.4, '#505057'],
            [1, '#25252a'],
        ])
        paintRect(context, left, top, width, depth * 0.19, width * 0.18, bolt)
    }
    paintRect(
        context,
        -half * 0.97,
        0,
        half * 1.94,
        depth * 0.17,
        radius * 0.65,
        '#29292f'
    )
    paintRect(context, -half, depth * 0.04, half * 2, depth * 0.41, radius, rim)
    paintRect(
        context,
        -half,
        depth * 0.45,
        half * 2,
        depth * 0.31,
        radius * 0.75,
        rim
    )
    context.restore()
}

const FLANGE_STOPS: GradientStop[] = [
    [0, '#29292f'],
    [0.11, '#37373f'],
    [0.27, '#5a5a64'],
    [0.45, '#42424b'],
    [0.71, '#2b2b33'],
    [0.84, '#25252c'],
    [0.96, '#383840'],
    [1, '#303037'],
]

export interface PipeBodyLighting {
    start: readonly [number, number]
    end: readonly [number, number]
}

/** Draws a single beveled plate and recessed bolts at the pipe mating plane. */
export function drawBeveledPipeFlange(
    context: DrawingContext,
    {
        x,
        y,
        angle,
        half,
        depth,
        neckHalf,
        collarHalf,
        drawNeck = true,
    }: PipeFlange & {
        half: number
        depth: number
        neckHalf: number
        collarHalf?: number
        drawNeck?: boolean
    },
    bodyStops: GradientStop[],
    direction: number,
    intensity: number,
    flangeStops?: GradientStop[],
    bodyLighting?: PipeBodyLighting
): void {
    context.save()
    context.translate(x, y)
    const rotation = angle + Math.PI / 2
    context.rotate(rotation)
    const spanScale = half / 232
    const depthScale = depth / 140
    context.scale(spanScale, depthScale)

    const flangeHalf = 232
    const plateDepth = 54
    const collarSpan = collarHalf === undefined ? 184 : collarHalf / spanScale
    const collarDepth = 91
    const neckDepth = 140
    const neck = neckHalf / spanScale
    const stops = flangeStops ?? FLANGE_STOPS
    const bodyGradient = bodyLighting
        ? projectPipeLighting(
              bodyLighting,
              x,
              y,
              rotation,
              spanScale,
              depthScale
          )
        : undefined
    const metal = (span: number, palette: GradientStop[]) =>
        bodyGradient
            ? pipeGradient(context, ...bodyGradient, palette)
            : pipeGradient(
                  context,
                  -span * direction,
                  0,
                  span * direction,
                  0,
                  palette
              )

    if (drawNeck) {
        // The neck overlaps the body and carries its finish through the joint.
        context.fillStyle = metal(neck, bodyStops)
        context.fillRect(
            -neck,
            collarDepth - 2,
            neck * 2,
            neckDepth - collarDepth + 2
        )
        context.beginPath()
        context.moveTo(-neck, collarDepth)
        context.lineTo(-neck, neckDepth)
        context.moveTo(neck, collarDepth)
        context.lineTo(neck, neckDepth)
        context.strokeStyle = OUTLINE
        context.lineWidth = 4.5
        context.stroke()
    }

    const collar = flangeStops
        ? metal(neck, stops)
        : pipeGradient(
              context,
              -collarSpan * direction,
              0,
              collarSpan * direction,
              0,
              stops
          )
    paintRect(
        context,
        -collarSpan,
        plateDepth - 3,
        collarSpan * 2,
        collarDepth - plateDepth + 3,
        6,
        collar,
        2.7
    )

    for (const position of [-0.85, -0.52, -0.23, 0.29, 0.69, 0.85]) {
        const width = flangeHalf * (Math.abs(position) > 0.8 ? 0.11 : 0.085)
        const left = flangeHalf * position - width / 2
        const bolt = pipeGradient(context, left, 0, left + width, 0, [
            [0, '#222328'],
            [0.41, '#57585d'],
            [0.69, '#38393f'],
            [1, '#24252a'],
        ])
        paintRect(context, left, plateDepth - 4, width, 25, 5, bolt, 2.7)
    }

    const plateStops = intensity ? shadeFlangeStops(stops, intensity) : stops
    const plate = flangeStops
        ? metal(neck, plateStops)
        : pipeGradient(
              context,
              -flangeHalf * direction,
              0,
              flangeHalf * direction,
              0,
              plateStops
          )
    paintRect(
        context,
        -flangeHalf,
        2,
        flangeHalf * 2,
        plateDepth - 2,
        6,
        plate,
        4
    )

    context.beginPath()
    context.moveTo(-flangeHalf + 6, plateDepth - 6)
    context.lineTo(flangeHalf - 6, plateDepth - 6)
    context.strokeStyle = 'rgba(213, 212, 222, 0.31)'
    context.lineWidth = 2.6
    context.stroke()
    context.restore()
}

// Expresses a design-space gradient in the flange's rotated, scaled coordinates.
function projectPipeLighting(
    { start: [startX, startY], end: [endX, endY] }: PipeBodyLighting,
    x: number,
    y: number,
    rotation: number,
    spanScale: number,
    depthScale: number
): [number, number, number, number] {
    const dx = endX - startX
    const dy = endY - startY
    const cosine = Math.cos(rotation)
    const sine = Math.sin(rotation)
    const span = (cosine * dx + sine * dy) * spanScale
    const depth = (-sine * dx + cosine * dy) * depthScale
    const projection = (x - startX) * dx + (y - startY) * dy
    const squaredLength = span * span + depth * depth
    const from = -projection / squaredLength
    const to = (dx * dx + dy * dy - projection) / squaredLength
    return [span * from, depth * from, span * to, depth * to]
}

/** Creates a gradient from the fitting material stops. */
export function pipeGradient(
    context: DrawingContext,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stops: GradientStop[]
): CanvasGradient {
    const gradient = context.createLinearGradient(x1, y1, x2, y2)
    for (const [position, color] of stops)
        gradient.addColorStop(position, color)
    return gradient
}

function paintRect(
    context: DrawingContext,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    fill: CanvasGradient | string,
    lineWidth = 3
): void {
    context.beginPath()
    context.roundRect(x, y, width, height, radius)
    context.fillStyle = fill
    context.fill()
    context.strokeStyle = OUTLINE
    context.lineWidth = lineWidth
    context.stroke()
}

type XY = [x: number, y: number]
type Cubic = [number, number, number, number, number, number]
interface Rail {
    start: XY
    segments: Cubic[]
}

/** Builds shaded bands that follow the fitting's bend rather than a straight gradient. */
export function curvedPipeBody(outer: Rail, inner: Rail) {
    let outline: Path2D | undefined
    let bands: Path2D[] | undefined
    const palette = new WeakMap<GradientStop[], string[]>()
    const point = (from: number, to: number, fraction: number) =>
        from + (to - from) * fraction
    const railAt = (fraction: number): Rail => ({
        start: [
            point(outer.start[0], inner.start[0], fraction),
            point(outer.start[1], inner.start[1], fraction),
        ],
        segments: outer.segments.map(
            (segment, index) =>
                segment.map((value, axis) =>
                    point(value, inner.segments[index][axis], fraction)
                ) as Cubic
        ),
    })
    const ribbon = (upper: Rail, lower: Rail): Path2D => {
        const path = new Path2D()
        path.moveTo(...upper.start)
        for (const segment of upper.segments) path.bezierCurveTo(...segment)
        const last = lower.segments.at(-1)!
        path.lineTo(last[4], last[5])
        for (let i = lower.segments.length - 1; i >= 0; i--) {
            const [x1, y1, x2, y2] = lower.segments[i]
            const previous = lower.segments[i - 1]
            const [x, y] = previous ? [previous[4], previous[5]] : lower.start
            path.bezierCurveTo(x2, y2, x1, y1, x, y)
        }
        path.closePath()
        return path
    }

    return (context: DrawingContext, stops: GradientStop[]): void => {
        const count = 64
        outline ??= ribbon(outer, inner)
        bands ??= Array.from({ length: count }, (_, index) =>
            ribbon(
                railAt(Math.max(0, (index - 0.2) / count)),
                railAt(Math.min(1, (index + 1.2) / count))
            )
        )
        let colors = palette.get(stops)
        if (!colors) {
            const sample = new OffscreenCanvas(count, 1).getContext('2d')!
            sample.fillStyle = pipeGradient(sample, 0, 0, count, 0, stops)
            sample.fillRect(0, 0, count, 1)
            const pixels = sample.getImageData(0, 0, count, 1).data
            colors = bands.map((_, index) => {
                const offset = index * 4
                return `rgb(${pixels[offset]}, ${pixels[offset + 1]}, ${pixels[offset + 2]})`
            })
            palette.set(stops, colors)
        }
        for (const [index, band] of bands.entries()) {
            context.fillStyle = colors[index]
            context.fill(band)
        }
        context.strokeStyle = OUTLINE
        context.lineWidth = 4
        context.stroke(outline)
    }
}
