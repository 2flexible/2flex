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

export interface CappedExhaustPipeBlockOptions extends PipeJoinOptions {
    /** Whether the exhaust wisps are moving. */
    running?: boolean
    /** Position in the exhaust animation loop, from 0 to 1. */
    phase?: number
    /** Shows the inlet highlight while previewing a possible join. */
    showPorts?: boolean
    /** Preview brightness adjustment from -1 to 1 for the inlet flange. */
    leftFlangeHighlightIntensity?: number
    /** Stable identity for restoring connections to the inlet. */
    endpointId?: string
}

const DESIGN_LEFT = 804
const DESIGN_TOP = -230
const DESIGN_WIDTH = 1446
const DESIGN_HEIGHT = 1570
const INLET_X = 806
const INLET_Y = 1149
const DEFAULT_WIDTH = 230
const EXHAUST_LOOP_DURATION = 63_000
const OUTLINE = '#121116'

const INLET_LIGHTING = { start: [0, 1012], end: [0, 1282] } as const
const INLET_STEEL: GradientStop[] = [
    [0, '#39373e'],
    [0.12, '#5e5a62'],
    [0.25, '#666268'],
    [0.47, '#535057'],
    [0.715, '#444148'],
    [0.72, '#302e34'],
    [0.91, '#2c2930'],
    [1, '#35333a'],
]

type DrawingContext = OffscreenCanvasRenderingContext2D

/** Draws a rain-capped exhaust stack with animated wisps and a joinable inlet. */
export class CappedExhaustPipeBlock extends PipeJoinBlock<CappedExhaustPipeBlockOptions> {
    #animation?: string
    #running = false

    constructor(options: CappedExhaustPipeBlockOptions) {
        super(options)

        this.addProperty('leftFlangeHighlightIntensity', undefined)

        this.addProperty('phase', 0)
        this.addProperty(
            'running',
            true,
            false,
            (block: CappedExhaustPipeBlock, running) =>
                block.#setRunning(running)
        )
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
        this.phase(options.phase ?? 0)
        this.running(options.running ?? true)
    }

    /** Returns the inlet side of the exhaust pipe. */
    pipeSides(): readonly ['left'] {
        return ['left']
    }

    /** Returns the outer inlet flange center in canvas coordinates. */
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

