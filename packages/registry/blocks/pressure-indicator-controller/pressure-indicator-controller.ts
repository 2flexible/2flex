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

export interface PressureIndicatorControllerBlockOptions extends PipeJoinOptions {
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring connections to the controller. */
    endpointId?: string
}

const DESIGN_LEFT = 472
const DESIGN_TOP = 252
const OUTLET_EXTENSION = 38
const DESIGN_WIDTH = 1337 + OUTLET_EXTENSION
const DESIGN_HEIGHT = 1258
const DEFAULT_WIDTH = (235 * DESIGN_WIDTH) / 1337
const PORT_X: Record<PipeSide, number> = {
    left: 476,
    right: 1804 + OUTLET_EXTENSION,
}
const PORT_Y = 977
const CASE_CENTER_X = 1140
const CASE_WIDTH_SCALE = 0.86
const PORT_LIGHTING = { start: [0, 777], end: [0, 1177] } as const
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

const PORT_STEEL: GradientStop[] = [
    [0, '#36363c'],
    [0.15, '#47474e'],
    [0.23, '#77767f'],
    [0.36, '#55545c'],
    [0.63, '#3b3b43'],
    [0.81, '#29292f'],
    [1, '#393840'],
]

const SILVER: GradientStop[] = [
    [0, '#474751'],
    [0.16, '#70707a'],
    [0.36, '#b9b8bf'],
    [0.61, '#76767e'],
    [0.83, '#4c4c55'],
    [1, '#585861'],
]

/** Draws a pressure indicator controller with a trend display and two pipe ports. */
export class PressureIndicatorControllerBlock extends PipeJoinBlock<PressureIndicatorControllerBlockOptions> {
    constructor(options: PressureIndicatorControllerBlockOptions) {
        super(options)

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
    }

