import {
    ShapeBlock,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'
import {
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface IgnitionTransformerBlockOptions extends ShapeBlockOptions {
    /** Whether the discharge animation is moving. */
    running?: boolean
    /** Position in the discharge animation loop, from 0 to 1. */
    phase?: number
}

const DESIGN_LEFT = 296
const DESIGN_TOP = 135
const DESIGN_WIDTH = 2115
const DESIGN_HEIGHT = 1380
const DEFAULT_WIDTH = 280
const DISCHARGE_INTERVAL_SECONDS = 1.23
const DISCHARGES_PER_LOOP = 24
const DISCHARGE_LOOP_DURATION =
    DISCHARGES_PER_LOOP * DISCHARGE_INTERVAL_SECONDS * 1650
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string
type Point = readonly [x: number, y: number]

const WINDOW_POINTS: readonly Point[] = [
    [1390, 384],
    [1928, 388],
    [2091, 604],
    [2091, 751],
    [1770, 1146],
    [1380, 1150],
    [1133, 871],
    [1133, 686],
]
const COPPER: GradientStop[] = [
    [0, '#60413e'],
    [0.19, '#9d5c51'],
    [0.36, '#cd8770'],
    [0.48, '#db947e'],
    [0.57, '#b96e58'],
    [0.75, '#75453e'],
    [0.92, '#55373d'],
    [1, '#6f4948'],
]
const CASE_STEEL: GradientStop[] = [
    [0, '#333239'],
    [0.037, '#45444b'],
    [0.08, '#65636a'],
    [0.13, '#49484f'],
    [0.22, '#45444a'],
    [0.38, '#58575e'],
    [0.52, '#505057'],
    [0.72, '#424148'],
    [0.91, '#303036'],
    [0.95, '#26262c'],
    [1, '#232329'],
]
const CONNECTOR_STEEL: GradientStop[] = [
    [0, '#3f3f46'],
    [0.2, '#67676d'],
    [0.36, '#9c9b9d'],
    [0.56, '#686971'],
    [0.81, '#3a3b40'],
    [1, '#333338'],
]

/** Draws copper windings and brief blue discharges inside a transformer cutaway. */
export class IgnitionTransformerBlock extends ShapeBlock<IgnitionTransformerBlockOptions> {
    #animation?: string
    #running = false

    constructor(options: IgnitionTransformerBlockOptions) {
        super(options)
        this.addProperty('phase', 0)
        this.addProperty(
            'running',
            true,
            false,
            (block: IgnitionTransformerBlock, running) =>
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
        this.#drawHousing(context)
        this.#drawWindow(context, this.#normalizedPhase())
        this.#drawTerminals(context)
        this.#drawBase(context)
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
            duration: DISCHARGE_LOOP_DURATION,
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

    #sparkPath(
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        wobble: number,
        seed: number
    ): Path2D {
        const path = new Path2D()
        path.moveTo(x1, y1)
        const dx = x2 - x1
        const dy = y2 - y1
        const length = Math.hypot(dx, dy)
        const segments = Math.ceil(length / 13)
        for (let index = 1; index < segments; index++) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
            const t = index / segments
            const jitter =
                (seed / 4294967296 - 0.5) * wobble * Math.sin(t * Math.PI)
            const bend = Math.sin(t * Math.PI * 3) * wobble * 0.26
            path.lineTo(
                x1 + dx * t - (dy / length) * (jitter + bend),
                y1 + dy * t + (dx / length) * (jitter + bend)
            )
        }
        path.lineTo(x2, y2)
        return path
    }

    #drawHousing(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(601, 1356)
        ctx.lineTo(649, 1350)
        ctx.lineTo(651, 1330)
        ctx.quadraticCurveTo(652, 1302, 672, 1302)
        ctx.lineTo(1990, 1302)
        ctx.lineTo(1990, 1396)
        ctx.lineTo(662, 1396)
        ctx.lineTo(612, 1377)
        ctx.quadraticCurveTo(597, 1372, 601, 1356)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 1302, 1396, [
                [0, '#33343b'],
                [1, '#202127'],
            ]),
            EDGE,
            4.5
        )
        ctx.beginPath()
        ctx.moveTo(878, 140)
        ctx.lineTo(2187, 151)
        ctx.bezierCurveTo(2265, 151, 2326, 267, 2333, 383)
        ctx.bezierCurveTo(2350, 590, 2346, 969, 2325, 1198)
        ctx.bezierCurveTo(2320, 1290, 2273, 1324, 2179, 1337)
        ctx.lineTo(991, 1363)
        ctx.quadraticCurveTo(923, 1365, 868, 1344)
        ctx.lineTo(692, 1281)
        ctx.bezierCurveTo(611, 1253, 587, 1189, 585, 1093)
        ctx.bezierCurveTo(564, 885, 567, 545, 585, 405)
        ctx.bezierCurveTo(599, 301, 623, 253, 682, 223)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 140, 1363, CASE_STEEL), EDGE, 5.5)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 923, 238, 144, 102, 'rgba(215, 214, 226, 0.49)')
        this.#radial(ctx, 846, 268, 35, 39, 'rgba(245, 245, 250, 0.61)')
        this.#radial(ctx, 846, 272, 10, 15, 'rgba(255, 254, 255, 0.76)')
        ctx.save()
        ctx.translate(947, 225)
        ctx.rotate(-0.36)
        this.#radial(ctx, 0, 0, 17, 58, 'rgba(247, 245, 255, 0.90)')
        ctx.restore()
        this.#radial(ctx, 1053, 511, 141, 238, 'rgba(187, 186, 198, 0.29)')
        this.#radial(ctx, 2228, 540, 97, 265, 'rgba(196, 194, 204, 0.25)')
        this.#radial(ctx, 2267, 237, 72, 91, 'rgba(199, 198, 210, 0.28)')
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(902, 144)
        ctx.bezierCurveTo(964, 175, 982, 310, 982, 423)
        ctx.bezierCurveTo(995, 666, 991, 1003, 975, 1192)
        ctx.quadraticCurveTo(969, 1310, 909, 1349)
        ctx.moveTo(936, 142)
        ctx.bezierCurveTo(996, 180, 1007, 305, 1007, 419)
        ctx.bezierCurveTo(1018, 693, 1016, 1018, 1005, 1191)
        ctx.quadraticCurveTo(998, 1311, 944, 1355)
        for (const x of [2153, 2193]) {
            ctx.moveTo(x, 152)
            ctx.bezierCurveTo(x + 78, 207, x + 106, 330, x + 108, 479)
            ctx.bezierCurveTo(x + 117, 680, x + 110, 1020, x + 96, 1156)
            ctx.quadraticCurveTo(x + 84, 1302, x, 1339)
        }
        this.#stroke(ctx, '#1b1b21', 4)
        ctx.beginPath()
        ctx.moveTo(646, 299)
        ctx.quadraticCurveTo(700, 278, 776, 246)
        ctx.quadraticCurveTo(809, 234, 820, 278)
        ctx.bezierCurveTo(847, 408, 843, 963, 832, 1144)
        ctx.quadraticCurveTo(827, 1236, 795, 1261)
        ctx.quadraticCurveTo(784, 1271, 762, 1261)
        ctx.lineTo(648, 1225)
        ctx.quadraticCurveTo(591, 1202, 586, 1101)
        ctx.bezierCurveTo(566, 825, 574, 525, 590, 423)
        ctx.quadraticCurveTo(604, 321, 646, 299)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 585, 843, [
                [0, '#2e2e35'],
                [0.62, '#292930'],
                [1, '#383840'],
            ]),
            EDGE,
            4.4
        )
        ctx.beginPath()
        ctx.moveTo(587, 1097)
        ctx.lineTo(813, 1147)
        ctx.lineTo(795, 1187)
        ctx.lineTo(596, 1138)
        ctx.closePath()
        ctx.fillStyle = 'rgba(18, 18, 23, 0.35)'
        ctx.fill()
    }

    #drawBase(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(917, 1478)
        ctx.lineTo(918, 1426)
        ctx.quadraticCurveTo(917, 1385, 953, 1383)
        ctx.lineTo(1040, 1383)
        ctx.lineTo(1076, 1230)
        ctx.lineTo(1172, 1229)
        ctx.lineTo(1172, 1356)
        ctx.lineTo(1984, 1341)
        ctx.quadraticCurveTo(2035, 1341, 2073, 1214)
        ctx.lineTo(2171, 1212)
        ctx.lineTo(2171, 1358)
        ctx.lineTo(2222, 1358)
        ctx.quadraticCurveTo(2280, 1361, 2280, 1397)
        ctx.lineTo(2280, 1437)
        ctx.lineTo(2405, 1459)
        ctx.lineTo(2405, 1480)
        ctx.lineTo(999, 1510)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 1212, 1510, [
                [0, '#35353e'],
                [0.52, '#22222a'],
                [1, '#34343e'],
            ]),
            EDGE,
            5.2
        )
        this.#polygon(
            ctx,
            [
                [936, 1465],
                [2280, 1437],
                [2405, 1459],
                [997, 1490],
            ],
            '#3c3c46',
            3.7
        )
        this.#polygon(
            ctx,
            [
                [997, 1490],
                [2405, 1459],
                [2405, 1480],
                [999, 1510],
            ],
            '#27272f',
            3.7
        )
        for (const [x, top, bottom] of [
            [1077, 1230, 1462],
            [2074, 1213, 1441],
        ]) {
            this.#polygon(
                ctx,
                [
                    [x, top],
                    [x + 95, top - 1],
                    [x + 94, bottom],
                    [x, bottom],
                ],
                this.#horizontal(ctx, x, x + 95, [
                    [0, '#37373f'],
                    [0.81, '#4e4e58'],
                    [1, '#60606a'],
                ])
            )
        }
        ctx.beginPath()
        ctx.moveTo(938, 1461)
        ctx.lineTo(938, 1425)
        ctx.quadraticCurveTo(937, 1395, 965, 1394)
        ctx.lineTo(1041, 1392)
        ctx.lineTo(1075, 1460)
        ctx.moveTo(1174, 1387)
        ctx.lineTo(2018, 1372)
        ctx.quadraticCurveTo(2031, 1372, 2070, 1440)
        this.#stroke(ctx, '#14151b', 4)
        for (const [x, y] of [
            [1067, 1476],
            [2257, 1449],
        ])
            this.#oval(ctx, x, y, 25, 4.8, '#19191e', 3)
    }

    #drawTerminals(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(555, 437)
        ctx.quadraticCurveTo(555, 418, 566, 413)
        ctx.lineTo(757, 363)
        ctx.quadraticCurveTo(768, 360, 779, 360)
        ctx.lineTo(810, 360)
        ctx.quadraticCurveTo(815, 402, 815, 1134)
        ctx.quadraticCurveTo(815, 1150, 809, 1150)
        ctx.lineTo(776, 1151)
        ctx.lineTo(565, 1103)
        ctx.quadraticCurveTo(554, 1101, 554, 1088)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 555, 815, [
                [0, '#24252b'],
                [0.73, '#29292f'],
                [0.8, '#36373e'],
                [0.825, '#686971'],
                [0.86, '#42434a'],
                [1, '#303036'],
            ]),
            EDGE,
            4.6
        )
        ctx.beginPath()
        ctx.moveTo(571, 417)
        ctx.lineTo(754, 368)
        ctx.moveTo(770, 373)
        ctx.quadraticCurveTo(767, 388, 766, 416)
        ctx.lineTo(767, 1129)
        this.#stroke(ctx, 'rgba(161, 160, 171, 0.34)', 4.7)
        for (const [x, y] of [
            [575, 455],
            [731, 418],
            [574, 1061],
            [732, 1092],
        ]) {
            const radius = x > 700 ? 15 : 10.5
            this.#oval(
                ctx,
                x + 3,
                y,
                radius + 3,
                x > 700 ? 28 : 23,
                this.#vertical(ctx, y - 27, y + 27, CONNECTOR_STEEL),
                3.5
            )
            this.#oval(
                ctx,
                x - 4,
                y,
                radius - 3,
                x > 700 ? 26 : 20,
                '#55555e',
                3
            )
            ctx.beginPath()
            ctx.moveTo(x - 6, y - 7)
            ctx.lineTo(x + 3, y + 7)
            ctx.moveTo(x + 3, y - 7)
            ctx.lineTo(x - 6, y + 7)
            this.#stroke(ctx, '#18181e', 3.7)
        }
        for (const y of [559, 972]) {
            const finish = this.#vertical(ctx, y - 68, y + 68, [
                [0, '#47464b'],
                [0.21, '#77767b'],
                [0.3, '#838286'],
                [0.39, '#6f6e72'],
                [0.5, '#58575b'],
                [0.74, '#434246'],
                [1, '#39383d'],
            ])
            this.#oval(ctx, 665, y + 12, 37, 110, 'rgba(15, 15, 20, 0.31)', 1.2)
            ctx.beginPath()
            ctx.moveTo(650, y - 94)
            ctx.lineTo(676, y - 94)
            ctx.bezierCurveTo(711, y - 94, 712, y + 94, 677, y + 94)
            ctx.lineTo(650, y + 94)
            ctx.bezierCurveTo(612, y + 94, 615, y - 94, 650, y - 94)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, y - 94, y + 94, [
                    [0, '#343339'],
                    [0.16, '#535259'],
                    [0.18, '#7e7d84'],
                    [0.25, '#797880'],
                    [0.27, '#55545e'],
                    [0.58, '#414048'],
                    [0.6, '#2c2b32'],
                    [1, '#2c2b30'],
                ]),
                EDGE,
                4
            )
            ctx.beginPath()
            ctx.moveTo(650, y - 94)
            ctx.bezierCurveTo(690, y - 91, 691, y + 95, 650, y + 94)
            ctx.bezierCurveTo(612, y + 94, 615, y - 94, 650, y - 94)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, y - 94, y + 94, [
                    [0, '#333237'],
                    [0.29, '#48474c'],
                    [0.6, '#37363b'],
                    [1, '#26252a'],
                ]),
                EDGE,
                3.4
            )

            this.#box(
                ctx,
                402,
                y - 42,
                230,
                84,
                8,
                this.#vertical(ctx, y - 42, y + 42, [
                    [0, '#96948f'],
                    [0.2, '#a09e9a'],
                    [0.23, '#777670'],
                    [0.29, '#7d7c77'],
                    [0.53, '#666561'],
                    [0.68, '#454440'],
                    [1, '#504f4b'],
                ]),
                3.6
            )
            ctx.beginPath()
            ctx.moveTo(607, y - 61)
            ctx.lineTo(641, y - 61)
            ctx.bezierCurveTo(661, y - 61, 662, y + 61, 642, y + 61)
            ctx.lineTo(608, y + 61)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, y - 61, y + 61, [
                    [0, '#777570'],
                    [0.18, '#898782'],
                    [0.21, '#b9b8b4'],
                    [0.32, '#a6a59f'],
                    [0.35, '#797871'],
                    [0.62, '#6a6964'],
                    [0.68, '#51504b'],
                    [1, '#50504b'],
                ]),
                EDGE,
                3.8
            )

            const spacerFinish = this.#vertical(ctx, y - 45, y + 45, [
                [0, '#a09e99'],
                [0.15, '#8c8a87'],
                [0.21, '#b3b1ad'],
                [0.28, '#86847f'],
                [0.45, '#6f6d68'],
                [0.59, '#62615d'],
                [0.64, '#494845'],
                [1, '#454541'],
            ])
            for (const [x, height, width, shoulder] of [
                [608, 61, 14, 44],
                [568, 65, 17, 45],
                [530, 68, 17, 43],
                [491, 68, 16, 43],
                [452, 67, 16, 41],
            ]) {
                // The lip projects to the right of each rib's narrow face.
                ctx.beginPath()
                ctx.moveTo(x - 4, y - height)
                ctx.quadraticCurveTo(
                    x + 7,
                    y - height - 2,
                    x + 11,
                    y - height + 3
                )
                ctx.bezierCurveTo(
                    x + width + 10,
                    y - height + 21,
                    x + width + 9,
                    y + height,
                    x + 8,
                    y + height
                )
                ctx.lineTo(x - 3, y + height)
                ctx.bezierCurveTo(
                    x - 19,
                    y + height - 1,
                    x - 19,
                    y - height + 3,
                    x - 4,
                    y - height
                )
                ctx.closePath()
                this.#paint(
                    ctx,
                    this.#vertical(ctx, y - height, y + height, [
                        [0, '#56555a'],
                        [0.18, '#828185'],
                        [0.24, '#a29fa2'],
                        [0.32, '#88878a'],
                        [0.36, '#656468'],
                        [0.64, '#4d4c50'],
                        [1, '#414044'],
                    ]),
                    EDGE,
                    3.8
                )

                ctx.beginPath()
                ctx.moveTo(x + 6, y - height + 10)
                ctx.quadraticCurveTo(
                    x + 13,
                    y - height + 20,
                    x + 15,
                    y - height + 42
                )
                this.#stroke(
                    ctx,
                    this.#vertical(ctx, y - height + 10, y - height + 42, [
                        [0, 'transparent'],
                        [0.53, 'rgba(209, 207, 209, 0.62)'],
                        [0.78, 'rgba(220, 217, 220, 0.66)'],
                        [1, 'transparent'],
                    ]),
                    x >= 530 ? 7.5 : 4
                )

                ctx.beginPath()
                ctx.moveTo(x - 4, y - height + 1)
                ctx.bezierCurveTo(
                    x + 14,
                    y - height + 5,
                    x + 18,
                    y + height - 7,
                    x - 3,
                    y + height - 1
                )
                ctx.bezierCurveTo(
                    x - 19,
                    y + height - 2,
                    x - 19,
                    y - height + 4,
                    x - 4,
                    y - height + 1
                )
                ctx.closePath()
                this.#paint(ctx, finish, EDGE, 2.8)

                // The smaller sleeve meets the face of the next rib and hides its center.
                ctx.beginPath()
                ctx.moveTo(x - 30, y - shoulder)
                ctx.lineTo(x - 9, y - shoulder)
                ctx.bezierCurveTo(
                    x + 1,
                    y - shoulder,
                    x + 3,
                    y + shoulder - 1,
                    x - 8,
                    y + shoulder
                )
                ctx.lineTo(x - 30, y + shoulder)
                ctx.closePath()
                this.#paint(ctx, spacerFinish, EDGE, 3.1)
            }
            const direction = y === 559 ? 1 : -1
            ctx.save()
            ctx.translate(389, y)
            ctx.scale(1, direction)
            ctx.beginPath()
            ctx.moveTo(-7, -62)
            ctx.bezierCurveTo(12, -75, 21, -37, 17, 8)
            ctx.quadraticCurveTo(16, 47, 11, 61)
            ctx.lineTo(18, 100)
            ctx.lineTo(0, 107)
            ctx.quadraticCurveTo(-12, 91, -10, 65)
            ctx.bezierCurveTo(-24, 40, -21, -51, -7, -62)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#horizontal(ctx, -20, 19, [
                    [0, '#4f4e49'],
                    [0.5, '#98958a'],
                    [1, '#666459'],
                ]),
                EDGE,
                4
            )
            ctx.beginPath()
            ctx.moveTo(-2, -60)
            ctx.bezierCurveTo(13, -32, 9, 37, 3, 61)
            ctx.quadraticCurveTo(4, 78, 10, 99)
            this.#stroke(ctx, '#34332f', 3.4)
            ctx.restore()

            const threadedSteel = this.#vertical(ctx, y - 68, y + 68, [
                [0, '#44434b'],
                [0.2, '#66666d'],
                [0.31, '#969599'],
                [0.38, '#77777b'],
                [0.49, '#57575d'],
                [0.81, '#3c3c41'],
                [1, '#333338'],
            ])
            this.#box(ctx, 302, y - 19, 80, 38, 11, threadedSteel)
            for (let x = 305; x <= 347; x += 8) {
                ctx.beginPath()
                ctx.moveTo(x, y - 16)
                ctx.quadraticCurveTo(x + 8, y - 1, x + 3, y + 16)
                this.#stroke(ctx, EDGE, 2.7)
            }
            this.#polygon(
                ctx,
                [
                    [357, y - 38],
                    [376, y - 38],
                    [389, y - 19],
                    [389, y + 17],
                    [379, y + 39],
                    [357, y + 39],
                    [346, y + 21],
                    [346, y - 21],
                ],
                threadedSteel,
                3.9
            )
            ctx.beginPath()
            ctx.moveTo(352, y - 19)
            ctx.lineTo(383, y - 19)
            ctx.moveTo(352, y + 19)
            ctx.lineTo(383, y + 18)
            this.#stroke(ctx, '#373632', 3.4)
        }

        ctx.beginPath()
        ctx.moveTo(389, 873)
        ctx.bezierCurveTo(359, 818, 382, 783, 413, 757)
        ctx.bezierCurveTo(470, 703, 442, 642, 580, 641)
        this.#stroke(ctx, '#16161c', 20)
        this.#stroke(ctx, '#41424a', 11)
        this.#stroke(ctx, 'rgba(128, 129, 139, 0.25)', 4)
        this.#box(
            ctx,
            570,
            623,
            28,
            36,
            6,
            this.#horizontal(ctx, 570, 598, CONNECTOR_STEEL),
            3.6
        )
        this.#polygon(
            ctx,
            [
                [491, 724],
                [535, 712],
                [707, 709],
                [710, 815],
                [492, 811],
            ],
            this.#horizontal(ctx, 491, 710, [
                [0, '#454549'],
                [0.66, '#686762'],
                [1, '#83817a'],
            ])
        )
        ctx.beginPath()
        ctx.moveTo(398, 663)
        ctx.bezierCurveTo(422, 727, 476, 755, 540, 761)
        this.#stroke(ctx, '#16161c', 20)
        this.#stroke(ctx, '#414149', 11)
        this.#stroke(ctx, 'rgba(137, 138, 148, 0.28)', 4)
        ctx.beginPath()
        ctx.moveTo(533, 748)
        ctx.lineTo(546, 745)
        ctx.lineTo(549, 739)
        ctx.lineTo(588, 735)
        ctx.quadraticCurveTo(602, 713, 628, 712)
        ctx.lineTo(674, 712)
        ctx.lineTo(674, 812)
        ctx.lineTo(628, 811)
        ctx.quadraticCurveTo(599, 805, 590, 787)
        ctx.lineTo(547, 785)
        ctx.lineTo(547, 779)
        ctx.lineTo(533, 777)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 537, 674, [
                [0, '#686661'],
                [0.64, '#908e86'],
                [1, '#6b6963'],
            ]),
            EDGE,
            3.7
        )
        ctx.beginPath()
        ctx.moveTo(674, 713)
        ctx.lineTo(674, 812)
        ctx.moveTo(692, 712)
        ctx.lineTo(692, 812)
        this.#stroke(ctx, '#292926', 3.8)
        this.#oval(
            ctx,
            630,
            760,
            31,
            30,
            this.#vertical(ctx, 730, 790, CONNECTOR_STEEL),
            4
        )
        this.#oval(ctx, 634, 760, 25, 26, '#77776e', 3.3)
        this.#polygon(
            ctx,
            [
                [621, 751],
                [626, 747],
                [634, 754],
                [643, 747],
                [648, 751],
                [641, 761],
                [648, 770],
                [643, 775],
                [634, 768],
                [625, 775],
                [621, 771],
                [628, 761],
            ],
            '#383833',
            2.8
        )
    }

    #winding(ctx: DrawingContext, x: number, endX: number): void {
        const top = 451
        const bottom = 1060
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(endX, top)
        ctx.bezierCurveTo(
            endX + 103,
            top + 12,
            endX + 116,
            bottom - 17,
            endX,
            bottom
        )
        ctx.lineTo(x, bottom)
        ctx.bezierCurveTo(x + 108, bottom - 14, x + 108, top + 12, x, top)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, top, bottom, COPPER), '#30222a', 4)
        for (let groove = x + 11; groove < endX; groove += 15) {
            ctx.beginPath()
            ctx.moveTo(groove, top + 2)
            ctx.bezierCurveTo(
                groove + 101,
                top + 12,
                groove + 108,
                bottom - 19,
                groove,
                bottom - 2
            )
            this.#stroke(ctx, '#563039', 4.4)
            ctx.beginPath()
            ctx.moveTo(groove + 4, top + 5)
            ctx.bezierCurveTo(
                groove + 105,
                top + 19,
                groove + 111,
                bottom - 18,
                groove + 4,
                bottom - 5
            )
            this.#stroke(ctx, 'rgba(246, 170, 142, 0.32)', 2.4)
        }
        this.#oval(
            ctx,
            x,
            (top + bottom) / 2,
            82,
            304,
            this.#vertical(ctx, top, bottom, COPPER),
            4.4
        )
        for (const inset of [10, 21, 32]) {
            ctx.beginPath()
            ctx.ellipse(
                x,
                (top + bottom) / 2,
                82 - inset,
                304 - inset * 0.82,
                0,
                0,
                Math.PI * 2
            )
            this.#stroke(ctx, '#663d43', 4)
        }
        this.#oval(
            ctx,
            x,
            (top + bottom) / 2,
            43,
            244,
            this.#vertical(ctx, top, bottom, CONNECTOR_STEEL),
            4
        )
    }

    #drawWindow(ctx: DrawingContext, phase: number): void {
        this.#polygon(
            ctx,
            [
                [1377, 349],
                [1950, 353],
                [2133, 594],
                [2134, 771],
                [1804, 1183],
                [1380, 1190],
                [1109, 882],
                [1108, 675],
            ],
            this.#vertical(ctx, 349, 1190, [
                [0, '#343640'],
                [0.54, '#4c4e59'],
                [1, '#2d3038'],
            ]),
            5.3
        )
        this.#polygon(
            ctx,
            [
                [1391, 370],
                [1941, 375],
                [2110, 602],
                [2111, 757],
                [1786, 1162],
                [1385, 1167],
                [1122, 878],
                [1122, 680],
            ],
            '#505361',
            4
        )
        this.#polygon(
            ctx,
            WINDOW_POINTS,
            this.#vertical(ctx, 384, 1150, [
                [0, '#2f3442'],
                [0.48, '#242934'],
                [1, '#343744'],
            ]),
            5
        )
        ctx.save()
        ctx.clip()
        this.#box(
            ctx,
            1123,
            411,
            981,
            670,
            28,
            this.#vertical(ctx, 411, 1081, CONNECTOR_STEEL)
        )
        this.#box(
            ctx,
            1124,
            476,
            981,
            544,
            13,
            this.#vertical(ctx, 476, 1020, [
                [0, '#404653'],
                [0.5, '#606573'],
                [1, '#393d48'],
            ])
        )
        for (let x = 1142; x < 2100; x += 10.5) {
            ctx.beginPath()
            ctx.moveTo(x, 520)
            ctx.lineTo(x, 1040)
            this.#stroke(ctx, '#292d39', 3.3)
        }
        this.#winding(ctx, 1680, 1917)
        this.#winding(ctx, 1366, 1585)
        ctx.beginPath()
        ctx.moveTo(1226, 487)
        ctx.lineTo(1375, 487)
        ctx.bezierCurveTo(1439, 489, 1441, 1002, 1386, 1000)
        ctx.lineTo(1254, 999)
        ctx.quadraticCurveTo(1228, 998, 1228, 963)
        ctx.lineTo(1228, 893)
        ctx.lineTo(1228, 620)
        ctx.lineTo(1226, 526)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1226, 1434, [
                [0, '#50535f'],
                [0.46, '#545966'],
                [0.7, '#656b79'],
                [0.87, '#8a909e'],
                [0.94, '#b0b7c7'],
                [1, '#5d626f'],
            ]),
            '#303440',
            3.9
        )
        ctx.beginPath()
        ctx.moveTo(1375, 493)
        ctx.bezierCurveTo(1426, 510, 1428, 979, 1383, 995)
        this.#stroke(
            ctx,
            this.#vertical(ctx, 490, 997, [
                [0, '#555c70'],
                [0.48, '#aeb6c7'],
                [0.56, '#c8cedb'],
                [1, '#606777'],
            ]),
            6
        )
        ctx.beginPath()
        ctx.moveTo(1284, 526)
        ctx.lineTo(1284, 611)
        ctx.lineTo(1357, 612)
        ctx.quadraticCurveTo(1363, 612, 1363, 620)
        ctx.moveTo(1362, 891)
        ctx.lineTo(1362, 900)
        ctx.lineTo(1277, 899)
        ctx.quadraticCurveTo(1243, 900, 1243, 934)
        ctx.lineTo(1243, 977)
        this.#stroke(ctx, '#303746', 3.5)
        this.#box(
            ctx,
            1227,
            624,
            135,
            268,
            2,
            this.#horizontal(ctx, 1227, 1362, [
                [0, '#686773'],
                [0.59, '#73737f'],
                [0.71, '#676872'],
                [1, '#595a66'],
            ]),
            3.4
        )
        for (const y of [687, 806]) {
            this.#box(
                ctx,
                1227,
                y,
                135,
                26,
                1,
                this.#vertical(ctx, y, y + 26, [
                    [0, '#383b49'],
                    [0.18, '#767987'],
                    [0.27, '#333544'],
                    [0.43, '#777a89'],
                    [0.53, '#333543'],
                    [0.69, '#747785'],
                    [0.79, '#313340'],
                    [1, '#414452'],
                ]),
                2.7
            )
        }
        this.#radial(ctx, 1184, 762, 68, 106, 'rgba(207, 218, 247, 0.55)')
        this.#radial(ctx, 1418, 748, 38, 215, 'rgba(187, 201, 230, 0.22)')
        this.#radial(ctx, 1650, 750, 430, 457, 'rgba(65, 110, 216, 0.15)')
        this.#drawDischarge(ctx, phase)
        ctx.restore()
    }

    #drawDischarge(ctx: DrawingContext, phase: number): void {
        const time = phase * DISCHARGES_PER_LOOP * DISCHARGE_INTERVAL_SECONDS
        const cycle = Math.floor(time / DISCHARGE_INTERVAL_SECONDS)
        const age =
            time -
            cycle * DISCHARGE_INTERVAL_SECONDS -
            0.2 -
            0.032 * Math.sin(cycle * 2.4)
        if (age < 0 || age > 0.4) return
        const afterglow = Math.exp(-age * 9.2)
        const strength = afterglow * (0.78 + 0.22 * Math.sin(age * 69) ** 2)
        const seed = 17 + cycle * 59 + Math.floor(age * 32)
        this.#radial(
            ctx,
            1668,
            754,
            505,
            443,
            `rgba(76, 115, 255, ${0.37 * afterglow})`
        )
        this.#radial(
            ctx,
            1687,
            745,
            191,
            445,
            `rgba(76, 215, 255, ${0.56 * afterglow})`
        )
        this.#radial(
            ctx,
            1331,
            559,
            204,
            150,
            `rgba(62, 101, 245, ${0.46 * afterglow})`
        )
        this.#radial(
            ctx,
            1334,
            965,
            203,
            124,
            `rgba(73, 120, 255, ${0.42 * afterglow})`
        )
        this.#radial(
            ctx,
            1525,
            727,
            162,
            237,
            `rgba(117, 146, 252, ${0.29 * afterglow})`
        )
        this.#radial(
            ctx,
            1900,
            950,
            208,
            180,
            `rgba(44, 169, 255, ${0.35 * afterglow})`
        )
        if (age > 0.16) return

        const sway = Math.sin(cycle * 1.83) * 18
        const topFork: Point = [1688 + sway, 580]
        const center: Point = [1701 + sway, 754]
        const bottomFork: Point = [1677 + sway, 975]
        const paths: readonly (readonly [
            nodes: readonly Point[],
            width: number,
        ])[] = [
            [
                [
                    [1532, 369],
                    [1655, 466],
                    topFork,
                    center,
                    bottomFork,
                    [1629, 1075],
                    [1532, 1176],
                ],
                12,
            ],
            [[[1219, 537], [1364, 539], [1511, 616], center], 10],
            [[center, [1832, 648], [1954, 557], [2024, 468]], 8],
            [[[1218, 1034], [1348, 971], [1470, 928], bottomFork], 8],
            [[center, [1793, 875], [1864, 957], [1983, 929]], 7],
            [[[1713, 381], [1695, 479], topFork], 3.5],
            [[[1798, 383], [1753, 509], [1714, 599], center], 3],
            [[[1312, 438], [1475, 483], [1583, 525], topFork], 3],
            [[center, [1857, 739], [1980, 759], [2087, 758]], 2.8],
            [[bottomFork, [1749, 1043], [1714, 1155]], 3],
        ]

        const glowPath = new Path2D()
        const arcs = paths.map(([nodes, width], index) => {
            const arc = new Path2D()
            for (let segment = 1; segment < nodes.length; segment++) {
                arc.addPath(
                    this.#sparkPath(
                        ...nodes[segment - 1],
                        ...nodes[segment],
                        width * 2.1 + 17,
                        seed + index * 103 + segment * 151
                    )
                )
            }
            glowPath.addPath(arc)
            return { arc, width }
        })
        const transform = ctx.getTransform()
        const scale = Math.hypot(transform.a, transform.b)
        ctx.lineCap = 'round'
        ctx.save()
        ctx.shadowColor = `rgba(64, 178, 255, ${0.94 * strength})`
        ctx.shadowBlur = 40 * scale
        this.#stroke(ctx, `rgba(74, 171, 255, ${0.3 * strength})`, 23, glowPath)
        ctx.shadowColor = `rgba(107, 213, 255, ${0.89 * strength})`
        ctx.shadowBlur = 18 * scale
        this.#stroke(
            ctx,
            `rgba(92, 218, 255, ${0.43 * strength})`,
            14,
            glowPath
        )
        ctx.restore()
        for (const { arc, width } of arcs) {
            this.#stroke(
                ctx,
                `rgba(115, 228, 255, ${0.6 * strength})`,
                width + 4.5,
                arc
            )
            this.#stroke(
                ctx,
                `rgba(238, 254, 255, ${Math.min(1, strength * 1.25)})`,
                width,
                arc
            )
        }
    }
}

export interface IgnitionTransformerBlock extends OwnOptionAccessors<
    IgnitionTransformerBlockOptions,
    ShapeBlockOptions
> {}
