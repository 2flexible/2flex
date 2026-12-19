import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
    type PipeFlange,
    type PipePoint,
} from '../utilities/PipeEndpoints'
import {
    drawBeveledPipeFlange,
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface PilotGasTrainBlockOptions extends PipeJoinOptions {
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Inlet flange preview brightness adjustment, from -1 to 1. */
    leftFlangeHighlightIntensity?: number
    /** Stable identity for restoring connections to the inlet. */
    endpointId?: string
}

const DESIGN_LEFT = 139
const DESIGN_TOP = 169
const DESIGN_WIDTH = 2478
const DESIGN_HEIGHT = 1162
const DEFAULT_WIDTH = 360
const INLET_X = 142
const INLET_Y = 925
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

const PIPE_STEEL: GradientStop[] = [
    [0, '#48474f'],
    [0.08, '#64636b'],
    [0.17, '#797880'],
    [0.25, '#a5a3aa'],
    [0.33, '#939199'],
    [0.43, '#65646c'],
    [0.54, '#54535b'],
    [0.74, '#302f36'],
    [0.85, '#34343d'],
    [1, '#42434c'],
]
const FLANGE_STEEL: GradientStop[] = [
    [0, '#414149'],
    [0.12, '#75747d'],
    [0.25, '#a09fa7'],
    [0.35, '#82818a'],
    [0.47, '#66656e'],
    [0.66, '#4a4952'],
    [0.8, '#303039'],
    [1, '#41434d'],
]
const FRAME_STEEL: GradientStop[] = [
    [0, '#1c1d25'],
    [0.12, '#22232d'],
    [0.45, '#2a2c36'],
    [0.92, '#363741'],
    [1, '#2c2d36'],
]
const STEM_STEEL: GradientStop[] = [
    [0, '#323239'],
    [0.17, '#45454d'],
    [0.31, '#727179'],
    [0.38, '#96949d'],
    [0.48, '#686770'],
    [0.68, '#4f4e57'],
    [1, '#32323a'],
]

const SILVER: GradientStop[] = [
    [0, '#474751'],
    [0.16, '#70707a'],
    [0.36, '#b9b8bf'],
    [0.61, '#76767e'],
    [0.83, '#4c4c55'],
    [1, '#585861'],
]

/** Draws a pilot gas train with a joinable left inlet, gauges, and control valves. */
export class PilotGasTrainBlock extends PipeJoinBlock<PilotGasTrainBlockOptions> {
    constructor(options: PilotGasTrainBlockOptions) {
        super(options)

        this.addProperty('leftFlangeHighlightIntensity', undefined)

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
    }

    /** Returns the inlet side. */
    pipeSides(): readonly ['left'] {
        return ['left']
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(_side: 'left'): PipePoint {
        const x =
            this.x() + ((INLET_X - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
        const y =
            this.y() + ((INLET_Y - DESIGN_TOP) / DESIGN_HEIGHT) * this.height()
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
    pipeFlange(side: 'left'): PipeFlange {
        return {
            ...this.pipePort(side),
            angle: this.__rotation() + (this.horizontalFlip() ? 0 : Math.PI),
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
        this.#drawAssembly(context)
        context.restore()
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

    #mirror(ctx: DrawingContext, centerX: number, draw: () => void): void {
        ctx.save()
        ctx.translate(2 * centerX, 0)
        ctx.scale(-1, 1)
        draw()
        ctx.restore()
    }

    #polygon(
        ctx: DrawingContext,
        points: readonly (readonly [number, number])[],
        fill: Fill,
        line = 4
    ): void {
        ctx.beginPath()
        ctx.moveTo(...points[0])
        for (const point of points.slice(1)) ctx.lineTo(...point)
        ctx.closePath()
        this.#paint(ctx, fill, EDGE, line)
    }

    #pipe(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number,
        radius = 8
    ): void {
        this.#box(
            ctx,
            x,
            y - height / 2,
            width,
            height,
            radius,
            this.#vertical(ctx, y - height / 2, y + height / 2, PIPE_STEEL)
        )
    }

    #column(
        ctx: DrawingContext,
        x: number,
        top: number,
        width: number,
        height: number,
        radius: number | number[] = 7
    ): void {
        this.#box(
            ctx,
            x - width / 2,
            top,
            width,
            height,
            radius,
            this.#horizontal(ctx, x - width / 2, x + width / 2, STEM_STEEL)
        )
    }

    #bentTube(ctx: DrawingContext, path: Path2D, width: number): void {
        const layers = [
            [1.06, 0, '#15151b'],
            [1, 0, '#32323a'],
            [0.93, -0.014, '#3a3a42'],
            [0.84, -0.029, '#43434b'],
            [0.74, -0.044, '#4a4a52'],
            [0.64, -0.064, '#54545c'],
            [0.53, -0.1, '#62616a'],
            [0.42, -0.135, '#6e6d76'],
            [0.31, -0.17, '#7a7981'],
            [0.21, -0.205, '#83828a'],
            [0.13, -0.23, '#898890'],
            [0.065, -0.24, '#8f8e96'],
        ] as const
        for (const [scale, offset, color] of layers) {
            ctx.save()
            ctx.translate(width * offset, width * offset)
            this.#stroke(ctx, color, width * scale, path)
            ctx.restore()
        }
    }

    #coupling(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number
    ): void {
        ctx.save()
        ctx.translate(x, y)
        const half = width / 2
        const span = height / 2
        ctx.beginPath()
        ctx.moveTo(-half * 0.54, -span)
        ctx.lineTo(half * 0.58, -span)
        ctx.bezierCurveTo(
            half * 1.19,
            -span * 0.87,
            half * 1.21,
            span * 0.79,
            half * 0.59,
            span
        )
        ctx.lineTo(-half * 0.48, span)
        ctx.bezierCurveTo(
            -half * 1.14,
            span * 0.93,
            -half * 1.23,
            -span * 0.79,
            -half * 0.54,
            -span
        )
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, -span, span, [
                [0, '#34343b'],
                [0.2, '#75747b'],
                [0.32, '#63626a'],
                [0.65, '#4b4a53'],
                [1, '#303039'],
            ]),
            EDGE,
            3.8
        )
        ctx.beginPath()
        ctx.moveTo(-half * 0.78, -span * 0.48)
        ctx.bezierCurveTo(
            -half * 0.28,
            -span * 0.48,
            half * 0.23,
            -span * 0.5,
            half * 0.59,
            -span * 0.48
        )
        ctx.quadraticCurveTo(half * 1.02, 0, half * 0.57, span * 0.51)
        ctx.lineTo(-half * 0.75, span * 0.51)
        ctx.quadraticCurveTo(-half * 1.13, 0, -half * 0.78, -span * 0.48)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, -span * 0.48, span * 0.51, [
                [0, '#5b5a62'],
                [0.34, '#5a5962'],
                [1, '#41414a'],
            ]),
            EDGE,
            2.6
        )
        ctx.beginPath()
        ctx.moveTo(-half * 0.7, -span * 0.47)
        ctx.lineTo(half * 0.56, -span * 0.47)
        this.#stroke(ctx, 'rgba(194, 191, 199, 0.49)', 1.7)
        ctx.restore()
    }

    #gauge(
        ctx: DrawingContext,
        x: number,
        y: number,
        stemHeight: number
    ): void {
        this.#column(ctx, x, y + 64, 31, stemHeight - 98, 5)
        this.#column(
            ctx,
            x,
            y + stemHeight * 0.65,
            47,
            stemHeight * 0.35,
            [6, 6, 20, 20]
        )
        this.#coupling(ctx, x, y + stemHeight * 0.685, 55, 29)
        this.#oval(
            ctx,
            x,
            y,
            77.5,
            77.5,
            this.#vertical(ctx, y - 78, y + 78, SILVER),
            4.5
        )
        this.#oval(
            ctx,
            x,
            y,
            67.5,
            67.5,
            this.#vertical(ctx, y - 67, y + 67, [
                [0, '#777980'],
                [0.5, '#96979e'],
                [1, '#5d5e66'],
            ]),
            4
        )
        this.#oval(
            ctx,
            x,
            y,
            56.5,
            57,
            this.#vertical(ctx, y - 57, y + 57, [
                [0, '#b4b3b0'],
                [0.31, '#eeece6'],
                [0.73, '#d0cfca'],
                [1, '#a6a7a5'],
            ]),
            2.6
        )
        ctx.beginPath()
        ctx.arc(x, y, 54, Math.PI * 0.75, Math.PI * 2.25)
        this.#stroke(ctx, '#303037', 2)
        for (let index = 0; index <= 6; index++) {
            const angle = Math.PI * (0.75 + 0.25 * index)
            ctx.beginPath()
            ctx.moveTo(x + 43 * Math.cos(angle), y + 43 * Math.sin(angle))
            ctx.lineTo(x + 54 * Math.cos(angle), y + 54 * Math.sin(angle))
            this.#stroke(ctx, '#292a30', 2.6)
        }
        this.#polygon(
            ctx,
            [
                [x - 39, y + 38],
                [x - 4, y - 3],
                [x + 14, y - 21],
                [x + 20, y - 24],
                [x + 24, y - 19],
                [x + 20, y - 14],
                [x + 3, y + 5],
            ],
            '#43454e',
            2.4
        )
        this.#oval(ctx, x, y, 8, 8, '#8b8c94', 3)
        this.#oval(ctx, x, y, 3.2, 3.2, '#474952', 1.2)
        for (const offset of [-11, 11])
            this.#oval(ctx, x + offset, y + 39, 3.8, 3.8, '#a5a6ac', 2.1)
    }

    #drawFrame(ctx: DrawingContext): void {
        this.#box(
            ctx,
            445,
            1091,
            1793,
            52,
            [20, 20, 3, 3],
            this.#vertical(ctx, 1091, 1143, FRAME_STEEL)
        )
        this.#box(
            ctx,
            617,
            421,
            77,
            735,
            6,
            this.#horizontal(ctx, 617, 694, FRAME_STEEL)
        )
        this.#box(ctx, 655, 421, 17, 727, 4, '#3b3c46', 2.4)
        this.#box(
            ctx,
            435,
            1138,
            1812,
            149,
            4,
            this.#vertical(ctx, 1138, 1287, FRAME_STEEL),
            4.6
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1350, 1310, 763, 203, 'rgba(133, 131, 153, 0.16)')
        ctx.fillStyle = this.#vertical(ctx, 1143, 1180, [
            [0, 'rgba(14, 14, 22, 0.86)'],
            [1, 'rgba(14, 14, 22, 0)'],
        ])
        ctx.fillRect(435, 1143, 1812, 37)
        ctx.restore()
        this.#box(
            ctx,
            425,
            1126,
            1834,
            19,
            [19, 19, 2, 2],
            this.#vertical(ctx, 1126, 1145, [
                [0, '#555660'],
                [0.27, '#363741'],
                [1, '#292a34'],
            ])
        )
        ctx.beginPath()
        ctx.moveTo(451, 1107)
        ctx.lineTo(615, 1107)
        ctx.moveTo(696, 1107)
        ctx.lineTo(2077, 1107)
        ctx.moveTo(2141, 1107)
        ctx.lineTo(2231, 1107)
        this.#stroke(ctx, '#575861', 2.8)

        this.#foot(ctx)
        this.#mirror(ctx, 1342, () => this.#foot(ctx))
    }

    #mainFlange(
        ctx: DrawingContext,
        x: number,
        y: number,
        reversed = false
    ): void {
        ctx.save()
        ctx.translate(x, y)
        if (reversed) ctx.scale(-1, 1)
        const finish = this.#vertical(ctx, -147, 147, [
            [0, '#414149'],
            [0.14, '#777781'],
            [0.24, '#a5a5ae'],
            [0.36, '#81818b'],
            [0.52, '#5f5e67'],
            [0.74, '#33333d'],
            [0.88, '#3a3c46'],
            [1, '#42444f'],
        ])
        for (const offset of [-103, 102]) {
            const bolt = this.#vertical(
                ctx,
                offset - 21,
                offset + 21,
                FLANGE_STEEL
            )
            this.#box(ctx, -63, offset - 21, 37, 42, 9, bolt, 4)
            this.#box(ctx, 29, offset - 21, 31, 42, 9, bolt, 4)
            ctx.beginPath()
            ctx.moveTo(-60, offset - 9)
            ctx.lineTo(-26, offset - 9)
            ctx.moveTo(-60, offset + 8)
            ctx.lineTo(-26, offset + 8)
            this.#stroke(ctx, '#25262f', 2.5)
        }

        // The rim curves continuously across the pipe axis and into the annular face.
        ctx.beginPath()
        ctx.moveTo(-30, -147)
        ctx.lineTo(37, -147)
        ctx.bezierCurveTo(51, -147, 61, -105, 65, -73)
        ctx.lineTo(65, 73)
        ctx.bezierCurveTo(61, 105, 51, 147, 37, 147)
        ctx.lineTo(-30, 147)
        ctx.bezierCurveTo(-45, 147, -56, 69, -56, 0)
        ctx.bezierCurveTo(-56, -69, -45, -147, -30, -147)
        ctx.closePath()
        this.#paint(ctx, finish, EDGE, 4.6)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 9, -75, 38, 69, 'rgba(217, 216, 227, 0.29)')
        ctx.beginPath()
        ctx.moveTo(37, -147)
        ctx.bezierCurveTo(7, -113, 2, 102, 37, 147)
        ctx.lineTo(67, 147)
        ctx.lineTo(67, -147)
        ctx.closePath()
        ctx.fillStyle = this.#vertical(ctx, -147, 147, [
            [0, '#33343b'],
            [0.27, '#3d3e47'],
            [0.63, '#303039'],
            [1, '#272832'],
        ])
        ctx.fill()
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(4, -146)
        ctx.bezierCurveTo(-28, -105, -28, 104, 4, 146)
        ctx.moveTo(37, -147)
        ctx.bezierCurveTo(7, -113, 2, 102, 37, 147)
        this.#stroke(ctx, '#191a22', 4)

        ctx.save()
        ctx.beginPath()
        ctx.moveTo(68, -73.5)
        ctx.lineTo(53, -73.5)
        ctx.bezierCurveTo(23, -74, 22, 72, 53, 73.5)
        ctx.lineTo(68, 73.5)
        ctx.closePath()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, -73.5, 73.5, PIPE_STEEL)
        ctx.fillRect(20, -74, 49, 148)
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(68, -73.5)
        ctx.lineTo(53, -73.5)
        ctx.bezierCurveTo(23, -74, 22, 72, 53, 73.5)
        ctx.lineTo(68, 73.5)
        this.#stroke(ctx, EDGE, 4)
        for (const offset of [-103, 102]) {
            ctx.beginPath()
            ctx.moveTo(42, offset - 19)
            ctx.lineTo(53, offset - 20)
            ctx.lineTo(62, offset - 11)
            ctx.lineTo(62, offset + 12)
            ctx.lineTo(54, offset + 20)
            ctx.lineTo(42, offset + 19)
            ctx.quadraticCurveTo(34, offset, 42, offset - 19)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, offset - 20, offset + 20, FLANGE_STEEL),
                EDGE,
                3.6
            )
            ctx.beginPath()
            ctx.moveTo(39, offset - 10)
            ctx.lineTo(53, offset - 10)
            ctx.moveTo(39, offset + 11)
            ctx.lineTo(53, offset + 11)
            this.#stroke(ctx, '#2b2b34', 2.4)
            this.#oval(ctx, 56, offset, 6, 14, '#43444d', 2.5)
        }
        ctx.restore()
    }

    #centerCoupling(ctx: DrawingContext): void {
        const sleeveFinish = this.#vertical(ctx, 831, 1019, [
            [0, '#3c3b40'],
            [0.19, '#68676d'],
            [0.31, '#99979d'],
            [0.49, '#58575d'],
            [0.76, '#343338'],
            [1, '#46464d'],
        ])
        ctx.beginPath()
        ctx.moveTo(1120, 831)
        ctx.lineTo(1263, 831)
        ctx.bezierCurveTo(1275, 831, 1274, 888, 1274, 925)
        ctx.bezierCurveTo(1274, 974, 1273, 1019, 1263, 1019)
        ctx.lineTo(1120, 1019)
        ctx.bezierCurveTo(1107, 1019, 1110, 954, 1110, 925)
        ctx.bezierCurveTo(1110, 886, 1111, 831, 1120, 831)
        ctx.closePath()
        this.#paint(ctx, sleeveFinish, EDGE, 3.6)

        ctx.beginPath()
        ctx.moveTo(1266, 836)
        ctx.bezierCurveTo(1263, 886, 1263, 973, 1266, 1014)
        this.#stroke(ctx, '#2b2a30', 2.4)

        this.#box(
            ctx,
            1169,
            827,
            49,
            197,
            4,
            this.#vertical(ctx, 827, 1024, [
                [0, '#47464c'],
                [0.23, '#58575e'],
                [0.37, '#45454b'],
                [0.6, '#414148'],
                [0.75, '#323238'],
                [1, '#393940'],
            ]),
            3.6
        )
        ctx.beginPath()
        for (const y of [880, 971]) {
            ctx.moveTo(1172, y)
            ctx.lineTo(1214, y)
        }
        this.#stroke(ctx, '#1d1d23', 3.2)

        const bandFinish = this.#vertical(ctx, 817, 1034, [
            [0, '#424147'],
            [0.14, '#6c6a70'],
            [0.24, '#a2a0a5'],
            [0.35, '#737278'],
            [0.52, '#535258'],
            [0.78, '#333238'],
            [1, '#404149'],
        ])
        for (const [left, right, leftBow, rightBow] of [
            [1146, 1178, 15, 9],
            [1211, 1247, 9, 5],
        ]) {
            ctx.beginPath()
            ctx.moveTo(left, 817)
            ctx.lineTo(right, 817)
            ctx.quadraticCurveTo(right + 9, 817, right + 5, 829)
            ctx.bezierCurveTo(
                right - rightBow,
                881,
                right - rightBow,
                970,
                right + 5,
                1023
            )
            ctx.quadraticCurveTo(right + 7, 1034, right, 1034)
            ctx.lineTo(left, 1034)
            ctx.bezierCurveTo(
                left - leftBow - 5,
                1034,
                left - leftBow - 5,
                817,
                left,
                817
            )
            ctx.closePath()
            this.#paint(ctx, bandFinish, EDGE, 3.8)
        }
    }

    #outletFlange(ctx: DrawingContext): void {
        this.#pipe(ctx, 2341, 925, 54, 149, 18)
        ctx.beginPath()
        ctx.moveTo(2331, 831)
        ctx.lineTo(2353, 831)
        ctx.bezierCurveTo(2391, 831, 2390, 1019, 2353, 1019)
        ctx.lineTo(2331, 1019)
        ctx.bezierCurveTo(2324, 1019, 2317, 1006, 2314, 998)
        ctx.bezierCurveTo(2348, 994, 2347, 853, 2314, 852)
        ctx.quadraticCurveTo(2320, 835, 2331, 831)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 831, 1019, FLANGE_STEEL),
            EDGE,
            4.5
        )
        ctx.beginPath()
        ctx.moveTo(2334, 833)
        ctx.bezierCurveTo(2361, 849, 2366, 1000, 2334, 1017)
        this.#stroke(ctx, '#202129', 4.0)
    }

    #drainUnion(ctx: DrawingContext): void {
        this.#box(
            ctx,
            1568,
            893,
            25,
            64,
            6,
            this.#vertical(ctx, 893, 957, FLANGE_STEEL),
            4
        )
        ctx.beginPath()
        ctx.moveTo(1595, 883)
        ctx.lineTo(1638, 883)
        ctx.quadraticCurveTo(1647, 883, 1649, 900)
        ctx.lineTo(1649, 951)
        ctx.quadraticCurveTo(1647, 967, 1638, 967)
        ctx.lineTo(1596, 967)
        ctx.quadraticCurveTo(1584, 962, 1584, 941)
        ctx.lineTo(1584, 907)
        ctx.quadraticCurveTo(1584, 887, 1595, 883)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 883, 967, FLANGE_STEEL), EDGE, 4)
        ctx.beginPath()
        ctx.moveTo(1595, 884)
        ctx.lineTo(1601, 903)
        ctx.bezierCurveTo(1591, 918, 1591, 934, 1600, 948)
        ctx.lineTo(1596, 966)
        ctx.moveTo(1638, 884)
        ctx.lineTo(1637, 903)
        ctx.bezierCurveTo(1644, 919, 1643, 933, 1637, 948)
        ctx.lineTo(1638, 965)
        ctx.moveTo(1601, 903)
        ctx.lineTo(1637, 903)
        ctx.moveTo(1600, 948)
        ctx.lineTo(1637, 948)
        this.#stroke(ctx, EDGE, 3)
        ctx.beginPath()
        ctx.moveTo(1597, 903)
        ctx.lineTo(1636, 903)
        this.#stroke(ctx, 'rgba(202, 201, 214, 0.55)', 2)
    }

    #drawUprightJoint(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(323, 703)
        ctx.lineTo(323, 850)
        ctx.bezierCurveTo(324, 862, 338, 869, 354, 868)
        ctx.bezierCurveTo(369, 867, 381, 860, 385, 852)
        ctx.lineTo(385, 703)
        const finish = this.#horizontal(ctx, 323, 385, [
            [0, '#37363c'],
            [0.07, '#55535b'],
            [0.18, '#77767d'],
            [0.28, '#908f95'],
            [0.36, '#87868d'],
            [0.5, '#74737a'],
            [0.67, '#59585f'],
            [0.83, '#46454b'],
            [0.96, '#424147'],
            [1, '#37363b'],
        ])
        this.#paint(ctx, finish, EDGE, 3.4)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 340, 826, 21, 99, 'rgba(45, 43, 49, 0.50)')
        ctx.restore()
    }

    #drawDropCollar(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1866, 805)
        ctx.lineTo(1910, 805)
        ctx.lineTo(1910, 848)
        ctx.bezierCurveTo(1910, 864, 1873, 869, 1866, 852)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1866, 1910, [
                [0, '#35343b'],
                [0.28, '#66656b'],
                [0.43, '#85848a'],
                [0.64, '#737278'],
                [1, '#38373e'],
            ]),
            EDGE,
            3.4
        )
        this.#box(
            ctx,
            1868,
            784,
            41,
            17,
            4,
            this.#horizontal(ctx, 1868, 1909, [
                [0, '#414047'],
                [0.41, '#79787e'],
                [0.64, '#77767d'],
                [1, '#45444b'],
            ]),
            3
        )

        ctx.beginPath()
        ctx.moveTo(1865, 794)
        ctx.quadraticCurveTo(1888, 791, 1911, 794)
        ctx.quadraticCurveTo(1916, 796, 1916, 801)
        ctx.lineTo(1916, 813)
        ctx.quadraticCurveTo(1916, 817, 1911, 818)
        ctx.quadraticCurveTo(1889, 822, 1866, 818)
        ctx.quadraticCurveTo(1861, 817, 1861, 812)
        ctx.lineTo(1861, 800)
        ctx.quadraticCurveTo(1861, 796, 1865, 794)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1861, 1916, [
                [0, '#39383f'],
                [0.22, '#59585f'],
                [0.26, '#77767c'],
                [0.53, '#85848a'],
                [0.57, '#6c6b72'],
                [0.8, '#55545a'],
                [1, '#414047'],
            ]),
            EDGE,
            3.4
        )
        ctx.beginPath()
        ctx.moveTo(1874, 794)
        ctx.quadraticCurveTo(1872, 808, 1874, 819)
        ctx.moveTo(1893, 794)
        ctx.lineTo(1893, 819)
        ctx.moveTo(1908, 795)
        ctx.quadraticCurveTo(1910, 806, 1908, 818)
        this.#stroke(ctx, '#29282e', 2.1)
    }

    #drawUpperOutletElbow(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1813, 466)
        ctx.lineTo(1837, 466)
        ctx.bezierCurveTo(1881, 466, 1905, 493, 1905, 535)
        ctx.lineTo(1905, 553)
        ctx.quadraticCurveTo(1905, 557, 1901, 557)
        ctx.lineTo(1876, 557)
        ctx.quadraticCurveTo(1872, 557, 1872, 553)
        ctx.lineTo(1872, 535)
        ctx.bezierCurveTo(1872, 509, 1861, 499, 1837, 499)
        ctx.lineTo(1813, 499)
        ctx.quadraticCurveTo(1808, 499, 1810, 493)
        ctx.quadraticCurveTo(1813, 482, 1809, 471)
        ctx.quadraticCurveTo(1808, 466, 1813, 466)
        ctx.closePath()

        // Carry the same steel highlight around the bend and onto both straight ends.
        const finish: GradientStop[] = [
            [0, '#35343a'],
            [0.24, '#414047'],
            [0.48, '#58575e'],
            [0.7, '#8b8a91'],
            [0.83, '#79787f'],
            [1, '#434248'],
        ]
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 499, 466, finish)
        ctx.fillRect(1807, 464, 30.5, 38)
        const bendSteel = ctx.createRadialGradient(1837, 535, 35, 1837, 535, 69)
        for (const [offset, color] of finish)
            bendSteel.addColorStop(offset, color)
        ctx.fillStyle = bendSteel
        ctx.fillRect(1836.5, 464, 70.5, 71.5)
        ctx.fillStyle = this.#horizontal(ctx, 1872, 1906, finish)
        ctx.fillRect(1870, 534.5, 37, 24.5)
        ctx.restore()
        this.#stroke(ctx, EDGE, 3.2)

        ctx.beginPath()
        ctx.moveTo(1878, 554)
        ctx.lineTo(1901, 554)
        this.#stroke(ctx, 'rgba(178, 177, 185, 0.36)', 1.1)
    }

    #drawInletFlange(ctx: DrawingContext): void {
        const intensity =
            this.showPorts() && pipePortPreview(this, 'left')
                ? (this.leftFlangeHighlightIntensity() ?? 0.34)
                : 0
        drawBeveledPipeFlange(
            ctx,
            {
                x: INLET_X,
                y: INLET_Y,
                angle: Math.PI,
                half: 95,
                depth: 73,
                neckHalf: 73.5,
            },
            PIPE_STEEL,
            -1,
            intensity,
            PIPE_STEEL
        )
    }

    #drawRightPipeSupport(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(2078, 995)
        ctx.lineTo(2105, 995)
        ctx.quadraticCurveTo(2113, 990, 2120, 969)
        ctx.lineTo(2153, 969)
        ctx.quadraticCurveTo(2151, 986, 2140, 1004)
        ctx.lineTo(2140, 1126)
        ctx.lineTo(2078, 1126)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 2078, 2140, [
                [0, '#22232b'],
                [0.32, '#2b2c35'],
                [0.4, '#22232b'],
                [0.43, '#353640'],
                [1, '#3f414b'],
            ]),
            EDGE,
            3.8
        )

        ctx.beginPath()
        ctx.moveTo(2078, 999)
        ctx.lineTo(2100, 1004)
        ctx.quadraticCurveTo(2110, 999, 2120, 969)
        ctx.lineTo(2153, 969)
        ctx.quadraticCurveTo(2150, 989, 2140, 1004)
        ctx.lineTo(2103, 1004)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 969, 1004, [
                [0, '#454650'],
                [0.52, '#383943'],
                [1, '#30313a'],
            ]),
            EDGE,
            3.2
        )

        ctx.beginPath()
        ctx.moveTo(2103, 1005)
        ctx.lineTo(2103, 1125)
        this.#stroke(ctx, EDGE, 3)
    }

    #drawMainPipe(ctx: DrawingContext): void {
        for (const [x, y, width, height] of [
            [181, 925, 2169, 147],
            [2332, 926, 67, 100],
        ])
            this.#pipe(ctx, x, y, width, height, 16)
        this.#drawInletFlange(ctx)
        this.#mainFlange(ctx, 533, 925)
        this.#mainFlange(ctx, 882, 925)
        this.#centerCoupling(ctx)
        this.#drawRightPipeSupport(ctx)
        this.#mainFlange(ctx, 2025, 925, true)
        this.#outletFlange(ctx)
    }

    #knob(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number
    ): void {
        this.#oval(
            ctx,
            x,
            y - height * 0.35,
            width / 2,
            height * 0.31,
            this.#horizontal(ctx, x - width / 2, x + width / 2, FLANGE_STEEL),
            3
        )
        this.#column(ctx, x, y - height * 0.43, width, height * 0.9, 9)
        for (const offset of [-0.34, -0.16, 0.09, 0.32]) {
            this.#box(
                ctx,
                x + width * offset - 5,
                y - height * 0.34,
                10,
                height * 0.67,
                2,
                '#33343c',
                1.9
            )
        }
    }

    #upperUnion(
        ctx: DrawingContext,
        x: number,
        y: number,
        reversed = false
    ): void {
        ctx.save()
        ctx.translate(x, y)
        if (reversed) ctx.scale(-1, 1)

        // The outside bevel faces the supply tube. The shallow inside rim seats against the casting.
        ctx.beginPath()
        ctx.moveTo(-9, -71)
        ctx.lineTo(12, -71)
        ctx.quadraticCurveTo(19, -71, 22, -60)
        ctx.bezierCurveTo(23, -47, 20, -42, 20, -28)
        ctx.lineTo(20, 31)
        ctx.bezierCurveTo(20, 46, 24, 50, 22, 58)
        ctx.quadraticCurveTo(19, 72, 12, 72)
        ctx.lineTo(-9, 72)
        ctx.bezierCurveTo(-17, 72, -24, 53, -29, 38)
        ctx.bezierCurveTo(-34, 21, -32, -21, -29, -38)
        ctx.bezierCurveTo(-25, -50, -19, -70, -9, -71)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, -71, 72, [
                [0, '#444348'],
                [0.22, '#66656b'],
                [0.33, '#525155'],
                [0.6, '#3a393d'],
                [0.83, '#29282c'],
                [1, '#353438'],
            ]),
            EDGE,
            3.2
        )

        ctx.beginPath()
        ctx.moveTo(-9, -71)
        ctx.lineTo(12, -71)
        ctx.quadraticCurveTo(18, -71, 21, -55)
        ctx.bezierCurveTo(22, -47, 17, -37, 13, -33)
        ctx.lineTo(-15, -33)
        ctx.quadraticCurveTo(-21, -38, -21, -49)
        ctx.quadraticCurveTo(-16, -71, -9, -71)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, -71, -33, [
                [0, '#414045'],
                [0.64, '#67666b'],
                [1, '#9c9b9f'],
            ]),
            EDGE,
            2.5
        )

        ctx.beginPath()
        ctx.moveTo(-15, -33)
        ctx.lineTo(13, -33)
        ctx.bezierCurveTo(20, -15, 20, 18, 13, 33)
        ctx.lineTo(-15, 33)
        ctx.bezierCurveTo(-24, 17, -24, -14, -15, -33)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, -33, 33, [
                [0, '#636268'],
                [0.19, '#555458'],
                [0.86, '#535257'],
                [1, '#48474c'],
            ]),
            EDGE,
            2.6
        )

        ctx.beginPath()
        ctx.moveTo(-15, 33)
        ctx.lineTo(13, 33)
        ctx.quadraticCurveTo(21, 42, 22, 53)
        ctx.quadraticCurveTo(20, 72, 12, 72)
        ctx.lineTo(-9, 72)
        ctx.quadraticCurveTo(-16, 72, -22, 52)
        ctx.quadraticCurveTo(-23, 44, -15, 33)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 33, 72, [
                [0, '#333237'],
                [0.68, '#46454a'],
                [1, '#46454a'],
            ]),
            EDGE,
            2.5
        )

        ctx.beginPath()
        ctx.moveTo(-14, -34)
        ctx.lineTo(12, -34)
        this.#stroke(ctx, 'rgba(230, 228, 231, 0.63)', 1.15)
        ctx.restore()
    }

    #regulatorCollar(ctx: DrawingContext, x: number, stepped = false): void {
        const tubeSteelForCollar: GradientStop[] = [
            [0, '#484850'],
            [0.21, '#797880'],
            [0.29, '#8b8a94'],
            [0.5, '#5f5f68'],
            [0.76, '#494951'],
            [1, '#3c3c44'],
        ]
        const y = 484
        if (stepped) {
            ctx.beginPath()
            ctx.moveTo(x + 8, y - 24)
            ctx.lineTo(x + 23, y - 24)
            ctx.bezierCurveTo(x + 30, y - 19, x + 30, y + 19, x + 23, y + 24)
            ctx.lineTo(x + 9, y + 24)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, y - 24, y + 24, tubeSteelForCollar),
                EDGE,
                3.4
            )
        }
        ctx.beginPath()
        ctx.moveTo(x - 9, y - 42)
        ctx.lineTo(x + 9, y - 42)
        ctx.quadraticCurveTo(x + 13, y - 42, x + 14, y - 34)
        ctx.lineTo(x + 14, y + 36)
        ctx.quadraticCurveTo(x + 12, y + 42, x + 8, y + 42)
        ctx.lineTo(x - 10, y + 42)
        ctx.quadraticCurveTo(x - 14, y + 42, x - 14, y + 36)
        ctx.lineTo(x - 14, y - 36)
        ctx.quadraticCurveTo(x - 13, y - 42, x - 9, y - 42)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, y - 42, y + 42, tubeSteelForCollar),
            EDGE,
            3.8
        )
        ctx.beginPath()
        ctx.moveTo(x - 12, y - 20)
        ctx.lineTo(x + 12, y - 20)
        ctx.moveTo(x - 12, y + 19)
        ctx.lineTo(x + 12, y + 19)
        this.#stroke(ctx, '#23242b', 2.6)
        ctx.beginPath()
        ctx.moveTo(x - 11, y - 18)
        ctx.lineTo(x + 11, y - 18)
        this.#stroke(ctx, 'rgba(202, 199, 210, 0.45)', 1.5)
    }

    #drawUpperValves(ctx: DrawingContext): void {
        this.#pipe(ctx, 720, 486, 205, 112, 24)
        const valveSteel = this.#vertical(ctx, 423, 551, [
            [0, '#4d4c52'],
            [0.15, '#6c6b70'],
            [0.235, '#a3a2a8'],
            [0.31, '#bebcc1'],
            [0.395, '#7c7b80'],
            [0.48, '#626167'],
            [0.59, '#505055'],
            [0.77, '#303035'],
            [0.88, '#3a3a40'],
            [1, '#535257'],
        ])

        // The collars sit behind the barrel, with their curved faces visible beside the nuts.
        for (const [left, right] of [
            [751, 795],
            [851, 890],
        ]) {
            ctx.beginPath()
            ctx.moveTo(left + 8, 431)
            ctx.lineTo(right, 431)
            ctx.lineTo(right, 542)
            ctx.lineTo(left + 10, 542)
            ctx.bezierCurveTo(left - 3, 526, left - 3, 450, left + 8, 431)
            ctx.closePath()
            this.#paint(ctx, valveSteel, EDGE, 3.2)
        }

        ctx.beginPath()
        ctx.moveTo(788, 422)
        ctx.lineTo(862, 422)
        ctx.bezierCurveTo(883, 424, 881, 552, 863, 552)
        ctx.lineTo(788, 552)
        ctx.bezierCurveTo(770, 551, 769, 425, 788, 422)
        ctx.closePath()
        this.#paint(ctx, valveSteel, EDGE, 3.6)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 827, 457, 57, 13, 'rgba(225, 224, 227, 0.16)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(863, 424)
        ctx.bezierCurveTo(875, 426, 878, 549, 863, 550)
        ctx.bezierCurveTo(860, 542, 857, 444, 863, 424)
        ctx.closePath()
        this.#paint(ctx, valveSteel, EDGE, 2.4)

        this.#upperUnion(ctx, 742, 487)
        this.#upperUnion(ctx, 900, 487, true)

        ctx.beginPath()
        ctx.moveTo(790, 367)
        ctx.lineTo(858, 367)
        ctx.lineTo(858, 420)
        ctx.bezierCurveTo(855, 438, 797, 442, 790, 421)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 790, 858, [
                [0, '#333237'],
                [0.28, '#4e4d53'],
                [0.49, '#7a797e'],
                [0.64, '#646368'],
                [1, '#38373c'],
            ]),
            EDGE,
            3.5
        )
        this.#box(
            ctx,
            809,
            307,
            35,
            18,
            5,
            this.#horizontal(ctx, 809, 844, FLANGE_STEEL),
            3
        )
        ctx.beginPath()
        ctx.moveTo(714, 383)
        ctx.quadraticCurveTo(715, 343, 722, 321)
        ctx.quadraticCurveTo(724, 317, 737, 317)
        ctx.lineTo(846, 317)
        ctx.quadraticCurveTo(855, 317, 859, 330)
        ctx.lineTo(876, 376)
        ctx.lineTo(876, 389)
        ctx.lineTo(818, 389)
        ctx.lineTo(815, 408)
        ctx.lineTo(779, 408)
        ctx.lineTo(777, 389)
        ctx.lineTo(714, 389)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 720, 317, 850, 409, [
                [0, '#777781'],
                [0.24, '#4e4e56'],
                [0.75, '#36363e'],
                [1, '#51515a'],
            ]),
            EDGE,
            4
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 811, 356, 30, 39, 'rgba(199, 198, 208, 0.53)')
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(722, 362)
        ctx.lineTo(725, 332)
        ctx.quadraticCurveTo(726, 323, 735, 323)
        ctx.lineTo(845, 323)
        this.#stroke(ctx, 'rgba(198, 197, 207, 0.54)', 2.5)
        ctx.beginPath()
        ctx.moveTo(782, 370)
        ctx.quadraticCurveTo(797, 332, 831, 337)
        ctx.quadraticCurveTo(848, 339, 859, 368)
        this.#stroke(ctx, '#25252c', 2.7)

        ctx.beginPath()
        ctx.moveTo(1047, 433)
        ctx.lineTo(1101, 433)
        ctx.quadraticCurveTo(1108, 433, 1108, 419)
        ctx.lineTo(1108, 398)
        ctx.lineTo(1206, 398)
        ctx.lineTo(1206, 420)
        ctx.quadraticCurveTo(1206, 433, 1214, 433)
        ctx.lineTo(1266, 433)
        ctx.lineTo(1266, 539)
        ctx.lineTo(1212, 539)
        ctx.bezierCurveTo(1203, 539, 1191, 551, 1153, 551)
        ctx.bezierCurveTo(1128, 551, 1116, 539, 1101, 539)
        ctx.lineTo(1047, 539)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 404, 552, [
                [0, '#343235'],
                [0.19, '#3e3c40'],
                [0.265, '#545255'],
                [0.34, '#737174'],
                [0.41, '#8e8c8f'],
                [0.47, '#888689'],
                [0.54, '#6b696d'],
                [0.6, '#575558'],
                [0.67, '#413f43'],
                [0.74, '#343237'],
                [0.82, '#353338'],
                [0.91, '#47454a'],
                [1, '#403e43'],
            ]),
            EDGE,
            4
        )
        ctx.save()
        ctx.clip()

        // The neck catches a vertical reflection, while the pipe catches a wider band from the left.
        this.#radial(ctx, 1100, 465, 102, 22, 'rgba(198, 196, 199, 0.40)')
        this.#radial(ctx, 1198, 443, 79, 33, 'rgba(21, 19, 22, 0.64)')
        this.#radial(ctx, 1146, 442, 35, 40, 'rgba(169, 167, 170, 0.58)')
        this.#radial(ctx, 1146, 437, 18, 44, 'rgba(232, 230, 232, 0.45)')
        this.#radial(ctx, 1166, 442, 27, 32, 'rgba(145, 143, 146, 0.28)')
        this.#radial(ctx, 1160, 501, 78, 34, 'rgba(150, 146, 150, 0.39)')

        // Feather the underside of the shoulder where the casting curves away from the light.
        ctx.beginPath()
        ctx.moveTo(1089, 501)
        ctx.bezierCurveTo(1125, 535, 1189, 545, 1226, 501)
        const shoulderShade = this.#horizontal(ctx, 1089, 1226, [
            [0, 'transparent'],
            [0.27, 'rgba(25, 23, 27, 0.12)'],
            [0.65, 'rgba(25, 23, 27, 0.13)'],
            [1, 'transparent'],
        ])
        for (const width of [24, 17, 10])
            this.#stroke(ctx, shoulderShade, width)
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1109, 435)
        ctx.bezierCurveTo(1119, 447, 1128, 459, 1149, 467)
        ctx.moveTo(1205, 435)
        ctx.bezierCurveTo(1195, 447, 1190, 455, 1175, 465)
        this.#stroke(
            ctx,
            this.#vertical(ctx, 433, 469, [
                [0, 'rgba(24, 22, 26, 0.08)'],
                [0.55, 'rgba(24, 22, 26, 0.66)'],
                [1, 'rgba(24, 22, 26, 0.33)'],
            ]),
            2
        )
        this.#upperUnion(ctx, 1048, 486)
        this.#upperUnion(ctx, 1267, 486, true)
        this.#column(ctx, 1158, 304, 85, 66, 8)
        this.#column(ctx, 1158, 267, 48, 36, 7)
        this.#knob(ctx, 1158, 257, 116, 38)
        this.#bonnet(ctx, 1158, 363, 158, 42)

        this.#drawRegulatorCasting(ctx)
        this.#polygon(
            ctx,
            [
                [1395, 390],
                [1397, 352],
                [1405, 347],
                [1408, 276],
                [1414, 264],
                [1494, 264],
                [1500, 276],
                [1505, 346],
                [1514, 353],
                [1517, 392],
            ],
            this.#horizontal(ctx, 1395, 1517, PIPE_STEEL)
        )
        this.#column(ctx, 1453, 203, 31, 63, 5)
        for (let y = 230; y < 249; y += 4) this.#pipe(ctx, 1438, y, 30, 3, 1)
        this.#coupling(ctx, 1453, 256, 57, 16)
        this.#knob(ctx, 1453, 190, 110, 34)
        this.#bonnet(ctx, 1455, 381, 202, 42)
    }

    #drawRegulatorCasting(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1341, 453)
        ctx.lineTo(1390, 453)
        ctx.quadraticCurveTo(1395, 426, 1374, 420)
        ctx.lineTo(1532, 420)
        ctx.quadraticCurveTo(1512, 428, 1518, 451)
        ctx.lineTo(1591, 451)
        ctx.quadraticCurveTo(1609, 470, 1591, 514)
        ctx.lineTo(1512, 514)
        ctx.quadraticCurveTo(1507, 514, 1506, 522)
        ctx.lineTo(1506, 547)
        ctx.quadraticCurveTo(1506, 555, 1491, 555)
        ctx.lineTo(1420, 555)
        ctx.quadraticCurveTo(1405, 555, 1405, 546)
        ctx.lineTo(1405, 527)
        ctx.quadraticCurveTo(1405, 520, 1397, 520)
        ctx.lineTo(1341, 520)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 449, 522, PIPE_STEEL), EDGE, 4)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1484, 491, 60, 29, 'rgba(20, 19, 25, 0.51)')
        this.#radial(ctx, 1452, 519, 59, 72, 'rgba(149, 147, 157, 0.60)')
        this.#radial(ctx, 1437, 519, 29, 69, 'rgba(199, 197, 205, 0.65)')
        this.#radial(ctx, 1409, 522, 10, 34, 'rgba(189, 188, 199, 0.18)')
        this.#radial(ctx, 1457, 480, 53, 11, 'rgba(24, 23, 29, 0.38)')
        ctx.restore()

        // The lower bowl rolls into the pipe casting at the shoulders.
        ctx.beginPath()
        ctx.moveTo(1393, 421)
        ctx.lineTo(1517, 421)
        ctx.bezierCurveTo(1516, 437, 1519, 461, 1504, 470)
        ctx.bezierCurveTo(1491, 480, 1420, 480, 1407, 470)
        ctx.bezierCurveTo(1393, 462, 1393, 438, 1393, 421)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1393, 1517, [
                [0, '#3d3c44'],
                [0.14, '#5b5a61'],
                [0.265, '#929198'],
                [0.36, '#9a99a0'],
                [0.46, '#727178'],
                [0.6, '#595861'],
                [0.76, '#35343b'],
                [0.91, '#43434b'],
                [1, '#4b4a53'],
            ]),
            '#2b2a30',
            2.4
        )
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 420, 478, [
            [0, 'rgba(16, 15, 21, 0.83)'],
            [0.15, 'rgba(25, 24, 29, 0.72)'],
            [0.34, 'rgba(21, 21, 26, 0.25)'],
            [0.52, 'transparent'],
            [0.79, 'rgba(23, 22, 28, 0.04)'],
            [1, 'rgba(22, 22, 28, 0.25)'],
        ])
        ctx.fillRect(1390, 420, 130, 58)
        this.#radial(ctx, 1435, 457, 22, 24, 'rgba(200, 198, 208, 0.23)')
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(1407, 469)
        ctx.quadraticCurveTo(1454, 471, 1499, 470)
        this.#stroke(
            ctx,
            this.#horizontal(ctx, 1407, 1499, [
                [0, 'transparent'],
                [0.26, 'rgba(40, 39, 46, 0.36)'],
                [0.68, 'rgba(40, 39, 46, 0.51)'],
                [1, 'transparent'],
            ]),
            1.7
        )
        ctx.beginPath()
        ctx.moveTo(1410, 517)
        ctx.quadraticCurveTo(1421, 511, 1429, 497)
        ctx.moveTo(1482, 494)
        ctx.quadraticCurveTo(1490, 507, 1505, 514)
        this.#stroke(
            ctx,
            this.#vertical(ctx, 493, 518, [
                [0, 'rgba(35, 35, 42, 0.13)'],
                [0.68, 'rgba(30, 29, 37, 0.65)'],
                [1, 'rgba(30, 29, 37, 0.5)'],
            ]),
            2.2
        )
        this.#box(
            ctx,
            1417,
            553,
            76,
            16,
            [2, 2, 8, 8],
            this.#horizontal(ctx, 1417, 1493, STEM_STEEL),
            3.3
        )
        this.#regulatorCollar(ctx, 1348)
        this.#regulatorCollar(ctx, 1572, true)
    }

    #bonnet(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number
    ): void {
        for (const dx of [-0.42, -0.16, 0.17, 0.41]) {
            this.#box(
                ctx,
                x + width * dx - 9,
                y - 11,
                18,
                15,
                3,
                this.#horizontal(
                    ctx,
                    x + width * dx - 9,
                    x + width * dx + 9,
                    FLANGE_STEEL
                ),
                2.8
            )
        }
        this.#box(
            ctx,
            x - width / 2,
            y,
            width,
            height,
            8,
            this.#horizontal(ctx, x - width / 2, x + width / 2, [
                [0, '#45444d'],
                [0.19, '#595861'],
                [0.36, '#8e8d95'],
                [0.51, '#6f6e76'],
                [0.76, '#45444d'],
                [1, '#414049'],
            ])
        )
        ctx.beginPath()
        ctx.moveTo(x - width / 2, y + height * 0.51)
        ctx.lineTo(x + width / 2, y + height * 0.51)
        this.#stroke(ctx, EDGE, 3.6)
        ctx.beginPath()
        ctx.moveTo(x - width / 2 + 6, y + 5)
        ctx.lineTo(x + width / 2 - 6, y + 5)
        this.#stroke(ctx, 'rgba(182, 180, 192, 0.43)', 2.6)
    }

    #bypassUnion(ctx: DrawingContext, x: number, reversed = false): void {
        ctx.save()
        ctx.translate(x, 731)
        if (reversed) ctx.scale(-1, 1)

        // The shallow sleeve steps down to the small bypass tube.
        this.#box(
            ctx,
            -24,
            -14,
            22,
            28,
            3,
            this.#vertical(ctx, -14, 14, [
                [0, '#57555c'],
                [0.22, '#6a696f'],
                [0.36, '#5a595f'],
                [1, '#3e3d42'],
            ]),
            3
        )

        ctx.beginPath()
        ctx.moveTo(-6, -23)
        ctx.lineTo(5, -23)
        ctx.quadraticCurveTo(10, -23, 10, -18)
        ctx.lineTo(10, 18)
        ctx.quadraticCurveTo(10, 24, 5, 24)
        ctx.lineTo(-6, 24)
        ctx.quadraticCurveTo(-10, 24, -10, 19)
        ctx.lineTo(-10, -18)
        ctx.quadraticCurveTo(-10, -23, -6, -23)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, -23, 24, [
                [0, '#727177'],
                [0.3, '#87868b'],
                [0.38, '#929197'],
                [0.57, '#5b5a61'],
                [0.68, '#45444a'],
                [0.79, '#4a494f'],
                [1, '#38373d'],
            ]),
            EDGE,
            3.2
        )

        ctx.beginPath()
        ctx.moveTo(-8, -8)
        ctx.lineTo(8, -8)
        ctx.moveTo(-8, 9)
        ctx.lineTo(8, 9)
        this.#stroke(ctx, '#242329', 2.1)
        ctx.beginPath()
        ctx.moveTo(-7, -6.6)
        ctx.lineTo(7, -6.6)
        this.#stroke(ctx, 'rgba(214, 212, 216, 0.45)', 1)
        ctx.restore()
    }

    #drawAuxiliaryValves(ctx: DrawingContext): void {
        this.#pipe(ctx, 1549, 731, 131, 35, 7)
        this.#bypassUnion(ctx, 1553)
        this.#bypassUnion(ctx, 1677, true)
        this.#column(ctx, 1615, 691, 52, 65, [5, 5, 16, 16])
        this.#column(ctx, 1615, 632, 39, 48, 6)
        this.#pipe(ctx, 1575, 693, 81, 25, 5)
        this.#pipe(ctx, 1595, 759, 40, 19, 9)

        this.#column(ctx, 1747, 570, 21, 124, 3)
        this.#column(ctx, 1747, 595, 38, 62, 5)
        this.#knob(ctx, 1747, 560, 55, 23)
        this.#coupling(ctx, 1747, 674, 40, 20)
        this.#pipe(ctx, 1764, 625, 40, 26, 5)
        this.#box(
            ctx,
            1795,
            594,
            24,
            63,
            8,
            this.#horizontal(ctx, 1795, 1819, FLANGE_STEEL),
            3.2
        )
        for (let y = 603; y < 653; y += 7) this.#pipe(ctx, 1797, y, 18, 3, 1)
    }

    #drawRightEndValve(ctx: DrawingContext): void {
        const lever = new Path2D()
        lever.moveTo(2430, 805)
        lever.lineTo(2430, 848)
        lever.quadraticCurveTo(2430, 870, 2449, 870)
        lever.lineTo(2507, 870)
        ctx.save()
        ctx.lineCap = 'round'
        this.#bentTube(ctx, lever, 13)
        ctx.restore()

        this.#column(ctx, 2507, 812, 47, 68, 8)
        this.#column(ctx, 2507, 932, 31, 70, 6)
        this.#pipe(ctx, 2508, 914, 105, 48, 7)
        ctx.beginPath()
        ctx.moveTo(2576, 884)
        ctx.lineTo(2584, 884)
        ctx.bezierCurveTo(2598, 889, 2598, 940, 2584, 946)
        ctx.lineTo(2576, 946)
        ctx.bezierCurveTo(2588, 935, 2588, 895, 2576, 884)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 884, 946, FLANGE_STEEL), EDGE, 3)

        ctx.beginPath()
        ctx.moveTo(2423, 876)
        ctx.lineTo(2486, 876)
        ctx.lineTo(2486, 867)
        ctx.lineTo(2528, 867)
        ctx.quadraticCurveTo(2524, 877, 2524, 892)
        ctx.lineTo(2524, 938)
        ctx.quadraticCurveTo(2517, 938, 2511, 947)
        ctx.quadraticCurveTo(2501, 962, 2487, 962)
        ctx.lineTo(2423, 962)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 876, 962, [
                [0, '#444349'],
                [0.17, '#626168'],
                [0.31, '#98979d'],
                [0.41, '#828187'],
                [0.55, '#56555b'],
                [0.77, '#37363b'],
                [1, '#45444a'],
            ]),
            EDGE,
            3.5
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 2513, 885, 36, 29, 'rgba(33, 32, 37, 0.45)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(2486, 873)
        ctx.bezierCurveTo(2486, 892, 2484, 893, 2495, 899)
        ctx.quadraticCurveTo(2507, 906, 2510, 915)
        this.#stroke(
            ctx,
            this.#vertical(ctx, 873, 916, [
                [0, '#24232a'],
                [0.26, '#25242a'],
                [0.84, '#302e34'],
                [1, 'transparent'],
            ]),
            2.3
        )

        // The large pipe-end reducer overlaps the side of the valve casting.
        ctx.beginPath()
        ctx.moveTo(2377, 877)
        ctx.lineTo(2430, 877)
        ctx.bezierCurveTo(2453, 877, 2452, 976, 2432, 976)
        ctx.lineTo(2377, 976)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 877, 976, PIPE_STEEL), EDGE, 3.7)

        const stemFinish = this.#horizontal(ctx, 2475, 2539, [
            [0, '#414047'],
            [0.27, '#66656c'],
            [0.48, '#909097'],
            [0.74, '#4b4a51'],
            [1, '#424148'],
        ])
        this.#box(ctx, 2475, 852, 64, 21, 5, stemFinish, 3.4)
        this.#box(ctx, 2485, 982, 45, 21, 4, stemFinish, 3.3)
        this.#box(ctx, 2490, 1002, 35, 10, 2, stemFinish, 2.8)
        ctx.beginPath()
        ctx.moveTo(2493, 984)
        ctx.lineTo(2493, 1000)
        ctx.moveTo(2518, 984)
        ctx.lineTo(2518, 1000)
        this.#stroke(ctx, '#28272d', 2.1)

        ctx.beginPath()
        ctx.moveTo(2463, 805)
        ctx.lineTo(2466, 703)
        ctx.quadraticCurveTo(2466, 692, 2478, 692)
        ctx.quadraticCurveTo(2508, 689, 2539, 692)
        ctx.quadraticCurveTo(2549, 693, 2549, 701)
        ctx.lineTo(2553, 805)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 2463, 2553, [
                [0, '#343339'],
                [0.22, '#515057'],
                [0.51, '#838289'],
                [0.67, '#5b5a61'],
                [1, '#3c3b42'],
            ]),
            EDGE,
            3.5
        )
        for (const [x, light] of [
            [2475, '#69686e'],
            [2511, '#b5b4b8'],
            [2543, '#5e5d63'],
        ] as const) {
            this.#polygon(
                ctx,
                [
                    [x - 2, 702],
                    [x + 2, 702],
                    [x + 5, 732],
                    [x - 4, 732],
                ],
                light,
                2.5
            )
        }
        this.#box(
            ctx,
            2453,
            802,
            110,
            21,
            3,
            this.#horizontal(ctx, 2453, 2563, [
                [0, '#414047'],
                [0.52, '#929198'],
                [1, '#48474e'],
            ]),
            3.3
        )
        ctx.beginPath()
        ctx.moveTo(2456, 811)
        ctx.quadraticCurveTo(2506, 816, 2560, 810)
        this.#stroke(ctx, '#29282e', 2.4)
    }

    #foot(ctx: DrawingContext): void {
        this.#polygon(
            ctx,
            [
                [435, 1286],
                [639, 1286],
                [594, 1327],
                [404, 1327],
                [404, 1308],
            ],
            this.#vertical(ctx, 1286, 1327, [
                [0, '#393a45'],
                [0.52, '#3e3f48'],
                [1, '#2c2d36'],
            ])
        )
        this.#polygon(
            ctx,
            [
                [590, 1149],
                [613, 1149],
                [609, 1289],
                [592, 1308],
                [567, 1308],
            ],
            this.#horizontal(ctx, 568, 613, [
                [0, '#22222a'],
                [0.55, '#454650'],
                [1, '#272831'],
            ])
        )
        this.#oval(ctx, 511, 1293, 15, 5.8, '#2a2a33', 3)
    }

    #drawAssembly(ctx: DrawingContext): void {
        this.#drawFrame(ctx)
        const bypass = new Path2D()
        bypass.moveTo(1386, 853)
        bypass.lineTo(1386, 771)
        bypass.quadraticCurveTo(1386, 732, 1427, 732)
        bypass.lineTo(2248, 732)
        bypass.quadraticCurveTo(2290, 732, 2290, 770)
        bypass.lineTo(2290, 1019)
        bypass.quadraticCurveTo(2290, 1058, 2331, 1058)
        bypass.lineTo(2469, 1058)
        bypass.quadraticCurveTo(2508, 1058, 2508, 1020)
        bypass.lineTo(2508, 974)
        bypass.moveTo(1714, 732)
        bypass.quadraticCurveTo(1747, 733, 1747, 710)
        bypass.lineTo(1747, 678)
        this.#bentTube(ctx, bypass, 20)

        this.#drawMainPipe(ctx)
        const upper = new Path2D()
        upper.moveTo(354, 835)
        upper.lineTo(354, 571)
        upper.quadraticCurveTo(354, 486, 441, 486)
        upper.lineTo(1362, 486)
        ctx.save()
        ctx.beginPath()
        ctx.rect(300, 440, 1110, 265)
        ctx.clip()
        ctx.lineCap = 'round'
        this.#bentTube(ctx, upper, 62)
        ctx.restore()
        this.#drawUprightJoint(ctx)
        const drop = new Path2D()
        drop.moveTo(1590, 483)
        drop.lineTo(1837, 483)
        drop.quadraticCurveTo(1888, 483, 1888, 534)
        drop.lineTo(1888, 839)
        this.#bentTube(ctx, drop, 26)
        this.#drawUpperOutletElbow(ctx)
        this.#coupling(ctx, 657, 484, 24, 88)
        this.#column(ctx, 1386, 817, 40, 44, 11)
        this.#drawDropCollar(ctx)

        this.#drawUpperValves(ctx)
        this.#pipe(ctx, 1654, 484, 103, 41, 9)
        this.#gauge(ctx, 1705, 319, 158)
        this.#gauge(ctx, 2199, 680, 182)
        this.#drawAuxiliaryValves(ctx)
        this.#drawRightEndValve(ctx)

        const drain = new Path2D()
        drain.moveTo(1463, 926)
        drain.lineTo(1742, 926)
        drain.quadraticCurveTo(1779, 926, 1779, 963)
        drain.lineTo(1779, 1057)
        drain.quadraticCurveTo(1779, 1081, 1805, 1081)
        this.#bentTube(ctx, drain, 28)
        this.#pipe(ctx, 1471, 926, 124, 42, 6)
        this.#box(
            ctx,
            1472,
            903,
            14,
            46,
            4,
            this.#vertical(ctx, 903, 949, PIPE_STEEL),
            3
        )
        this.#pipe(ctx, 1568, 925, 165, 45, 7)
        this.#drainUnion(ctx)

        ctx.beginPath()
        ctx.moveTo(1653, 875)
        ctx.lineTo(1680, 875)
        ctx.quadraticCurveTo(1689, 875, 1691, 894)
        ctx.bezierCurveTo(1696, 916, 1694, 953, 1689, 971)
        ctx.quadraticCurveTo(1688, 977, 1682, 977)
        ctx.lineTo(1652, 977)
        ctx.quadraticCurveTo(1645, 977, 1644, 970)
        ctx.bezierCurveTo(1652, 946, 1653, 905, 1646, 887)
        ctx.quadraticCurveTo(1647, 876, 1653, 875)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 875, 977, [
                [0, '#414047'],
                [0.21, '#76757c'],
                [0.37, '#949399'],
                [0.61, '#5c5b62'],
                [0.84, '#444349'],
                [1, '#46454b'],
            ]),
            EDGE,
            3.8
        )

        this.#box(
            ctx,
            1708,
            903,
            25,
            46,
            5,
            this.#vertical(ctx, 903, 949, PIPE_STEEL),
            3.1
        )
        this.#box(
            ctx,
            1694,
            896,
            27,
            58,
            4,
            this.#vertical(ctx, 896, 954, FLANGE_STEEL),
            3.2
        )
        ctx.beginPath()
        ctx.moveTo(1696, 908)
        ctx.lineTo(1719, 908)
        ctx.moveTo(1696, 939)
        ctx.lineTo(1719, 939)
        this.#stroke(ctx, '#27262c', 2.3)

        ctx.beginPath()
        ctx.moveTo(1443, 902)
        ctx.lineTo(1443, 895)
        ctx.quadraticCurveTo(1443, 881, 1457, 881)
        ctx.lineTo(1466, 881)
        ctx.quadraticCurveTo(1476, 881, 1476, 895)
        ctx.lineTo(1476, 951)
        ctx.quadraticCurveTo(1476, 969, 1467, 970)
        ctx.lineTo(1458, 970)
        ctx.quadraticCurveTo(1448, 970, 1443, 951)
        ctx.bezierCurveTo(1419, 958, 1406, 945, 1406, 927)
        ctx.bezierCurveTo(1406, 910, 1420, 897, 1443, 902)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1406, 1476, [
                [0, '#47464d'],
                [0.31, '#85848a'],
                [0.61, '#5d5c63'],
                [0.79, '#727177'],
                [1, '#444349'],
            ]),
            EDGE,
            3.7
        )
        this.#oval(
            ctx,
            1431,
            926,
            22,
            23,
            this.#vertical(ctx, 903, 949, [
                [0, '#66656b'],
                [0.39, '#77767c'],
                [1, '#424148'],
            ]),
            2.3
        )
        this.#oval(ctx, 1432, 926, 8, 9, '#59585f', 3)
        ctx.beginPath()
        ctx.moveTo(1435, 920)
        ctx.lineTo(1430, 931)
        this.#stroke(ctx, '#1d1d25', 2.7)

        ctx.beginPath()
        ctx.moveTo(1792, 1027)
        ctx.lineTo(1805, 1027)
        ctx.quadraticCurveTo(1810, 1027, 1810, 1036)
        ctx.lineTo(1820, 1036)
        ctx.quadraticCurveTo(1825, 1036, 1825, 1043)
        ctx.lineTo(1825, 1095)
        ctx.lineTo(1801, 1095)
        ctx.quadraticCurveTo(1792, 1095, 1792, 1088)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1792, 1825, [
                [0, '#333238'],
                [0.18, '#48474d'],
                [1, '#424147'],
            ]),
            EDGE,
            3.4
        )
        ctx.beginPath()
        ctx.moveTo(1795, 1041)
        ctx.lineTo(1823, 1041)
        this.#stroke(ctx, 'rgba(174, 172, 181, 0.42)', 1.4)
    }
}

export interface PilotGasTrainBlock extends OwnOptionAccessors<
    PilotGasTrainBlockOptions,
    PipeJoinOptions
> {}