    /** Returns the left and right pipe ports. */
    pipeSides(): typeof PORT_SIDES {
        return PORT_SIDES
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(side: PipeSide): PipePoint {
        const x =
            this.x() +
            ((PORT_X[side] - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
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
        context.textAlign = 'left'
        context.textBaseline = 'alphabetic'
        this.#drawPort(context, 'left')
        context.save()
        // Inset the case to expose the pipe necks at the existing port faces.
        context.translate(CASE_CENTER_X, 0)
        context.scale(CASE_WIDTH_SCALE, 1)
        context.translate(-CASE_CENTER_X, 0)
        this.#drawMount(context)
        this.#drawCase(context)
        this.#label(context, 'PRESSURE INDICATOR', 646, 428, 50, 405)
        this.#label(context, 'CONTROLLER', 646, 475, 50, 246)
        this.#label(context, 'PIC', 1393, 490, 128, 161)
        this.#drawScreen(context)
        this.#drawLamp(context, 544, [
            '#6f303a',
            '#b91b2a',
            '#ff4653',
            'rgba(255, 31, 45, 0.31)',
        ])
        this.#drawLamp(context, 625, [
            '#295237',
            '#179832',
            '#68ff72',
            'rgba(47, 255, 68, 0.31)',
        ])
        this.#drawLamp(context, 706, ['#383b3d', '#253d25', '#568755'])
        this.#drawLamp(context, 787, [
            '#6d412e',
            '#d27a25',
            '#ffc16c',
            'rgba(255, 146, 44, 0.25)',
        ])
        this.#drawControls(context)
        this.#drawGauge(context)
        context.restore()

        this.#drawOutletPipe(context)
        this.#drawPort(context, 'right')
        this.#drawOutletCollar(context)
        context.restore()
    }

    #flangeIntensity(side: PipeSide): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #stroke(ctx: DrawingContext, color: Fill = EDGE, width = 4): void {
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

    #face(
        ctx: DrawingContext,
        points: readonly (readonly [number, number])[],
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

    #label(
        ctx: DrawingContext,
        text: string,
        x: number,
        y: number,
        size: number,
        maxWidth: number,
        color = '#bebdc0'
    ): void {
        ctx.font = `700 ${size}px Arial, sans-serif`
        ctx.fillStyle = color
        ctx.fillText(text, x, y, maxWidth)
    }

    #arc(
        ctx: DrawingContext,
        x: number,
        y: number,
        radius: number,
        start: number,
        end: number,
        color: string,
        width: number
    ): void {
        ctx.beginPath()
        ctx.arc(x, y, radius, start, end)
        this.#stroke(ctx, color, width)
    }

    #drawMount(ctx: DrawingContext): void {
        this.#face(
            ctx,
            [
                [524, 1484],
                [1616, 1484],
                [1704, 1400],
                [1704, 1428],
                [1616, 1506],
                [524, 1506],
            ],
            this.#vertical(ctx, 1399, 1506, [
                [0, '#36363d'],
                [0.67, '#3e3d44'],
                [0.82, '#2a2930'],
                [1, '#202026'],
            ])
        )
        this.#face(
            ctx,
            [
                [539, 1464],
                [665, 1387],
                [1690, 1387],
                [1704, 1400],
                [1609, 1481],
                [526, 1481],
            ],
            this.#vertical(ctx, 1387, 1481, [
                [0, '#24242a'],
                [0.67, '#1b1b21'],
                [1, '#303038'],
            ])
        )
        this.#face(
            ctx,
            [
                [1609, 1464],
                [1690, 1387],
                [1703, 1399],
                [1616, 1481],
                [1616, 1505],
            ],
            pipeGradient(ctx, 1590, 1463, 1705, 1407, [
                [0, '#24242b'],
                [0.5, '#34343c'],
                [1, '#28282f'],
            ]),
            3
        )
        for (const x of [664, 1424]) {
            this.#face(
                ctx,
                [
                    [x + 85, 1224],
                    [x + 196, 1287],
                    [x + 196, 1388],
                    [x + 85, 1461],
                ],
                this.#horizontal(ctx, x + 85, x + 196, [
                    [0, '#222229'],
                    [0.74, '#28282f'],
                    [1, '#36363d'],
                ])
            )
            this.#box(
                ctx,
                x,
                1229,
                86,
                232,
                3,
                pipeGradient(ctx, x, 1234, x + 75, 1461, [
                    [0, '#29292f'],
                    [0.34, '#303036'],
                    [0.81, '#4b4b54'],
                    [1, '#53525c'],
                ])
            )
        }
    }

    #drawPort(ctx: DrawingContext, side: PipeSide): void {
        const left = side === 'left'
        drawBeveledPipeFlange(
            ctx,
            {
                x: PORT_X[side],
                y: PORT_Y,
                angle: left ? Math.PI : 0,
                half: 265,
                depth: left ? 156 : 122,
                neckHalf: 200,
                collarHalf: 211,
            },
            PORT_STEEL,
            left ? -1 : 1,
            this.#flangeIntensity(side),
            PORT_STEEL,
            PORT_LIGHTING
        )
    }

    #drawOutletPipe(ctx: DrawingContext): void {
        const left = 1683
        const right = PORT_X.right - 112
        const top = PORT_LIGHTING.start[1]
        const bottom = PORT_LIGHTING.end[1]
        ctx.fillStyle = this.#vertical(ctx, top, bottom, PORT_STEEL)
        ctx.fillRect(left, top, right - left, bottom - top)

        ctx.beginPath()
        ctx.moveTo(left, top)
        ctx.lineTo(right, top)
        ctx.moveTo(left, bottom)
        ctx.lineTo(right, bottom)
        this.#stroke(ctx, EDGE, 4.2)
    }

    #drawOutletCollar(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1643, 752)
        ctx.lineTo(1693, 752)
        ctx.bezierCurveTo(1661, 752, 1661, 1202, 1693, 1202)
        ctx.lineTo(1643, 1202)
        ctx.bezierCurveTo(1587, 1202, 1587, 752, 1643, 752)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 752, 1202, [
                [0, '#3e3d45'],
                [0.15, '#55545c'],
                [0.26, '#6d6c75'],
                [0.46, '#55545c'],
                [0.7, '#37363e'],
                [1, '#393840'],
            ]),
            EDGE,
            4.2
        )

        ctx.beginPath()
        ctx.moveTo(1693, 752)
        ctx.bezierCurveTo(1702, 752, 1705, 766, 1708, 777)
        ctx.bezierCurveTo(1681, 782, 1681, 1172, 1708, 1177)
        ctx.bezierCurveTo(1705, 1190, 1702, 1202, 1693, 1202)
        ctx.bezierCurveTo(1661, 1202, 1661, 752, 1693, 752)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 752, 1202, PORT_STEEL), EDGE, 3.6)
    }

    #drawCase(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(556, 343)
        ctx.lineTo(745, 260)
        ctx.quadraticCurveTo(756, 255, 768, 255)
        ctx.lineTo(1714, 255)
        ctx.quadraticCurveTo(1748, 255, 1748, 290)
        ctx.lineTo(1748, 749)
        ctx.lineTo(1725, 1219)
        ctx.quadraticCurveTo(1726, 1231, 1718, 1238)
        ctx.lineTo(1650, 1294)
        ctx.quadraticCurveTo(1643, 1301, 1628, 1301)
        ctx.lineTo(1528, 1301)
        ctx.lineTo(1512, 1233)
        ctx.lineTo(1423, 1233)
        ctx.lineTo(1423, 1301)
        ctx.lineTo(775, 1301)
        ctx.lineTo(751, 1233)
        ctx.lineTo(664, 1233)
        ctx.lineTo(664, 1301)
        ctx.lineTo(582, 1301)
        ctx.quadraticCurveTo(570, 1301, 563, 1278)
        ctx.lineTo(542, 1188)
        ctx.lineTo(542, 372)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 255, 1301, [
                [0, '#414046'],
                [0.072, '#56555e'],
                [0.105, '#323239'],
                [0.5, '#414149'],
                [0.84, '#26262e'],
                [1, '#35353d'],
            ]),
            EDGE,
            4.5
        )

        ctx.save()
        ctx.clip()
        this.#face(
            ctx,
            [
                [1606, 350],
                [1747, 277],
                [1748, 1206],
                [1725, 1233],
                [1642, 1301],
                [1611, 1183],
            ],
            this.#horizontal(ctx, 1606, 1747, [
                [0, '#313139'],
                [0.35, '#3a3a42'],
                [0.76, '#303038'],
                [1, '#292930'],
            ]),
            2.5
        )
        ctx.save()
        ctx.translate(1659, 315)
        ctx.rotate(-0.58)
        this.#radial(ctx, 0, 0, 117, 30, 'rgba(189, 187, 200, 0.28)')
        ctx.restore()
        ctx.restore()

        for (const y of [479, 530, 578]) {
            this.#face(
                ctx,
                [
                    [1644, y],
                    [1722, y - 52],
                    [1722, y - 36],
                    [1644, y + 16],
                ],
                this.#horizontal(ctx, 1644, 1722, [
                    [0, '#2a2a32'],
                    [0.8, '#24242c'],
                    [1, '#3b3b43'],
                ]),
                3.2
            )
        }

        this.#box(
            ctx,
            543,
            338,
            1070,
            846,
            [37, 35, 0, 0],
            this.#vertical(ctx, 338, 1184, [
                [0, '#63626a'],
                [0.15, '#47474f'],
                [0.47, '#62616a'],
                [0.79, '#4d4d55'],
                [1, '#42414a'],
            ]),
            4.5
        )
        this.#box(
            ctx,
            556,
            350,
            1044,
            819,
            [27, 27, 0, 0],
            this.#horizontal(ctx, 556, 1600, [
                [0, '#404046'],
                [0.14, '#4c4b52'],
                [0.28, '#49484f'],
                [0.42, '#55545c'],
                [0.61, '#4a494f'],
                [0.79, '#504f57'],
                [1, '#44434a'],
            ]),
            0.8
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 848, 425, 400, 240, 'rgba(164, 161, 167, 0.10)')
        this.#radial(ctx, 1550, 773, 230, 490, 'rgba(188, 184, 197, 0.14)')
        this.#radial(ctx, 1048, 1190, 555, 308, 'rgba(21, 20, 26, 0.23)')
        ctx.restore()

        for (const [x, y] of [
            [583, 378],
            [1574, 378],
            [583, 1137],
            [1574, 1137],
        ]) {
            this.#oval(
                ctx,
                x,
                y,
                12.4,
                12.4,
                this.#vertical(ctx, y - 12, y + 12, [
                    [0, '#55545c'],
                    [1, '#37373e'],
                ]),
                2.8
            )
            this.#arc(ctx, x, y, 9.4, 3.55, 5.3, '#75747b', 1.5)
        }
    }

    #drawScreen(ctx: DrawingContext): void {
        this.#box(ctx, 644, 501, 545, 381, 7, 'rgba(18, 18, 24, 0.42)', 0.8)
        this.#box(
            ctx,
            640,
            495,
            550,
            375,
            7,
            this.#vertical(ctx, 495, 870, [
                [0, '#4c4c55'],
                [0.09, '#3a3942'],
                [1, '#35343c'],
            ])
        )
        this.#box(
            ctx,
            671,
            523,
            487,
            318,
            6,
            this.#vertical(ctx, 523, 841, [
                [0, '#303743'],
                [1, '#424956'],
            ]),
            3.7
        )
        this.#box(
            ctx,
            682,
            534,
            466,
            296,
            3,
            this.#vertical(ctx, 534, 830, [
                [0, '#1a2c3b'],
                [0.48, '#142a38'],
                [1, '#172c3b'],
            ]),
            4.2
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 809, 576, 200, 89, 'rgba(54, 150, 172, 0.27)')
        this.#radial(ctx, 886, 767, 270, 110, 'rgba(45, 141, 170, 0.31)')

        this.#label(ctx, 'PRESSURE:', 702, 599, 49, 210, '#9ee9fa')
        this.#label(ctx, '125', 953, 603, 69, 85, '#a1eafa')
        this.#label(ctx, 'PSI', 1056, 599, 44, 65, '#9ee9fa')
        this.#label(ctx, 'SET POINT (SP):', 704, 660, 46, 267, '#a1efa3')
        this.#label(ctx, '120 PSI', 994, 660, 46, 126, '#a1efa3')

        ctx.beginPath()
        for (let y = 681; y <= 792; y += 18) {
            ctx.moveTo(722, y)
            ctx.lineTo(1122, y)
        }
        this.#stroke(ctx, 'rgba(153, 216, 233, 0.27)', 1.7)
        ctx.beginPath()
        ctx.moveTo(722, 678)
        ctx.lineTo(722, 807)
        ctx.lineTo(1122, 807)
        this.#stroke(ctx, '#a1e4f2', 2.8)
        ctx.beginPath()
        for (let x = 774; x <= 1082; x += 44) {
            ctx.moveTo(x, 813)
            ctx.lineTo(x + 3, 813)
        }
        this.#stroke(ctx, '#94ccdf', 1.7)
        this.#label(ctx, '250', 698, 690, 13, 20, '#9cd3e2')
        this.#label(ctx, '120', 698, 736, 13, 20, '#9cd3e2')
        ctx.setLineDash([4, 3])
        ctx.beginPath()
        ctx.moveTo(724, 731)
        ctx.lineTo(1122, 731)
        this.#stroke(ctx, '#86c694', 1.9)
        ctx.setLineDash([])

        ctx.beginPath()
        ctx.moveTo(723, 807)
        for (const [x, y] of [
            [750, 763],
            [758, 756],
            [768, 756],
            [792, 722],
            [823, 770],
            [847, 734],
            [860, 745],
            [880, 742],
            [917, 698],
            [949, 758],
            [983, 734],
            [1002, 744],
            [1024, 726],
            [1038, 723],
            [1056, 750],
            [1074, 745],
            [1098, 741],
            [1121, 745],
        ])
            ctx.lineTo(x, y)
        this.#stroke(ctx, '#97e6f4', 2.5)
        ctx.restore()
    }

    #drawLamp(
        ctx: DrawingContext,
        y: number,
        colors: readonly [
            rim: string,
            lip: string,
            center: string,
            halo?: string,
        ]
    ): void {
        const x = 1261
        const [rim, lip, center, halo] = colors
        this.#oval(ctx, x, y, 26.8, 26.8, rim, 3.8)
        const glow = ctx.createRadialGradient(x - 2, y - 4, 1, x, y, 19)
        glow.addColorStop(0, center)
        glow.addColorStop(1, lip)
        this.#oval(ctx, x, y, 18.3, 18.3, glow, 2.9)
        if (halo) this.#radial(ctx, x, y, 59, 58, halo)
    }

    #drawKnob(
        ctx: DrawingContext,
        x: number,
        y: number,
        r: number,
        large: boolean
    ): void {
        // A graduated thickness makes the painted scale widen clockwise.
        const start = large ? Math.PI : Math.PI * 0.78
        const end = large ? Math.PI * 2 : Math.PI * 2.21
        ctx.beginPath()
        for (let index = 0; index <= 50; index++) {
            const angle = start + ((end - start) * index) / 50
            ctx.lineTo(
                x + (r + 31) * Math.cos(angle),
                y + (r + 31) * Math.sin(angle)
            )
        }
        for (let index = 50; index >= 0; index--) {
            const angle = start + ((end - start) * index) / 50
            const radius = r + 27 - (16 * index) / 50
            ctx.lineTo(
                x + radius * Math.cos(angle),
                y + radius * Math.sin(angle)
            )
        }
        ctx.closePath()
        ctx.fillStyle = '#b1b0b5'
        ctx.fill()

        this.#oval(
            ctx,
            x - 6,
            y + 18,
            r - 1,
            r + 2,
            'rgba(20, 20, 26, 0.38)',
            0.8
        )
        this.#oval(
            ctx,
            x + 3,
            y,
            r,
            r,
            this.#vertical(ctx, y - r, y + r, [
                [0, '#62616a'],
                [0.3, '#45454e'],
                [0.65, '#303037'],
                [1, '#24242c'],
            ]),
            4.5
        )
        for (let index = 0; index < 12; index++) {
            const angle = Math.PI * (1.06 + index * 0.102)
            ctx.beginPath()
            ctx.moveTo(
                x + 3 + (r - 2) * Math.cos(angle),
                y + (r - 2) * Math.sin(angle)
            )
            ctx.lineTo(
                x + 3 + (r - 15) * Math.cos(angle),
                y + (r - 15) * Math.sin(angle)
            )
            this.#stroke(ctx, '#19191f', 2.1)
        }
        const fx = x - 8
        const fy = y + 7
        const faceRadius = r - 8
        this.#oval(
            ctx,
            fx,
            fy,
            faceRadius,
            faceRadius,
            this.#vertical(ctx, fy - faceRadius, fy + faceRadius, [
                [0, '#29292f'],
                [0.42, '#323239'],
                [1, '#45454d'],
            ]),
            3.7
        )
        this.#arc(
            ctx,
            fx,
            fy,
            faceRadius - 3,
            3.55,
            5.68,
            'rgba(175, 173, 184, 0.47)',
            1.9
        )
        ctx.beginPath()
        const mark = large ? 0.17 : -0.05
        ctx.moveTo(fx + mark * faceRadius, fy - faceRadius + 8)
        ctx.lineTo(fx + mark * (faceRadius - 18), fy - faceRadius + 25)
        this.#stroke(ctx, '#c3c2c8', 3.4)
    }

    #drawGauge(ctx: DrawingContext): void {
        const x = 1414
        const y = 980
        this.#oval(ctx, x - 1, y + 12, 118, 118, 'rgba(20, 20, 27, 0.44)', 0.8)
        this.#oval(
            ctx,
            x,
            y,
            118,
            117,
            this.#vertical(ctx, 863, 1097, SILVER),
            4.5
        )
        this.#oval(
            ctx,
            x,
            y,
            107,
            107,
            this.#vertical(ctx, 873, 1087, [
                [0, '#777680'],
                [0.45, '#4a4a54'],
                [1, '#6a6972'],
            ]),
            3.5
        )
        const dial = ctx.createRadialGradient(1397, 958, 9, x, y, 125)
        dial.addColorStop(0, '#f0eeec')
        dial.addColorStop(0.74, '#cdcccc')
        dial.addColorStop(1, '#a09fa7')
        this.#oval(ctx, x, y, 101, 103, dial, 3.1)
        this.#arc(ctx, x, y, 69, -0.47, Math.PI / 4, '#c55c67', 19)
        this.#arc(ctx, x, y, 74, -0.47, Math.PI / 4, '#8c2835', 5)
        this.#arc(ctx, x, y, 70, Math.PI * 0.75, Math.PI * 2.25, '#212126', 3)
        for (let index = 0; index <= 24; index++) {
            const angle = Math.PI * (0.75 + (1.5 * index) / 24)
            const tip = index % 4 === 0 ? 91 : 80
            ctx.beginPath()
            ctx.moveTo(x + 70 * Math.cos(angle), y + 70 * Math.sin(angle))
            ctx.lineTo(x + tip * Math.cos(angle), y + tip * Math.sin(angle))
            this.#stroke(ctx, '#211f25', index % 4 === 0 ? 3.2 : 2)
        }
        this.#face(
            ctx,
            [
                [1352, 914],
                [1418, 974],
                [1448, 1006],
                [1432, 1017],
                [1410, 986],
            ],
            pipeGradient(ctx, 1352, 914, 1448, 1017, [
                [0, '#733f48'],
                [0.53, '#653a44'],
                [1, '#2b242b'],
            ]),
            3
        )
        this.#oval(ctx, x, y, 10, 10, '#714852', 3)
    }

    #drawControls(ctx: DrawingContext): void {
        this.#drawKnob(ctx, 1430, 655, 66, true)
        this.#drawKnob(ctx, 740, 1024, 48, false)

        this.#label(ctx, 'SETPOINT', 674, 933, 36, 133)
        this.#label(ctx, 'VALVE', 926, 920, 36, 88)
        this.#label(ctx, 'POSITION', 905, 957, 36, 130)
        this.#label(ctx, 'AUTO/MAN', 1096, 971, 36, 149)
        this.#label(ctx, 'MAN', 1138, 1103, 35, 64)
        this.#oval(ctx, 971, 1037, 47, 55, 'rgba(20, 20, 26, 0.38)', 0.8)
        this.#oval(
            ctx,
            969,
            1024,
            52,
            53,
            this.#vertical(ctx, 971, 1077, [
                [0, '#62616a'],
                [0.21, '#3b3b45'],
                [1, '#34343c'],
            ]),
            4.3
        )
        ctx.save()
        ctx.translate(969, 1024)
        ctx.rotate(-0.52)
        this.#box(
            ctx,
            -17,
            -51,
            34,
            103,
            10,
            this.#horizontal(ctx, -17, 17, [
                [0, '#55555e'],
                [0.36, '#3a3942'],
                [1, '#26262e'],
            ]),
            3.8
        )
        ctx.beginPath()
        ctx.moveTo(-7, -43)
        ctx.lineTo(-7, -25)
        this.#stroke(ctx, '#c6c5ca', 3)
        ctx.restore()

        this.#oval(ctx, 1170, 1035, 34, 31, 'rgba(20, 20, 26, 0.42)', 0.8)
        this.#oval(
            ctx,
            1170,
            1024,
            33,
            33,
            this.#vertical(ctx, 991, 1057, SILVER),
            3.6
        )
        this.#oval(
            ctx,
            1170,
            1025,
            21,
            21,
            this.#vertical(ctx, 1004, 1046, [
                [0, '#3e3d44'],
                [1, '#515159'],
            ]),
            3.3
        )
        this.#face(
            ctx,
            [
                [1160, 995],
                [1164, 1018],
                [1174, 1019],
                [1180, 995],
                [1176, 990],
                [1164, 990],
            ],
            this.#vertical(ctx, 990, 1020, SILVER),
            3
        )
    }
}

export interface PressureIndicatorControllerBlock extends OwnOptionAccessors<
    PressureIndicatorControllerBlockOptions,
    PipeJoinOptions
> {}