    /** Returns the inlet flange center and its outward angle. */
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
        context.lineJoin = 'round'
        this.#drawExhaust(context, this.#normalizedPhase())
        this.#drawInlet(context)
        this.#drawHorizontalPipe(context)
        this.#drawElbow(context)
        this.#drawStack(context)
        this.#drawHood(context)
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
            duration: EXHAUST_LOOP_DURATION,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #paint(
        ctx: DrawingContext,
        fill: CanvasGradient | string,
        outline: string,
        width: number
    ): void {
        ctx.fillStyle = fill
        ctx.fill()
        ctx.strokeStyle = outline
        ctx.lineWidth = width
        ctx.stroke()
    }

    #vertical(
        ctx: DrawingContext,
        top: number,
        bottom: number,
        stops: GradientStop[]
    ): CanvasGradient {
        return pipeGradient(ctx, 0, top, 0, bottom, stops)
    }

    #drawExhaust(ctx: DrawingContext, phase: number) {
        function mist(
            x: number,
            y: number,
            width: number,
            height: number,
            angle: number,
            opacity: number
        ) {
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(angle)
            ctx.scale(width, height)
            const shade = ctx.createRadialGradient(-0.17, 0.12, 0, 0, 0, 1)
            shade.addColorStop(0, `rgba(105, 104, 112, ${opacity})`)
            shade.addColorStop(0.45, `rgba(133, 132, 139, ${opacity * 0.62})`)
            shade.addColorStop(0.77, `rgba(159, 158, 164, ${opacity * 0.22})`)
            shade.addColorStop(1, 'rgba(159, 158, 164, 0)')
            ctx.fillStyle = shade
            ctx.fillRect(-1, -1, 2, 2)
            ctx.restore()
        }

        // The two streams start inside the mouth and spread as the cap deflects them.
        for (const side of [-1, 1]) {
            // A thin column at the mouth connects the moving puffs to their source.
            mist(1783 + side * 67, 283, 41, 55, -side * 0.4, 0.16)
            mist(1783 + side * 107, 257, 53, 36, -side * 0.28, 0.09)

            const puffCount = 12
            const cycles = side === 1 ? 9 : 10
            const travel = phase * cycles + (side === 1 ? 0.38 : 0.04)
            const seedsPerLoop = cycles * puffCount
            const cycle = Math.floor(travel * puffCount)
            const youngestAge = travel * puffCount - cycle
            for (let index = puffCount - 1; index >= 0; index--) {
                const age = (youngestAge + index) / puffCount
                const puff =
                    (((cycle - index) % seedsPerLoop) + seedsPerLoop) %
                    seedsPerLoop
                const seed = puff * 2.39996
                const spread = 1 - Math.exp(-5 * age)
                const turbulence =
                    Math.sin(seed) * 25 + Math.sin(seed + 9 * age) * 29
                const x =
                    1783 +
                    side * (43 + 166 * spread) +
                    age * age * 144 +
                    age * turbulence
                const y =
                    310 - 550 * age ** 1.13 + 22 * spread * Math.sin(seed * 1.3)
                const radius = (30 + 99 * age) * (0.88 + 0.22 * Math.cos(seed))
                const fade = Math.min(1, age * 26) * (1 - age) ** 1.42
                const opacity = fade * (side === 1 ? 0.36 : 0.27)
                const angle =
                    side * 0.42 * (1 - age) + 0.3 * Math.sin(seed + age * 6)

                mist(x, y, radius, radius * 0.77, angle, opacity)
                mist(
                    x + radius * 0.47 * Math.sin(seed),
                    y - radius * 0.35,
                    radius * 0.68,
                    radius * 0.63,
                    angle,
                    opacity * 0.46
                )
            }
        }
    }

    #drawInlet(ctx: DrawingContext) {
        const preview = this.showPorts() && pipePortPreview(this, 'left')
        drawBeveledPipeFlange(
            ctx,
            {
                x: INLET_X,
                y: INLET_Y,
                angle: Math.PI,
                half: 187.5,
                depth: 132,
                neckHalf: 135,
            },
            INLET_STEEL,
            -1,
            preview ? (this.leftFlangeHighlightIntensity() ?? 0.34) : 0,
            INLET_STEEL,
            INLET_LIGHTING
        )
    }

    #drawHorizontalPipe(ctx: DrawingContext) {
        ctx.beginPath()
        ctx.moveTo(935, 1012)
        ctx.lineTo(1517, 1012)
        ctx.lineTo(1517, 1282)
        ctx.lineTo(934, 1282)
        ctx.bezierCurveTo(908, 1282, 907, 1012, 935, 1012)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(
                ctx,
                ...INLET_LIGHTING.start,
                ...INLET_LIGHTING.end,
                INLET_STEEL
            ),
            OUTLINE,
            3.5
        )

        ctx.beginPath()
        ctx.moveTo(942, 1054)
        ctx.quadraticCurveTo(1210, 1051, 1498, 1054)
        ctx.lineTo(1498, 1079)
        ctx.quadraticCurveTo(1235, 1083, 941, 1079)
        ctx.bezierCurveTo(921, 1079, 921, 1055, 942, 1054)
        ctx.closePath()
        ctx.fillStyle = '#8a868e'
        ctx.fill()

        ctx.beginPath()
        for (const [x, y] of [
            [990, 1040],
            [985, 1138],
            [988, 1224],
            [1046, 1138],
        ]) {
            ctx.roundRect(x, y, 16, 34, 7)
        }
        this.#paint(ctx, '#4c494f', OUTLINE, 3)

        const coupling = this.#vertical(ctx, 990, 1304, [
            [0, '#4a464e'],
            [0.117, '#5c585f'],
            [0.122, '#918c94'],
            [0.224, '#8d8990'],
            [0.229, '#575359'],
            [0.54, '#454148'],
            [0.782, '#454149'],
            [0.787, '#333038'],
            [1, '#333138'],
        ])
        ctx.beginPath()
        ctx.moveTo(1015, 990)
        ctx.lineTo(1055, 990)
        ctx.bezierCurveTo(1072, 990, 1074, 1007, 1070, 1012)
        ctx.lineTo(1066, 1012)
        ctx.bezierCurveTo(1051, 1036, 1047, 1248, 1067, 1281)
        ctx.lineTo(1071, 1281)
        ctx.quadraticCurveTo(1069, 1305, 1055, 1305)
        ctx.lineTo(1014, 1305)
        ctx.bezierCurveTo(987, 1305, 985, 990, 1015, 990)
        ctx.closePath()
        this.#paint(ctx, coupling, OUTLINE, 3.5)

        ctx.beginPath()
        ctx.moveTo(1038, 990)
        ctx.bezierCurveTo(1018, 992, 1010, 1262, 1038, 1305)
        ctx.strokeStyle = OUTLINE
        ctx.lineWidth = 3
        ctx.stroke()
    }

    #drawElbow(ctx: DrawingContext) {
        ctx.beginPath()
        ctx.moveTo(1511, 1011)
        ctx.lineTo(1549, 1011)
        ctx.bezierCurveTo(1629, 1010, 1654, 966, 1655, 897)
        ctx.lineTo(1909, 897)
        ctx.bezierCurveTo(1908, 1114, 1812, 1285, 1511, 1285)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1550, 997, 1920, 1171, [
                [0, '#3f3c43'],
                [0.22, '#615c65'],
                [0.45, '#514d55'],
                [0.67, '#36343b'],
                [1, '#29282d'],
            ]),
            OUTLINE,
            3.8
        )

        ctx.beginPath()
        ctx.moveTo(1514, 1207)
        ctx.bezierCurveTo(1608, 1207, 1653, 1206, 1724, 1159)
        ctx.bezierCurveTo(1826, 1095, 1839, 1007, 1844, 898)
        ctx.lineTo(1907, 898)
        ctx.bezierCurveTo(1906, 1114, 1812, 1283, 1514, 1283)
        ctx.closePath()
        ctx.fillStyle = 'rgba(26, 24, 32, 0.44)'
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(1568, 1057)
        ctx.bezierCurveTo(1632, 1043, 1691, 1007, 1707, 942)
        ctx.bezierCurveTo(1715, 916, 1724, 920, 1722, 946)
        ctx.bezierCurveTo(1715, 1005, 1660, 1069, 1607, 1073)
        ctx.bezierCurveTo(1564, 1078, 1534, 1070, 1568, 1057)
        ctx.closePath()
        ctx.fillStyle = '#8b878f'
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(1522, 1149)
        ctx.bezierCurveTo(1714, 1154, 1782, 1034, 1784, 898)
        ctx.strokeStyle = OUTLINE
        ctx.lineWidth = 3
        ctx.stroke()

        for (const [x, y] of [
            [1546, 1165],
            [1740, 1088],
            [1800, 918],
        ]) {
            ctx.beginPath()
            ctx.arc(x, y, 5.2, 0, Math.PI * 2)
            this.#paint(ctx, '#56525a', OUTLINE, 3)
        }

        ctx.beginPath()
        ctx.moveTo(1468, 1012)
        ctx.lineTo(1482, 998)
        ctx.quadraticCurveTo(1498, 996, 1515, 997)
        ctx.quadraticCurveTo(1522, 997, 1522, 1005)
        ctx.bezierCurveTo(1528, 1090, 1528, 1224, 1521, 1290)
        ctx.quadraticCurveTo(1520, 1297, 1514, 1298)
        ctx.lineTo(1483, 1298)
        ctx.lineTo(1468, 1282)
        ctx.bezierCurveTo(1475, 1214, 1474, 1084, 1468, 1012)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 997, 1298, [
                [0, '#4e4a52'],
                [0.136, '#625d64'],
                [0.141, '#96919a'],
                [0.244, '#89858c'],
                [0.25, '#615b63'],
                [0.56, '#49464e'],
                [0.74, '#454049'],
                [0.745, '#343137'],
                [1, '#2e2b33'],
            ]),
            OUTLINE,
            3.5
        )
        ctx.beginPath()
        ctx.moveTo(1482, 998)
        ctx.bezierCurveTo(1488, 1086, 1488, 1226, 1482, 1297)
        ctx.strokeStyle = OUTLINE
        ctx.lineWidth = 3
        ctx.stroke()
    }

    #drawStack(ctx: DrawingContext) {
        const stops: GradientStop[] = [
            [0, '#4b474e'],
            [0.18, '#58545c'],
            [0.183, '#88858a'],
            [0.3, '#929094'],
            [0.304, '#6d696f'],
            [0.47, '#615d65'],
            [0.745, '#47444b'],
            [0.749, '#343137'],
            [0.94, '#302f34'],
            [1, '#38363d'],
        ]
        ctx.beginPath()
        ctx.moveTo(1662, 373)
        ctx.quadraticCurveTo(1783, 349, 1902, 373)
        ctx.lineTo(1902, 858)
        ctx.quadraticCurveTo(1780, 872, 1662, 858)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1662, 0, 1902, 0, stops),
            OUTLINE,
            3.5
        )

        // Curved ends show the raised lips of each collar.
        const collar = (
            left: number,
            right: number,
            top: number,
            height: number,
            crown: number,
            sag: number
        ) => {
            const middle = (left + right) / 2
            ctx.beginPath()
            ctx.moveTo(left, top + crown)
            ctx.bezierCurveTo(
                left,
                top - crown / 3,
                middle + 60,
                top - crown / 3,
                right - 8,
                top + crown * 0.67
            )
            ctx.quadraticCurveTo(right, top + crown, right, top + crown + 5)
            ctx.lineTo(right, top + height - 6)
            ctx.quadraticCurveTo(right, top + height, right - 6, top + height)
            ctx.quadraticCurveTo(
                middle,
                top + height + sag,
                left + 6,
                top + height
            )
            ctx.quadraticCurveTo(left, top + height, left, top + height - 6)
            ctx.closePath()
            this.#paint(
                ctx,
                pipeGradient(ctx, left, 0, right, 0, stops),
                OUTLINE,
                3.2
            )
        }

        collar(1651, 1912, 560, 20, 9, -22)
        collar(1651, 1912, 524, 49, 20, -26)
        collar(1653, 1910, 839, 23, 5, 8)
        collar(1643, 1920, 853, 42, 5, 10)
    }

    #drawHood(ctx: DrawingContext) {
        ctx.beginPath()
        ctx.ellipse(1785, 185, 199, 32, 0, 0, Math.PI * 2)
        this.#paint(
            ctx,
            this.#vertical(ctx, 154, 217, [
                [0, '#25232a'],
                [0.54, '#343137'],
                [1, '#565359'],
            ]),
            OUTLINE,
            3.2
        )

        for (const [top, foot, flip] of [
            [1623, 1656, 1],
            [1944, 1910, -1],
        ]) {
            ctx.beginPath()
            ctx.moveTo(top, 171)
            ctx.lineTo(top + flip * 22, 168)
            ctx.lineTo(foot + flip * 18, 306)
            ctx.lineTo(foot + flip * 10, 355)
            ctx.quadraticCurveTo(foot - flip * 4, 359, foot - flip * 4, 350)
            ctx.lineTo(foot - flip * 4, 303)
            ctx.closePath()
            this.#paint(
                ctx,
                pipeGradient(ctx, top, 206, top + flip * 40, 197, [
                    [0, '#29272e'],
                    [0.43, '#555159'],
                    [0.53, '#444149'],
                    [1, '#252329'],
                ]),
                OUTLINE,
                3
            )
        }

        ctx.beginPath()
        ctx.moveTo(1660, 307)
        ctx.bezierCurveTo(1691, 284, 1864, 283, 1903, 306)
        ctx.quadraticCurveTo(1907, 309, 1907, 317)
        ctx.lineTo(1907, 382)
        ctx.quadraticCurveTo(1907, 390, 1900, 388)
        ctx.quadraticCurveTo(1784, 361, 1666, 388)
        ctx.quadraticCurveTo(1659, 390, 1659, 381)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1659, 0, 1907, 0, [
                [0, '#48444b'],
                [0.15, '#59555b'],
                [0.154, '#827d86'],
                [0.27, '#8e8a90'],
                [0.274, '#6b666c'],
                [0.5, '#565159'],
                [0.77, '#444147'],
                [0.774, '#2f2c32'],
                [1, '#2e2b31'],
            ]),
            OUTLINE,
            3.5
        )

        ctx.beginPath()
        ctx.moveTo(1659, 381)
        ctx.quadraticCurveTo(1777, 354, 1907, 381)
        ctx.strokeStyle = OUTLINE
        ctx.lineWidth = 3
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(1762, 160)
        ctx.lineTo(1804, 161)
        ctx.lineTo(1803, 341)
        ctx.quadraticCurveTo(1803, 348, 1797, 348)
        ctx.lineTo(1769, 348)
        ctx.quadraticCurveTo(1763, 348, 1763, 342)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 162, 348, [
                [0, '#2b282e'],
                [0.33, '#2d2b31'],
                [0.42, '#434049'],
                [1, '#55515a'],
            ]),
            OUTLINE,
            3.5
        )

        ctx.beginPath()
        ctx.moveTo(1586, 182)
        ctx.bezierCurveTo(1651, 122, 1720, 107, 1784, 107)
        ctx.bezierCurveTo(1868, 107, 1946, 138, 1983, 182)
        ctx.quadraticCurveTo(1988, 189, 1980, 191)
        ctx.bezierCurveTo(1910, 155, 1661, 155, 1589, 193)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1586, 171, 1984, 127, [
                [0, '#3d3a40'],
                [0.28, '#655f67'],
                [0.51, '#514d54'],
                [0.74, '#3f3b43'],
                [1, '#302d34'],
            ]),
            OUTLINE,
            3.5
        )

        ctx.beginPath()
        ctx.moveTo(1631, 169)
        ctx.bezierCurveTo(1685, 139, 1718, 117, 1768, 109)
        ctx.bezierCurveTo(1727, 121, 1708, 143, 1681, 162)
        ctx.closePath()
        ctx.fillStyle = 'rgba(197, 190, 197, 0.39)'
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(1800, 109)
        ctx.bezierCurveTo(1878, 111, 1943, 143, 1974, 174)
        ctx.quadraticCurveTo(1934, 163, 1894, 161)
        ctx.quadraticCurveTo(1842, 120, 1800, 109)
        ctx.closePath()
        ctx.fillStyle = 'rgba(24, 22, 30, 0.39)'
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(1587, 182)
        ctx.bezierCurveTo(1679, 145, 1882, 145, 1984, 183)
        ctx.strokeStyle = OUTLINE
        ctx.lineWidth = 2.6
        ctx.stroke()
    }
}

export interface CappedExhaustPipeBlock extends OwnOptionAccessors<
    CappedExhaustPipeBlockOptions,
    PipeJoinOptions
> {}
