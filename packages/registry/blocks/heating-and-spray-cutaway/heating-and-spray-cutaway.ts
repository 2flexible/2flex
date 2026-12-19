import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import { drawStaticLayer } from '../utilities/ArtworkCache'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
    type PipeFlange,
    type PipePoint,
    type PipeSide,
} from '../utilities/PipeEndpoints'
import {
    drawBeveledPipeFlange,
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

const PORT_SIDES = ['left', 'right'] as const

export interface HeatingSprayCutawayBlockOptions extends PipeJoinOptions {
    /** Whether the flames, coil water, spray, and steam are moving. */
    running?: boolean
    /** Position in the flow animation loop, from 0 to 1. */
    phase?: number
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring connections to the cutaway. */
    endpointId?: string
}

const DESIGN_LEFT = 151
const DESIGN_TOP = 294
const OUTLET_EXTENSION = 50
const DESIGN_WIDTH = 2496 + OUTLET_EXTENSION
const DESIGN_HEIGHT = 1216
const DRAWING_BOUNDS = {
    x: DESIGN_LEFT,
    y: DESIGN_TOP,
    width: DESIGN_WIDTH,
    height: DESIGN_HEIGHT,
}
const DEFAULT_WIDTH = (320 * DESIGN_WIDTH) / 2496
const PORTS: Record<PipeSide, PipePoint> = {
    left: { x: 165, y: 847.5 },
    right: { x: 2634 + OUTLET_EXTENSION, y: 847.5 },
}
const EDGE = '#16161c'
const LOOP_SECONDS = 60
const REFERENCE_TIME_SPAN = LOOP_SECONDS / 1.65
const FULL_TURN = 2 * Math.PI
const FIRE_WIDTH = 224
const FIRE_HEIGHT = 174
const FIRE_FRAMES_PER_LOOP = LOOP_SECONDS * 20

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

type Point = [x: number, y: number]
type CoilSegment =
    | Point
    | [x1: number, y1: number, x2: number, y2: number, x: number, y: number]
type Coil = { path: Path2D; length: number; points: Point[] }
type FireRaster = {
    field: OffscreenCanvas
    context: DrawingContext
    pixels: ImageData
    frame: number
}

const JACKET: GradientStop[] = [
    [0, '#333338'],
    [0.08, '#37373e'],
    [0.2, '#505056'],
    [0.38, '#5c5d64'],
    [0.54, '#4a4a50'],
    [0.73, '#343439'],
    [0.92, '#29292f'],
    [1, '#232329'],
]

/** Draws a heating and spray cutaway with animated flames, coils, and steam. */
export class HeatingSprayCutawayBlock extends PipeJoinBlock<HeatingSprayCutawayBlockOptions> {
    static #leftShell = new Path2D(
        'M454 300 H1528 C1590 301 1611 363 1611 772 C1611 1195 1594 1297 1525 1297 H449 C357 1297 310 1212 310 822 C310 467 331 311 454 300 Z'
    )
    static #rightShell = new Path2D(
        'M1784 300 H2389 C2511 300 2536 473 2539 812 C2543 1154 2500 1298 2402 1298 H1771 C1714 1298 1681 1247 1681 831 C1681 430 1695 300 1784 300 Z'
    )
    static #centerBody = new Path2D('M1518 509 H1766 V1050 H1518 Z')
    static #hotWindow = new Path2D(
        'M536 419 H1454 V1170 H902 Q894 1170 884 1163 L805 1110 Q791 1100 781 1085 L741 1036 L666 998 L662 925 L551 809 L550 757 L502 565 Z'
    )
    static #coldWindow = new Path2D(
        'M1830 419 H2338 Q2361 505 2364 811 L2249 919 L2236 990 L2129 1009 L2088 1102 L1985 1164 Q1973 1171 1961 1171 H1830 Z'
    )
    static #passage = new Path2D(
        'M1435 927 H1852 Q1881 927 1892 895 L1920 795 Q1924 785 1939 785 H2362 L2364 811 L2249 919 L2236 990 L2129 1009 L2113 1044 H1435 Z'
    )

    static #coils = [
        this.#coilRoute(
            [1165, 1017],
            [
                [1201, 998, 1215, 964, 1215, 899],
                [1215, 611],
                [1215, 537, 1234, 491, 1278, 491],
                [1322, 491, 1338, 536, 1338, 598],
                [1338, 854],
                [1338, 934, 1373, 952, 1425, 952],
                [1703, 952],
            ]
        ),
        this.#coilRoute(
            [653, 1004],
            [
                [710, 1004, 730, 977, 730, 889],
                [730, 575],
                [730, 464, 846, 453, 846, 580],
                [846, 903],
                [846, 979, 863, 1016, 908, 1016],
                [950, 1016, 965, 964, 965, 906],
                [965, 610],
                [965, 531, 991, 488, 1035, 488],
                [1082, 488, 1099, 538, 1099, 608],
                [1099, 915],
                [1099, 974, 1116, 1013, 1172, 1013],
                [1710, 1013],
            ]
        ),
    ]

    static #coilRoute(start: Point, segments: readonly CoilSegment[]): Coil {
        const path = new Path2D()
        path.moveTo(...start)
        let previous = { x: start[0], y: start[1], distance: 0 }
        const samples = [previous]
        for (const segment of segments) {
            const first = previous
            const straight = segment.length === 2
            const [endX, endY] = straight ? segment : [segment[4], segment[5]]
            if (straight) path.lineTo(endX, endY)
            else path.bezierCurveTo(...segment)

            const subdivisions = straight ? 1 : 36
            for (let index = 1; index <= subdivisions; index++) {
                const t = index / subdivisions
                const u = 1 - t
                const x = straight
                    ? endX
                    : first.x * u ** 3 +
                      3 * segment[0] * u * u * t +
                      3 * segment[2] * u * t * t +
                      endX * t ** 3
                const y = straight
                    ? endY
                    : first.y * u ** 3 +
                      3 * segment[1] * u * u * t +
                      3 * segment[3] * u * t * t +
                      endY * t ** 3
                previous = {
                    x,
                    y,
                    distance:
                        previous.distance +
                        Math.hypot(x - previous.x, y - previous.y),
                }
                samples.push(previous)
            }
        }

        // Uniformly spaced samples keep the water at the same speed on bends and straight runs.
        const length = previous.distance
        const count = Math.ceil(length / 3)
        const points: Point[] = []
        let index = 1
        for (let step = 0; step <= count; step++) {
            const distance = (step * length) / count
            while (
                samples[index].distance < distance &&
                index < samples.length - 1
            )
                index++
            const before = samples[index - 1]
            const after = samples[index]
            const t =
                (distance - before.distance) /
                (after.distance - before.distance)
            points.push([
                before.x + (after.x - before.x) * t,
                before.y + (after.y - before.y) * t,
            ])
        }
        return { path, length, points }
    }

    static #seededRandom() {
        let seed = 72251
        return () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
            return seed / 4294967296
        }
    }

    static #random = this.#seededRandom()
    static #sprayDrops = Array.from({ length: 510 }, () => ({
        depth: this.#random() ** 0.82,
        spread: (this.#random() + this.#random() - 1) * 0.84,
        bright: this.#random(),
        size: this.#random(),
        speed: 0.85 + this.#random() * 0.65,
    }))

    static #embers = Array.from({ length: 75 }, () => ({
        offset: this.#random(),
        lane: this.#random(),
        drift: this.#random() * 2 - 1,
        size: this.#random(),
        speed: 0.4 + this.#random() * 0.4,
    }))

    static #flameTips = Array.from({ length: 16 }, () => ({
        offset: this.#random(),
        speed: 0.55 + this.#random() * 0.45,
        height: this.#random() * 2 - 1,
        reach: 135 + this.#random() * 210,
    }))

    static #steamPuffs = Array.from({ length: 26 }, () => ({
        offset: this.#random(),
        origin: this.#random() * 2 - 1,
        drift: this.#random() * 2 - 1,
        size: this.#random(),
        speed: 0.4 + this.#random() * 0.32,
    }))

    static #flameJets = [
        { root: 0.3, lift: 0.15, reach: 0.92, width: 0.062, speed: 3.15 },
        { root: 0.45, lift: 0.24, reach: 1.06, width: 0.076, speed: 3.48 },
        { root: 0.61, lift: 0.19, reach: 0.96, width: 0.093, speed: 2.89 },
        { root: 0.76, lift: 0.16, reach: 0.87, width: 0.068, speed: 2.67 },
    ]

    #fireRaster?: FireRaster

    #fireField(phase: number): OffscreenCanvas {
        if (!this.#fireRaster) {
            const field = new OffscreenCanvas(FIRE_WIDTH, FIRE_HEIGHT)
            const context = field.getContext('2d')
            if (!context)
                throw new Error('[2flex] The flame raster needs a 2D context.')
            this.#fireRaster = {
                field,
                context,
                pixels: context.createImageData(FIRE_WIDTH, FIRE_HEIGHT),
                frame: -1,
            }
        }

        const raster = this.#fireRaster
        const frame = Math.floor(phase * FIRE_FRAMES_PER_LOOP)
        if (frame !== raster.frame) {
            this.#renderFireFrame(raster.pixels, frame / FIRE_FRAMES_PER_LOOP)
            raster.context.putImageData(raster.pixels, 0, 0)
            raster.frame = frame
        }
        return raster.field
    }

    #animation?: string
    #running = false

    constructor(options: HeatingSprayCutawayBlockOptions) {
        super(options)

        this.addProperty('phase', 0)
        this.addProperty(
            'running',
            true,
            false,
            (block: HeatingSprayCutawayBlock, running) =>
                block.#setRunning(running)
        )

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
        this.phase(options.phase ?? 0)
        this.running(options.running ?? true)
    }

    /** Returns the heating inlet and spray chamber outlet sides. */
    pipeSides(): typeof PORT_SIDES {
        return PORT_SIDES
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(side: PipeSide): PipePoint {
        const port = PORTS[side]
        const x =
            this.x() + ((port.x - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
        const y =
            this.y() + ((port.y - DESIGN_TOP) / DESIGN_HEIGHT) * this.height()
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

    /** Returns the flange center and its outward angle. */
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

        context.save()
        context.translate(this.x(), this.y())
        context.scale(
            this.width() / DESIGN_WIDTH,
            this.height() / DESIGN_HEIGHT
        )
        context.translate(-DESIGN_LEFT, -DESIGN_TOP)
        const phase = this.#normalizedPhase()
        this.#drawCutaway(context, phase)
        context.restore()
    }

    #normalizedPhase(): number {
        const phase = this.phase()
        return Number.isFinite(phase) ? phase - Math.floor(phase) : 0
    }

    #setRunning(running: boolean): void {
        if (running === this.#running) return
        this.#running = running

        if (this.#animation) {
            if (running) this.animationStart(this.#animation)
            else this.animationStop(this.#animation)
            return
        }

        const phase = this.#normalizedPhase()
        this.#animation = this.animate({
            phase: [phase, phase + 1],
            duration: LOOP_SECONDS * 1000,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #flangeIntensity(side: PipeSide): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #vertical(
        ctx: DrawingContext,
        top: number,
        bottom: number,
        stops: GradientStop[]
    ): CanvasGradient {
        return pipeGradient(ctx, 0, top, 0, bottom, stops)
    }

    #wave(phase: number, rate: number, offset = 0): number {
        const cycles = Math.round((REFERENCE_TIME_SPAN * rate) / FULL_TURN)
        return Math.sin(FULL_TURN * phase * cycles + offset)
    }

    #travel(phase: number, rate: number, offset: number): number {
        return (offset + phase * Math.round(REFERENCE_TIME_SPAN * rate)) % 1
    }

    #loopNoise(x: number, y: number, rate: number, phase: number): number {
        const span = REFERENCE_TIME_SPAN * rate
        const position = x - phase * span
        const sample = this.#noise(position, y)
        const wrap = this.#smoothstep(0.97, 1, phase)
        return wrap
            ? this.#mix(sample, this.#noise(position + span, y), wrap)
            : sample
    }

    #drawScale(ctx: DrawingContext): number {
        const { a, b } = ctx.getTransform()
        return Math.hypot(a, b)
    }

    #mix(from: number, to: number, amount: number): number {
        return from + (to - from) * amount
    }

    #smoothstep(lower: number, upper: number, value: number): number {
        const t = Math.max(0, Math.min(1, (value - lower) / (upper - lower)))
        return t * t * (3 - 2 * t)
    }

    #gridValue(x: number, y: number): number {
        let hash = Math.imul(x, 374761393) + Math.imul(y, 668265263)
        hash = Math.imul(hash ^ (hash >>> 13), 1274126177)
        return ((hash ^ (hash >>> 16)) >>> 0) / 4294967295
    }

    #noise(x: number, y: number): number {
        const column = Math.floor(x)
        const row = Math.floor(y)
        const across = this.#smoothstep(0, 1, x - column)
        const down = this.#smoothstep(0, 1, y - row)
        return this.#mix(
            this.#mix(
                this.#gridValue(column, row),
                this.#gridValue(column + 1, row),
                across
            ),
            this.#mix(
                this.#gridValue(column, row + 1),
                this.#gridValue(column + 1, row + 1),
                across
            ),
            down
        )
    }

    #stroke(
        ctx: DrawingContext,
        path: Path2D,
        color: Fill,
        width: number
    ): void {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke(path)
    }

    #finish(
        ctx: DrawingContext,
        path: Path2D,
        fill: Fill,
        border = EDGE,
        width = 3
    ): void {
        ctx.fillStyle = fill
        ctx.fill(path)
        this.#stroke(ctx, path, border, width)
    }

    #haze(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number,
        core: string,
        shoulder: string
    ): void {
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(width, height)
        const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        fill.addColorStop(0, core)
        fill.addColorStop(0.45, shoulder)
        fill.addColorStop(1, 'transparent')
        ctx.fillStyle = fill
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
    }

    #drawPort(ctx: DrawingContext, side: PipeSide): void {
        const port = PORTS[side]
        const left = side === 'left'
        const inward = left ? 1 : -1
        const neckHalf = 157
        const top = port.y - neckHalf
        const bottom = port.y + neckHalf
        const steel: GradientStop[] = [
            [0, '#3c3b42'],
            [0.15, '#55545c'],
            [0.29, '#82818a'],
            [0.4, '#66656d'],
            [0.62, '#424149'],
            [0.83, '#303037'],
            [1, '#3c3b43'],
        ]

        const pipe = new Path2D()
        pipe.rect(
            Math.min(port.x + inward * 115, port.x + inward * 193),
            top,
            78,
            neckHalf * 2
        )
        this.#finish(
            ctx,
            pipe,
            this.#vertical(ctx, top, bottom, steel),
            EDGE,
            4
        )

        drawBeveledPipeFlange(
            ctx,
            {
                ...port,
                angle: left ? Math.PI : 0,
                half: 247,
                depth: 127,
                neckHalf,
                collarHalf: 190,
            },
            steel,
            left ? -1 : 1,
            this.#flangeIntensity(side),
            steel,
            { start: [0, top], end: [0, bottom] }
        )
    }

    #drawHousingCollar(ctx: DrawingContext, side: PipeSide): void {
        const { x, y } = PORTS[side]
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(side === 'left' ? 1 : -1, 1)

        this.#finish(
            ctx,
            new Path2D('M119 -166 H141 V166 H119 Q114 0 119 -166 Z'),
            this.#vertical(ctx, -166, 166, [
                [0, '#2d2c33'],
                [0.26, '#535159'],
                [0.47, '#44434b'],
                [0.79, '#2f2e36'],
                [1, '#25252d'],
            ])
        )
        this.#finish(
            ctx,
            new Path2D(
                'M137 -185 H158 C174 -153 174 153 158 185 H137 Q129 0 137 -185 Z'
            ),
            this.#vertical(ctx, -185, 185, [
                [0, '#34333b'],
                [0.28, '#5b5963'],
                [0.49, '#494851'],
                [0.79, '#34333c'],
                [1, '#292830'],
            ])
        )
        ctx.restore()
    }

    #drawMount(ctx: DrawingContext): void {
        this.#finish(
            ctx,
            new Path2D(
                'M602 1387 H2245 Q2281 1387 2281 1423 V1471 H572 V1421 Q572 1387 602 1387 Z'
            ),
            this.#vertical(ctx, 1387, 1471, [
                [0, '#25252b'],
                [0.25, '#19191e'],
                [1, '#202026'],
            ])
        )
        this.#finish(
            ctx,
            new Path2D('M551 1461 H2302 L2326 1481 V1505 H527 V1481 Z'),
            this.#vertical(ctx, 1461, 1505, [
                [0, '#3c3c42'],
                [0.43, '#2d2d33'],
                [0.51, '#25252b'],
                [1, '#222228'],
            ])
        )
    }

    #drawShells(ctx: DrawingContext): void {
        this.#finish(
            ctx,
            HeatingSprayCutawayBlock.#centerBody,
            this.#vertical(ctx, 509, 1050, JACKET)
        )
        ctx.save()
        ctx.clip(HeatingSprayCutawayBlock.#centerBody)
        for (const x of [1603, 1636, 1670, 1702]) {
            this.#stroke(
                ctx,
                new Path2D(`M${x} 507 Q${x + 17} 766 ${x + 3} 1053`),
                '#18181e',
                4
            )
        }
        ctx.restore()

        for (const [shell, left, right] of [
            [HeatingSprayCutawayBlock.#leftShell, 433, 1526],
            [HeatingSprayCutawayBlock.#rightShell, 1790, 2412],
        ] as const) {
            this.#finish(
                ctx,
                shell,
                this.#vertical(ctx, 300, 1298, JACKET),
                EDGE,
                4
            )
            ctx.save()
            ctx.clip(shell)
            this.#haze(ctx, left - 43, 654, 103, 480, '#adaeb72e', '#a0a2ac15')
            this.#haze(ctx, right + 40, 690, 105, 460, '#a0a2ac39', '#a0a2ac14')
            for (let y = 318; y < 1298; y += 7) {
                ctx.fillStyle = y % 3 ? '#f0f1ff04' : '#11111808'
                ctx.fillRect(308, y, 2240, 2.5)
            }
            ctx.restore()
        }
        this.#stroke(
            ctx,
            new Path2D(
                'M454 301 C398 476 396 1112 447 1296 M1518 301 Q1540 800 1517 1294 M1790 301 Q1806 776 1788 1295 M2393 301 C2455 401 2459 1133 2401 1297'
            ),
            '#1b1b21',
            4
        )
    }

    #renderFireFrame(frame: ImageData, phase: number): void {
        const { width, height, data } = frame

        for (let column = 0; column < width; column++) {
            const x = column / (width - 1)
            const expansion = this.#smoothstep(0.02, 0.42, x)
            const downstream = x * 6.3
            const jets = HeatingSprayCutawayBlock.#flameJets.map(
                (jet, index) => {
                    // Eddies travel downstream and lift away from the root as the plume expands.
                    const position = x * 6.8
                    const seed = index * 19.4
                    const eddy = this.#loopNoise(
                        position,
                        seed,
                        jet.speed,
                        phase
                    )
                    const curl = this.#loopNoise(
                        position * 2.35,
                        seed + 6.2,
                        jet.speed * 2.35,
                        phase
                    )
                    const height =
                        jet.root -
                        jet.lift * x ** 1.27 +
                        expansion * ((eddy - 0.5) * 0.16 + (curl - 0.5) * 0.065)
                    const spread =
                        jet.width * (0.68 + expansion * (0.75 + 0.6 * eddy))
                    const fuel =
                        0.67 +
                        0.33 *
                            this.#loopNoise(
                                position * 1.4,
                                seed + 2.6,
                                jet.speed * 1.4,
                                phase
                            )
                    return {
                        height,
                        spread,
                        reach: jet.reach + (eddy - 0.5) * 0.18,
                        fuel,
                    }
                }
            )

            for (let row = 0; row < height; row++) {
                const y = row / (height - 1)
                const rising = y * 8.2 + x * x * 2.3
                const roll = this.#loopNoise(
                    downstream * 1.06,
                    rising,
                    3.15 * 1.06,
                    phase
                )
                const fold = this.#loopNoise(
                    downstream * 2.1 + roll * 1.65,
                    rising * 2.1 + roll * 1.7,
                    3.15 * 2.1,
                    phase
                )
                const fleck = this.#loopNoise(
                    downstream * 4.4 + fold * 1.1,
                    rising * 4.4 + fold * 2,
                    3.15 * 4.4,
                    phase
                )
                const warpedY =
                    y +
                    expansion * ((roll - 0.5) * 0.094 + (fold - 0.5) * 0.039)
                let body = 0
                let sheet = 0
                for (const jet of jets) {
                    const distance = Math.abs(warpedY - jet.height) / jet.spread
                    const boundary =
                        distance + 0.48 * (fold - 0.5) + 0.2 * (fleck - 0.5)
                    const fade =
                        1 -
                        this.#smoothstep(
                            jet.reach - 0.28,
                            jet.reach,
                            x + (0.5 - fold) * 0.15
                        )
                    const fuel = fade * jet.fuel
                    const interior =
                        (1 - this.#smoothstep(0.07, 1.02, boundary)) * fuel
                    const rim =
                        this.#smoothstep(0.62, 0.87, boundary) *
                        (1 - this.#smoothstep(0.92, 1.17, boundary))
                    body = Math.max(body, interior * (0.65 + fold * 0.43))
                    sheet = Math.max(sheet, rim * fuel * (0.23 + 0.77 * fleck))
                }
                const warmth = this.#smoothstep(0.11, 0.75, body)
                const hot =
                    this.#smoothstep(0.54, 0.91, body) *
                    (1 - this.#smoothstep(0.34, 0.91, x))
                const blue =
                    (1 - this.#smoothstep(0.017, 0.09, x)) *
                    this.#smoothstep(0.22, 0.63, body)
                const opacity = Math.max(
                    this.#smoothstep(0.032, 0.61, body),
                    sheet * 0.78
                )
                const index = (row * width + column) * 4
                data[index] = 248 - 168 * blue
                data[index + 1] =
                    39 + 111 * warmth + 88 * hot + 22 * sheet + 25 * blue
                data[index + 2] = 6 + 20 * warmth + 122 * hot + 171 * blue
                data[index + 3] = 255 * opacity
            }
        }
    }

    #drawFire(ctx: DrawingContext, phase: number): void {
        const fireField = this.#fireField(phase)
        ctx.save()
        ctx.clip(HeatingSprayCutawayBlock.#hotWindow)
        ctx.fillStyle = this.#vertical(ctx, 418, 1170, [
            [0, '#201719'],
            [0.43, '#49211a'],
            [1, '#291c1e'],
        ])
        ctx.fillRect(475, 415, 1000, 760)
        this.#haze(ctx, 645, 767, 445, 312, '#d5532278', '#a72f233d')
        ctx.globalCompositeOperation = 'screen'
        ctx.save()
        ctx.globalAlpha = 0.27
        ctx.filter = `blur(${18 * this.#drawScale(ctx)}px)`
        ctx.drawImage(fireField, 475, 395, 1045, 785)
        ctx.restore()
        ctx.drawImage(fireField, 475, 395, 1045, 785)
        for (const tip of HeatingSprayCutawayBlock.#flameTips) {
            const age = this.#travel(phase, tip.speed, tip.offset)
            const x = 497 + age * 650
            const y = 765 + 190 * tip.height - age * (105 + 49 * tip.height)
            const curl = this.#loopNoise(x * 0.006, y * 0.008, 1.8, phase) - 0.5
            const length = tip.reach * (0.6 + age * 0.6)
            const lift = 80 + 100 * curl
            const width = 8 + 18 * Math.sin(Math.PI * age)
            const tongue = new Path2D()
            tongue.moveTo(x, y)
            tongue.bezierCurveTo(
                x + length * 0.32,
                y - width,
                x + length * 0.79,
                y + lift * 0.24,
                x + length,
                y - lift
            )
            tongue.bezierCurveTo(
                x + length * 0.94,
                y + lift * 0.42,
                x + length * 0.3,
                y + 2 * width,
                x,
                y
            )
            ctx.globalAlpha =
                Math.sin(Math.PI * age) * (0.15 + 0.32 * (curl + 0.5))
            ctx.filter = `blur(${4 * this.#drawScale(ctx)}px)`
            ctx.fillStyle = pipeGradient(ctx, x, y, x + length, y - lift, [
                [0, '#e4461400'],
                [0.28, '#ff6e2375'],
                [0.63, '#ffbe52c9'],
                [0.87, '#ff873c78'],
                [1, '#ff682900'],
            ])
            ctx.fill(tongue)
        }
        ctx.filter = 'none'
        for (const ember of HeatingSprayCutawayBlock.#embers) {
            const age = this.#travel(phase, ember.speed, ember.offset)
            const x = 484 + age * (840 + ember.drift * 135)
            const y =
                582 +
                ember.lane * 570 -
                age * (160 + ember.drift * 110) +
                13 * Math.sin(age * 12 + ember.offset * 6.28)
            ctx.globalAlpha =
                Math.sin(Math.PI * age) * (0.17 + 0.52 * ember.size)
            const radius = 0.9 + 2.2 * ember.size
            ctx.fillStyle = '#ffb74d'
            ctx.beginPath()
            ctx.ellipse(x, y, radius * 2, radius, -0.27, 0, 2 * Math.PI)
            ctx.fill()
        }
        ctx.restore()
    }

    #drawCoils(ctx: DrawingContext, phase: number): void {
        const coilMask = new Path2D()
        coilMask.addPath(HeatingSprayCutawayBlock.#hotWindow)
        coilMask.addPath(new Path2D('M1453 920 H1697 V1045 H1453 Z'))
        ctx.save()
        ctx.clip(coilMask)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        const scale = this.#drawScale(ctx)
        for (const [index, coil] of HeatingSprayCutawayBlock.#coils.entries()) {
            const { path } = coil
            const paintAcross = (stops: GradientStop[]) =>
                pipeGradient(ctx, 702, 515, 1675, 742, stops)
            this.#stroke(ctx, path, '#621a12', 59)
            this.#stroke(
                ctx,
                path,
                paintAcross([
                    [0, '#ea760e'],
                    [0.43, '#f34c0b'],
                    [0.72, '#ee2d13'],
                    [1, '#d51f22'],
                ]),
                54
            )
            ctx.filter = `blur(${5 * scale}px)`
            this.#stroke(
                ctx,
                path,
                paintAcross([
                    [0, '#ffb52c'],
                    [0.4, '#ff8523'],
                    [0.72, '#ff4c2e'],
                    [1, '#ff4538'],
                ]),
                37
            )
            ctx.filter = `blur(${8 * scale}px)`
            ctx.globalAlpha =
                0.9 +
                0.07 * this.#wave(phase, 1.5) +
                0.03 * this.#wave(phase, 3.2)
            this.#stroke(
                ctx,
                path,
                paintAcross([
                    [0, '#ffe261'],
                    [0.4, '#ffba40'],
                    [0.73, '#ff6f55'],
                    [1, '#ff8162'],
                ]),
                17
            )
            ctx.filter = 'none'
            ctx.globalAlpha = 1
            this.#drawCoilWater(ctx, coil, phase, index)
        }
        ctx.restore()
    }

    #drawCoilWater(
        ctx: DrawingContext,
        { length, points }: Coil,
        phase: number,
        index: number
    ): void {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        const count = Math.round(length / 111)
        for (let streak = 0; streak < count; streak++) {
            const offset = 0.055 * Math.sin(streak * 5.12 + index)
            const progress = this.#travel(
                phase,
                325 / length,
                1 + streak / count + offset
            )
            const position = Math.floor(progress * (points.length - 1))
            const span =
                8 + Math.round(9 * (0.5 + 0.5 * Math.sin(streak * 2.3)))
            const start = points[Math.max(0, position - span)]
            const end = points[position]
            const filament = new Path2D()
            filament.moveTo(...start)
            const lateral = 6 * Math.sin(streak * 4.9 + progress * 8)
            for (
                let step = Math.max(1, position - span + 1);
                step <= position;
                step++
            ) {
                const [x, y] = points[step]
                const [previousX, previousY] = points[step - 1]
                const segmentLength =
                    Math.hypot(x - previousX, y - previousY) || 1
                filament.lineTo(
                    x - ((y - previousY) * lateral) / segmentLength,
                    y + ((x - previousX) * lateral) / segmentLength
                )
            }
            if (end === start) continue
            ctx.globalAlpha =
                this.#smoothstep(0, 0.03, progress) *
                (1 - this.#smoothstep(0.975, 1, progress))
            this.#stroke(
                ctx,
                filament,
                pipeGradient(ctx, start[0], start[1], end[0], end[1], [
                    [0, '#b3f3ff00'],
                    [0.38, '#a5eafa57'],
                    [0.78, '#c0f7ff89'],
                    [1, '#e0fbff00'],
                ]),
                5
            )
        }
        ctx.restore()
    }

    #drawSprayChamber(ctx: DrawingContext, phase: number): void {
        this.#finish(
            ctx,
            HeatingSprayCutawayBlock.#coldWindow,
            this.#vertical(ctx, 418, 1171, [
                [0, '#121317'],
                [0.52, '#1b1b24'],
                [0.87, '#27232b'],
                [1, '#24242a'],
            ])
        )
        this.#finish(
            ctx,
            HeatingSprayCutawayBlock.#passage,
            this.#vertical(ctx, 785, 1044, [
                [0, '#9d403d'],
                [0.16, '#e15643'],
                [0.52, '#ff583b'],
                [0.81, '#a13026'],
                [1, '#ff5638'],
            ]),
            '#482329',
            12
        )
        ctx.save()
        ctx.clip(HeatingSprayCutawayBlock.#passage)
        this.#haze(ctx, 1934, 963, 350, 84, '#ffd298b8', '#ff6c4790')
        this.#haze(ctx, 2170, 839, 250, 84, '#ffad759e', '#ff615747')
        const vapor = new Path2D(
            'M1695 981 C1812 929 1835 1002 1934 961 S2048 890 2119 933 S2222 887 2282 886 M1795 1011 C1882 978 1934 1059 2035 994 S2137 956 2278 919'
        )
        ctx.filter = `blur(${12 * this.#drawScale(ctx)}px)`
        ctx.translate(18 * this.#wave(phase, 0.8), 8 * this.#wave(phase, 1.32))
        this.#stroke(ctx, vapor, '#ffd9ae9c', 19)
        ctx.restore()

        ctx.save()
        ctx.clip(HeatingSprayCutawayBlock.#passage)
        ctx.globalCompositeOperation = 'screen'
        for (let index = 0; index < 13; index++) {
            const progress = this.#travel(phase, 0.43, index / 13)
            const x = 1700 + progress * 710
            const y =
                964 +
                39 * Math.sin(index * 7.3) -
                50 * this.#smoothstep(1870, 2180, x)
            const length = 26 + 42 * (0.5 + 0.5 * Math.sin(index * 4.2))
            const ribbon = new Path2D()
            ribbon.moveTo(x - length, y + 7)
            ribbon.quadraticCurveTo(x - length * 0.4, y - 4, x, y)
            ctx.globalAlpha =
                this.#smoothstep(0, 0.06, progress) *
                (1 - this.#smoothstep(0.88, 1, progress))
            this.#stroke(
                ctx,
                ribbon,
                pipeGradient(ctx, x - length, y, x, y, [
                    [0, '#ffbf8400'],
                    [0.43, '#ffc69442'],
                    [0.74, '#ffe7d975'],
                    [1, '#ffc69400'],
                ]),
                4
            )
        }
        ctx.restore()

        ctx.save()
        ctx.clip(HeatingSprayCutawayBlock.#coldWindow)
        ctx.globalCompositeOperation = 'screen'
        this.#haze(ctx, 2092, 698, 183, 288, '#007ecab3', '#0089d46a')
        const cone = new Path2D(
            'M2075 516 H2088 C2108 590 2238 752 2300 911 Q2260 998 2103 995 Q1941 996 1852 894 C1922 762 2037 621 2075 516 Z'
        )
        this.#haze(ctx, 2086, 644, 119, 228, '#009becc9', '#1198f674')
        this.#haze(ctx, 2081, 552, 39, 128, '#48ccffdb', '#03a2fa50')
        this.#haze(ctx, 2095, 841, 221, 163, '#3ac6ff80', '#3ac6ff4d')
        ctx.save()
        ctx.clip(cone)
        ctx.lineCap = 'round'
        for (const drop of HeatingSprayCutawayBlock.#sprayDrops) {
            const age = this.#travel(phase, drop.speed, drop.depth)
            const y = 521 + 456 * (age * 0.72 + age * age * 0.28)
            const drift = drop.spread * (y - 518)
            const x =
                2081 +
                drift +
                age * 5 * this.#wave(phase, 5, drop.bright * FULL_TURN)
            const length = 5 + drop.size ** 2 * (34 + age * 31)
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.lineTo(x + drop.spread * length * 0.8, y + length)
            ctx.strokeStyle = `rgba(108,211,255,${(1 - age ** 3) * (0.018 + 0.24 * drop.bright)})`
            ctx.lineWidth = 0.7 + drop.size ** 2 * 2.4
            ctx.stroke()
        }
        ctx.restore()
        this.#haze(ctx, 2076, 940, 221, 111, '#9edcff64', '#63cffe35')
        for (const puff of HeatingSprayCutawayBlock.#steamPuffs) {
            const age = this.#travel(phase, puff.speed, puff.offset)
            const x =
                2087 + puff.origin * (90 + age * 38) + puff.drift * age * 120
            const y = 930 - age * (90 + puff.size * 125)
            const fade = Math.sin(Math.PI * age) * (1 - age * 0.55)
            ctx.globalAlpha = fade * (0.28 + puff.size * 0.65)
            this.#haze(
                ctx,
                x,
                y,
                35 + age * 91 + puff.size * 14,
                18 + age * 52,
                '#d8eefb46',
                '#89d9fa20'
            )
        }
        ctx.restore()
    }

    #drawNozzle(ctx: DrawingContext, phase: number): void {
        const feed = new Path2D()
        feed.rect(2113, 447, 230, 22)
        this.#finish(
            ctx,
            feed,
            this.#vertical(ctx, 447, 469, [
                [0, '#283341'],
                [0.26, '#8197aa'],
                [0.54, '#4a5e6e'],
                [1, '#6186a6'],
            ])
        )
        ctx.save()
        ctx.clip(feed)
        for (let index = 0; index < 5; index++) {
            const x = 2371 - 281 * this.#travel(phase, 0.87, index / 5)
            const y = 455 + 4 * Math.sin(index * 3.7 + x * 0.043)
            const ripple = pipeGradient(ctx, x - 12, y, x + 26, y, [
                [0, '#80d9ff00'],
                [0.26, '#9addffac'],
                [0.54, '#b8efffa0'],
                [1, '#80d9ff00'],
            ])
            ctx.fillStyle = ripple
            ctx.fillRect(x - 12, y, 38, 2.7)
        }
        ctx.restore()
        this.#finish(
            ctx,
            new Path2D(
                'M2066 418 H2098 V440 Q2112 443 2112 458 V479 H2057 V453 Q2057 442 2066 440 Z'
            ),
            pipeGradient(ctx, 2056, 0, 2112, 0, [
                [0, '#23303b'],
                [0.29, '#667a8d'],
                [0.49, '#8195a7'],
                [1, '#293a4b'],
            ])
        )
        this.#finish(
            ctx,
            new Path2D(
                'M2109 446 H2117 Q2127 447 2127 459 Q2127 475 2118 475 H2110 Z'
            ),
            '#526579'
        )
        this.#finish(
            ctx,
            new Path2D('M2055 475 Q2080 469 2106 475 L2110 487 H2054 Z'),
            '#687e93'
        )
        this.#finish(
            ctx,
            new Path2D('M2055 487 H2108 L2089 523 H2072 Z'),
            this.#vertical(ctx, 487, 523, [
                [0, '#456075'],
                [0.68, '#6099bd'],
                [1, '#9be4ff'],
            ]),
            '#1c425a'
        )
    }

    #drawCouplingEntry(ctx: DrawingContext): void {
        const upperLip = new Path2D(
            'M1454 915 C1508 918 1588 915 1634 919 L1636 935 C1588 931 1509 934 1454 930 Z'
        )
        this.#finish(
            ctx,
            upperLip,
            this.#vertical(ctx, 915, 935, [
                [0, '#482b30'],
                [0.38, '#825052'],
                [0.64, '#673639'],
                [1, '#512528'],
            ]),
            '#4a282b',
            2.5
        )

        const lowerLip = new Path2D(
            'M1454 1043 H1587 Q1614 1043 1639 1041 L1638 1055 H1454 Z'
        )
        this.#finish(
            ctx,
            lowerLip,
            this.#vertical(ctx, 1041, 1055, [
                [0, '#973530'],
                [0.42, '#713637'],
                [1, '#482a2d'],
            ]),
            '#3c2227',
            2.5
        )

        const contact = new Path2D(
            'M1596 934 Q1616 935 1634 934 Q1642 984 1637 1042 H1596 Z'
        )
        ctx.fillStyle = pipeGradient(ctx, 1596, 0, 1638, 0, [
            [0, '#521c1c00'],
            [0.62, '#55192124'],
            [1, '#42191dcc'],
        ])
        ctx.fill(contact)
        this.#stroke(
            ctx,
            new Path2D('M1550 983 C1577 983 1614 983 1639 984'),
            pipeGradient(ctx, 1550, 0, 1639, 0, [
                [0, '#ffc6a500'],
                [0.76, '#ffa57fba'],
                [1, '#d97b60a0'],
            ]),
            2.2
        )
    }

    #drawCenterCoupling(ctx: DrawingContext): void {
        const sleeve = new Path2D(
            'M1640 885 Q1667 881 1695 885 C1702 891 1705 914 1706 941 C1710 990 1706 1066 1697 1091 Q1684 1094 1638 1093 C1632 1093 1630 1073 1630 1056 C1629 1031 1634 968 1630 940 C1627 918 1630 887 1640 885 Z'
        )
        this.#finish(
            ctx,
            sleeve,
            this.#vertical(ctx, 883, 1094, [
                [0, '#333137'],
                [0.14, '#58505a'],
                [0.34, '#7f7174'],
                [0.43, '#938387'],
                [0.59, '#60565e'],
                [0.8, '#3b363e'],
                [0.96, '#292831'],
                [1, '#37353d'],
            ]),
            '#1c191f',
            4
        )

        ctx.save()
        ctx.clip(sleeve)
        const side = new Path2D(
            'M1639 885 C1637 905 1641 927 1641 946 C1644 990 1641 1056 1638 1093 H1620 V885 Z'
        )
        ctx.fillStyle = this.#vertical(ctx, 885, 1093, [
            [0, '#322e36'],
            [0.31, '#50404a'],
            [0.49, '#68474b'],
            [0.69, '#43363e'],
            [1, '#27262d'],
        ])
        ctx.fill(side)
        this.#haze(ctx, 1640, 954, 27, 67, '#d687731f', '#b3726012')
        this.#stroke(
            ctx,
            new Path2D(
                'M1639 886 C1637 906 1641 928 1641 949 C1644 992 1641 1056 1638 1093'
            ),
            '#281f27',
            2.5
        )
        this.#stroke(
            ctx,
            new Path2D(
                'M1669 884 C1675 916 1677 961 1676 989 C1676 1033 1672 1069 1669 1093'
            ),
            '#211d24',
            4
        )
        this.#stroke(
            ctx,
            new Path2D(
                'M1641 889 Q1667 885 1693 889 M1640 1088 Q1668 1090 1695 1087'
            ),
            '#a8989e32',
            2
        )
        ctx.restore()
    }

    #drawCutaway(ctx: DrawingContext, phase: number): void {
        const flangeLighting = PORT_SIDES.map((side) =>
            this.#flangeIntensity(side)
        ).join(',')
        drawStaticLayer(
            this,
            ctx,
            'housing',
            DRAWING_BOUNDS,
            (artwork) => this.#drawHousing(artwork),
            flangeLighting
        )

        this.#drawFire(ctx, phase)
        this.#stroke(ctx, HeatingSprayCutawayBlock.#hotWindow, '#2d1816', 4)
        this.#drawSprayChamber(ctx, phase)
        this.#drawNozzle(ctx, phase)
        this.#drawCoils(ctx, phase)

        drawStaticLayer(
            this,
            ctx,
            'housing-details',
            DRAWING_BOUNDS,
            (artwork) => this.#drawHousingDetails(artwork)
        )
    }

    #drawHousing(ctx: DrawingContext): void {
        this.#drawMount(ctx)
        for (const side of PORT_SIDES) this.#drawPort(ctx, side)
        this.#drawShells(ctx)
        for (const side of PORT_SIDES) this.#drawHousingCollar(ctx, side)

        this.#finish(
            ctx,
            new Path2D(
                'M527 398 H1472 V1190 H900 Q889 1189 877 1181 L793 1126 L735 1049 L652 1009 L648 934 L536 820 L533 754 L484 566 Z'
            ),
            this.#vertical(ctx, 398, 1190, [
                [0, '#56362e'],
                [0.25, '#3e2829'],
                [0.62, '#684035'],
                [1, '#53312c'],
            ]),
            '#19161a'
        )
        this.#finish(
            ctx,
            new Path2D(
                'M1827 398 H2350 C2371 540 2375 685 2381 817 L2264 926 L2252 1006 L2139 1024 L2099 1114 L1992 1181 Q1980 1190 1963 1190 H1827 Z'
            ),
            this.#vertical(ctx, 398, 1190, [
                [0, '#33343c'],
                [0.46, '#303d4c'],
                [0.69, '#496071'],
                [1, '#303543'],
            ]),
            '#1a1b22'
        )
    }

    #drawHousingDetails(ctx: DrawingContext): void {
        this.#drawCouplingEntry(ctx)
        this.#drawCenterCoupling(ctx)

        this.#finish(
            ctx,
            new Path2D(
                'M660 1213 H747 C755 1251 753 1286 782 1297 V1389 L746 1462 H660 Z M2107 1213 H2190 V1462 H2108 L2071 1388 V1297 C2097 1297 2103 1255 2107 1213 Z'
            ),
            '#1d1d23'
        )
        this.#finish(
            ctx,
            new Path2D(
                'M661 1213 H745 V1461 H661 Z M2109 1213 H2191 V1461 H2109 Z'
            ),
            pipeGradient(ctx, 2109, 0, 2191, 0, [
                [0, '#26262c'],
                [0.55, '#34343b'],
                [0.85, '#414149'],
                [1, '#313138'],
            ])
        )
    }
}

export interface HeatingSprayCutawayBlock extends OwnOptionAccessors<
    HeatingSprayCutawayBlockOptions,
    PipeJoinOptions
> {}
