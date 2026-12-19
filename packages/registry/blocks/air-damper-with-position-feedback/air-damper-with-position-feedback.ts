import {
    PipeJoinBlock,
    type PipeJoinOptions,
    type PipePortId,
    type PipeFlange,
} from '../utilities/PipeEndpoints'
import { type OwnOptionAccessors } from '@2flexible/2flex'
import { drawStaticLayer } from '../utilities/ArtworkCache'
import {
    drawBeveledPipeFlange,
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface AirDamperBlockOptions extends PipeJoinOptions {
    /** Manual blade position from 0 (closed) to 1 (open). */
    damperPosition?: number
    /** Whether airflow and any automatic blade cycle are moving. */
    running?: boolean
    /** Whether the damper automatically opens and closes. */
    cycling?: boolean
    /** Position in the animation loop, from 0 to 1. */
    phase?: number
}

const DESIGN_LEFT = -246
const DESIGN_TOP = 54
const DESIGN_WIDTH = 3338
const DESIGN_HEIGHT = 1456
const DRAWING_BOUNDS = {
    x: DESIGN_LEFT,
    y: DESIGN_TOP,
    width: DESIGN_WIDTH,
    height: DESIGN_HEIGHT,
}
const DEFAULT_WIDTH = 416
const LOOP_SECONDS = 44
const REFERENCE_TIME_SPAN = LOOP_SECONDS / 1.65
const DEMO_OPEN_HOLD = 500
const DEMO_TRAVEL_TIME = 1550
const DEMO_CLOSED_HOLD = 800
const DEMO_REOPEN = DEMO_OPEN_HOLD + DEMO_TRAVEL_TIME + DEMO_CLOSED_HOLD
const DEMO_DURATION = DEMO_REOPEN + DEMO_TRAVEL_TIME
const PIVOT_X = 1532
const PIVOT_Y = 795
const HALF_BLADE = 397
const AIR_LAYER_SCALE = 0.4
const AIR_LAYER_LEFT = 1040
const AIR_LAYER_TOP = 400
const PIPE_CENTER_Y = 800
const DUCT_CENTER_X = 1423
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string
type BladeGeometry = {
    angle: number
    reachX: number
    reachY: number
    clearance: number
    flow: number
}

const GRAPHITE: GradientStop[] = [
    [0, '#323238'],
    [0.17, '#414147'],
    [0.36, '#5c5c64'],
    [0.58, '#414147'],
    [0.79, '#303036'],
    [1, '#25252b'],
]
const PIPE_STEEL: GradientStop[] = [
    [0, '#323235'],
    [0.12, '#48484a'],
    [0.3, '#595957'],
    [0.49, '#454547'],
    [0.72, '#2a2a2e'],
    [0.88, '#232328'],
    [1, '#323238'],
]
const FLANGE_STEEL: GradientStop[] = [
    [0, '#323237'],
    [0.12, '#444449'],
    [0.29, '#6b6b70'],
    [0.44, '#535359'],
    [0.73, '#303035'],
    [0.89, '#27272d'],
    [1, '#37373d'],
]
const ACTUATOR_METAL: GradientStop[] = [
    [0, '#292930'],
    [0.13, '#4d4d55'],
    [0.28, '#59595f'],
    [0.57, '#38383e'],
    [0.79, '#505057'],
    [1, '#29292f'],
]

const SILVER: GradientStop[] = [
    [0, '#474751'],
    [0.16, '#70707a'],
    [0.36, '#b9b8bf'],
    [0.61, '#76767e'],
    [0.83, '#4c4c55'],
    [1, '#585861'],
]

/** Draws an air damper with a moving blade, airflow, and position feedback. */
export class AirDamperBlock extends PipeJoinBlock<AirDamperBlockOptions> {
    static #shell = new Path2D(
        'M454 300 H2389 C2501 300 2540 433 2540 798 C2540 1138 2510 1299 2402 1299 H449 C352 1299 306 1200 306 826 C306 481 329 312 454 300 Z'
    )
    static #openingRim = new Path2D(
        'M528 399 H2348 Q2368 490 2381 810 Q2382 819 2374 825 L2265 926 Q2259 933 2256 958 L2249 1007 L2143 1023 Q2133 1025 2128 1037 L2094 1118 L1979 1187 Q1973 1191 1964 1191 H907 Q894 1190 881 1184 L793 1126 Q779 1115 771 1101 L733 1051 L652 1010 L647 936 L543 828 Q535 820 535 809 L531 758 L484 566 Z'
    )
    static #opening = new Path2D(
        'M544 420 H2335 Q2354 488 2364 807 L2251 918 Q2244 925 2242 946 L2235 990 L2133 1005 Q2118 1009 2111 1025 L2080 1104 L1970 1170 H901 L804 1109 L747 1037 L668 997 L663 928 L552 809 L548 753 L505 566 Z'
    )
    static #passage = new Path2D(
        'M1111 419 H2390 V1190 H1110 C1073 1050 1061 605 1111 419 Z'
    )
    static #bladeFace = new Path2D('M-29 -380 H27 V380 H-29 Z')
    static #bladeRim = new Path2D(
        'M-34 -386 Q-34 -397 -23 -397 H22 Q34 -397 34 -386 V-367 H-34 Z M-34 367 H34 V386 Q34 397 22 397 H-23 Q-34 397 -34 386 Z'
    )
    static #bladeBrackets = new Path2D(
        'M-36 -48 H-27 V48 H-36 Q-43 48 -43 42 V-42 Q-43 -48 -36 -48 Z M29 -48 H36 Q43 -48 43 -42 V42 Q43 48 36 48 H29 Z'
    )

    static #wisps = Array.from({ length: 27 }, (_, index) => ({
        offset: ((index * 29) % 31) / 31,
        lane: ((index * 19) % 29) / 28,
        width: 7 + ((index * 13) % 23),
        length: 215 + ((index * 61) % 475),
        speed: 0.8 + ((index * 11) % 17) / 32,
    }))

    #animation?: string
    #running = false
    #airLayer?: { canvas: OffscreenCanvas; context: DrawingContext }
    #airFrame?: { phase: number; angle: number; upstream: Path2D }

    constructor(options: AirDamperBlockOptions) {
        super(options)
        this.addProperty('damperPosition', 0.45)
        this.addProperty('cycling', false)
        this.addProperty('phase', 0)
        this.addProperty(
            'running',
            true,
            false,
            (block: AirDamperBlock, running) => block.#setRunning(running)
        )
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
        this.phase(options.phase ?? 0)
        this.running(options.running ?? true)
    }

    /** Returns the displayed position, including the automatic cycle. */
    currentPosition(): number {
        if (!this.cycling()) return this.#clampPosition(this.damperPosition())
        const elapsed =
            (this.#normalizedPhase() * LOOP_SECONDS * 1000) % DEMO_DURATION
        if (elapsed < DEMO_REOPEN)
            return (
                1 -
                this.#smoothstep(0, DEMO_TRAVEL_TIME, elapsed - DEMO_OPEN_HOLD)
            )
        return this.#smoothstep(0, DEMO_TRAVEL_TIME, elapsed - DEMO_REOPEN)
    }

    /** Stops the automatic cycle and sets the blade and both feedback indicators. */
    setPosition(position: number): void {
        this.set({
            cycling: false,
            damperPosition: this.#clampPosition(position),
        })
    }

    /** Closes the automatic or open damper, or opens a closed damper. */
    togglePosition(): void {
        this.setPosition(this.cycling() || this.currentPosition() > 0 ? 0 : 1)
    }

    pipeSides(): readonly PipePortId[] {
        return ['left', 'right']
    }

    pipeFlange(side: PipePortId): PipeFlange {
        const ports: Partial<Record<PipePortId, PipeFlange>> = {
            left: { x: -240, y: PIPE_CENTER_Y, angle: Math.PI },
            right: { x: DUCT_CENTER_X * 2 + 240, y: PIPE_CENTER_Y, angle: 0 },
        }
        const flange = ports[side]
        if (!flange)
            throw new RangeError(`[2flex] This block has no ${side} flange.`)
        return this.designFlange(
            {
                x: DESIGN_LEFT,
                y: DESIGN_TOP,
                width: DESIGN_WIDTH,
                height: DESIGN_HEIGHT,
            },
            flange
        )
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context || this.width() <= 0 || this.height() <= 0) return

        const position = this.currentPosition()
        const angle = position * 1.29
        const reachX = Math.sin(angle) * HALF_BLADE
        const reachY = Math.cos(angle) * HALF_BLADE + 34 * Math.sin(angle)
        const clearance = Math.max(0, PIVOT_Y - 421 - reachY)
        const flow = this.#smoothstep(0, 232, clearance)

        context.save()
        context.translate(this.x(), this.y())
        context.scale(
            this.width() / DESIGN_WIDTH,
            this.height() / DESIGN_HEIGHT
        )
        context.translate(-DESIGN_LEFT, -DESIGN_TOP)
        drawStaticLayer(
            this,
            context,
            'duct',
            DRAWING_BOUNDS,
            (artwork) => this.#drawDuct(artwork),
            `${this.flangePreviewIntensity('left')}:${this.flangePreviewIntensity('right')}`
        )
        this.#drawAirflow(context, this.#normalizedPhase(), {
            angle,
            reachX,
            reachY,
            clearance,
            flow,
        })
        this.#drawBlade(context, angle)
        this.#drawControls(context, position)
        context.restore()
    }

    #clampPosition(position: number): number {
        return Number.isFinite(position)
            ? Math.min(1, Math.max(0, position))
            : 0.45
    }

    #getAirLayer(): { canvas: OffscreenCanvas; context: DrawingContext } {
        if (!this.#airLayer) {
            const canvas = new OffscreenCanvas(560, 320)
            const context = canvas.getContext('2d')
            if (!context)
                throw new Error(
                    '[2flex] The damper airflow needs a 2D context.'
                )
            this.#airLayer = { canvas, context }
        }
        return this.#airLayer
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
        const path = new Path2D()
        path.roundRect(x, y, width, height, radius)
        this.#shape(ctx, path, fill, line)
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
        const path = new Path2D()
        path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        this.#shape(ctx, path, fill, line)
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

    #shape(
        ctx: DrawingContext,
        path: Path2D,
        fill: Fill,
        width = 4,
        border = EDGE
    ): void {
        ctx.fillStyle = fill
        ctx.fill(path)
        this.#stroke(ctx, path, border, width)
    }

    #text(
        ctx: DrawingContext,
        word: string,
        x: number,
        y: number,
        size: number,
        color: string,
        weight = 500
    ): void {
        ctx.font = `${weight} ${size}px system-ui, sans-serif`
        ctx.fillStyle = color
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(word, x, y)
    }

    #drawPipe(ctx: DrawingContext, side: PipePortId): void {
        const top = PIPE_CENTER_Y - 186
        const bottom = PIPE_CENTER_Y + 186
        this.#box(
            ctx,
            -134,
            top,
            414,
            bottom - top,
            3,
            this.#vertical(ctx, top, bottom, PIPE_STEEL)
        )
        drawBeveledPipeFlange(
            ctx,
            {
                x: -240,
                y: PIPE_CENTER_Y,
                angle: Math.PI,
                half: 252,
                depth: 168,
                neckHalf: 186,
                collarHalf: 196,
                drawNeck: false,
            },
            PIPE_STEEL,
            -1,
            this.flangePreviewIntensity(side),
            FLANGE_STEEL,
            { start: [0, PIPE_CENTER_Y - 252], end: [0, PIPE_CENTER_Y + 252] }
        )

        this.#box(
            ctx,
            228,
            top - 9,
            60,
            bottom - top + 18,
            10,
            this.#vertical(ctx, top - 9, bottom + 9, FLANGE_STEEL)
        )
        this.#box(
            ctx,
            272,
            PIPE_CENTER_Y - 273,
            84,
            546,
            13,
            this.#vertical(
                ctx,
                PIPE_CENTER_Y - 273,
                PIPE_CENTER_Y + 273,
                FLANGE_STEEL
            )
        )
    }

    #drawDuct(ctx: DrawingContext): void {
        this.#shape(
            ctx,
            new Path2D(
                'M602 1386 H2249 Q2282 1387 2282 1423 V1482 H572 V1421 Q572 1387 602 1386 Z'
            ),
            this.#vertical(ctx, 1386, 1482, [
                [0, '#28282f'],
                [0.24, '#1d1d22'],
                [1, '#25252c'],
            ])
        )
        this.#shape(
            ctx,
            new Path2D('M550 1464 H2303 L2327 1482 V1506 H527 V1483 Z'),
            this.#vertical(ctx, 1464, 1506, [
                [0, '#39393f'],
                [0.4, '#2c2c33'],
                [0.5, '#232329'],
                [1, '#29292f'],
            ])
        )
        this.#drawPipe(ctx, 'left')
        ctx.save()
        ctx.translate(DUCT_CENTER_X * 2, 0)
        ctx.scale(-1, 1)
        this.#drawPipe(ctx, 'right')
        ctx.restore()
        this.#shape(
            ctx,
            AirDamperBlock.#shell,
            this.#vertical(ctx, 300, 1299, GRAPHITE)
        )
        ctx.save()
        ctx.clip(AirDamperBlock.#shell)
        this.#radial(ctx, 382, 608, 160, 478, '#a6a7b33d')
        this.#radial(ctx, 2474, 629, 134, 494, '#a6a7b342')
        this.#radial(ctx, 1401, 377, 1080, 93, '#c5c6ce19')
        ctx.restore()
        this.#stroke(
            ctx,
            new Path2D(
                'M454 302 C395 493 390 1073 446 1295 M2392 301 C2454 471 2461 1102 2401 1296'
            ),
            '#191920',
            4
        )

        this.#shape(
            ctx,
            AirDamperBlock.#openingRim,
            this.#vertical(ctx, 398, 1191, [
                [0, '#3c3c43'],
                [0.47, '#323239'],
                [0.76, '#44444a'],
                [1, '#303038'],
            ])
        )
        this.#shape(
            ctx,
            AirDamperBlock.#opening,
            this.#vertical(ctx, 420, 1170, [
                [0, '#0e1117'],
                [0.3, '#191c25'],
                [0.58, '#30343b'],
                [1, '#15171d'],
            ])
        )
        ctx.save()
        ctx.clip(AirDamperBlock.#opening)
        this.#shape(
            ctx,
            new Path2D(
                'M531 407 H1111 C1140 524 1153 1031 1111 1190 H890 L537 906 L475 562 Z'
            ),
            this.#horizontal(ctx, 483, 1134, [
                [0, '#292930'],
                [0.43, '#47474f'],
                [0.76, '#2a2a32'],
                [0.91, '#4a4a52'],
                [1, '#292c35'],
            ])
        )
        this.#stroke(
            ctx,
            new Path2D(
                'M947 420 C914 608 914 970 943 1172 M981 420 C959 648 984 1039 1009 1178 M1096 420 C1132 560 1146 1009 1106 1170 M2335 420 C2304 517 2289 798 2299 883'
            ),
            '#1b1c23',
            4
        )
        ctx.restore()

        this.#shape(
            ctx,
            new Path2D(
                'M660 1213 H747 Q754 1284 782 1298 V1389 L744 1463 H660 Z M2108 1213 H2191 V1463 H2108 L2072 1389 V1299 Q2097 1294 2108 1213 Z'
            ),
            '#1d1d23'
        )
        this.#box(
            ctx,
            662,
            1213,
            83,
            248,
            1,
            this.#horizontal(ctx, 662, 745, [
                [0, '#24242a'],
                [1, '#35353b'],
            ])
        )
        this.#box(
            ctx,
            2110,
            1213,
            80,
            248,
            1,
            this.#horizontal(ctx, 2110, 2190, [
                [0, '#29292e'],
                [0.74, '#44444b'],
                [1, '#36363c'],
            ])
        )
    }

    #renderAirflow(
        phase: number,
        { angle, reachX, reachY, clearance, flow }: BladeGeometry
    ): Path2D {
        const { canvas: airLayer, context: airContext } = this.#getAirLayer()
        airContext.resetTransform()
        airContext.clearRect(0, 0, airLayer.width, airLayer.height)
        airContext.setTransform(
            AIR_LAYER_SCALE,
            0,
            0,
            AIR_LAYER_SCALE,
            -AIR_LAYER_LEFT * AIR_LAYER_SCALE,
            -AIR_LAYER_TOP * AIR_LAYER_SCALE
        )
        airContext.lineCap = 'round'
        const tangent = Math.tan(angle)
        const upper = PIVOT_X + (PIVOT_Y - 420) * tangent - 32
        const lower = PIVOT_X - (1170 - PIVOT_Y) * tangent - 32
        const upstream = new Path2D(
            `M1050 420 H${upper} L${lower} 1170 H1050 Z`
        )

        if (clearance > 0) {
            const strength = this.#smoothstep(0, 44, clearance)
            for (const [index, wisp] of AirDamperBlock.#wisps.entries()) {
                const side = index % 2 ? 1 : -1
                const progress = this.#travel(
                    phase,
                    wisp.speed * 0.36,
                    wisp.offset
                )
                const start = 620 + progress * 1765
                const tipX = PIVOT_X - side * reachX
                const entryDistance = 85 + wisp.lane * 175
                const slotDistance =
                    reachY + clearance * (0.22 + wisp.lane * 0.51)
                const exitDistance = 110 + wisp.lane * 196
                const path = new Path2D()
                for (let index = 0; index <= 18; index++) {
                    const x = start + (index * wisp.length) / 18
                    const approach = this.#smoothstep(tipX - 385, tipX - 32, x)
                    const wake = this.#smoothstep(tipX + 38, tipX + 425, x)
                    const approachDistance =
                        entryDistance +
                        (slotDistance - entryDistance) * approach
                    const distance =
                        approachDistance +
                        (exitDistance - approachDistance) * wake
                    const turbulence =
                        (this.#loopNoise(
                            x * 0.0065,
                            wisp.lane * 7 + side,
                            wisp.speed * 3.7,
                            phase
                        ) -
                            0.5) *
                            67 +
                        (this.#loopNoise(
                            x * 0.018,
                            wisp.offset * 11,
                            wisp.speed * 7.8,
                            phase
                        ) -
                            0.5) *
                            18
                    const freedom = 0.18 + 0.82 * Math.max(1 - approach, wake)
                    const y = PIVOT_Y + side * distance + turbulence * freedom
                    if (index === 0) path.moveTo(x, y)
                    else path.lineTo(x, y)
                }
                const fade =
                    strength *
                    (0.4 + flow * 0.6) *
                    (0.75 + 0.25 * Math.sin(Math.PI * progress))
                this.#paintWisp(
                    airContext,
                    path,
                    start,
                    start + wisp.length,
                    wisp.width,
                    fade
                )
            }
        }

        // When the gate chokes the AirDamperBlock.#passage, incoming air turns back into upstream eddies.
        const backflow = 1 - this.#smoothstep(0, 115, clearance)
        if (backflow > 0) {
            airContext.save()
            airContext.clip(upstream)
            for (const [index, wisp] of AirDamperBlock.#wisps.entries()) {
                const side = index % 2 ? 1 : -1
                const age = this.#travel(phase, 0.63 * wisp.speed, wisp.offset)
                const y = PIVOT_Y + side * (32 + wisp.lane * 232)
                const turn = PIVOT_X - Math.tan(angle) * (y - PIVOT_Y) - 55
                const start = 940 + age * (turn - 930)
                const path = new Path2D()
                for (let step = 0; step <= 18; step++) {
                    const travel =
                        start + (Math.min(385, wisp.length) * step) / 18
                    const u = Math.max(0, (travel - turn) / 165)
                    const x =
                        travel <= turn ? travel : turn + 65 * Math.sin(u * 2.2)
                    const lift = side * 146 * (1 - Math.exp(-u * 2))
                    const gust =
                        (this.#loopNoise(
                            travel * 0.008,
                            wisp.lane * 5 + side,
                            3.1,
                            phase
                        ) -
                            0.5) *
                        73
                    if (step === 0) path.moveTo(x, y + gust + lift)
                    else path.lineTo(x, y + gust + lift)
                }
                this.#paintWisp(
                    airContext,
                    path,
                    start,
                    Math.max(
                        start + 75,
                        Math.min(turn + 90, start + wisp.length)
                    ),
                    wisp.width * 0.87,
                    backflow * (0.31 + 0.54 * Math.sin(Math.PI * age))
                )
            }
            airContext.restore()
        }

        return upstream
    }

    #drawAirflow(
        ctx: DrawingContext,
        phase: number,
        blade: BladeGeometry
    ): void {
        if (
            this.#airFrame?.phase !== phase ||
            this.#airFrame.angle !== blade.angle
        ) {
            this.#airFrame = {
                phase,
                angle: blade.angle,
                upstream: this.#renderAirflow(phase, blade),
            }
        }

        // Blur the complete layer once instead of filtering every streamline at display resolution.
        const { canvas: airLayer } = this.#getAirLayer()
        ctx.save()
        ctx.clip(AirDamperBlock.#opening)
        ctx.clip(AirDamperBlock.#passage)
        if (blade.clearance === 0) ctx.clip(this.#airFrame.upstream)
        ctx.globalCompositeOperation = 'screen'
        const scale = this.#drawScale(ctx)
        const width = airLayer.width / AIR_LAYER_SCALE
        const height = airLayer.height / AIR_LAYER_SCALE
        ctx.filter = `blur(${14 * scale}px)`
        ctx.globalAlpha = 0.5
        ctx.drawImage(airLayer, AIR_LAYER_LEFT, AIR_LAYER_TOP, width, height)
        ctx.filter = `blur(${4.4 * scale}px)`
        ctx.globalAlpha = 0.96
        ctx.drawImage(airLayer, AIR_LAYER_LEFT, AIR_LAYER_TOP, width, height)
        ctx.restore()
    }

    #paintWisp(
        airContext: DrawingContext,
        path: Path2D,
        fromX: number,
        toX: number,
        width: number,
        opacity: number
    ): void {
        const mist = airContext.createLinearGradient(fromX, 0, toX, 0)
        for (const [offset, color] of [
            [0, '#83bedc00'],
            [0.24, '#77aecb60'],
            [0.49, '#a5d1e8a3'],
            [0.71, '#7db4d77d'],
            [1, '#729cba00'],
        ] as const) {
            mist.addColorStop(offset, color)
        }
        airContext.strokeStyle = mist
        airContext.globalAlpha = opacity * 0.62
        airContext.lineWidth = width * 1.65
        airContext.stroke(path)
        airContext.globalAlpha = opacity * 0.78
        airContext.lineWidth = width * 0.49
        airContext.stroke(path)
        airContext.globalAlpha = 1
    }

    #drawBlade(ctx: DrawingContext, angle: number): void {
        ctx.save()
        ctx.clip(AirDamperBlock.#opening)
        ctx.translate(PIVOT_X, PIVOT_Y)
        ctx.rotate(angle)
        this.#shape(
            ctx,
            AirDamperBlock.#bladeFace,
            this.#horizontal(ctx, -29, 27, [
                [0, '#353944'],
                [0.21, '#686b77'],
                [0.46, '#b6bbc6'],
                [0.54, '#9399a8'],
                [1, '#333845'],
            ]),
            6
        )
        this.#stroke(ctx, new Path2D('M-13 -367 V367'), '#c1c5d075', 2.5)
        this.#shape(ctx, AirDamperBlock.#bladeBrackets, '#6c707c', 4)
        this.#shape(
            ctx,
            AirDamperBlock.#bladeRim,
            this.#horizontal(ctx, -38, 38, [
                [0, '#343640'],
                [0.36, '#6b6e7a'],
                [1, '#353842'],
            ]),
            4.5
        )
        this.#stroke(
            ctx,
            new Path2D('M-32 -371 H32 M-32 371 H32'),
            '#8a8e9c88',
            3
        )
        ctx.restore()
    }

    #cable(
        ctx: DrawingContext,
        path: Path2D,
        width = 19,
        bright = '#72747e'
    ): void {
        this.#stroke(ctx, path, '#15161d', width + 7)
        this.#stroke(ctx, path, '#30323b', width)
        this.#stroke(ctx, path, bright, width * 0.36)
    }

    #drawControls(ctx: DrawingContext, position: number): void {
        this.#shape(
            ctx,
            new Path2D(
                'M586 552 H833 V883 H791 Q775 883 768 837 L658 836 Q652 881 637 882 L594 849 Z'
            ),
            this.#horizontal(ctx, 594, 833, ACTUATOR_METAL)
        )
        this.#box(
            ctx,
            627,
            680,
            163,
            125,
            4,
            this.#vertical(ctx, 680, 805, GRAPHITE)
        )
        for (const x of [647, 770]) this.#oval(ctx, x, 788, 5, 5, '#333541', 3)

        this.#cable(
            ctx,
            new Path2D(
                'M670 700 C672 885 710 953 788 957 C853 961 879 926 904 872 C920 835 932 818 968 804'
            ),
            15,
            '#676974'
        )
        this.#cable(
            ctx,
            new Path2D('M830 668 V722 Q830 784 879 784 H933'),
            22,
            '#8b8c92'
        )
        this.#cable(
            ctx,
            new Path2D(
                'M1012 362 C985 479 1032 568 921 650 C835 714 722 682 723 576'
            ),
            23
        )
        this.#cable(
            ctx,
            new Path2D(
                'M1056 344 C1058 409 1025 375 1013 446 C998 524 1005 585 1005 689'
            ),
            18,
            '#85868e'
        )
        this.#box(
            ctx,
            979,
            369,
            48,
            62,
            11,
            this.#horizontal(ctx, 979, 1027, ACTUATOR_METAL)
        )
        this.#box(
            ctx,
            976,
            391,
            55,
            31,
            3,
            this.#horizontal(ctx, 976, 1031, SILVER)
        )
        this.#box(
            ctx,
            987,
            682,
            36,
            49,
            13,
            this.#horizontal(ctx, 987, 1023, ACTUATOR_METAL)
        )
        this.#box(
            ctx,
            906,
            766,
            41,
            36,
            10,
            this.#horizontal(ctx, 906, 947, SILVER)
        )
        this.#oval(
            ctx,
            953,
            789,
            19,
            37,
            this.#horizontal(ctx, 934, 972, SILVER)
        )
        this.#shape(
            ctx,
            new Path2D(
                'M975 715 H1039 Q1049 716 1050 731 V862 Q1050 870 1040 870 H980 Q959 867 959 840 V746 Q961 719 975 715 Z'
            ),
            this.#vertical(ctx, 715, 870, GRAPHITE)
        )
        for (const y of [738, 831]) {
            this.#oval(ctx, 998, y, 13, 13, '#383943')
            this.#oval(ctx, 998, y, 6, 6, '#252632', 3)
        }

        for (const [x, y, w] of [
            [641, 635, 61],
            [806, 628, 51],
        ]) {
            this.#box(
                ctx,
                x + 5,
                y - 25,
                w - 10,
                105,
                10,
                this.#horizontal(ctx, x, x + w, SILVER)
            )
            this.#box(
                ctx,
                x,
                y + 22,
                w,
                36,
                5,
                this.#horizontal(ctx, x, x + w, ACTUATOR_METAL)
            )
        }

        this.#shape(
            ctx,
            new Path2D(
                'M532 150 L567 134 H942 V561 L914 608 H552 Q520 592 511 567 V179 Q511 169 532 150 Z'
            ),
            '#303037'
        )
        this.#shape(
            ctx,
            new Path2D(
                'M568 56 H949 L971 75 V511 L951 555 L907 601 L883 619 H577 L530 470 V109 Q530 98 539 89 Z'
            ),
            this.#horizontal(ctx, 530, 970, ACTUATOR_METAL)
        )
        this.#shape(
            ctx,
            new Path2D('M568 56 H949 L907 130 H552 Z'),
            this.#vertical(ctx, 56, 130, [
                [0, '#5c5b62'],
                [0.33, '#45454b'],
                [1, '#2b2b32'],
            ]),
            3
        )
        this.#shape(
            ctx,
            new Path2D(
                'M949 57 L971 76 V511 L951 554 L883 619 V523 L908 461 V135 Z'
            ),
            '#292a31'
        )
        this.#shape(
            ctx,
            new Path2D(
                'M575 110 H886 L908 134 V464 L884 488 V582 H576 V510 L554 483 V134 Z'
            ),
            this.#horizontal(ctx, 554, 908, ACTUATOR_METAL)
        )
        this.#stroke(
            ctx,
            new Path2D(
                'M568 56 L581 67 H937 M575 115 H883 L899 137 M558 138 V460 L572 474'
            ),
            '#93929d70',
            7
        )
        for (const [x, y, dx, dy] of [
            [574, 139, 18, 19],
            [887, 139, -18, 19],
            [573, 455, 19, -18],
            [887, 455, -18, -18],
        ]) {
            const slot = new Path2D()
            slot.moveTo(x, y)
            slot.lineTo(x + dx, y + dy)
            ctx.lineCap = 'round'
            this.#stroke(ctx, slot, '#15161c', 14)
            this.#stroke(ctx, slot, '#4b4b52', 8)
        }
        for (const y of [473, 501, 525, 546])
            this.#box(ctx, 588, y, 69, 11, 2, '#36363e', 3)
        this.#box(ctx, 803, 481, 58, 100, 7, '#2e2e36', 4)
        this.#stroke(
            ctx,
            new Path2D('M807 578 V487 H851 L856 521'),
            '#797a8575',
            3
        )

        this.#drawDial(ctx, position)
        this.#drawFeedback(ctx, position)
    }

    #drawDial(ctx: DrawingContext, position: number): void {
        const x = 730
        const y = 294
        this.#oval(
            ctx,
            x,
            y,
            156,
            155,
            this.#vertical(ctx, 139, 449, SILVER),
            5
        )
        this.#oval(
            ctx,
            x,
            y,
            143,
            142,
            this.#vertical(ctx, 152, 436, [
                [0, '#363740'],
                [0.48, '#21232a'],
                [1, '#2a2b31'],
            ]),
            5
        )
        ctx.save()
        const face = new Path2D()
        face.arc(x, y, 140, 0, 2 * Math.PI)
        ctx.clip(face)
        this.#radial(ctx, 684, 167, 155, 161, '#c5c8d72f')
        ctx.restore()

        ctx.lineCap = 'butt'
        for (let index = 0; index <= 16; index++) {
            const angle = ((150 + index * 15) * Math.PI) / 180
            const start = index % 2 ? 91 : 86
            const mark = new Path2D()
            mark.moveTo(
                x + Math.cos(angle) * start,
                y + Math.sin(angle) * start
            )
            mark.lineTo(x + Math.cos(angle) * 100, y + Math.sin(angle) * 100)
            this.#stroke(ctx, mark, '#ececf1', index % 2 ? 2 : 3)
        }
        const labels = [
            ['0°', 614, 303],
            ['10°', 630, 245],
            ['30°', 672, 198],
            ['45°', 731, 183],
            ['60°', 792, 198],
            ['75°', 838, 245],
            ['90°', 852, 303],
        ] as const
        for (const [label, px, py] of labels)
            this.#text(ctx, label, px, py, 21, '#f1f2f7', 550)
        const travel = new Path2D()
        travel.arc(x, y, 75, Math.PI * 0.84, Math.PI * 2.16)
        this.#stroke(ctx, travel, '#b1b4bf', 3.5)
        this.#stroke(
            ctx,
            new Path2D('M657 317 L664 331 L669 316 M792 316 L796 331 L804 317'),
            '#b1b4bf',
            3
        )
        this.#text(ctx, 'OPEN', 662, 374, 21, '#f0f1f5', 550)
        this.#text(ctx, 'CLOSE', 796, 374, 21, '#f0f1f5', 550)

        this.#radial(ctx, x, y, 69, 64, '#177dff88')
        ctx.save()
        ctx.shadowColor = '#158cff'
        ctx.shadowBlur = 19 * this.#drawScale(ctx)
        ctx.translate(x, y)
        ctx.rotate(Math.PI * (2 - position))
        this.#shape(
            ctx,
            new Path2D('M-9 -10 L102 -2 Q108 0 102 2 L-9 10 Z'),
            pipeGradient(ctx, 0, 0, 102, 0, [
                [0, '#4dedff'],
                [0.58, '#35c8ff'],
                [1, '#a9f2ff'],
            ]),
            3,
            '#2267c9'
        )
        ctx.restore()
        ctx.save()
        ctx.shadowColor = '#158cff'
        ctx.shadowBlur = 19 * this.#drawScale(ctx)
        this.#oval(
            ctx,
            x,
            y,
            24,
            24,
            pipeGradient(ctx, 712, 276, 749, 314, [
                [0, '#69f0ff'],
                [0.42, '#369dff'],
                [0.76, '#2668d8'],
                [1, '#79e9ff'],
            ]),
            4
        )
        ctx.restore()
        this.#oval(
            ctx,
            x,
            y,
            20,
            20,
            pipeGradient(ctx, 714, 307, 747, 277, [
                [0, '#54f1ff'],
                [1, '#2167bf'],
            ]),
            2
        )
    }

    #drawFeedback(ctx: DrawingContext, position: number): void {
        this.#box(
            ctx,
            918,
            175,
            77,
            102,
            7,
            this.#horizontal(ctx, 918, 995, ACTUATOR_METAL)
        )
        this.#shape(
            ctx,
            new Path2D(
                'M968 75 H1008 Q1029 75 1031 98 V353 Q1029 371 1016 371 H968 Q960 352 960 330 V109 Q959 85 968 75 Z'
            ),
            this.#vertical(ctx, 75, 371, SILVER)
        )
        this.#shape(
            ctx,
            new Path2D(
                'M1016 88 H1309 Q1321 90 1324 109 C1334 163 1334 284 1323 335 Q1318 350 1307 353 H1017 Q1005 351 1005 338 V103 Q1005 89 1016 88 Z'
            ),
            this.#vertical(ctx, 88, 353, [
                [0, '#34343b'],
                [0.13, '#5f5f66'],
                [0.24, '#3c3c44'],
                [0.61, '#54545b'],
                [0.84, '#25252c'],
                [1, '#303036'],
            ])
        )
        this.#shape(
            ctx,
            new Path2D(
                'M1007 135 L1289 138 L1301 146 V304 L1292 310 L1008 314 Z'
            ),
            this.#vertical(ctx, 135, 314, GRAPHITE)
        )
        this.#stroke(
            ctx,
            new Path2D(
                'M1279 91 L1270 137 L1266 308 Q1266 332 1277 353 M1310 95 Q1303 118 1308 145 M1292 150 V302'
            ),
            '#24242a',
            4
        )
        this.#stroke(
            ctx,
            new Path2D('M1014 143 L1286 145 M965 102 H1002'),
            '#aaaab578',
            5
        )
        for (const y of [110, 336])
            this.#oval(
                ctx,
                1022,
                y,
                9,
                15,
                this.#horizontal(ctx, 1013, 1031, SILVER)
            )
        this.#box(ctx, 1032, 152, 216, 140, 4, '#4a4a52', 4)
        this.#box(
            ctx,
            1040,
            160,
            201,
            125,
            4,
            this.#vertical(ctx, 160, 285, [
                [0, '#131824'],
                [0.4, '#202a33'],
                [1, '#172029'],
            ]),
            5
        )
        this.#radial(ctx, 1136, 224, 96, 69, '#3d8eae3b')
        this.#text(
            ctx,
            `${Math.round(position * 100)}%`,
            1132,
            210,
            43,
            '#9ae9ff',
            600
        )
        this.#text(ctx, 'OPEN', 1219, 210, 14, '#b4e8f5', 650)
        this.#text(ctx, 'POSITION', 1140, 245, 24, '#99d9f1', 600)
        this.#text(ctx, 'FEEDBACK', 1140, 274, 24, '#99d9f1', 600)
    }
}

export interface AirDamperBlock extends OwnOptionAccessors<
    AirDamperBlockOptions,
    PipeJoinOptions
> {}
