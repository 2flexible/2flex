import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
    shadeFlangeStops,
    type PipeFlange,
    type PipePoint,
} from '../utilities/PipeEndpoints'
import {
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

const PORT_SIDES = ['upper-inlet', 'lower-inlet'] as const
type SprayChamberPort = (typeof PORT_SIDES)[number]

export interface DualInletSprayChamberBlockOptions extends PipeJoinOptions {
    /** Whether the inlet streams and widening spray are moving. */
    running?: boolean
    /** Position in the flow animation loop, from 0 to 1. */
    phase?: number
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<SprayChamberPort, number>>
    /** Stable identity for restoring connections to the chamber. */
    endpointId?: string
}

const DESIGN_LEFT = 737
const DESIGN_TOP = 279
const DESIGN_WIDTH = 1819
const DESIGN_HEIGHT = 1233
const DEFAULT_WIDTH = 285
const PORTS: Record<SprayChamberPort, PipePoint> = {
    'upper-inlet': { x: 783, y: 435 },
    'lower-inlet': { x: 789, y: 989 },
}
const EDGE = '#16161d'
const SPRAY_LOOP_SECONDS = 60
const REFERENCE_TIME_SPAN = SPRAY_LOOP_SECONDS / 1.65
const FULL_TURN = 2 * Math.PI

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

const STEEL: GradientStop[] = [
    [0, '#2d2d35'],
    [0.16, '#494952'],
    [0.28, '#787780'],
    [0.41, '#5c5c65'],
    [0.69, '#3d3d45'],
    [0.87, '#2c2c33'],
    [1, '#393941'],
]

const INLET_RIM_STOPS: GradientStop[] = [
    [0, '#45444c'],
    [0.13, '#4d4c53'],
    [0.27, '#85848d'],
    [0.36, '#77767f'],
    [0.53, '#505058'],
    [0.76, '#33323a'],
    [0.94, '#3b3a42'],
    [1, '#35343c'],
]

/** Draws a cutaway spray chamber with two left-facing inlets and an animated spray. */
export class DualInletSprayChamberBlock extends PipeJoinBlock<DualInletSprayChamberBlockOptions> {
    static #inlet = this.#createInletPath()
    static #chamber = this.#createChamberPath()
    static #droplets = this.#createDroplets()
    static #channels = this.#createChannels()

    #animation?: string
    #running = false

    constructor(options: DualInletSprayChamberBlockOptions) {
        super(options)

        this.addProperty('phase', 0)
        this.addProperty(
            'running',
            true,
            false,
            (block: DualInletSprayChamberBlock, running) =>
                block.#setRunning(running)
        )

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
        this.phase(options.phase ?? 0)
        this.running(options.running ?? true)
    }

    /** Returns the upper and lower inlet identifiers. */
    pipeSides(): typeof PORT_SIDES {
        return PORT_SIDES
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(side: SprayChamberPort): PipePoint {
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
    pipeFlange(side: SprayChamberPort): PipeFlange {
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
        const phase = this.#normalizedPhase()
        this.#drawMount(context)
        this.#drawShell(context)
        this.#drawInletFlow(context, phase)
        this.#drawNozzle(context, phase)
        this.#drawSpray(context, phase)
        for (const side of PORT_SIDES) this.#drawInletFlange(context, side)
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
            duration: SPRAY_LOOP_SECONDS * 1000,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #flangeIntensity(side: SprayChamberPort): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #stroke(ctx: DrawingContext, color: Fill, width: number): void {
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

    static #createInletPath(): Path2D {
        const path = new Path2D()
        path.moveTo(803, 353)
        path.lineTo(1438, 353)
        path.lineTo(1467, 381)
        path.lineTo(1467, 578)
        path.bezierCurveTo(1467, 596, 1490, 626, 1537, 651)
        path.quadraticCurveTo(1554, 659, 1584, 656)
        path.lineTo(1584, 632)
        path.lineTo(1620, 632)
        path.lineTo(1620, 674)
        path.lineTo(1650, 674)
        path.lineTo(1650, 842)
        path.lineTo(1620, 842)
        path.lineTo(1620, 879)
        path.lineTo(1584, 879)
        path.lineTo(1584, 847)
        path.bezierCurveTo(1519, 830, 1461, 904, 1387, 974)
        path.bezierCurveTo(1319, 1038, 1243, 1065, 1161, 1065)
        path.lineTo(805, 1065)
        path.lineTo(805, 918)
        path.lineTo(1082, 918)
        path.bezierCurveTo(1175, 918, 1264, 809, 1376, 781)
        path.quadraticCurveTo(1387, 752, 1376, 722)
        path.bezierCurveTo(1271, 707, 1224, 599, 1157, 530)
        path.quadraticCurveTo(1131, 504, 1082, 504)
        path.lineTo(803, 504)
        path.closePath()
        return path
    }

    static #createChamberPath(): Path2D {
        const path = new Path2D()
        path.moveTo(1936, 355)
        path.lineTo(2485, 355)
        path.quadraticCurveTo(2512, 354, 2524, 342)
        path.lineTo(2524, 1118)
        path.quadraticCurveTo(2524, 1140, 2537, 1152)
        path.lineTo(2493, 1172)
        path.lineTo(1944, 1172)
        path.quadraticCurveTo(1901, 1063, 1806, 910)
        path.lineTo(1690, 910)
        path.lineTo(1690, 867)
        path.lineTo(1747, 829)
        path.lineTo(1747, 698)
        path.lineTo(1690, 654)
        path.lineTo(1690, 616)
        path.lineTo(1807, 616)
        path.quadraticCurveTo(1872, 500, 1936, 355)
        path.closePath()
        return path
    }

    static #createDroplets() {
        let seed = 84631
        const random = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
            return seed / 4294967296
        }
        return Array.from({ length: 460 }, () => ({
            offset: random(),
            speed: 0.65 + random() * 0.58,
            angle: (random() + random() - 1) * 0.86,
            size: 0.75 + random() ** 2 * 2.55,
            drift: random() * FULL_TURN,
            brightness: 0.18 + random() * 0.68,
        }))
    }

    static #createChannels() {
        const centerlines = [
            [
                [805, 420],
                [1090, 429],
                [1220, 477],
                [1385, 647],
                [1510, 719],
                [1650, 757],
            ],
            [
                [805, 990],
                [1088, 990],
                [1260, 963],
                [1405, 852],
                [1525, 786],
                [1650, 757],
            ],
        ]
        return centerlines.map((anchors) =>
            Array.from({ length: 95 }, (_, index) => {
                const x = 802 + index * 9
                return [
                    x,
                    this.#channelY(x, anchors),
                    1 - Math.max(0, x - 1430) / 320,
                ]
            })
        )
    }

    static #channelY(x: number, anchors: number[][]): number {
        let index = 0
        while (index < anchors.length - 2 && x > anchors[index + 1][0]) index++
        const [startX, startY] = anchors[index]
        const [endX, endY] = anchors[index + 1]
        const [previousX, previousY] = anchors[Math.max(0, index - 1)]
        const [nextX, nextY] = anchors[Math.min(anchors.length - 1, index + 2)]
        const span = endX - startX
        const t = Math.min(1, Math.max(0, (x - startX) / span))
        const slopeIn = (endY - previousY) / (endX - previousX)
        const slopeOut = (nextY - startY) / (nextX - startX)
        const blend = t * t * (3 - 2 * t)
        return (
            startY +
            (endY - startY) * blend +
            span * t * (1 - t) * ((1 - t) * slopeIn - t * slopeOut)
        )
    }

    #polygon(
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

    #surface(
        ctx: DrawingContext,
        path: Path2D,
        fill: Fill,
        border: string,
        width: number
    ): void {
        ctx.fillStyle = fill
        ctx.fill(path)
        ctx.strokeStyle = border
        ctx.lineWidth = width
        ctx.stroke(path)
    }

    // Use whole cycles over the loop while keeping the reference's relative speeds.
    #wave(phase: number, rate: number, offset = 0): number {
        const cycles = Math.round((REFERENCE_TIME_SPAN * rate) / FULL_TURN)
        return Math.sin(FULL_TURN * phase * cycles + offset)
    }

    #travel(phase: number, rate: number, offset: number): number {
        return (offset + phase * Math.round(REFERENCE_TIME_SPAN * rate)) % 1
    }

    #drawMount(ctx: DrawingContext): void {
        this.#box(
            ctx,
            1040,
            1387,
            1243,
            106,
            [32, 32, 9, 9],
            this.#vertical(ctx, 1387, 1493, [
                [0, '#36363e'],
                [0.21, '#24242c'],
                [1, '#17171e'],
            ])
        )
        this.#polygon(
            ctx,
            [
                [1000, 1478],
                [1025, 1459],
                [2295, 1459],
                [2326, 1477],
                [2326, 1507],
                [996, 1507],
            ],
            this.#vertical(ctx, 1459, 1507, [
                [0, '#35363e'],
                [0.47, '#2c2d35'],
                [0.55, '#1f2027'],
                [1, '#25262d'],
            ])
        )
    }

    #drawShell(ctx: DrawingContext): void {
        this.#box(
            ctx,
            897,
            543,
            116,
            538,
            21,
            this.#vertical(ctx, 543, 1081, STEEL)
        )
        ctx.beginPath()
        ctx.moveTo(1038, 299)
        ctx.lineTo(2432, 299)
        ctx.lineTo(2448, 280)
        ctx.lineTo(2502, 280)
        ctx.quadraticCurveTo(2540, 285, 2541, 317)
        ctx.lineTo(2541, 1122)
        ctx.lineTo(2553, 1152)
        ctx.bezierCurveTo(2546, 1283, 2521, 1292, 2445, 1298)
        ctx.lineTo(1040, 1298)
        ctx.bezierCurveTo(954, 1298, 947, 1261, 932, 1165)
        ctx.bezierCurveTo(901, 895, 905, 553, 949, 401)
        ctx.quadraticCurveTo(970, 299, 1038, 299)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 299, 1298, [
                [0, '#474751'],
                [0.05, '#383840'],
                [0.24, '#55545d'],
                [0.43, '#383841'],
                [0.65, '#2d2d35'],
                [0.84, '#41414a'],
                [1, '#282830'],
            ]),
            EDGE,
            5
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 986, 661, 108, 283, 'rgba(191, 188, 202, 0.35)')
        this.#radial(ctx, 1021, 661, 28, 141, 'rgba(201, 196, 205, 0.18)')
        this.#radial(ctx, 1710, 480, 750, 183, 'rgba(146, 143, 156, 0.24)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1056, 301)
        ctx.bezierCurveTo(998, 365, 980, 1090, 1037, 1296)
        ctx.moveTo(1085, 340)
        ctx.bezierCurveTo(1040, 465, 1024, 1025, 1050, 1128)
        ctx.quadraticCurveTo(1069, 1155, 1094, 1164)
        ctx.lineTo(1428, 1164)
        ctx.lineTo(1480, 1117)
        ctx.lineTo(1480, 906)
        ctx.moveTo(1468, 451)
        ctx.lineTo(1880, 451)
        ctx.moveTo(1479, 1053)
        ctx.lineTo(1881, 1053)
        ctx.moveTo(2495, 359)
        ctx.bezierCurveTo(2459, 611, 2472, 1093, 2442, 1298)
        this.#stroke(ctx, '#202129', 4)

        this.#polygon(
            ctx,
            [
                [1052, 516],
                [1173, 516],
                [1368, 721],
                [1375, 777],
                [1090, 908],
                [1051, 908],
            ],
            this.#horizontal(ctx, 1052, 1375, [
                [0, '#313139'],
                [0.28, '#212129'],
                [0.77, '#26262e'],
                [1, '#33343c'],
            ])
        )
        this.#polygon(
            ctx,
            [
                [1482, 468],
                [1875, 468],
                [1804, 598],
                [1604, 601],
                [1604, 616],
                [1559, 626],
                [1559, 654],
                [1482, 589],
            ],
            this.#vertical(ctx, 468, 650, [
                [0, '#1c1d24'],
                [1, '#33333c'],
            ])
        )
        this.#polygon(
            ctx,
            [
                [1482, 899],
                [1558, 849],
                [1558, 897],
                [1604, 899],
                [1604, 915],
                [1800, 917],
                [1871, 1038],
                [1482, 1038],
            ],
            this.#vertical(ctx, 851, 1038, [
                [0, '#34343e'],
                [1, '#23232b'],
            ])
        )
        this.#polygon(
            ctx,
            [
                [1050, 1077],
                [1260, 1066],
                [1466, 910],
                [1466, 1106],
                [1417, 1154],
                [1090, 1154],
                [1050, 1110],
            ],
            this.#vertical(ctx, 930, 1154, [
                [0, '#303039'],
                [1, '#24242c'],
            ])
        )

        this.#surface(
            ctx,
            DualInletSprayChamberBlock.#chamber,
            pipeGradient(ctx, 1800, 401, 2500, 1095, [
                [0, '#202532'],
                [0.33, '#141b26'],
                [0.69, '#202a36'],
                [1, '#303a46'],
            ]),
            '#171921',
            7
        )
        this.#surface(
            ctx,
            DualInletSprayChamberBlock.#inlet,
            pipeGradient(ctx, 820, 350, 1650, 1010, [
                [0, '#263642'],
                [0.25, '#1a2532'],
                [0.58, '#1b2634'],
                [1, '#344a59'],
            ]),
            '#1b1e27',
            6
        )
        ctx.strokeStyle = 'rgba(120, 128, 142, 0.38)'
        ctx.lineWidth = 13
        ctx.stroke(DualInletSprayChamberBlock.#chamber)
        ctx.stroke(DualInletSprayChamberBlock.#inlet)

        for (const x of [1131, 2106]) {
            this.#polygon(
                ctx,
                [
                    [x, 1212],
                    [x + 86, 1212],
                    [x + 89, 1258],
                    [x + 122, 1299],
                    [x + 122, 1387],
                    [x + 84, 1462],
                    [x, 1462],
                ],
                this.#horizontal(ctx, x, x + 122, [
                    [0, '#292a33'],
                    [0.37, '#40414b'],
                    [0.69, '#4b4b56'],
                    [0.71, '#23242c'],
                    [1, '#202129'],
                ])
            )
        }
    }

    #drawNozzle(ctx: DrawingContext, phase: number): void {
        ctx.beginPath()
        ctx.moveTo(1584, 633)
        ctx.lineTo(1620, 633)
        ctx.lineTo(1620, 654)
        ctx.lineTo(1648, 654)
        ctx.lineTo(1648, 865)
        ctx.lineTo(1620, 865)
        ctx.lineTo(1620, 880)
        ctx.lineTo(1584, 880)
        ctx.lineTo(1584, 851)
        ctx.lineTo(1628, 843)
        ctx.lineTo(1628, 675)
        ctx.lineTo(1584, 669)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1584, 1648, [
                [0, '#3c414b'],
                [0.5, '#4b515c'],
                [0.68, '#515862'],
                [0.71, '#727d8a'],
                [0.87, '#a0adb8'],
                [1, '#505661'],
            ]),
            '#222731',
            3.3
        )

        // A changing reflection follows the passing gas over the stationary collar.
        const glintY =
            756 + this.#wave(phase, 1.9) * 43 + this.#wave(phase, 3.1) * 11
        const glintStrength = 0.26 + this.#wave(phase, 2.7, 0.4) * 0.13
        ctx.save()
        ctx.clip()
        this.#radial(
            ctx,
            1629,
            glintY,
            31,
            48,
            `rgba(189, 230, 252, ${glintStrength})`
        )
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1648, 676)
        ctx.lineTo(1677, 676)
        ctx.quadraticCurveTo(1688, 676, 1694, 690)
        ctx.lineTo(1694, 836)
        ctx.quadraticCurveTo(1689, 849, 1678, 849)
        ctx.lineTo(1648, 849)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 676, 849, [
                [0, '#48505c'],
                [0.18, '#737e8c'],
                [0.34, '#828f9e'],
                [0.52, '#555f6c'],
                [0.7, '#414954'],
                [1, '#343944'],
            ]),
            '#1b2029',
            3.1
        )
        ctx.save()
        ctx.clip()
        this.#radial(
            ctx,
            1671,
            glintY + 8,
            35,
            34,
            `rgba(192, 229, 255, ${glintStrength * 0.68})`
        )

        // Project the ribs around the cylinder, showing only the half facing the viewer.
        const ribCount = 32
        const sleeveAngle = phase * FULL_TURN * 5
        const sleeveCenter = 762
        for (let index = 0; index < ribCount; index++) {
            const angle = sleeveAngle + (index * Math.PI * 2) / ribCount
            const facing = Math.cos(angle)
            if (facing <= 0) continue

            const y = sleeveCenter + 83 * Math.sin(angle)
            const turn = (sleeveCenter - y) * 0.13
            const visibility = Math.min(1, facing * 3)
            const rise = 1.5 + facing
            ctx.beginPath()
            ctx.moveTo(1649, y)
            ctx.lineTo(1677, y)
            ctx.quadraticCurveTo(1688, y, 1692, y + turn)
            this.#stroke(
                ctx,
                `rgba(24, 30, 40, ${0.92 * visibility})`,
                1.1 + 1.9 * facing
            )
            ctx.beginPath()
            ctx.moveTo(1651, y + rise)
            ctx.lineTo(1676, y + rise)
            ctx.quadraticCurveTo(1687, y + rise, 1690, y + rise + turn)
            const reflection =
                Math.max(0, 1 - Math.abs(y - glintY) / 43) * glintStrength
            this.#stroke(
                ctx,
                `rgba(191, 218, 238, ${(0.22 + reflection) * visibility})`,
                1.25
            )
        }
        ctx.restore()

        this.#polygon(
            ctx,
            [
                [1694, 688],
                [1717, 691],
                [1788, 729],
                [1788, 802],
                [1717, 841],
                [1694, 841],
            ],
            this.#vertical(ctx, 688, 841, [
                [0, '#4f515c'],
                [0.28, '#828795'],
                [0.46, '#535b68'],
                [0.65, '#343c46'],
                [1, '#4b515b'],
            ])
        )
        ctx.beginPath()
        ctx.moveTo(1717, 691)
        ctx.lineTo(1717, 840)
        this.#stroke(ctx, EDGE, 3.4)
    }

    #drawInletFlange(ctx: DrawingContext, side: SprayChamberPort): void {
        const { x, y } = PORTS[side]
        ctx.save()
        ctx.translate(x, y)

        ctx.beginPath()
        ctx.moveTo(36, -105)
        ctx.quadraticCurveTo(62, -105, 86, -94)
        ctx.bezierCurveTo(75, -57, 75, 56, 86, 91)
        ctx.quadraticCurveTo(63, 104, 36, 104)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, -105, 104, [
                [0, '#3b3b43'],
                [0.23, '#64636d'],
                [0.42, '#55545e'],
                [0.77, '#31313a'],
                [1, '#3f3f47'],
            ]),
            EDGE,
            3.6
        )
        ctx.beginPath()
        ctx.moveTo(82, -91)
        ctx.bezierCurveTo(71, -53, 71, 54, 82, 88)
        this.#stroke(ctx, 'rgba(128, 134, 149, 0.37)', 2)

        for (const dy of [-115, -24, 53, 113]) {
            this.#box(
                ctx,
                34,
                dy - 13,
                23,
                26,
                7,
                this.#vertical(ctx, dy - 13, dy + 13, [
                    [0, '#676771'],
                    [0.25, '#7b7a84'],
                    [0.37, '#575660'],
                    [1, '#303038'],
                ]),
                2.8
            )
        }
        for (const dy of [-72, 82]) {
            ctx.beginPath()
            ctx.ellipse(50, dy, 7, 8, 0, 0, FULL_TURN)
            this.#paint(ctx, '#45444e', EDGE, 2.6)
        }

        this.#box(
            ctx,
            0,
            -143,
            41,
            286,
            4,
            this.#vertical(
                ctx,
                -143,
                143,
                shadeFlangeStops(INLET_RIM_STOPS, this.#flangeIntensity(side))
            ),
            3.5
        )
        ctx.beginPath()
        ctx.moveTo(35, -135)
        ctx.lineTo(35, 135)
        this.#stroke(ctx, 'rgba(186, 190, 202, 0.35)', 2)
        ctx.restore()
    }

    #drawInletFlow(ctx: DrawingContext, phase: number): void {
        ctx.save()
        ctx.clip(DualInletSprayChamberBlock.#inlet)
        const current = pipeGradient(ctx, 805, 0, 1650, 0, [
            [0, 'rgba(152, 206, 230, 0.075)'],
            [0.31, 'rgba(155, 216, 244, 0.18)'],
            [0.68, 'rgba(160, 219, 248, 0.28)'],
            [1, 'rgba(187, 230, 251, 0.18)'],
        ])
        for (const channel of DualInletSprayChamberBlock.#channels) {
            for (let index = 0; index < 8; index++) {
                const travel = this.#travel(phase, 0.47, index / 8)
                const [x, y, squeeze] =
                    channel[Math.floor(travel * (channel.length - 1))]
                const opacity = Math.sin(Math.PI * travel) * 0.19
                this.#radial(
                    ctx,
                    x,
                    y + this.#wave(phase, 2, index * 1.4) * 29 * squeeze,
                    109,
                    49,
                    `rgba(156, 220, 249, ${opacity})`
                )
            }
            for (let band = 0; band < 13; band++) {
                const frequency = 0.014 + (band % 4) * 0.002
                const speed = 235 + (band % 5) * 36
                const offset = (band - 6) * 12.6
                const soft = band % 3 === 0
                ctx.beginPath()
                for (const [x, centerY, squeeze] of channel) {
                    const y =
                        centerY +
                        squeeze *
                            (offset +
                                this.#wave(
                                    phase,
                                    -speed * frequency,
                                    x * frequency + band * 1.37
                                ) *
                                    (14 + (band % 4) * 4) +
                                this.#wave(
                                    phase,
                                    -speed * 0.032,
                                    x * 0.032 + band * 1.74
                                ) *
                                    7)
                    ctx.lineTo(x, y)
                }
                ctx.lineCap = 'round'
                if (soft) {
                    this.#stroke(ctx, 'rgba(133, 200, 233, 0.027)', 78)
                    this.#stroke(ctx, 'rgba(142, 204, 234, 0.045)', 57)
                    this.#stroke(ctx, 'rgba(156, 218, 248, 0.07)', 32)
                }
                this.#stroke(ctx, current, soft ? 10 : 2.4 + (band % 4))
            }
        }
        this.#radial(ctx, 1587, 758, 136, 89, 'rgba(142, 210, 247, 0.26)')
        ctx.restore()
    }

    #drawSpray(ctx: DrawingContext, phase: number): void {
        ctx.save()
        ctx.clip(DualInletSprayChamberBlock.#chamber)
        // A dense core breaks up into a wider, softer cloud downstream.
        for (let layer = 0; layer < 9; layer++) {
            const progress = layer / 8
            const x = 1807 + layer * 73
            const y =
                764 + this.#wave(phase, 2.1, -layer * 0.67) * 14 * progress
            this.#radial(
                ctx,
                x,
                y,
                73 + layer * 16,
                33 + layer * 29,
                `rgba(143, 203, 236, ${0.26 - progress * 0.17})`
            )
        }
        this.#radial(ctx, 1812, 765, 63, 48, 'rgba(209, 238, 252, 0.64)')
        this.#radial(ctx, 1870, 765, 132, 67, 'rgba(212, 241, 255, 0.48)')
        this.#radial(ctx, 1968, 768, 181, 133, 'rgba(182, 226, 250, 0.36)')
        this.#radial(ctx, 2091, 767, 217, 191, 'rgba(156, 211, 241, 0.24)')
        for (let index = 0; index < 11; index++) {
            const age = this.#travel(phase, 0.58, index / 11)
            const swell = 1 - (1 - age) ** 1.6
            const x = 1810 + 669 * swell
            const y = 765 + Math.sin(index * 2.4 + 2 * age) * 230 * swell
            const opacity = Math.sin(Math.PI * age) * (1 - 0.45 * age) * 0.23
            this.#radial(
                ctx,
                x,
                y,
                57 + age * 100,
                31 + age * 116,
                `rgba(171, 222, 247, ${opacity})`
            )
        }
        this.#radial(ctx, 2460, 770, 102, 335, 'rgba(119, 170, 199, 0.19)')

        // Particle positions depend on age, so movement stays consistent at any frame rate.
        for (const drop of DualInletSprayChamberBlock.#droplets) {
            const age = this.#travel(phase, drop.speed * 0.75, drop.offset)
            const distance = 720 * age * (1.25 - 0.25 * age)
            const x = 1785 + distance
            const y =
                764 +
                distance * drop.angle +
                Math.sin(drop.drift + age * 7.2) * (6 + age * 37) +
                this.#wave(phase, 2.1, -age * 6.3) * age * 18
            const opacity =
                drop.brightness * Math.min(1, age * 28) * (1 - age) ** 0.8
            const radius = drop.size * (0.72 + 0.71 * age)
            ctx.fillStyle = `rgba(205, 236, 254, ${opacity})`
            ctx.beginPath()
            ctx.ellipse(
                x,
                y,
                radius * (2.4 - age),
                radius,
                drop.angle * 0.59,
                0,
                Math.PI * 2
            )
            ctx.fill()
        }
        ctx.restore()
    }
}

export interface DualInletSprayChamberBlock extends OwnOptionAccessors<
    DualInletSprayChamberBlockOptions,
    PipeJoinOptions
> {}
