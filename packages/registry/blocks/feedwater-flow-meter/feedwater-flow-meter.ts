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
    type PipeSide,
} from '../utilities/PipeEndpoints'
import {
    drawBeveledPipeFlange,
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

const PORT_SIDES = ['left', 'right'] as const

export interface FeedwaterFlowMeterBlockOptions extends PipeJoinOptions {
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring connections to the meter. */
    endpointId?: string
}

const DESIGN_LEFT = 304
const DESIGN_TOP = 182
const DESIGN_WIDTH = 2144
const DESIGN_HEIGHT = 1219
const DEFAULT_WIDTH = 290
const PIPE_CENTER_X = 1376
const LEFT_FLANGE_X = 329.5
const PORT_Y = 1034
const CENTER_X = 1382
const CENTER_Y = 503
const EDGE = '#18171e'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

const PIPE_LIGHTING = { start: [0, 828], end: [0, 1240] } as const
const PIPE_STEEL: GradientStop[] = [
    [0, '#45434a'],
    [0.14, '#3c3b42'],
    [0.16, '#57565d'],
    [0.26, '#79777f'],
    [0.3, '#6c6a73'],
    [0.33, '#5a5861'],
    [0.69, '#323139'],
    [0.7, '#232229'],
    [0.91, '#202027'],
    [0.94, '#2d2c34'],
    [1, '#33323b'],
]

// The seven-segment display is built from the same beveled bars for each digit.
const SEGMENTS = {
    a: [
        [6, 0],
        [38, 0],
        [43, 4],
        [35, 10],
        [11, 10],
        [3, 4],
    ],
    b: [
        [43, 4],
        [46, 8],
        [46, 33],
        [41, 38],
        [36, 33],
        [36, 12],
    ],
    c: [
        [41, 40],
        [46, 45],
        [46, 71],
        [43, 75],
        [36, 67],
        [36, 45],
    ],
    d: [
        [11, 68],
        [35, 68],
        [43, 75],
        [38, 78],
        [7, 78],
        [3, 75],
    ],
    e: [
        [5, 40],
        [10, 45],
        [10, 68],
        [3, 75],
        [0, 70],
        [0, 45],
    ],
    f: [
        [3, 4],
        [10, 12],
        [10, 33],
        [5, 38],
        [0, 33],
        [0, 8],
    ],
    g: [
        [5, 39],
        [11, 34],
        [35, 34],
        [41, 39],
        [35, 44],
        [11, 44],
    ],
} as const

/** Draws a flanged feedwater flow meter with a cyan segmented display. */
export class FeedwaterFlowMeterBlock extends PipeJoinBlock<FeedwaterFlowMeterBlockOptions> {
    constructor(options: FeedwaterFlowMeterBlockOptions) {
        super(options)

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
    }

    /** Returns the left and right sides of the meter. */
    pipeSides(): typeof PORT_SIDES {
        return PORT_SIDES
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(side: PipeSide): PipePoint {
        const flangeX =
            side === 'left' ? LEFT_FLANGE_X : 2 * PIPE_CENTER_X - LEFT_FLANGE_X
        const x =
            this.x() + ((flangeX - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
        const y =
            this.y() + ((PORT_Y - DESIGN_TOP) / DESIGN_HEIGHT) * this.height()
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
        this.#drawPipe(context)
        this.#drawMount(context)
        this.#drawConnections(context)
        this.#drawHead(context)
        this.#drawDisplay(context)
        context.restore()
    }

    #flangeIntensity(side: PipeSide): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #stroke(ctx: DrawingContext, color: Fill = EDGE, width = 3.6): void {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke()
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
        radius: number,
        fill: Fill,
        line: number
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
        ctx.translate(centerX * 2, 0)
        ctx.scale(-1, 1)
        draw()
        ctx.restore()
    }

    #drawDigit(
        ctx: DrawingContext,
        segments: readonly (keyof typeof SEGMENTS)[]
    ): void {
        for (const segment of segments) {
            const [[firstX, firstY], ...points] = SEGMENTS[segment]
            ctx.beginPath()
            ctx.moveTo(firstX, firstY)
            for (const [x, y] of points) ctx.lineTo(x, y)
            ctx.closePath()
            ctx.fill()
        }
    }

    #drawFlange(ctx: DrawingContext, side: PipeSide): void {
        const left = side === 'left'
        drawBeveledPipeFlange(
            ctx,
            {
                x: left ? LEFT_FLANGE_X : 2 * PIPE_CENTER_X - LEFT_FLANGE_X,
                y: PORT_Y,
                angle: left ? Math.PI : 0,
                half: 284,
                depth: 157,
                neckHalf: 206,
                collarHalf: 222,
            },
            PIPE_STEEL,
            left ? -1 : 1,
            this.#flangeIntensity(side),
            PIPE_STEEL,
            PIPE_LIGHTING
        )
    }

    #drawPipe(ctx: DrawingContext): void {
        for (const side of PORT_SIDES) this.#drawFlange(ctx, side)

        const left = 447
        const right = 2 * PIPE_CENTER_X - left
        ctx.beginPath()
        ctx.rect(left, 828, right - left, 412)
        this.#paint(
            ctx,
            pipeGradient(
                ctx,
                ...PIPE_LIGHTING.start,
                ...PIPE_LIGHTING.end,
                PIPE_STEEL
            ),
            EDGE,
            4.3
        )
    }

    #drawMount(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1108, 815)
        ctx.lineTo(1647, 815)
        ctx.bezierCurveTo(1695, 815, 1693, 1263, 1654, 1264)
        ctx.lineTo(1103, 1264)
        ctx.bezierCurveTo(1064, 1264, 1054, 852, 1108, 815)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 815, 1264, PIPE_STEEL), EDGE, 4.4)

        ctx.beginPath()
        ctx.moveTo(1196, 788)
        ctx.lineTo(1566, 788)
        ctx.quadraticCurveTo(1574, 789, 1576, 830)
        ctx.bezierCurveTo(1584, 914, 1586, 1142, 1572, 1288)
        ctx.quadraticCurveTo(1572, 1299, 1563, 1299)
        ctx.lineTo(1194, 1299)
        ctx.quadraticCurveTo(1185, 1299, 1184, 1288)
        ctx.bezierCurveTo(1173, 1209, 1167, 940, 1186, 825)
        ctx.quadraticCurveTo(1189, 789, 1196, 788)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 788, 1300, [
                [0, '#46454d'],
                [0.38, '#3d3c44'],
                [0.52, '#43424a'],
                [0.61, '#33323b'],
                [0.82, '#282730'],
                [1, '#232229'],
            ]),
            EDGE,
            4.2
        )

        ctx.beginPath()
        ctx.moveTo(1192, 813)
        ctx.lineTo(1566, 813)
        ctx.lineTo(1566, 985)
        ctx.lineTo(1200, 983)
        ctx.quadraticCurveTo(1192, 983, 1192, 974)
        ctx.closePath()
        ctx.fillStyle = '#323139'
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(1200, 723)
        ctx.lineTo(1562, 723)
        ctx.lineTo(1562, 797)
        ctx.bezierCurveTo(1501, 974, 1280, 970, 1201, 800)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1200, 1562, [
                [0, '#34333d'],
                [0.07, '#2d2c35'],
                [0.16, '#414049'],
                [0.21, '#2c2b34'],
                [0.51, '#282730'],
                [0.88, '#282730'],
                [1, '#3b3a43'],
            ]),
            EDGE,
            3.8
        )

        this.#box(
            ctx,
            1174,
            1041,
            408,
            52,
            5,
            this.#vertical(ctx, 1041, 1093, [
                [0, '#5e5c67'],
                [0.29, '#6a6873'],
                [0.36, '#50505a'],
                [0.76, '#393843'],
                [1, '#32313a'],
            ]),
            3.7
        )
        ctx.beginPath()
        ctx.moveTo(1185, 1087)
        ctx.lineTo(1185, 1055)
        ctx.lineTo(1573, 1055)
        ctx.lineTo(1573, 1087)
        this.#stroke(ctx, '#777580', 2.5)
        for (const x of [1228, 1529]) {
            this.#oval(ctx, x, 1042, 17, 8.5, '#62616a', 3)
            this.#oval(ctx, x, 1037, 15, 4.4, '#9e9ca6', 2.1)
        }
    }

    #drawConnections(ctx: DrawingContext): void {
        // The smaller cable runs into a gland on the feedwater pipe.
        ctx.beginPath()
        ctx.moveTo(1062, 648)
        ctx.bezierCurveTo(1005, 645, 979, 677, 978, 728)
        ctx.lineTo(978, 778)
        ctx.lineCap = 'round'
        this.#stroke(ctx, '#14141b', 43)
        this.#stroke(ctx, '#45444c', 34)
        ctx.beginPath()
        ctx.moveTo(1011, 648)
        ctx.quadraticCurveTo(991, 655, 980, 684)
        this.#stroke(ctx, 'rgba(169, 164, 177, 0.49)', 6)
        ctx.lineCap = 'butt'

        ctx.beginPath()
        ctx.moveTo(945, 758)
        ctx.quadraticCurveTo(978, 744, 1012, 758)
        ctx.lineTo(1015, 845)
        ctx.quadraticCurveTo(978, 869, 940, 847)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 940, 1015, [
                [0, '#3e3d46'],
                [0.26, '#5e5d66'],
                [0.59, '#4a4953'],
                [1, '#3a3943'],
            ]),
            EDGE,
            3.7
        )
        this.#box(
            ctx,
            938,
            767,
            80,
            49,
            9,
            this.#horizontal(ctx, 938, 1018, [
                [0, '#41404a'],
                [0.24, '#74727d'],
                [0.62, '#55545e'],
                [1, '#33323b'],
            ]),
            3.5
        )
        ctx.beginPath()
        ctx.moveTo(958, 772)
        ctx.lineTo(958, 814)
        ctx.moveTo(998, 770)
        ctx.lineTo(998, 815)
        this.#stroke(ctx, EDGE, 2.7)

        ctx.beginPath()
        ctx.moveTo(1780, 310)
        ctx.bezierCurveTo(1883, 299, 1882, 439, 1706, 437)
        ctx.lineCap = 'round'
        this.#stroke(ctx, '#14141b', 42)
        this.#stroke(ctx, '#45444d', 34)
        ctx.beginPath()
        ctx.moveTo(1789, 299)
        ctx.quadraticCurveTo(1832, 301, 1850, 334)
        this.#stroke(ctx, 'rgba(165, 162, 176, 0.43)', 6)
        ctx.lineCap = 'butt'

        this.#box(
            ctx,
            1666,
            413,
            45,
            54,
            5,
            this.#vertical(ctx, 413, 467, PIPE_STEEL),
            4
        )
        this.#box(
            ctx,
            1668,
            470,
            82,
            24,
            3,
            this.#vertical(ctx, 470, 494, [
                [0, '#95939d'],
                [0.31, '#77767e'],
                [0.52, '#5b5a62'],
                [1, '#4b4a53'],
            ]),
            3.3
        )

        ctx.beginPath()
        ctx.moveTo(1746, 464)
        ctx.lineTo(1805, 464)
        ctx.quadraticCurveTo(1814, 480, 1805, 499)
        ctx.lineTo(1745, 499)
        ctx.quadraticCurveTo(1738, 498, 1738, 492)
        ctx.lineTo(1738, 472)
        ctx.quadraticCurveTo(1738, 465, 1746, 464)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 464, 499, [
                [0, '#77757d'],
                [0.14, '#939198'],
                [0.29, '#7d7b83'],
                [0.47, '#65646b'],
                [0.75, '#59585f'],
                [1, '#504f56'],
            ]),
            EDGE,
            3.3
        )
        ctx.beginPath()
        ctx.moveTo(1776, 465)
        ctx.bezierCurveTo(1781, 473, 1781, 490, 1776, 498)
        this.#stroke(ctx, '#2d2c33', 2.8)

        ctx.beginPath()
        ctx.moveTo(1809, 460)
        ctx.lineTo(1841, 460)
        ctx.quadraticCurveTo(1845, 460, 1847, 468)
        ctx.bezierCurveTo(1852, 478, 1850, 493, 1845, 501)
        ctx.lineTo(1809, 501)
        ctx.quadraticCurveTo(1804, 500, 1802, 495)
        ctx.bezierCurveTo(1806, 487, 1806, 473, 1802, 467)
        ctx.quadraticCurveTo(1804, 462, 1809, 460)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 460, 501, [
                [0, '#77757d'],
                [0.16, '#a19fa7'],
                [0.36, '#94929a'],
                [0.42, '#727078'],
                [0.65, '#626168'],
                [1, '#58575e'],
            ]),
            EDGE,
            3.4
        )
        ctx.beginPath()
        ctx.moveTo(1810, 461)
        ctx.bezierCurveTo(1815, 471, 1815, 489, 1810, 500)
        this.#stroke(ctx, '#25242b', 2.8)

        this.#box(
            ctx,
            1047,
            253,
            43,
            121,
            9,
            this.#vertical(ctx, 253, 374, PIPE_STEEL),
            3.6
        )
        this.#box(
            ctx,
            1733,
            269,
            77,
            86,
            19,
            this.#vertical(ctx, 269, 355, PIPE_STEEL),
            3.6
        )
        this.#box(ctx, 1721, 268, 22, 91, 7, '#2a2932', 3.3)
        this.#box(
            ctx,
            1732,
            259,
            59,
            106,
            9,
            this.#vertical(ctx, 259, 365, [
                [0, '#585760'],
                [0.18, '#3e3d46'],
                [0.35, '#4b4a55'],
                [0.68, '#4e4c56'],
                [1, '#323139'],
            ]),
            4
        )
        ctx.beginPath()
        ctx.moveTo(1735, 282)
        ctx.lineTo(1786, 282)
        ctx.moveTo(1734, 331)
        ctx.lineTo(1787, 331)
        this.#stroke(ctx)
        this.#box(
            ctx,
            1672,
            252,
            47,
            122,
            9,
            this.#vertical(ctx, 252, 374, PIPE_STEEL),
            3.8
        )
        ctx.beginPath()
        ctx.moveTo(1078, 233)
        ctx.lineTo(1683, 233)
        ctx.lineTo(1696, 251)
        ctx.lineTo(1696, 372)
        ctx.lineTo(1684, 392)
        ctx.lineTo(1079, 392)
        ctx.lineTo(1067, 372)
        ctx.lineTo(1067, 253)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 233, 392, PIPE_STEEL), EDGE, 4)

        const gland = this.#vertical(ctx, 595, 705, [
            [0, '#c8c0b7'],
            [0.29, '#b9b1a6'],
            [0.53, '#918981'],
            [1, '#68615e'],
        ])
        this.#box(ctx, 1714, 626, 76, 48, 22, gland, 4)
        this.#oval(ctx, 1770, 650, 8.5, 8.5, '#d4cdc5', 3.2)
        for (const x of [1042, 1698]) {
            this.#box(ctx, x, 595, 38, 111, 10, gland, 3.6)
            ctx.beginPath()
            ctx.moveTo(x + 3, 623)
            ctx.lineTo(x + 36, 623)
            ctx.moveTo(x + 3, 678)
            ctx.lineTo(x + 36, 678)
            this.#stroke(ctx, EDGE, 3)
        }
        this.#box(ctx, 1067, 587, 39, 129, 10, '#303039', 3.9)
        this.#box(ctx, 1657, 588, 42, 129, 11, '#34343e', 3.9)
    }

    #drawHead(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1188, 186)
        ctx.lineTo(1578, 186)
        ctx.lineTo(1601, 211)
        ctx.lineTo(1617, 405)
        ctx.lineTo(1686, 429)
        ctx.lineTo(1685, 724)
        ctx.lineTo(1080, 724)
        ctx.lineTo(1077, 435)
        ctx.lineTo(1147, 407)
        ctx.lineTo(1164, 212)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 186, 724, [
                [0, '#696872'],
                [0.052, '#484751'],
                [0.27, '#44434c'],
                [0.55, '#34333c'],
                [0.89, '#3a3944'],
                [1, '#292830'],
            ]),
            EDGE,
            4.4
        )
        ctx.beginPath()
        ctx.moveTo(1181, 196)
        ctx.lineTo(1585, 196)
        ctx.moveTo(1181, 199)
        ctx.lineTo(1170, 217)
        ctx.lineTo(1160, 299)
        ctx.moveTo(1585, 199)
        ctx.lineTo(1595, 215)
        ctx.lineTo(1605, 299)
        this.#stroke(ctx, '#2d2c36', 3.4)

        this.#oval(
            ctx,
            CENTER_X,
            CENTER_Y,
            306,
            306,
            this.#vertical(ctx, 197, 809, [
                [0, '#45454f'],
                [0.33, '#3e3d46'],
                [0.69, '#323139'],
                [1, '#2a2932'],
            ]),
            4.8
        )
        this.#oval(
            ctx,
            CENTER_X,
            CENTER_Y,
            294,
            295,
            this.#vertical(ctx, 208, 798, [
                [0, '#6a6973'],
                [0.16, '#50505a'],
                [0.59, '#42434c'],
                [1, '#42424b'],
            ]),
            3.9
        )
        this.#oval(
            ctx,
            CENTER_X,
            CENTER_Y,
            279,
            279,
            this.#vertical(ctx, 224, 782, [
                [0, '#565660'],
                [0.33, '#3b3e49'],
                [0.71, '#30323c'],
                [1, '#45444e'],
            ]),
            3.2
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1377, 457, 260, 233, 'rgba(24, 217, 230, 0.28)')
        this.#radial(ctx, 1395, 707, 201, 58, 'rgba(47, 221, 246, 0.34)')
        this.#radial(ctx, 1515, 713, 91, 58, 'rgba(163, 151, 171, 0.22)')
        ctx.restore()

        this.#topGrip(ctx)
        ctx.save()
        ctx.translate(0, CENTER_Y * 2 + 2)
        ctx.scale(1, -1)
        this.#topGrip(ctx)
        ctx.restore()

        this.#sideGrip(ctx)
        this.#mirror(ctx, CENTER_X, () => this.#sideGrip(ctx))
    }

    #drawDisplay(ctx: DrawingContext): void {
        this.#oval(
            ctx,
            CENTER_X,
            CENTER_Y - 7,
            231,
            237,
            this.#vertical(ctx, 258, 734, [
                [0, '#25414d'],
                [0.21, '#26586a'],
                [0.61, '#2f697b'],
                [1, '#428c9e'],
            ]),
            4
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1377, 334, 212, 117, 'rgba(41, 162, 192, 0.36)')
        this.#radial(ctx, 1390, 722, 208, 48, 'rgba(97, 234, 246, 0.64)')
        ctx.restore()
        this.#oval(
            ctx,
            CENTER_X,
            CENTER_Y,
            213,
            214,
            this.#vertical(ctx, 289, 717, [
                [0, '#123153'],
                [0.2, '#1d3e64'],
                [0.54, '#1b2a5c'],
                [1, '#1c3868'],
            ]),
            3.8
        )
        this.#oval(
            ctx,
            CENTER_X,
            CENTER_Y + 1,
            199,
            202,
            this.#vertical(ctx, 300, 707, [
                [0, '#204656'],
                [0.21, '#233b50'],
                [0.48, '#192c49'],
                [0.77, '#1c3d50'],
                [1, '#213254'],
            ]),
            2.1
        )

        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1313, 398, 135, 103, 'rgba(45, 210, 212, 0.23)')
        this.#radial(ctx, 1391, 505, 156, 57, 'rgba(38, 207, 232, 0.22)')
        this.#radial(ctx, 1371, 591, 171, 76, 'rgba(32, 189, 207, 0.18)')
        this.#radial(ctx, 1531, 541, 89, 145, 'rgba(43, 108, 224, 0.23)')
        ctx.restore()

        ctx.beginPath()
        ctx.ellipse(CENTER_X, CENTER_Y + 1, 202, 202, 0, 0, Math.PI * 2)
        this.#stroke(ctx, '#326c9c', 6.3)
        ctx.beginPath()
        for (const [start, end] of [
            [134, 269],
            [270, 316],
            [318, 46 + 360],
            [52, 126],
        ]) {
            const a = (start * Math.PI) / 180
            ctx.moveTo(
                CENTER_X + 202 * Math.cos(a),
                CENTER_Y + 1 + 202 * Math.sin(a)
            )
            ctx.arc(CENTER_X, CENTER_Y + 1, 202, a, (end * Math.PI) / 180)
        }
        this.#stroke(ctx, '#68c9ff', 3.9)

        const gaugeStart = 164
        const gaugeSpan = 162
        const count = 33
        for (let index = 0; index < count; index++) {
            const a =
                ((gaugeStart + (index * gaugeSpan) / count) * Math.PI) / 180
            const b = a + ((gaugeSpan / count - 1.05) * Math.PI) / 180
            ctx.beginPath()
            ctx.arc(CENTER_X, CENTER_Y, 188, a, b)
            ctx.arc(CENTER_X, CENTER_Y, 159, b, a, true)
            ctx.closePath()
            ctx.fillStyle = index < 23 ? '#6af6ff' : '#356779'
            ctx.fill()
        }
        ctx.beginPath()
        ctx.arc(CENTER_X, CENTER_Y, 151, Math.PI * 0.917, Math.PI * 1.812)
        this.#stroke(ctx, '#73f9ff', 4)
        ctx.beginPath()
        for (const theta of [166, 214, 326]) {
            const a = (theta * Math.PI) / 180
            ctx.moveTo(
                CENTER_X + 151 * Math.cos(a),
                CENTER_Y + 151 * Math.sin(a)
            )
            ctx.lineTo(
                CENTER_X + 139 * Math.cos(a),
                CENTER_Y + 139 * Math.sin(a)
            )
        }
        this.#stroke(ctx, '#73f9ff', 3.1)
        ctx.beginPath()
        ctx.moveTo(1382, 354)
        ctx.lineTo(1390, 367)
        ctx.lineTo(1374, 367)
        ctx.closePath()
        ctx.fillStyle = '#8ffbff'
        ctx.fill()

        for (const [index, x] of [1322, 1352, 1382, 1412, 1442].entries()) {
            const lit = index < 2
            if (lit)
                this.#radial(ctx, x, 413, 22, 21, 'rgba(44, 239, 137, 0.63)')
            ctx.beginPath()
            ctx.arc(x, 413, 9.8, 0, Math.PI * 2)
            ctx.fillStyle = lit
                ? index === 0
                    ? '#73ffac'
                    : '#53ffd0'
                : '#53728a'
            ctx.fill()
        }

        ctx.fillStyle = '#7bfcff'
        ctx.shadowColor = 'rgba(85, 237, 252, 0.64)'
        ctx.shadowBlur =
            8 * Math.hypot(ctx.getTransform().a, ctx.getTransform().b)
        const digits = [
            [1267, ['b', 'c']],
            [1319, ['a', 'b', 'd', 'e', 'g']],
            [1370, ['b', 'c', 'f', 'g']],
            [1435, ['a', 'c', 'd', 'f', 'g']],
        ] as const
        for (const [x, bars] of digits) {
            ctx.save()
            ctx.translate(x, 463)
            ctx.scale(0.94, 0.94)
            this.#drawDigit(ctx, bars)
            ctx.restore()
        }
        ctx.beginPath()
        ctx.roundRect(1420, 528, 9, 9, 1.7)
        ctx.fill()

        ctx.shadowBlur = 0
        ctx.font = '42px "Liberation Sans Narrow", sans-serif'
        ctx.textAlign = 'left'
        ctx.fillText('m³/h', 1487, 537, 77)
        ctx.font = '38px "Liberation Sans Narrow", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('FEEDWATER FLOW', 1387, 598, 278)

        ctx.beginPath()
        ctx.roundRect(1306, 632, 152, 23, 9)
        this.#stroke(ctx, '#83faff', 2.8)
        ctx.beginPath()
        ctx.roundRect(1310, 636, 77, 15, [6, 2, 2, 6])
        ctx.fillStyle = '#56fcff'
        ctx.fill()
    }

    #topGrip(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1353, 210)
        ctx.quadraticCurveTo(1382, 206, 1412, 210)
        ctx.lineTo(1409, 244)
        ctx.lineTo(1357, 244)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 207, 245, [
                [0, '#282931'],
                [1, '#41454d'],
            ]),
            EDGE,
            3.4
        )
    }

    #sideGrip(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1091, 478)
        ctx.lineTo(1124, 481)
        ctx.quadraticCurveTo(1121, 505, 1125, 530)
        ctx.lineTo(1091, 534)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 478, 534, [
                [0, '#292a31'],
                [0.3, '#43434c'],
                [1, '#373841'],
            ]),
            EDGE,
            3.2
        )
    }
}

export interface FeedwaterFlowMeterBlock extends OwnOptionAccessors<
    FeedwaterFlowMeterBlockOptions,
    PipeJoinOptions
> {}
