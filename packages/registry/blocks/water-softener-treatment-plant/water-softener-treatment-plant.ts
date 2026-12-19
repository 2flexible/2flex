import {
    ShapeBlock,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'
import {
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface WaterSoftenerTreatmentPlantBlockOptions extends ShapeBlockOptions {
    /** Whether water is moving in the sight glasses. */
    running?: boolean
    /** Position in the water-flow animation loop, from 0 to 1. */
    phase?: number
}

const DESIGN_LEFT = 75
const DESIGN_TOP = 112
const DESIGN_WIDTH = 2612
const DESIGN_HEIGHT = 1402
const DEFAULT_WIDTH = 360
const FLOW_LOOP_SECONDS = 60
const FULL_TURN = 2 * Math.PI
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string
type Point = readonly [x: number, y: number]

const CYLINDER_STEEL: GradientStop[] = [
    [0, '#22242d'],
    [0.12, '#1d2028'],
    [0.39, '#3e4049'],
    [0.58, '#575963'],
    [0.69, '#737681'],
    [0.75, '#9496a0'],
    [0.78, '#80828d'],
    [0.88, '#4b4e57'],
    [1, '#2f313a'],
]
const TUBE_STEEL: GradientStop[] = [
    [0, '#494b54'],
    [0.13, '#656770'],
    [0.26, '#878891'],
    [0.33, '#777982'],
    [0.5, '#50525c'],
    [0.69, '#333640'],
    [0.86, '#222631'],
    [1, '#323642'],
]
const BLUE_STEEL: GradientStop[] = [
    [0, '#223650'],
    [0.16, '#34557a'],
    [0.31, '#577fa8'],
    [0.42, '#496f99'],
    [0.72, '#2b476e'],
    [1, '#203552'],
]
const VESSEL_STEEL: GradientStop[] = [
    [0, '#464850'],
    [0.13, '#666771'],
    [0.27, '#b0b1b9'],
    [0.35, '#83858d'],
    [0.57, '#45464f'],
    [0.75, '#2b2d37'],
    [1, '#2b303c'],
]
const FRAME: GradientStop[] = [
    [0, '#21232e'],
    [0.18, '#373a46'],
    [0.67, '#2a2c37'],
    [1, '#22242d'],
]

const SILVER: GradientStop[] = [
    [0, '#474751'],
    [0.16, '#70707a'],
    [0.36, '#b9b8bf'],
    [0.61, '#76767e'],
    [0.83, '#4c4c55'],
    [1, '#585861'],
]

/** Draws a water softener treatment plant with five animated sight glasses. */
export class WaterSoftenerTreatmentPlantBlock extends ShapeBlock<WaterSoftenerTreatmentPlantBlockOptions> {
    #animation?: string
    #running = false

    constructor(options: WaterSoftenerTreatmentPlantBlockOptions) {
        super(options)
        this.addProperty('phase', 0)
        this.addProperty(
            'running',
            true,
            false,
            (block: WaterSoftenerTreatmentPlantBlock, running) =>
                block.#setRunning(running)
        )
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
        this.phase(options.phase ?? 0)
        this.running(options.running ?? true)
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
        this.#drawPlant(context, this.#normalizedPhase())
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
            duration: FLOW_LOOP_SECONDS * 1000,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #stroke(
        ctx: DrawingContext,
        color: Fill,
        width: number,
        path?: Path2D
    ): void {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        if (path) ctx.stroke(path)
        else ctx.stroke()
    }

    #paint(
        ctx: DrawingContext,
        fill: Fill,
        outline: string,
        width: number
    ): void {
        ctx.fillStyle = fill
        ctx.fill()
        this.#stroke(ctx, outline, width)
    }

    #horizontal(
        ctx: DrawingContext,
        left: number,
        right: number,
        stops: GradientStop[]
    ): CanvasGradient {
        return pipeGradient(ctx, left, 0, right, 0, stops)
    }

    #vertical(
        ctx: DrawingContext,
        top: number,
        bottom: number,
        stops: GradientStop[]
    ): CanvasGradient {
        return pipeGradient(ctx, 0, top, 0, bottom, stops)
    }

    #radial(
        ctx: DrawingContext,
        x: number,
        y: number,
        radiusX: number,
        radiusY: number,
        color: string
    ): void {
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(radiusX, radiusY)
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        gradient.addColorStop(0, color)
        gradient.addColorStop(1, 'transparent')
        ctx.fillStyle = gradient
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
    }

    #box(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number | number[],
        fill: Fill,
        line = 4
    ): void {
        ctx.beginPath()
        ctx.roundRect(x, y, width, height, radius)
        this.#paint(ctx, fill, EDGE, line)
    }

    #oval(
        ctx: DrawingContext,
        x: number,
        y: number,
        rx: number,
        ry: number,
        fill: Fill,
        line = 4
    ): void {
        ctx.beginPath()
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        this.#paint(ctx, fill, EDGE, line)
    }

    #polygon(
        ctx: DrawingContext,
        points: readonly Point[],
        fill: Fill,
        width = 4
    ): void {
        const [first, ...rest] = points
        ctx.beginPath()
        ctx.moveTo(...first)
        for (const point of rest) ctx.lineTo(...point)
        ctx.closePath()
        this.#paint(ctx, fill, EDGE, width)
    }

    // Whole cycles keep the animated water continuous when the timeline loops.
    #travel(
        phase: number,
        rate: number,
        offset: number,
        period: number
    ): number {
        const laps = Math.round((FLOW_LOOP_SECONDS * rate) / period)
        const distance = offset + phase * laps * period
        return distance - Math.floor(distance / period) * period
    }

    #wave(phase: number, rate: number, offset: number): number {
        const cycles = Math.round((FLOW_LOOP_SECONDS * rate) / FULL_TURN)
        return Math.sin(phase * cycles * FULL_TURN + offset)
    }

    #pipe(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        diameter: number,
        blue = false
    ): void {
        const top = y - diameter / 2
        this.#box(
            ctx,
            x,
            top,
            width,
            diameter,
            Math.min(12, diameter / 6),
            this.#vertical(
                ctx,
                top,
                top + diameter,
                blue ? BLUE_STEEL : TUBE_STEEL
            )
        )
    }

    #column(
        ctx: DrawingContext,
        x: number,
        top: number,
        width: number,
        height: number,
        blue = false,
        radius: number | number[] = 6
    ): void {
        this.#box(
            ctx,
            x - width / 2,
            top,
            width,
            height,
            radius,
            this.#horizontal(
                ctx,
                x - width / 2,
                x + width / 2,
                blue ? BLUE_STEEL : TUBE_STEEL
            )
        )
    }

    #bentPipe(
        ctx: DrawingContext,
        path: Path2D,
        diameter: number,
        blue = false
    ): void {
        const shades = blue
            ? ['#283e5d', '#304e72', '#365d86', '#426b98', '#4f7ca8', '#6090bd']
            : ['#363943', '#424550', '#4d505b', '#5e606c', '#70737f', '#838691']
        this.#stroke(ctx, EDGE, diameter + 5, path)
        for (const [index, scale] of [
            1, 0.88, 0.73, 0.56, 0.37, 0.18,
        ].entries()) {
            ctx.save()
            ctx.translate(-diameter * 0.036 * index, -diameter * 0.036 * index)
            this.#stroke(ctx, shades[index], diameter * scale, path)
            ctx.restore()
        }
    }

    #coupling(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        diameter: number,
        blue = false
    ): void {
        ctx.save()
        ctx.translate(x, y)
        const half = diameter / 2
        const left = -width / 2
        const right = width / 2
        const profile = this.#vertical(
            ctx,
            -half,
            half,
            blue ? BLUE_STEEL : TUBE_STEEL
        )
        ctx.beginPath()
        ctx.moveTo(left + 5, -half)
        ctx.lineTo(right - 6, -half)
        ctx.bezierCurveTo(right + 4, -half, right + 4, half, right - 6, half)
        ctx.lineTo(left + 5, half)
        ctx.bezierCurveTo(left - 6, half, left - 6, -half, left + 5, -half)
        ctx.closePath()
        this.#paint(ctx, profile, EDGE, 3.6)
        ctx.beginPath()
        ctx.moveTo(width * 0.16, -half + 1)
        ctx.bezierCurveTo(
            width * 0.01,
            -half * 0.46,
            width * 0.01,
            half * 0.46,
            width * 0.16,
            half - 1
        )
        this.#stroke(ctx, '#1a1c24', 3)
        ctx.restore()
    }

    #boltedCollar(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        diameter: number
    ): void {
        for (const offset of [-0.22, 0.22]) {
            for (const side of [-1, 1]) {
                this.#box(
                    ctx,
                    x + side * (width / 2 + 1) - 4,
                    y + diameter * offset - 5,
                    8,
                    10,
                    2,
                    '#6a6c78',
                    2.3
                )
            }
        }
        this.#coupling(ctx, x, y, width, diameter)
    }

    #drawSkid(ctx: DrawingContext): void {
        for (const [x, side] of [
            [160, 1],
            [1382, 0],
            [2598, -1],
        ]) {
            this.#box(
                ctx,
                x - 24,
                1438,
                48,
                57,
                2,
                this.#horizontal(ctx, x - 24, x + 24, FRAME)
            )
            const shift = side * 13
            this.#polygon(
                ctx,
                [
                    [x - 50 - shift, 1496],
                    [x - 32, 1483],
                    [x + 32, 1483],
                    [x + 50 - shift, 1496],
                    [x + 50 - shift, 1510],
                    [x - 50 - shift, 1510],
                ],
                this.#vertical(ctx, 1483, 1510, FRAME)
            )
            ctx.beginPath()
            ctx.moveTo(x - 46, 1495)
            ctx.lineTo(x + 39, 1495)
            this.#stroke(ctx, '#5a5b66', 2.4)
        }
        this.#box(
            ctx,
            95,
            1394,
            2570,
            57,
            3,
            this.#vertical(ctx, 1394, 1451, [
                [0, '#161821'],
                [0.27, '#1d1f2a'],
                [0.76, '#252630'],
                [1, '#1e2029'],
            ])
        )
        this.#polygon(
            ctx,
            [
                [78, 1398],
                [185, 1337],
                [2567, 1337],
                [2683, 1398],
            ],
            this.#vertical(ctx, 1337, 1398, FRAME)
        )
        for (const [left, right] of [
            [145, 1337],
            [1413, 1600],
            [1683, 2615],
        ]) {
            this.#polygon(
                ctx,
                [
                    [left, 1385],
                    [left + 43, 1350],
                    [right - 52, 1350],
                    [right, 1385],
                ],
                '#1b1d26',
                3.5
            )
        }
        this.#box(ctx, 79, 1446, 2603, 12, 3, '#30333f')
        this.#polygon(
            ctx,
            [
                [1593, 455],
                [1602, 447],
                [2310, 447],
                [2311, 488],
                [1644, 488],
                [1644, 1342],
                [1593, 1342],
            ],
            this.#horizontal(ctx, 1593, 2311, FRAME)
        )
        for (const x of [2205, 2264])
            this.#box(
                ctx,
                x,
                484,
                49,
                860,
                4,
                this.#horizontal(ctx, x, x + 49, FRAME)
            )
        this.#box(
            ctx,
            1631,
            1136,
            635,
            39,
            3,
            this.#vertical(ctx, 1136, 1175, FRAME)
        )
        ctx.beginPath()
        ctx.moveTo(1601, 1340)
        ctx.lineTo(1601, 453)
        ctx.lineTo(2309, 453)
        this.#stroke(ctx, '#555965', 3)
        ctx.beginPath()
        ctx.moveTo(2254, 486)
        ctx.lineTo(2254, 1339)
        this.#stroke(ctx, '#151820', 4)
    }

    #tank(
        ctx: DrawingContext,
        left: number,
        right: number,
        top: number,
        shoulder: number,
        skirt: number,
        base: number,
        large = false
    ): void {
        const width = right - left
        const center = (left + right) / 2
        const bottom = large ? 1292 : 1236
        const inset = large ? 24 : -5
        const skirtSteel: GradientStop[] = [
            [0, '#20212a'],
            [0.18, '#2a2c36'],
            [0.49, '#33353f'],
            [0.66, '#474a55'],
            [0.76, '#3f414d'],
            [1, '#272933'],
        ]
        ctx.beginPath()
        ctx.moveTo(left + inset, skirt)
        ctx.lineTo(right - inset, skirt)
        ctx.lineTo(right - inset, base - 26)
        ctx.bezierCurveTo(
            right - inset,
            base + 9,
            left + inset,
            base + 9,
            left + inset,
            base - 26
        )
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, left, right, skirtSteel),
            EDGE,
            5
        )

        ctx.beginPath()
        ctx.moveTo(left, shoulder)
        ctx.bezierCurveTo(
            left + (large ? 4 : 0),
            top + 21,
            center - width * 0.26,
            top,
            center,
            top
        )
        ctx.bezierCurveTo(
            center + width * 0.26,
            top,
            right - (large ? 4 : 0),
            top + 21,
            right,
            shoulder
        )
        ctx.lineTo(right, bottom - (large ? 65 : 25))
        ctx.bezierCurveTo(
            right,
            bottom - 21,
            right - width * 0.2,
            bottom,
            center,
            bottom
        )
        ctx.bezierCurveTo(
            left + width * 0.2,
            bottom,
            left,
            bottom - 21,
            left,
            bottom - (large ? 65 : 25)
        )
        ctx.closePath()
        const wall: GradientStop[] = large
            ? [
                  [0, '#252630'],
                  [0.09, '#25262f'],
                  [0.23, '#41434c'],
                  [0.39, '#696b75'],
                  [0.51, '#8e9099'],
                  [0.61, '#adaeb7'],
                  [0.69, '#858792'],
                  [0.85, '#53555f'],
                  [0.96, '#31343d'],
                  [1, '#282a34'],
              ]
            : CYLINDER_STEEL
        this.#paint(ctx, this.#horizontal(ctx, left, right, wall), EDGE, 5)
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, top, bottom, [
            [0, 'rgba(14, 17, 26, 0.55)'],
            [0.092, 'transparent'],
            [0.86, 'transparent'],
            [1, 'rgba(16, 18, 26, 0.58)'],
        ])
        ctx.fillRect(left, top, width, bottom - top)
        if (large) {
            this.#radial(
                ctx,
                center + 24,
                shoulder + 16,
                width * 0.68,
                92,
                'rgba(29, 31, 41, 0.54)'
            )
        } else {
            this.#radial(
                ctx,
                left + width * 0.68,
                top + 46,
                width * 0.39,
                59,
                'rgba(213, 215, 226, 0.42)'
            )
            this.#radial(
                ctx,
                left + width * 0.68,
                top + 46,
                13,
                15,
                'rgba(224, 226, 233, 0.46)'
            )
            this.#radial(
                ctx,
                center + 21,
                865,
                width * 0.7,
                126,
                'rgba(19, 23, 33, 0.53)'
            )
            this.#radial(
                ctx,
                right - 62,
                790,
                91,
                148,
                'rgba(68, 166, 216, 0.14)'
            )
        }
        const bandTop = (y: number, depth: number, lift: number) => {
            ctx.beginPath()
            ctx.moveTo(left - 1, y)
            ctx.bezierCurveTo(
                left + width * 0.22,
                y + lift,
                right - width * 0.22,
                y + lift,
                right + 1,
                y
            )
            ctx.lineTo(right + 1, y + depth)
            ctx.bezierCurveTo(
                right - width * 0.22,
                y + depth + lift,
                left + width * 0.22,
                y + depth + lift,
                left - 1,
                y + depth
            )
            ctx.closePath()
            this.#paint(
                ctx,
                this.#horizontal(ctx, left, right, skirtSteel),
                EDGE,
                4
            )
        }
        if (large) {
            bandTop(628, 32, -11)
            bandTop(1190, 35, 21)
        }
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(left + 2, shoulder)
        ctx.bezierCurveTo(
            left + width * 0.21,
            shoulder - 24,
            right - width * 0.21,
            shoulder - 24,
            right - 2,
            shoulder
        )
        this.#stroke(ctx, '#151820', 3.4)
    }

    #pressureGauge(ctx: DrawingContext, x: number, y: number, stem = 48): void {
        this.#column(ctx, x, y + 26, 24, stem)
        this.#oval(
            ctx,
            x,
            y,
            34,
            34,
            this.#vertical(ctx, y - 34, y + 34, SILVER),
            3.5
        )
        this.#oval(
            ctx,
            x,
            y,
            26,
            27,
            this.#vertical(ctx, y - 27, y + 27, [
                [0, '#f1f1f9'],
                [0.56, '#d6d8e4'],
                [1, '#a9abba'],
            ]),
            2.6
        )
        for (let index = 0; index <= 10; index++) {
            const angle = Math.PI * (0.75 + index * 0.15)
            ctx.beginPath()
            ctx.moveTo(x + 20 * Math.cos(angle), y + 20 * Math.sin(angle))
            ctx.lineTo(x + 24 * Math.cos(angle), y + 24 * Math.sin(angle))
            this.#stroke(ctx, '#232632', 2.1)
        }
        const direction = x === 1383 ? 1 : -1
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + direction * 15, y - 16)
        this.#stroke(ctx, '#292c39', 2.8)
        this.#oval(ctx, x, y, 3.7, 3.7, '#2b2c39', 1.6)
    }

    #handwheel(
        ctx: DrawingContext,
        x: number,
        y: number,
        radius: number,
        flat = false
    ): void {
        ctx.save()
        ctx.translate(x, y)
        if (flat) ctx.scale(1, 0.28)
        this.#oval(
            ctx,
            0,
            flat ? -4 : 0,
            radius,
            radius,
            this.#vertical(ctx, -radius, radius, [
                [0, '#737583'],
                [0.3, '#414452'],
                [0.84, '#2a2d38'],
                [1, '#4b4e5a'],
            ]),
            4.8
        )
        this.#oval(ctx, 0, 0, radius * 0.73, radius * 0.73, '#242632', 3.5)
        const spokes = radius < 40 && !flat ? 4 : 3
        for (let index = 0; index < spokes; index++) {
            const angle =
                Math.PI * ((spokes === 4 ? 0.25 : 0.5) + (index * 2) / spokes)
            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.lineTo(
                radius * 0.74 * Math.cos(angle),
                radius * 0.74 * Math.sin(angle)
            )
            this.#stroke(ctx, '#151822', 12)
            this.#stroke(ctx, '#565966', 6)
        }
        this.#oval(ctx, 0, 0, radius * 0.25, radius * 0.25, '#575b68', 4)
        this.#oval(ctx, 0, 0, radius * 0.12, radius * 0.12, '#424550', 2)
        ctx.restore()
    }

    #screen(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number,
        green = false
    ): void {
        const colors: GradientStop[] = green
            ? [
                  [0, '#174947'],
                  [0.24, '#3bb27c'],
                  [0.54, '#69ff99'],
                  [1, '#4ddd82'],
              ]
            : [
                  [0, '#255875'],
                  [0.3, '#4cb9e7'],
                  [0.67, '#7af0ff'],
                  [1, '#3fafd9'],
              ]
        this.#box(
            ctx,
            x - 4,
            y - 4,
            width + 8,
            height + 8,
            3,
            green ? '#31564e' : '#32577d',
            2.4
        )
        this.#box(
            ctx,
            x,
            y,
            width,
            height,
            2,
            this.#vertical(ctx, y, y + height, colors),
            2.4
        )
    }

    #head(ctx: DrawingContext, x: number): void {
        this.#pipe(ctx, x - 107, 231, 214, 38)
        this.#coupling(ctx, x - 82, 231, 23, 59)
        this.#coupling(ctx, x + 83, 231, 23, 59)
        this.#column(ctx, x + 3, 272, 89, 31, false, 8)
        ctx.beginPath()
        ctx.moveTo(x - 62, 119)
        ctx.lineTo(x + 59, 119)
        ctx.quadraticCurveTo(x + 75, 119, x + 77, 147)
        ctx.lineTo(x + 78, 252)
        ctx.quadraticCurveTo(x + 78, 278, x + 66, 279)
        ctx.lineTo(x - 63, 279)
        ctx.quadraticCurveTo(x - 75, 278, x - 76, 253)
        ctx.quadraticCurveTo(x - 80, 177, x - 75, 135)
        ctx.quadraticCurveTo(x - 73, 119, x - 62, 119)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 119, 279, TUBE_STEEL), EDGE, 5)
        this.#box(
            ctx,
            x - 65,
            125,
            130,
            139,
            7,
            this.#horizontal(ctx, x - 65, x + 65, FRAME),
            3.2
        )
        ctx.beginPath()
        ctx.moveTo(x - 39, 127)
        ctx.lineTo(x + 48, 127)
        ctx.quadraticCurveTo(x + 55, 127, x + 54, 140)
        ctx.lineTo(x + 54, 239)
        ctx.quadraticCurveTo(x + 55, 249, x + 43, 248)
        ctx.bezierCurveTo(x - 7, 247, x - 42, 238, x - 44, 215)
        ctx.lineTo(x - 44, 142)
        ctx.quadraticCurveTo(x - 44, 127, x - 39, 127)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 127, 248, [
                [0, '#505460'],
                [0.46, '#333640'],
                [1, '#3c404c'],
            ]),
            EDGE,
            3.5
        )
        this.#box(ctx, x - 33, 136, 76, 78, 3, '#545969', 3)
        this.#screen(ctx, x - 21, 146, 51, 20)
        for (const y of [180, 193]) {
            for (const v of [-19, 0])
                this.#box(ctx, x + v, y, 11, 8, 1, '#5b7ea8', 2.5)
        }
        this.#box(ctx, x + 19, 181, 10, 21, 2, '#5cf592', 2.6)
    }

    #drawOverhead(ctx: DrawingContext): void {
        const left = new Path2D()
        left.moveTo(481, 551)
        left.lineTo(481, 258)
        left.quadraticCurveTo(481, 232, 512, 232)
        left.lineTo(1016, 232)
        left.moveTo(918, 234)
        left.lineTo(918, 659)
        left.quadraticCurveTo(918, 691, 888, 691)
        left.lineTo(764, 691)
        this.#bentPipe(ctx, left, 36)

        const supply = new Path2D()
        supply.moveTo(1151, 231)
        supply.lineTo(1255, 231)
        supply.quadraticCurveTo(1281, 231, 1281, 256)
        supply.lineTo(1281, 1241)
        supply.quadraticCurveTo(1281, 1304, 1343, 1304)
        supply.lineTo(1633, 1304)
        supply.moveTo(1281, 585)
        supply.lineTo(1453, 585)
        this.#bentPipe(ctx, supply, 35, true)

        for (const x of [481, 918]) {
            this.#column(ctx, x, 419, 47, 98)
            this.#handwheel(ctx, x, 470, 34)
        }
        this.#pipe(ctx, 872, 231, 93, 46)
        this.#column(ctx, 918, 238, 45, 48)
        this.#pipe(ctx, 458, 280, 46, 15)
        this.#pipe(ctx, 1259, 279, 43, 14, true)
        for (const x of [656, 848, 968, 993, 1178])
            this.#coupling(ctx, x, 232, 23, 46)
        this.#drawGaugeTee(ctx)
        this.#head(ctx, 752)
        this.#head(ctx, 1087)
    }

    #drawGaugeTee(ctx: DrawingContext): void {
        this.#pipe(ctx, 522, 231, 134, 34)
        this.#pipe(ctx, 550, 233, 80, 41)
        for (const [x, width, diameter] of [
            [532, 14, 36],
            [553, 21, 48],
            [625, 20, 48],
            [648, 15, 35],
        ]) {
            this.#coupling(ctx, x, 233, width, diameter)
        }
        this.#pressureGauge(ctx, 587, 151, 28)
        ctx.beginPath()
        ctx.moveTo(574, 200)
        ctx.quadraticCurveTo(574, 195, 588, 195)
        ctx.quadraticCurveTo(601, 195, 601, 200)
        ctx.lineTo(601, 214)
        ctx.quadraticCurveTo(587, 223, 574, 214)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 574, 601, TUBE_STEEL), EDGE, 3.2)
    }

    #windowGlass(
        ctx: DrawingContext,
        phase: number,
        x: number,
        y: number,
        width: number,
        height: number,
        direction = 1
    ): void {
        const rim = Math.min(width, height) * 0.14
        this.#box(
            ctx,
            x - rim,
            y - rim,
            width + rim * 2,
            height + rim * 2,
            16,
            this.#vertical(ctx, y - rim, y + height + rim, [
                [0, '#666e7d'],
                [0.54, '#313c4e'],
                [1, '#4d5d71'],
            ]),
            3.8
        )
        this.#box(
            ctx,
            x,
            y,
            width,
            height,
            11,
            this.#vertical(ctx, y, y + height, [
                [0, '#1a4c6b'],
                [0.18, '#3288b6'],
                [0.47, '#2a9ecb'],
                [0.8, '#42c7e2'],
                [1, '#7de6fa'],
            ]),
            3.4
        )

        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x + 2, y + 2, width - 4, height - 4, 9)
        ctx.clip()

        // Work along the glass so the same advection can follow a horizontal or vertical run.
        const verticalGlass = height > width
        const length = verticalGlass ? height : width
        const depth = verticalGlass ? width : height
        const rate = (verticalGlass ? 37 : 66) * direction
        const flowOffset = x * 0.52
        if (verticalGlass) {
            ctx.translate(x + width, y)
            ctx.rotate(Math.PI / 2)
        } else {
            ctx.translate(x, y)
        }

        // Diffuse moving caustics under thinner glints keep the pipe looking full.
        const causticSpacing = length / 2 + 58
        for (let index = 0; index < 4; index++) {
            const speed = 0.76 + index * 0.08
            const distance =
                this.#travel(
                    phase,
                    rate * speed,
                    flowOffset * speed + (index * causticSpacing) / 2,
                    causticSpacing * 2
                ) - 58
            const offset =
                depth * (0.53 + Math.sin(distance * 0.019 + index) * 0.16)
            this.#radial(
                ctx,
                distance,
                offset,
                causticSpacing * 0.56,
                depth * 0.76,
                'rgba(119, 247, 255, 0.53)'
            )
        }
        for (let ribbon = 0; ribbon < 2; ribbon++) {
            const speed = 0.7 + ribbon * 0.1
            const frequency = 0.047 + ribbon * 0.012
            ctx.beginPath()
            for (let distance = 0; distance <= length + 4; distance += 4) {
                const p = distance - flowOffset * speed
                const ripple =
                    this.#wave(
                        phase,
                        -rate * speed * frequency,
                        p * frequency + ribbon * 1.6
                    ) +
                    this.#wave(
                        phase,
                        -rate * speed * 0.094,
                        p * 0.094 - ribbon
                    ) *
                        0.36
                ctx.lineTo(
                    distance,
                    depth * (0.23 + ribbon * 0.4 + ripple * 0.036)
                )
            }
            this.#stroke(ctx, 'rgba(110, 231, 250, 0.13)', depth * 0.17)
            this.#stroke(
                ctx,
                ribbon === 0
                    ? 'rgba(198, 251, 255, 0.64)'
                    : 'rgba(156, 247, 255, 0.17)',
                Math.max(1.05, depth * 0.027)
            )
        }

        // Sparse microbubbles move downstream and slip slightly across the current.
        const bubbleCount = Math.round(length / 10)
        for (let index = 1; index <= bubbleCount; index++) {
            const lane = ((index * 43) % 89) / 89
            const speed = 0.28 + ((index * 31) % 29) / 41
            const distance =
                this.#travel(
                    phase,
                    rate * speed,
                    flowOffset * speed + (length * ((index * 71) % 97)) / 97,
                    length + 12
                ) - 6
            const cross =
                depth * (0.23 + 0.63 * lane) +
                Math.sin(distance * 0.055 + index) * depth * 0.035
            const radius = index % 6 === 0 ? 1.55 : 0.65 + speed * 0.55
            ctx.beginPath()
            ctx.ellipse(
                distance,
                cross,
                radius * 1.26,
                radius,
                0,
                0,
                Math.PI * 2
            )
            if (index % 6 === 0) {
                this.#stroke(ctx, 'rgba(207, 250, 255, 0.57)', 0.68)
            } else {
                ctx.fillStyle = 'rgba(189, 247, 255, 0.57)'
                ctx.fill()
            }
        }
        ctx.restore()

        // The surface reflection belongs to the glass, so it stays put as the water moves.
        ctx.beginPath()
        if (verticalGlass) {
            ctx.moveTo(x + width * 0.73, y + 8)
            ctx.lineTo(x + width * 0.73, y + height - 8)
        } else {
            ctx.moveTo(x + 9, y + 4)
            ctx.lineTo(x + width - 9, y + 4)
        }
        this.#stroke(ctx, 'rgba(208, 245, 255, 0.31)', 1.7)
    }

    #housing(ctx: DrawingContext, y: number): void {
        this.#pipe(ctx, 1419, y, 1060, 54)
        this.#coupling(ctx, 1440, y, 26, 45)
        this.#coupling(ctx, 2460, y, 27, 44)
        this.#box(
            ctx,
            1460,
            y - 70,
            965,
            141,
            18,
            this.#vertical(ctx, y - 70, y + 71, VESSEL_STEEL)
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1869, y + 56, 302, 47, 'rgba(60, 122, 177, 0.19)')
        ctx.restore()
        const leftCap = (baseY: number) => {
            ctx.beginPath()
            ctx.moveTo(1471, baseY - 77)
            ctx.lineTo(1544, baseY - 77)
            ctx.quadraticCurveTo(1558, baseY - 75, 1558, baseY - 65)
            ctx.lineTo(1558, baseY + 66)
            ctx.quadraticCurveTo(1558, baseY + 78, 1544, baseY + 78)
            ctx.lineTo(1471, baseY + 78)
            ctx.bezierCurveTo(
                1437,
                baseY + 73,
                1437,
                baseY - 69,
                1471,
                baseY - 77
            )
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, baseY - 77, baseY + 78, VESSEL_STEEL),
                EDGE,
                4.5
            )
            ctx.beginPath()
            ctx.moveTo(1469, baseY - 76)
            ctx.bezierCurveTo(
                1454,
                baseY - 54,
                1454,
                baseY + 55,
                1470,
                baseY + 76
            )
            ctx.moveTo(1547, baseY - 74)
            ctx.lineTo(1547, baseY + 75)
            this.#stroke(ctx, '#20222b', 3.2)
        }
        leftCap(y)
        ctx.save()
        ctx.translate(3893, 0)
        ctx.scale(-1, 1)
        leftCap(y)
        ctx.restore()
        for (const x of [1623, 2291]) this.#coupling(ctx, x, y, 28, 145)
    }

    #drawRackPipes(ctx: DrawingContext, phase: number): void {
        const tail = new Path2D()
        tail.moveTo(2431, 585)
        tail.lineTo(2495, 585)
        tail.quadraticCurveTo(2527, 585, 2527, 619)
        tail.lineTo(2527, 1240)
        tail.moveTo(2527, 804)
        tail.lineTo(2440, 804)
        this.#bentPipe(ctx, tail, 43, true)

        const returns = new Path2D()
        returns.moveTo(1276, 704)
        returns.lineTo(1324, 704)
        returns.quadraticCurveTo(1364, 704, 1364, 745)
        returns.lineTo(1364, 988)
        returns.quadraticCurveTo(1364, 1019, 1396, 1019)
        returns.lineTo(1462, 1019)
        returns.moveTo(2409, 1019)
        returns.lineTo(2437, 1019)
        returns.quadraticCurveTo(2471, 1019, 2471, 1054)
        returns.lineTo(2471, 1134)
        returns.quadraticCurveTo(2471, 1161, 2445, 1161)
        returns.lineTo(2298, 1161)
        this.#bentPipe(ctx, returns, 38)

        const feed = new Path2D()
        feed.moveTo(1973, 814)
        feed.lineTo(1973, 1200)
        feed.quadraticCurveTo(1973, 1279, 2035, 1279)
        feed.lineTo(2574, 1279)
        this.#bentPipe(ctx, feed, 44, true)
        this.#column(ctx, 1281, 1218, 46, 41, true)
        this.#drawReturnElbow(ctx)

        for (const y of [583, 802, 1020]) this.#housing(ctx, y)
        this.#pressureGauge(ctx, 1383, 498)
        this.#windowGlass(ctx, phase, 1735, 546, 291, 75)
        this.#windowGlass(ctx, phase, 1771, 988, 258, 66, -1)
        this.#column(ctx, 2527, 760, 49, 87, true, 8)
        this.#column(ctx, 1281, 548, 44, 80, true)
        this.#column(ctx, 1281, 655, 54, 105, true)
        this.#handwheel(ctx, 1281, 710, 44)
    }

    #drawReturnElbow(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(2506, 1219)
        ctx.lineTo(2549, 1219)
        ctx.lineTo(2549, 1237)
        ctx.bezierCurveTo(2551, 1246, 2571, 1238, 2599, 1250)
        ctx.bezierCurveTo(2624, 1262, 2620, 1298, 2590, 1303)
        ctx.lineTo(2472, 1303)
        ctx.lineTo(2472, 1255)
        ctx.lineTo(2536, 1255)
        ctx.bezierCurveTo(2517, 1252, 2506, 1244, 2506, 1233)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 1219, 1303, BLUE_STEEL), EDGE, 4.3)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 2574, 1265, 49, 16, 'rgba(163, 215, 248, 0.54)')
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(2561, 1245)
        ctx.bezierCurveTo(2542, 1248, 2537, 1257, 2546, 1271)
        ctx.strokeStyle = '#263d5b'
        ctx.lineWidth = 3.5
        ctx.stroke()
        this.#column(ctx, 2527, 1205, 45, 22, true, 4)
    }

    #sightGlassCollar(ctx: DrawingContext, x: number, y: number): void {
        for (const offset of [-32, -13, 15, 32]) {
            this.#box(ctx, x + offset - 4, y - 9, 8, 38, 2, '#545763', 2.5)
        }
        this.#pipe(ctx, x - 41, y + 4, 82, 14)
        this.#pipe(ctx, x - 42, y + 18, 84, 17)
    }

    #valveOutlet(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        diameter: number
    ): void {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(
            x + 8,
            y - diameter * 0.37,
            x + 25,
            y - diameter / 2
        )
        ctx.lineTo(x + width, y - diameter / 2)
        ctx.lineTo(x + width, y + diameter / 2)
        ctx.lineTo(x + 25, y + diameter / 2)
        ctx.quadraticCurveTo(x + 8, y + diameter * 0.33, x, y)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, y - diameter / 2, y + diameter / 2, TUBE_STEEL),
            EDGE,
            3.6
        )
    }

    #sightGlassValveHead(ctx: DrawingContext): void {
        this.#column(ctx, 747, 642, 52, 22, false, 5)
        this.#column(ctx, 747, 661, 49, 74, false, 8)
        this.#pipe(ctx, 709, 735, 76, 25)
        this.#pipe(ctx, 723, 657, 48, 18)
        this.#column(ctx, 747, 625, 24, 22, false, 5)
        ctx.beginPath()
        ctx.moveTo(742, 625)
        ctx.bezierCurveTo(715, 620, 688, 621, 683, 622)
        ctx.bezierCurveTo(675, 623, 676, 630, 684, 631)
        ctx.bezierCurveTo(713, 631, 725, 631, 740, 637)
        ctx.lineTo(749, 637)
        ctx.quadraticCurveTo(757, 631, 776, 631)
        ctx.quadraticCurveTo(780, 630, 779, 625)
        ctx.quadraticCurveTo(779, 621, 774, 622)
        ctx.lineTo(754, 624)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 621, 637, TUBE_STEEL), EDGE, 3.5)
        this.#column(ctx, 747, 625, 20, 24, false, 4)
        this.#pipe(ctx, 797, 691, 91, 39)
        this.#valveOutlet(ctx, 752, 691, 53, 42)
        this.#coupling(ctx, 798, 691, 19, 52)
    }

    #brineValve(ctx: DrawingContext, y: number): void {
        this.#oval(
            ctx,
            563,
            y,
            12,
            30,
            this.#horizontal(ctx, 551, 575, TUBE_STEEL),
            3.6
        )
        this.#pipe(ctx, 560, y, 151, 46)
        ctx.beginPath()
        ctx.moveTo(697, y - 22)
        ctx.lineTo(714, y - 22)
        ctx.quadraticCurveTo(735, y, 714, y + 22)
        ctx.lineTo(687, y + 22)
        ctx.lineTo(687, y - 22)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, y - 22, y + 22, TUBE_STEEL),
            EDGE,
            3
        )
        for (const [x, width, diameter] of [
            [597, 25, 54],
            [682, 21, 54],
        ])
            this.#coupling(ctx, x, y, width, diameter)
        this.#column(ctx, 642, y - 43, 22, 37, false, [4, 4, 10, 10])
        this.#pipe(ctx, 629, y - 35, 25, 11)
        ctx.beginPath()
        ctx.moveTo(625, y - 14)
        ctx.quadraticCurveTo(625, y + 1, 637, y + 6)
        ctx.moveTo(655, y - 15)
        ctx.quadraticCurveTo(659, y - 5, 653, y + 2)
        this.#stroke(ctx, 'rgba(20, 23, 30, 0.64)', 2.8)
        this.#pipe(ctx, 607, y - 51, 70, 9)
        this.#oval(ctx, 642, y - 53, 19, 4.4, '#545663', 2.6)
    }

    #branchValve(
        ctx: DrawingContext,
        x: number,
        y: number,
        lower = false
    ): void {
        ctx.save()
        ctx.translate(x, y)
        const bottom = lower ? 35 : 51
        // The shoulders continue the pipe's highlight across the valve body.
        this.#pipe(ctx, -56, 0, 112, 70)
        ctx.beginPath()
        ctx.moveTo(-36, 24)
        ctx.bezierCurveTo(-36, bottom - 3, -23, bottom, 0, bottom)
        ctx.bezierCurveTo(23, bottom, 37, bottom - 4, 37, 24)
        ctx.quadraticCurveTo(17, 27, 0, 18)
        ctx.quadraticCurveTo(-15, 27, -36, 24)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, -36, 37, CYLINDER_STEEL),
            '#2b2e38',
            3.0
        )
        ctx.beginPath()
        ctx.moveTo(-33, -65)
        ctx.lineTo(33, -65)
        ctx.lineTo(32, -33)
        ctx.bezierCurveTo(29, -23, 18, -16, 1, 6)
        ctx.bezierCurveTo(-16, -15, -27, -23, -32, -33)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, -34, 34, CYLINDER_STEEL),
            EDGE,
            2.7
        )
        ctx.beginPath()
        ctx.moveTo(-15, -14)
        ctx.quadraticCurveTo(0, 4, 14, -13)
        ctx.lineTo(25, -7)
        ctx.quadraticCurveTo(0, 25, -25, -7)
        ctx.closePath()
        ctx.fillStyle = this.#vertical(ctx, -14, 20, [
            [0, 'rgba(72, 74, 84, 0)'],
            [0.57, '#454752'],
            [1, 'rgba(53, 56, 67, 0)'],
        ])
        ctx.fill()
        for (const bx of [-28, 24])
            this.#box(ctx, bx - 4, -85, 8, 9, 2, '#777a87', 2.4)
        this.#pipe(ctx, -40, -65, 80, 27)
        this.#column(ctx, 0, -104, 22, 26)
        if (lower) {
            this.#handwheel(ctx, 0, -110, 49, true)
        } else {
            // The thin handwheel is seen from above, with the spokes dropping to its stem.
            this.#polygon(
                ctx,
                [
                    [-46, -116],
                    [0, -96],
                    [46, -116],
                    [13, -115],
                    [0, -103],
                    [-13, -115],
                ],
                '#444754',
                3
            )
            this.#oval(
                ctx,
                0,
                -119,
                49,
                8,
                this.#vertical(ctx, -126, -111, [
                    [0, '#5c606d'],
                    [0.42, '#353844'],
                    [1, '#1d2029'],
                ]),
                4
            )
            this.#oval(ctx, 0, -118, 36, 4, '#282b35', 2.5)
        }
        ctx.restore()
    }

    #drawManifold(ctx: DrawingContext, phase: number): void {
        const outlet = new Path2D()
        outlet.moveTo(570, 1144)
        outlet.lineTo(708, 1144)
        outlet.quadraticCurveTo(748, 1144, 748, 1184)
        outlet.lineTo(748, 1235)
        outlet.quadraticCurveTo(748, 1278, 792, 1278)
        outlet.lineTo(1600, 1278)
        this.#bentPipe(ctx, outlet, 43)

        const drain = new Path2D()
        drain.moveTo(837, 813)
        drain.lineTo(837, 1115)
        drain.quadraticCurveTo(837, 1150, 869, 1150)
        drain.lineTo(910, 1150)
        drain.quadraticCurveTo(919, 1150, 919, 1164)
        drain.lineTo(919, 1224)
        drain.quadraticCurveTo(919, 1256, 941, 1269)
        this.#bentPipe(ctx, drain, 26)
        this.#coupling(ctx, 871, 1151, 28, 47)
        this.#coupling(ctx, 904, 1151, 24, 43)

        for (const y of [787, 1144]) this.#brineValve(ctx, y)
        this.#column(ctx, 747, 734, 54, 472, false, 14)
        for (const y of [722, 848, 1071]) this.#sightGlassCollar(ctx, 747, y)
        this.#pipe(ctx, 723, 1196, 49, 15)
        this.#windowGlass(ctx, phase, 729, 894, 36, 157)
        this.#sightGlassValveHead(ctx)

        this.#pipe(ctx, 797, 802, 1252, 72)
        this.#valveOutlet(ctx, 752, 802, 78, 55)
        this.#coupling(ctx, 805, 802, 24, 56)
        this.#coupling(ctx, 839, 802, 25, 85)
        for (const x of [1035, 1431, 1573])
            this.#boltedCollar(ctx, x, 802, 32, 96)
        this.#windowGlass(ctx, phase, 1084, 781, 302, 42)
        this.#branchValve(ctx, 1781, 803)
        this.#branchValve(ctx, 1994, 804)
        for (const x of [1722, 1838, 1933, 2053])
            this.#boltedCollar(ctx, x, 802, 33, 96)

        this.#column(ctx, 1667, 872, 46, 345, true, 14)
        for (const y of [894, 950, 1086, 1191]) this.#pipe(ctx, 1638, y, 58, 26)
        this.#handwheel(ctx, 1667, 1020, 44)
        this.#drawRightRackValve(ctx)

        this.#pipe(ctx, 978, 1278, 574, 49)
        this.#branchValve(ctx, 1099, 1282, true)
        for (const x of [1032, 1172, 1446, 1474, 1516]) {
            this.#coupling(
                ctx,
                x,
                1279,
                x === 1516 ? 38 : 24,
                x === 1516 ? 135 : 66
            )
        }
        this.#windowGlass(ctx, phase, 1200, 1267, 216, 22)
        this.#pipe(ctx, 1354, 1244, 96, 23)
        this.#column(ctx, 1402, 1226, 29, 33, false, 8)
        this.#pressureGauge(ctx, 1402, 1173)
    }

    #drawRightRackValve(ctx: DrawingContext): void {
        this.#column(ctx, 2154, 699, 25, 397, true)
        this.#column(ctx, 2154, 1090, 52, 132, true, [3, 3, 9, 9])
        this.#column(ctx, 2154, 1100, 45, 69, false, 6)
        this.#pipe(ctx, 2125, 949, 59, 29)
        this.#pipe(ctx, 2124, 1092, 60, 24, true)
        this.#pipe(ctx, 2128, 1165, 52, 17)
        this.#handwheel(ctx, 2154, 1020, 44)
    }

    #drawRightPumpRiser(ctx: DrawingContext): void {
        this.#column(ctx, 2224, 1086, 36, 132, false, 4)
        this.#pipe(ctx, 2204, 1090, 40, 15)
        this.#column(ctx, 2224, 1198, 43, 47, true, [4, 4, 18, 18])
        this.#pipe(ctx, 2197, 1207, 54, 22)
    }

    #pump(ctx: DrawingContext, x: number, blueInlet = false): void {
        ctx.save()
        ctx.translate(x, 0)
        for (const offset of [-10, 117]) {
            this.#polygon(
                ctx,
                [
                    [offset - 17, 1330],
                    [offset + 22, 1330],
                    [offset + 44, 1365],
                    [offset + 4, 1365],
                ],
                '#292c36'
            )
            this.#box(
                ctx,
                offset + 4,
                1366,
                36,
                23,
                3,
                this.#vertical(ctx, 1366, 1389, FRAME),
                3.5
            )
        }
        this.#polygon(
            ctx,
            [
                [10, 1353],
                [151, 1353],
                [165, 1370],
                [17, 1370],
            ],
            this.#vertical(ctx, 1353, 1370, FRAME)
        )
        this.#pipe(ctx, -160, 1280, 377, 48, blueInlet)
        if (blueInlet) {
            this.#pipe(ctx, -168, 1280, 187, 88, true)
            this.#coupling(ctx, -153, 1280, 29, 71, true)
        } else {
            this.#pipe(ctx, -136, 1280, 83, 92)
            ctx.beginPath()
            ctx.moveTo(-72, 1206)
            ctx.lineTo(-19, 1206)
            ctx.bezierCurveTo(-4, 1206, 0, 1234, 0, 1281)
            ctx.bezierCurveTo(0, 1333, -5, 1350, -20, 1350)
            ctx.lineTo(-72, 1350)
            ctx.quadraticCurveTo(-90, 1348, -90, 1281)
            ctx.quadraticCurveTo(-90, 1211, -72, 1206)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, 1206, 1350, TUBE_STEEL),
                EDGE,
                4
            )
            this.#coupling(ctx, -110, 1281, 28, 95)
        }
        this.#coupling(ctx, 17, 1280, 42, 141)

        this.#box(
            ctx,
            35,
            1225,
            116,
            118,
            15,
            this.#vertical(ctx, 1225, 1343, FRAME),
            4.7
        )
        for (let y = 1239; y < 1338; y += 6.9) {
            ctx.beginPath()
            ctx.moveTo(37, y)
            ctx.quadraticCurveTo(94, y + 1.3, 151, y)
            this.#stroke(ctx, '#171920', 5.3)
            this.#stroke(ctx, '#565a67', 2)
        }
        this.#coupling(ctx, 153, 1282, 47, 113)
        this.#coupling(ctx, 184, 1282, 26, 77)
        this.#coupling(ctx, 202, 1282, 19, 58)
        this.#polygon(
            ctx,
            [
                [48, 1212],
                [56, 1202],
                [120, 1202],
                [132, 1211],
                [132, 1241],
                [48, 1241],
            ],
            this.#vertical(ctx, 1202, 1241, [
                [0, '#475570'],
                [0.23, '#65738c'],
                [0.4, '#2c303a'],
                [1, '#303540'],
            ])
        )
        this.#oval(ctx, 114, 1226, 6.4, 6.4, '#737b8b', 2.5)
        ctx.beginPath()
        ctx.moveTo(111, 1223)
        ctx.lineTo(117, 1229)
        this.#stroke(ctx, '#171a23', 1.8)
        this.#polygon(
            ctx,
            [
                [43, 1344],
                [59, 1321],
                [137, 1321],
                [146, 1344],
            ],
            this.#vertical(ctx, 1321, 1344, FRAME),
            3.3
        )
        ctx.restore()
    }

    #controlPanel(
        ctx: DrawingContext,
        x: number,
        y: number,
        wide = false,
        upper = false
    ): void {
        const width = wide ? 196 : 108
        const height = wide ? 201 : 147
        this.#polygon(
            ctx,
            [
                [x - 8, y + 9],
                [x, y],
                [x + width, y],
                [x + width, y + height],
                [x, y + height],
                [x - 8, y + height - 6],
            ],
            '#252830',
            4
        )
        this.#box(
            ctx,
            x,
            y,
            width,
            height,
            3,
            pipeGradient(ctx, x, y, x + width, y + height, [
                [0, '#777b87'],
                [0.26, '#4e515c'],
                [0.79, '#3b3d47'],
                [1, '#585b67'],
            ])
        )
        this.#box(
            ctx,
            x + 14,
            y + 12,
            width - 24,
            wide ? 138 : 127,
            2,
            this.#vertical(ctx, y + 12, y + height, [
                [0, '#353844'],
                [0.35, '#30343e'],
                [1, '#383c48'],
            ]),
            3.5
        )
        if (wide) {
            this.#box(
                ctx,
                x + 54,
                y + 36,
                96,
                58,
                3,
                this.#vertical(ctx, y + 36, y + 94, [
                    [0, '#18396c'],
                    [0.4, '#2362a0'],
                    [1, '#3989b4'],
                ]),
                3
            )
            ctx.strokeStyle = '#7ae6fa'
            ctx.lineWidth = 2.7
            ctx.strokeRect(x + 65, y + 44, 13, 42)
            for (const [offset, span] of [
                [57, 50],
                [64, 26],
                [72, 59],
            ]) {
                ctx.beginPath()
                ctx.moveTo(x + 90, y + offset)
                ctx.lineTo(x + 90 + span, y + offset)
                this.#stroke(ctx, '#6ff1f3', 3.6)
            }
        } else {
            this.#screen(ctx, x + 24, y + 27, 59, 22, true)
        }
        const count = wide ? 4 : 3
        for (let index = 0; index < count; index++) {
            this.#box(
                ctx,
                x + (wide ? 50 : 23) + index * (wide ? 27 : 24),
                y + (wide ? 113 : upper ? 107 : 65),
                wide ? 18 : 14,
                15,
                2,
                wide && index >= 2 ? '#57ee88' : '#58d3fa',
                2.8
            )
        }
        if (upper) {
            for (const [offset, color] of [
                [46, '#55d1f0'],
                [70, '#56df8f'],
            ] as const) {
                this.#box(ctx, x + offset, y + 70, 16, 13, 2, color, 2.7)
            }
        } else if (!wide)
            this.#box(ctx, x + 48, y + 105, 16, 14, 2, '#60caa5', 3)
    }

    #drawPlant(ctx: DrawingContext, phase: number): void {
        this.#drawSkid(ctx)
        this.#tank(ctx, 163, 581, 538, 592, 1245, 1390, true)
        this.#tank(ctx, 629, 878, 294, 375, 1209, 1381)
        this.#tank(ctx, 962, 1212, 294, 375, 1209, 1381)
        this.#drawOverhead(ctx)
        this.#drawRackPipes(ctx, phase)
        this.#drawManifold(ctx, phase)
        this.#pump(ctx, 1701)
        this.#pump(ctx, 2268, true)

        const leads = new Path2D()
        leads.moveTo(2104, 682)
        leads.lineTo(2104, 734)
        leads.quadraticCurveTo(2104, 778, 2065, 778)
        leads.moveTo(2174, 691)
        leads.lineTo(2174, 870)
        leads.quadraticCurveTo(2174, 911, 2210, 911)
        leads.lineTo(2250, 911)
        leads.quadraticCurveTo(2293, 911, 2293, 867)
        leads.lineTo(2293, 838)
        leads.moveTo(2326, 841)
        leads.lineTo(2326, 1016)
        leads.quadraticCurveTo(2326, 1052, 2289, 1052)
        leads.lineTo(2250, 1052)
        leads.quadraticCurveTo(2224, 1052, 2224, 1089)
        this.#bentPipe(ctx, leads, 12)
        this.#drawRightPumpRiser(ctx)
        this.#controlPanel(ctx, 2049, 500, true)
        this.#controlPanel(ctx, 2273, 509, false, true)
        this.#controlPanel(ctx, 2273, 697)
    }
}

export interface WaterSoftenerTreatmentPlantBlock extends OwnOptionAccessors<
    WaterSoftenerTreatmentPlantBlockOptions,
    ShapeBlockOptions
> {}
