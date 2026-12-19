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

const PORT_SIDES = ['fuel-a', 'fuel-b', 'outlet'] as const

type FuelSelectorPort = (typeof PORT_SIDES)[number]

export interface FuelSelectorValveBlockOptions extends PipeJoinOptions {
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<FuelSelectorPort, number>>
    /** Stable identity for restoring connections to the valve. */
    endpointId?: string
}

const DESIGN_LEFT = 484
const DESIGN_TOP = 224
const DESIGN_WIDTH = 1847
const DESIGN_HEIGHT = 1274
const DEFAULT_WIDTH = 280
const FLANGE_FACE_X = 149
const SELECTOR_X = 1405
const SELECTOR_Y = 778
const EDGE = '#17161d'

const PORTS = {
    'fuel-a': { x: 654, y: 536, direction: -1, neckTop: -107 },
    'fuel-b': { x: 654, y: 998, direction: -1, neckTop: -96 },
    outlet: { x: 2157, y: 763, direction: 1, neckTop: -108 },
} as const

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

/** Draws a fuel selector valve with two inlet flanges and one outlet flange. */
export class FuelSelectorValveBlock extends PipeJoinBlock<FuelSelectorValveBlockOptions> {
    constructor(options: FuelSelectorValveBlockOptions) {
        super(options)

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
    }

    /** Returns the two fuel inlet identifiers and the outlet identifier. */
    pipeSides(): typeof PORT_SIDES {
        return PORT_SIDES
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(side: FuelSelectorPort): PipePoint {
        const port = PORTS[side]
        const flangeX = port.x + FLANGE_FACE_X * port.direction
        const x =
            this.x() + ((flangeX - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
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
    pipeFlange(side: FuelSelectorPort): PipeFlange {
        const facesLeft = PORTS[side].direction < 0 !== this.horizontalFlip()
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
        for (const side of PORT_SIDES) this.#drawPort(context, side)
        this.#drawHousing(context)
        this.#drawMount(context)
        this.#drawPanel(context)
        this.#drawSelector(context)
        this.#drawGauge(context)
        context.restore()
    }

    #flangeIntensity(side: FuelSelectorPort): number {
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

    #drawPort(ctx: DrawingContext, side: FuelSelectorPort): void {
        const { x, y, direction, neckTop } = PORTS[side]
        const neckBottom = 123
        const top = neckTop - 14
        const neckSteel: GradientStop[] = [
            [0, '#333239'],
            [0.11, '#3d3c43'],
            [0.28, '#4d4c53'],
            [0.43, '#49484f'],
            [0.6, '#37363c'],
            [0.73, '#2d2c33'],
            [1, '#28272e'],
        ]
        const flangeSteel: GradientStop[] = [
            [0, '#38373e'],
            [0.15, '#515058'],
            [0.3, '#7f7e87'],
            [0.42, '#686770'],
            [0.58, '#434249'],
            [0.77, '#33323a'],
            [1, '#3c3b43'],
        ]
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(direction, 1)

        ctx.beginPath()
        ctx.moveTo(-12, top)
        ctx.lineTo(72, top)
        ctx.lineTo(72, neckBottom)
        ctx.lineTo(-12, neckBottom)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, top, neckBottom, neckSteel),
            EDGE,
            4
        )
        drawBeveledPipeFlange(
            ctx,
            {
                x: FLANGE_FACE_X,
                y: 0,
                angle: 0,
                half: 179,
                depth: 128,
                neckHalf: 122,
                collarHalf: 131,
            },
            neckSteel,
            1,
            this.#flangeIntensity(side),
            flangeSteel,
            { start: [0, top], end: [0, neckBottom] }
        )
        ctx.restore()
    }

    #drawHousing(ctx: DrawingContext): void {
        this.#box(
            ctx,
            652,
            230,
            1512,
            1068,
            102,
            this.#vertical(ctx, 230, 1298, [
                [0, '#64636c'],
                [0.019, '#42414a'],
                [0.19, '#3d3c44'],
                [0.49, '#47454e'],
                [0.77, '#37363f'],
                [1, '#292831'],
            ]),
            5.5
        )

        ctx.beginPath()
        ctx.roundRect(666, 240, 1489, 1048, 96)
        this.#stroke(
            ctx,
            this.#vertical(ctx, 240, 1288, [
                [0, '#71707b'],
                [0.48, '#4a4853'],
                [1, '#373640'],
            ]),
            11
        )

        ctx.beginPath()
        ctx.moveTo(827, 230)
        ctx.lineTo(752, 230)
        ctx.bezierCurveTo(707, 229, 652, 272, 652, 324)
        ctx.lineTo(652, 1198)
        ctx.bezierCurveTo(652, 1253, 699, 1297, 750, 1298)
        ctx.lineTo(831, 1298)
        ctx.lineTo(833, 234)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 230, 1298, [
                [0, '#484751'],
                [0.082, '#3d3b44'],
                [0.4, '#414049'],
                [0.46, '#56545e'],
                [0.62, '#4a4852'],
                [1, '#34333d'],
            ]),
            EDGE,
            4.5
        )
        ctx.beginPath()
        ctx.moveTo(829, 231)
        ctx.lineTo(809, 247)
        ctx.lineTo(742, 248)
        ctx.quadraticCurveTo(675, 261, 674, 336)
        ctx.lineTo(674, 1195)
        ctx.quadraticCurveTo(680, 1276, 742, 1277)
        ctx.lineTo(809, 1277)
        ctx.lineTo(831, 1283)
        ctx.moveTo(809, 248)
        ctx.lineTo(809, 1277)
        this.#stroke(ctx, EDGE, 4)

        ctx.textAlign = 'center'
        ctx.font = 'bold 90px Arial, sans-serif'
        ctx.fillStyle = '#1e1d25'
        ctx.fillText('A', 742, 566)
        ctx.fillText('B', 742, 1024)
    }

    #drawMount(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(928, 1193)
        ctx.lineTo(1858, 1193)
        ctx.quadraticCurveTo(1883, 1211, 1883, 1263)
        ctx.lineTo(1883, 1460)
        ctx.quadraticCurveTo(1883, 1493, 1847, 1493)
        ctx.lineTo(1697, 1493)
        ctx.lineTo(1665, 1448)
        ctx.lineTo(1665, 1426)
        ctx.lineTo(1121, 1426)
        ctx.lineTo(1121, 1448)
        ctx.lineTo(1088, 1493)
        ctx.lineTo(939, 1493)
        ctx.quadraticCurveTo(905, 1493, 905, 1458)
        ctx.lineTo(905, 1257)
        ctx.quadraticCurveTo(905, 1217, 928, 1193)
        ctx.closePath()
        ctx.moveTo(1120, 1248)
        ctx.lineTo(1120, 1310)
        ctx.quadraticCurveTo(1120, 1338, 1145, 1338)
        ctx.lineTo(1642, 1338)
        ctx.quadraticCurveTo(1668, 1338, 1668, 1310)
        ctx.lineTo(1668, 1248)
        ctx.closePath()
        ctx.fillStyle = this.#vertical(ctx, 1193, 1493, [
            [0, '#3f3e47'],
            [0.25, '#2f2e37'],
            [0.47, '#2d2c35'],
            [0.86, '#494751'],
            [1, '#36353e'],
        ])
        ctx.fill('evenodd')
        this.#stroke(ctx, EDGE, 5)

        ctx.beginPath()
        ctx.moveTo(947, 1214)
        ctx.lineTo(957, 1248)
        ctx.lineTo(957, 1437)
        ctx.lineTo(932, 1465)
        ctx.lineTo(931, 1248)
        ctx.quadraticCurveTo(931, 1231, 947, 1214)
        ctx.closePath()
        ctx.moveTo(1840, 1214)
        ctx.quadraticCurveTo(1856, 1231, 1856, 1248)
        ctx.lineTo(1856, 1465)
        ctx.lineTo(1828, 1436)
        ctx.lineTo(1828, 1248)
        ctx.closePath()
        this.#paint(ctx, '#3e3d46', EDGE, 4)

        for (const [x, end] of [
            [932, 1086],
            [1699, 1856],
        ]) {
            ctx.beginPath()
            ctx.moveTo(x + 23, 1437)
            ctx.lineTo(end - 27, 1437)
            ctx.lineTo(end, 1468)
            ctx.lineTo(x, 1468)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, 1437, 1469, [
                    [0, '#494852'],
                    [1, '#383740'],
                ]),
                EDGE,
                3.7
            )
            this.#oval(ctx, (x + end) / 2, 1452, 29, 7, '#25242c', 3.3)
        }
        ctx.beginPath()
        ctx.moveTo(947, 1195)
        ctx.lineTo(1841, 1195)
        ctx.lineTo(1841, 1248)
        ctx.quadraticCurveTo(1841, 1265, 1818, 1265)
        ctx.lineTo(1677, 1265)
        ctx.quadraticCurveTo(1665, 1265, 1654, 1275)
        ctx.lineTo(1621, 1310)
        ctx.quadraticCurveTo(1610, 1320, 1595, 1320)
        ctx.lineTo(1196, 1320)
        ctx.quadraticCurveTo(1179, 1320, 1167, 1307)
        ctx.lineTo(1127, 1269)
        ctx.quadraticCurveTo(1121, 1265, 1108, 1265)
        ctx.lineTo(968, 1265)
        ctx.quadraticCurveTo(947, 1264, 947, 1248)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 1195, 1320, [
                [0, '#3b3a43'],
                [0.43, '#37353e'],
                [1, '#282730'],
            ]),
            EDGE,
            4.7
        )
    }

    #drawPanel(ctx: DrawingContext): void {
        this.#box(
            ctx,
            832,
            289,
            1264,
            932,
            49,
            pipeGradient(ctx, 840, 288, 2050, 1210, [
                [0, '#383740'],
                [0.35, '#46454e'],
                [0.62, '#34333c'],
                [1, '#32313a'],
            ]),
            5.5
        )
        ctx.beginPath()
        ctx.roundRect(844, 299, 1245, 906, 43)
        this.#stroke(
            ctx,
            this.#vertical(ctx, 299, 1205, [
                [0, '#666570'],
                [0.53, '#4b4955'],
                [1, '#282731'],
            ]),
            8
        )

        ctx.beginPath()
        ctx.roundRect(899, 358, 1125, 806, 45)
        this.#paint(
            ctx,
            pipeGradient(ctx, 911, 360, 1976, 1154, [
                [0, '#46444e'],
                [0.24, '#595761'],
                [0.48, '#46454e'],
                [0.77, '#44434b'],
                [1, '#36353e'],
            ]),
            EDGE,
            4.9
        )
        ctx.beginPath()
        ctx.moveTo(910, 806)
        ctx.lineTo(910, 408)
        ctx.quadraticCurveTo(910, 365, 944, 366)
        ctx.lineTo(1009, 366)
        ctx.lineTo(1043, 409)
        ctx.lineTo(1159, 409)
        ctx.lineTo(1188, 366)
        ctx.lineTo(1981, 366)
        ctx.quadraticCurveTo(2013, 366, 2016, 406)
        ctx.lineTo(2016, 590)
        this.#stroke(ctx, 'rgba(139, 137, 149, 0.47)', 9)

        ctx.beginPath()
        ctx.moveTo(1014, 358)
        ctx.lineTo(1045, 404)
        ctx.lineTo(1156, 404)
        ctx.lineTo(1184, 358)
        ctx.moveTo(1017, 1162)
        ctx.lineTo(1045, 1119)
        ctx.lineTo(1158, 1119)
        ctx.lineTo(1185, 1163)
        ctx.moveTo(901, 839)
        ctx.lineTo(1283, 839)
        ctx.lineTo(1283, 1161)
        ctx.moveTo(1020, 842)
        ctx.lineTo(1020, 980)
        ctx.quadraticCurveTo(1020, 990, 1009, 990)
        ctx.lineTo(900, 990)
        ctx.moveTo(2023, 594)
        ctx.lineTo(1943, 649)
        ctx.quadraticCurveTo(1933, 654, 1933, 669)
        ctx.lineTo(1933, 940)
        ctx.quadraticCurveTo(1933, 953, 1944, 959)
        ctx.lineTo(2023, 1005)
        this.#stroke(ctx, EDGE, 4.1)

        for (const [x, y, angle] of [
            [951, 409, 0.76],
            [1971, 409, -0.76],
            [951, 1107, -0.76],
            [1971, 1107, 0.76],
        ]) {
            this.#oval(
                ctx,
                x,
                y,
                19,
                19,
                this.#vertical(ctx, y - 19, y + 19, [
                    [0, '#7e7c87'],
                    [0.44, '#56545f'],
                    [1, '#393842'],
                ]),
                3.5
            )
            ctx.beginPath()
            ctx.moveTo(x - 17 * Math.cos(angle), y - 17 * Math.sin(angle))
            ctx.lineTo(x + 17 * Math.cos(angle), y + 17 * Math.sin(angle))
            this.#stroke(ctx, EDGE, 6.2)
        }

        for (const [x, y, r] of [
            [1577, 394, 11],
            [2044, 336, 11],
            [1980, 668, 10],
            [1980, 937, 10],
            [1089, 805, 11],
            [1723, 806, 11],
            [1045, 866, 10],
            [1308, 1057, 11],
            [1735, 867, 8],
            [1891, 867, 8],
        ]) {
            this.#oval(
                ctx,
                x,
                y,
                r,
                r,
                this.#vertical(ctx, y - r, y + r, [
                    [0, '#74717f'],
                    [0.42, '#63616e'],
                    [0.45, '#45434f'],
                    [1, '#393742'],
                ]),
                3.2
            )
        }

        this.#box(
            ctx,
            869,
            465,
            29,
            589,
            [9, 0, 0, 9],
            this.#vertical(ctx, 465, 1054, [
                [0, '#55535f'],
                [0.63, '#45444e'],
                [1, '#34323e'],
            ]),
            4.1
        )
        for (const y of [486, 946]) {
            ctx.beginPath()
            ctx.moveTo(869, y)
            ctx.lineTo(898, y)
            ctx.bezierCurveTo(940, y + 7, 974, y + 12, 974, y + 38)
            ctx.bezierCurveTo(974, y + 65, 949, y + 70, 899, y + 79)
            ctx.lineTo(869, y + 80)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, y, y + 81, [
                    [0, '#72707c'],
                    [0.19, '#55545f'],
                    [0.73, '#41404b'],
                    [1, '#383741'],
                ]),
                EDGE,
                4.2
            )
            this.#oval(
                ctx,
                942,
                y + 39,
                12,
                12,
                this.#vertical(ctx, y + 27, y + 51, [
                    [0, '#807d8a'],
                    [0.5, '#575562'],
                    [1, '#34333f'],
                ]),
                3.5
            )
        }
    }

    #drawGauge(ctx: DrawingContext): void {
        const x = 1851
        const y = 533
        this.#oval(ctx, x - 1, y + 13, 96, 99, 'rgba(19, 18, 26, 0.41)', 0.6)
        this.#oval(
            ctx,
            x,
            y,
            99,
            99,
            pipeGradient(ctx, 1793, 446, 1908, 622, [
                [0, '#9b99a5'],
                [0.22, '#777581'],
                [0.51, '#575660'],
                [0.82, '#45444e'],
                [1, '#383740'],
            ]),
            5
        )
        this.#oval(
            ctx,
            x,
            y,
            91,
            91,
            this.#vertical(ctx, 442, 624, [
                [0, '#66656e'],
                [0.18, '#65646d'],
                [0.65, '#53515b'],
                [1, '#44434c'],
            ]),
            1.2
        )
        const dial = ctx.createRadialGradient(1837, 512, 3, 1854, 537, 104)
        for (const [position, color] of [
            [0, '#e4e0d7'],
            [0.27, '#cbc7bf'],
            [0.56, '#a5a39d'],
            [0.81, '#8e8d8b'],
            [1, '#77767a'],
        ] as const)
            dial.addColorStop(position, color)
        this.#oval(ctx, x, y, 82, 82, dial, 4.8)
        ctx.save()
        ctx.clip()
        ctx.beginPath()
        ctx.moveTo(1774, 515)
        ctx.bezierCurveTo(1805, 448, 1883, 438, 1927, 499)
        ctx.lineTo(1933, 449)
        ctx.lineTo(1769, 449)
        ctx.closePath()
        ctx.fillStyle = 'rgba(43, 41, 48, 0.23)'
        ctx.fill()
        ctx.restore()

        ctx.save()
        ctx.lineCap = 'round'
        for (let index = 0; index <= 8; index++) {
            const angle = Math.PI + (index * Math.PI) / 8
            const major = index % 2 === 0
            const inner = major ? 57 : 63
            ctx.beginPath()
            ctx.moveTo(x + inner * Math.cos(angle), y + inner * Math.sin(angle))
            ctx.lineTo(x + 72 * Math.cos(angle), y + 72 * Math.sin(angle))
            this.#stroke(ctx, '#302f35', major ? 3.7 : 2.9)
        }
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1824, 551)
        ctx.lineTo(1845, 534)
        ctx.lineTo(1877, 499)
        ctx.quadraticCurveTo(1881, 495, 1888, 491)
        ctx.lineTo(1892, 493)
        ctx.lineTo(1884, 502)
        ctx.lineTo(1857, 538)
        ctx.lineTo(1839, 564)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1826, 550, 1888, 496, [
                [0, '#686670'],
                [0.26, '#43424a'],
                [0.65, '#53525b'],
                [1, '#777680'],
            ]),
            '#17161d',
            3.25
        )
        ctx.beginPath()
        ctx.moveTo(1858, 525)
        ctx.lineTo(1883, 497)
        this.#stroke(ctx, 'rgba(159, 157, 168, 0.58)', 1.8)
        this.#oval(ctx, x, y, 11.3, 11.3, '#53515a', 3.4)
        this.#box(
            ctx,
            1802,
            668,
            100,
            28,
            5,
            this.#vertical(ctx, 668, 696, [
                [0, '#243c2c'],
                [0.36, '#435b43'],
                [1, '#4d684e'],
            ]),
            4
        )
    }

    #drawSelector(ctx: DrawingContext): void {
        const arc = new Path2D()
        arc.arc(SELECTOR_X, SELECTOR_Y, 330, Math.PI, Math.PI * 2)
        arc.lineTo(SELECTOR_X + 226, SELECTOR_Y)
        arc.arc(SELECTOR_X, SELECTOR_Y, 226, 0, Math.PI, true)
        arc.closePath()
        ctx.fillStyle = pipeGradient(ctx, 1133, 483, 1702, 771, [
            [0, '#51505a'],
            [0.42, '#47474c'],
            [1, '#3f4045'],
        ])
        ctx.fill(arc)
        ctx.strokeStyle = EDGE
        ctx.lineWidth = 5
        ctx.stroke(arc)
        for (const radius of [322, 221]) {
            ctx.beginPath()
            ctx.arc(SELECTOR_X, SELECTOR_Y, radius, Math.PI, Math.PI * 2)
            this.#stroke(ctx, '#aeacb1', 10)
        }

        ctx.textAlign = 'center'
        ctx.font = 'bold 60px "Liberation Sans", sans-serif'
        ctx.fillStyle = '#d1cfd0'

        this.#curvedLabel(ctx, 'FUEL A', -172, 8.25, 271)
        this.#curvedLabel(ctx, 'OFF', -98, 8.8, 271)
        this.#curvedLabel(ctx, 'FUEL B', -48, 8.25, 271)

        ctx.beginPath()
        ctx.moveTo(1391, 552)
        ctx.lineTo(1417, 552)
        ctx.lineTo(1405, 569)
        ctx.closePath()
        ctx.fillStyle = '#23232a'
        ctx.fill()

        this.#oval(
            ctx,
            SELECTOR_X,
            SELECTOR_Y + 26,
            213,
            213,
            'rgba(23, 21, 31, 0.35)',
            0.8
        )
        this.#oval(
            ctx,
            SELECTOR_X,
            SELECTOR_Y,
            212,
            211,
            this.#vertical(ctx, 567, 989, [
                [0, '#a19fab'],
                [0.2, '#61606b'],
                [0.48, '#4f4e59'],
                [1, '#32313c'],
            ]),
            5
        )
        this.#oval(
            ctx,
            SELECTOR_X,
            SELECTOR_Y,
            179,
            178,
            pipeGradient(ctx, 1289, 632, 1544, 919, [
                [0, '#797683'],
                [0.28, '#55535d'],
                [0.57, '#41404a'],
                [1, '#44434e'],
            ]),
            4.3
        )
        this.#oval(
            ctx,
            SELECTOR_X,
            SELECTOR_Y,
            113,
            114,
            this.#vertical(ctx, 664, 892, [
                [0, '#a09eab'],
                [0.15, '#64636e'],
                [0.55, '#55535d'],
                [1, '#373640'],
            ]),
            4.3
        )
        for (const [dx, dy] of [
            [0, -149],
            [147, 0],
            [0, 148],
            [-148, 0],
        ]) {
            this.#oval(
                ctx,
                SELECTOR_X + dx,
                SELECTOR_Y + dy,
                16,
                16,
                '#484752',
                3.4
            )
        }

        ctx.save()
        ctx.translate(SELECTOR_X, SELECTOR_Y)
        ctx.rotate(Math.PI * 0.22)
        ctx.beginPath()
        ctx.moveTo(-177, -19)
        ctx.bezierCurveTo(-180, -28, -177, -35, -163, -35)
        ctx.lineTo(-67, -49)
        ctx.lineTo(481, -56)
        ctx.quadraticCurveTo(525, -54, 526, -19)
        ctx.lineTo(526, 17)
        ctx.quadraticCurveTo(526, 55, 487, 56)
        ctx.lineTo(-66, 49)
        ctx.lineTo(-163, 23)
        ctx.quadraticCurveTo(-179, 17, -177, -19)
        ctx.closePath()
        ctx.save()
        ctx.translate(4, 27)
        ctx.fillStyle = 'rgba(20, 19, 28, 0.41)'
        ctx.fill()
        ctx.restore()
        this.#paint(
            ctx,
            this.#vertical(ctx, -56, 56, [
                [0, '#92909d'],
                [0.13, '#5f5d69'],
                [0.42, '#4e4d57'],
                [0.75, '#484752'],
                [1, '#302f39'],
            ]),
            EDGE,
            5.4
        )
        this.#box(
            ctx,
            182,
            -56,
            344,
            112,
            [32, 35, 33, 23],
            this.#vertical(ctx, -56, 56, [
                [0, '#787681'],
                [0.14, '#565560'],
                [0.6, '#41404b'],
                [1, '#302f39'],
            ]),
            5
        )
        this.#box(
            ctx,
            203,
            -42,
            305,
            84,
            26,
            this.#vertical(ctx, -42, 42, [
                [0, '#81808b'],
                [0.16, '#63616e'],
                [0.62, '#4d4c56'],
                [1, '#3d3c46'],
            ]),
            3.5
        )
        ctx.restore()

        this.#oval(
            ctx,
            SELECTOR_X,
            SELECTOR_Y,
            85,
            84,
            this.#vertical(ctx, 694, 862, [
                [0, '#898794'],
                [0.22, '#585763'],
                [0.76, '#45444f'],
                [1, '#393842'],
            ]),
            5.1
        )
        this.#oval(
            ctx,
            SELECTOR_X,
            SELECTOR_Y,
            45,
            46,
            this.#vertical(ctx, 733, 824, [
                [0, '#797785'],
                [0.48, '#5c5a65'],
                [0.53, '#34333e'],
                [1, '#32313a'],
            ]),
            4.6
        )
        this.#oval(ctx, SELECTOR_X, SELECTOR_Y, 31, 32, '#50505a', 3.8)
        for (const [x, core, halo] of [
            [1100, '#ffc48c', 'rgba(242, 169, 93, 0.48)'],
            [1681, '#63a76b', 'rgba(86, 193, 101, 0.38)'],
        ] as const) {
            this.#radial(ctx, x, 467, 87, 83, halo)
            this.#oval(
                ctx,
                x,
                467,
                26,
                26,
                x === 1100 ? '#77604d' : '#2d4b39',
                3.7
            )
            this.#oval(ctx, x, 467, 16, 16, core, 3.4)
            this.#radial(
                ctx,
                x - 2,
                466,
                13,
                13,
                x === 1100
                    ? 'rgba(255, 234, 195, 0.71)'
                    : 'rgba(160, 233, 158, 0.39)'
            )
        }
    }

    #curvedLabel(
        ctx: DrawingContext,
        label: string,
        first: number,
        spacing: number,
        radius: number
    ): void {
        let degrees = first
        for (const letter of label) {
            const angle = (degrees * Math.PI) / 180
            ctx.save()
            ctx.translate(
                SELECTOR_X + Math.cos(angle) * radius,
                SELECTOR_Y + Math.sin(angle) * radius
            )
            ctx.rotate(angle + Math.PI / 2)
            ctx.fillText(letter, 0, 22)
            ctx.restore()
            degrees += spacing
        }
    }
}

export interface FuelSelectorValveBlock extends OwnOptionAccessors<
    FuelSelectorValveBlockOptions,
    PipeJoinOptions
> {}
