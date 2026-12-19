import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
    type PipePoint,
    type PipeFlange,
} from '../utilities/PipeEndpoints'
import {
    drawBeveledPipeFlange,
    pipeGradient,
} from '../utilities/PipeFittingDrawing'

export interface SideOutletBlowerBlockOptions extends PipeJoinOptions {
    /** Whether the impeller is turning. */
    running?: boolean
    /** Impeller angle in turns. One turn is a full revolution. */
    phase?: number
    /** Duration in milliseconds of one revolution when the impeller first starts. */
    rotationDuration?: number
    /** Shows highlights only while previewing a possible join. */
    showPorts?: boolean
    /** Preview brightness adjustment from -1 to 1 for the outlet flange. */
    rightFlangeHighlightIntensity?: number
    /** Stable identity for restoring connections to the blower. */
    endpointId?: string
}

const DESIGN_LEFT = 935
const DESIGN_TOP = 252
const DESIGN_WIDTH = 1265
const DESIGN_HEIGHT = 1164
const DEFAULT_WIDTH = 270
const DEFAULT_HEIGHT = 248
const DEFAULT_ROTATION_DURATION = 2540
const IMPELLER_X = 1393
const IMPELLER_Y = 788

type DrawingContext = OffscreenCanvasRenderingContext2D
type GradientStop = [offset: number, color: string]

const OUTLINE = '#15151d'
const OUTLET_LIGHTING = { start: [0, 282], end: [0, 640] } as const
const OUTLET_STEEL: GradientStop[] = [
    [0, '#505057'],
    [0.07, '#56555d'],
    [0.12, '#6d6c73'],
    [0.18, '#929198'],
    [0.23, '#85848b'],
    [0.3, '#6b6a71'],
    [0.43, '#55545b'],
    [0.56, '#47464d'],
    [0.73, '#35343a'],
    [0.82, '#2e2d34'],
    [0.92, '#3e3d45'],
    [1, '#3b3a42'],
]
const SILVER: GradientStop[] = [
    [0, '#7c7476'],
    [0.17, '#a9a1a0'],
    [0.29, '#e1dadd'],
    [0.53, '#9b9496'],
    [0.78, '#665f64'],
    [1, '#a59da0'],
]

/** Draws a side-outlet blower with a swept impeller and one joinable outlet. */
export class SideOutletBlowerBlock extends PipeJoinBlock<SideOutletBlowerBlockOptions> {
    #animation?: string
    #spinning = false

    constructor(options: SideOutletBlowerBlockOptions) {
        super(options)

        this.addProperty('rightFlangeHighlightIntensity', undefined)

        this.addProperty('phase', 0)
        this.addProperty('rotationDuration', DEFAULT_ROTATION_DURATION)
        this.addProperty(
            'running',
            true,
            false,
            (block: SideOutletBlowerBlock, running) =>
                block.#setRunning(running)
        )
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.phase(options.phase ?? 0)
        this.rotationDuration(
            options.rotationDuration ?? DEFAULT_ROTATION_DURATION
        )
        this.running(options.running ?? true)
    }

    /** Returns the horizontal outlet port. */
    pipeSides(): readonly ['right'] {
        return ['right']
    }

    /** Returns the outer collar's center in canvas coordinates. */
    pipePort(_side: 'right'): PipePoint {
        const x =
            this.x() + ((2197.5 - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
        const y =
            this.y() + ((450 - DESIGN_TOP) / DESIGN_HEIGHT) * this.height()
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
    pipeFlange(side: 'right'): PipeFlange {
        return {
            ...this.pipePort(side),
            angle: this.__rotation() + (this.horizontalFlip() ? Math.PI : 0),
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
        this.#drawMount(context)
        this.#drawOutlet(context)
        this.#drawImpeller(context)
        context.restore()
    }

    #setRunning(running: boolean): void {
        if (running === this.#spinning) return
        this.#spinning = running

        if (this.#animation) {
            if (running) this.animationStart(this.#animation)
            else this.animationStop(this.#animation)
            return
        }

        const phase = this.#normalizedPhase()
        const duration = this.rotationDuration()
        this.#animation = this.animate({
            phase: [phase, phase + 1],
            duration:
                Number.isFinite(duration) && duration > 0
                    ? duration
                    : DEFAULT_ROTATION_DURATION,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #normalizedPhase(): number {
        const phase = this.phase()
        return Number.isFinite(phase) ? phase - Math.floor(phase) : 0
    }

    #drawDisc(
        context: DrawingContext,
        radius: number,
        fill: CanvasGradient | string,
        width = 4
    ): void {
        context.beginPath()
        context.arc(IMPELLER_X, IMPELLER_Y, radius, 0, Math.PI * 2)
        this.#paint(context, fill, OUTLINE, width)
    }

    #drawMount(ctx: DrawingContext): void {
        for (const left of [998, 1702]) {
            ctx.beginPath()
            ctx.moveTo(left, 1339)
            ctx.lineTo(left + 101, 1339)
            ctx.lineTo(left + 100, 1398)
            ctx.bezierCurveTo(left + 100, 1418, left, 1420, left, 1399)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, 1339, 1414, [
                    [0, '#17171e'],
                    [0.54, '#24242c'],
                    [0.83, '#34343d'],
                    [1, '#25252d'],
                ]),
                OUTLINE,
                4
            )
        }

        ctx.beginPath()
        ctx.moveTo(948, 1293)
        ctx.lineTo(1851, 1293)
        ctx.lineTo(1851, 1333)
        ctx.quadraticCurveTo(1850, 1352, 1786, 1352)
        ctx.lineTo(1009, 1352)
        ctx.quadraticCurveTo(958, 1352, 948, 1334)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 948, 1851, [
                [0, '#34343d'],
                [0.024, '#474750'],
                [0.08, '#303038'],
                [0.88, '#303038'],
                [0.96, '#45454e'],
                [1, '#303039'],
            ]),
            OUTLINE,
            4
        )

        ctx.beginPath()
        ctx.moveTo(948, 1293)
        ctx.lineTo(993, 1240)
        ctx.quadraticCurveTo(1004, 1228, 1044, 1226)
        ctx.lineTo(1753, 1226)
        ctx.quadraticCurveTo(1799, 1229, 1809, 1241)
        ctx.lineTo(1851, 1293)
        ctx.quadraticCurveTo(1827, 1308, 1775, 1308)
        ctx.lineTo(1024, 1308)
        ctx.quadraticCurveTo(971, 1307, 948, 1293)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 1226, 1308, [
                [0, '#33333b'],
                [0.8, '#52525c'],
                [1, '#3e3e48'],
            ]),
            OUTLINE,
            4
        )

        ctx.beginPath()
        ctx.moveTo(1012, 1285)
        ctx.lineTo(1122, 1133)
        ctx.lineTo(1679, 1133)
        ctx.lineTo(1788, 1285)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 1133, 1285, [
                [0, '#212128'],
                [0.52, '#292930'],
                [1, '#44434d'],
            ]),
            OUTLINE,
            4
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1410, 1158, 400, 163, 'rgba(10, 10, 16, 0.65)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1019, 1281)
        ctx.lineTo(1123, 1139)
        ctx.moveTo(1678, 1139)
        ctx.lineTo(1781, 1281)
        ctx.strokeStyle = this.#vertical(ctx, 1139, 1281, [
            [0, 'rgba(178, 178, 188, 0.18)'],
            [1, 'rgba(186, 186, 197, 0.47)'],
        ])
        ctx.lineWidth = 5
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(951, 1295)
        ctx.quadraticCurveTo(975, 1311, 1024, 1311)
        ctx.lineTo(1775, 1311)
        ctx.quadraticCurveTo(1825, 1311, 1848, 1295)
        ctx.strokeStyle = this.#horizontal(ctx, 948, 1851, [
            [0, 'rgba(176, 174, 184, 0.52)'],
            [0.25, 'rgba(128, 126, 137, 0.31)'],
            [0.72, 'rgba(152, 150, 160, 0.36)'],
            [1, 'rgba(177, 175, 185, 0.48)'],
        ])
        ctx.lineWidth = 3
        ctx.stroke()

        for (const x of [1047, 1752]) {
            ctx.beginPath()
            ctx.moveTo(x - 24, 1274)
            ctx.lineTo(x + 24, 1274)
            ctx.lineTo(x + 24, 1294)
            ctx.bezierCurveTo(x + 23, 1302, x - 22, 1302, x - 24, 1294)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#horizontal(ctx, x - 24, x + 24, SILVER),
                OUTLINE,
                4
            )

            ctx.beginPath()
            ctx.ellipse(x, 1274, 24, 7, 0, 0, Math.PI * 2)
            this.#paint(
                ctx,
                this.#vertical(ctx, 1267, 1281, [
                    [0, '#bdb6ba'],
                    [1, '#756f76'],
                ]),
                OUTLINE,
                4
            )
        }
    }

    #drawOutlet(ctx: DrawingContext): void {
        const housing = new Path2D()
        housing.moveTo(1405, 282)
        housing.lineTo(2129, 282)
        housing.lineTo(2129, 619)
        housing.lineTo(1823, 619)
        housing.quadraticCurveTo(1805, 618, 1814, 641)
        housing.bezierCurveTo(1834, 687, 1844, 742, 1843, 789)
        housing.bezierCurveTo(1843, 1042, 1650, 1240, 1393, 1240)
        housing.bezierCurveTo(1143, 1240, 937, 1045, 937, 779)
        housing.bezierCurveTo(930, 534, 1109, 283, 1405, 282)
        housing.closePath()

        const shell = ctx.createRadialGradient(1400, 771, 240, 1390, 766, 514)
        for (const [offset, color] of [
            [0, '#29282f'],
            [0.17, '#25252b'],
            [0.32, '#393940'],
            [0.46, '#58575f'],
            [0.57, '#65646c'],
            [0.69, '#515058'],
            [0.8, '#37373f'],
            [0.91, '#313138'],
            [1, '#4b4a52'],
        ] as const)
            shell.addColorStop(offset, color)
        ctx.save()
        ctx.clip(housing)
        ctx.fillStyle = shell
        ctx.fill(housing)

        // The outlet is lit as a cylinder. Let that lighting fade into the scroll.
        ctx.save()
        ctx.filter = `blur(${18 * Math.hypot(ctx.getTransform().a, ctx.getTransform().b)}px)`
        ctx.fillStyle = pipeGradient(
            ctx,
            ...OUTLET_LIGHTING.start,
            ...OUTLET_LIGHTING.end,
            [...OUTLET_STEEL.slice(0, -1), [1, 'rgba(59, 58, 66, 0)']]
        )
        ctx.beginPath()
        ctx.moveTo(1406, 228)
        ctx.lineTo(2220, 228)
        ctx.lineTo(2220, 650)
        ctx.lineTo(1350, 650)
        ctx.bezierCurveTo(1430, 541, 1247, 426, 1155, 388)
        ctx.quadraticCurveTo(1256, 261, 1406, 228)
        ctx.fill()
        ctx.restore()

        ctx.save()
        ctx.filter = `blur(${24 * Math.hypot(ctx.getTransform().a, ctx.getTransform().b)}px)`
        ctx.beginPath()
        ctx.moveTo(1415, 350)
        ctx.bezierCurveTo(1201, 344, 1027, 500, 1017, 730)
        ctx.bezierCurveTo(1013, 819, 1029, 907, 1061, 979)
        ctx.strokeStyle = 'rgba(177, 176, 184, 0.31)'
        ctx.lineWidth = 64
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.restore()

        this.#radial(ctx, 1407, 1115, 294, 74, 'rgba(159, 156, 166, 0.32)')
        this.#radial(ctx, 1713, 849, 102, 215, 'rgba(125, 123, 135, 0.24)')
        this.#radial(ctx, 1781, 806, 63, 189, 'rgba(16, 16, 24, 0.22)')
        this.#radial(ctx, 1395, 1205, 405, 66, 'rgba(24, 23, 30, 0.50)')
        ctx.restore()

        ctx.strokeStyle = OUTLINE
        ctx.lineWidth = 4
        ctx.stroke(housing)

        ctx.beginPath()
        ctx.moveTo(1610, 604)
        ctx.bezierCurveTo(1664, 591, 1736, 597, 1794, 617)
        ctx.lineWidth = 2.8
        ctx.lineCap = 'round'
        ctx.stroke()
        const preview = this.showPorts() && pipePortPreview(this, 'right')
        drawBeveledPipeFlange(
            ctx,
            {
                x: 2197.5,
                y: 450,
                angle: 0,
                half: 196,
                depth: 121,
                neckHalf: 168,
                collarHalf: 172,
            },
            OUTLET_STEEL,
            1,
            preview ? (this.rightFlangeHighlightIntensity() ?? 0.34) : 0,
            OUTLET_STEEL,
            OUTLET_LIGHTING
        )
    }

    #drawSweptBlades(ctx: DrawingContext): void {
        const bladeAngle = Math.PI / 4
        const rim = 170
        const tipAngle = 0.054
        const tip: [number, number] = [
            rim * Math.cos(tipAngle),
            rim * Math.sin(tipAngle),
        ]
        const sweep: [number, number][] = [[8, -45], [67, -77], [132, -43], tip]
        const bevelLight = [0.21, 0.2, 0.44, 0.44, 0.29, 0.22, 0.48, 0.37]

        for (let blade = 0; blade < bevelLight.length; blade++) {
            ctx.save()
            ctx.rotate(blade * bladeAngle)
            ctx.beginPath()
            ctx.moveTo(...sweep[0])
            ctx.bezierCurveTo(...sweep[1], ...sweep[2], ...tip)
            ctx.arc(0, 0, rim, tipAngle, tipAngle + bladeAngle)
            ctx.bezierCurveTo(
                ...this.#turnPoint(sweep[2], bladeAngle),
                ...this.#turnPoint(sweep[1], bladeAngle),
                ...this.#turnPoint(sweep[0], bladeAngle)
            )
            ctx.closePath()
            const slope = ctx.createLinearGradient(97, -45, 77, 81)
            const light = bevelLight[blade]
            slope.addColorStop(0, '#202026')
            slope.addColorStop(0.24, '#29292e')
            slope.addColorStop(0.5, '#404047')
            slope.addColorStop(0.72, `rgba(121, 120, 129, ${0.24 + light})`)
            slope.addColorStop(0.82, '#424248')
            slope.addColorStop(1, '#24242a')
            ctx.fillStyle = '#222229'
            ctx.fill()
            ctx.fillStyle = slope
            ctx.fill()
            ctx.restore()
        }

        for (let blade = 0; blade < bevelLight.length; blade++) {
            ctx.save()
            ctx.rotate(blade * bladeAngle)
            ctx.beginPath()
            ctx.moveTo(...sweep[0])
            ctx.bezierCurveTo(...sweep[1], ...sweep[2], ...tip)
            ctx.strokeStyle = '#15151d'
            ctx.lineWidth = 4
            ctx.stroke()

            ctx.beginPath()
            ctx.moveTo(20, -52)
            ctx.bezierCurveTo(71, -78, 137, -48, ...tip)
            ctx.bezierCurveTo(129, -39, 71, -64, 20, -47)
            ctx.closePath()
            ctx.fillStyle = this.#horizontal(ctx, 42, 170, [
                [0, 'transparent'],
                [0.4, `rgba(178, 177, 186, ${bevelLight[blade]})`],
                [0.82, `rgba(169, 168, 177, ${bevelLight[blade] * 0.8})`],
                [1, 'transparent'],
            ])
            ctx.fill()
            ctx.restore()
        }
    }

    #drawImpeller(ctx: DrawingContext): void {
        const centerX = 1393
        const centerY = 788

        this.#drawDisc(
            ctx,
            264,
            this.#vertical(ctx, 524, 1052, [
                [0, '#50505a'],
                [0.35, '#3c3c45'],
                [0.66, '#42424b'],
                [1, '#282830'],
            ])
        )

        const bevel = ctx.createConicGradient(0, centerX, centerY)
        for (const [offset, color] of [
            [0, '#aaa4a4'],
            [0.1, '#d7cdcd'],
            [0.18, '#a59a9b'],
            [0.27, '#908587'],
            [0.42, '#706568'],
            [0.53, '#b3a8a9'],
            [0.62, '#e4deda'],
            [0.73, '#aaa3a2'],
            [0.85, '#7c7576'],
            [1, '#aaa4a4'],
        ] as const)
            bevel.addColorStop(offset, color)
        this.#drawDisc(ctx, 247, bevel)

        const lip = ctx.createConicGradient(0, centerX, centerY)
        for (const [offset, color] of [
            [0, '#a39b9d'],
            [0.09, '#eee6e4'],
            [0.16, '#c7bdbb'],
            [0.28, '#877d80'],
            [0.48, '#a69c9d'],
            [0.63, '#fffafa'],
            [0.74, '#f1e9e7'],
            [0.84, '#b1a7a8'],
            [1, '#a39b9d'],
        ] as const)
            lip.addColorStop(offset, color)
        ctx.beginPath()
        ctx.arc(centerX, centerY, 243.5, 0, Math.PI * 2)
        ctx.strokeStyle = lip
        ctx.lineWidth = 5
        ctx.stroke()
        this.#drawDisc(
            ctx,
            207,
            this.#vertical(ctx, 581, 995, [
                [0, '#1e1e25'],
                [0.46, '#27272f'],
                [0.83, '#41414a'],
                [1, '#66656c'],
            ])
        )
        this.#drawDisc(ctx, 170, '#17171e')

        ctx.save()
        ctx.clip()
        ctx.translate(centerX, centerY)
        ctx.rotate(this.#normalizedPhase() * Math.PI * 2)
        this.#drawSweptBlades(ctx)
        ctx.restore()

        const hub = ctx.createConicGradient(0, centerX, centerY)
        for (const [offset, color] of [
            [0, '#39393f'],
            [0.11, '#57585d'],
            [0.21, '#36363b'],
            [0.32, '#35363a'],
            [0.42, '#404146'],
            [0.51, '#67686a'],
            [0.58, '#99999a'],
            [0.63, '#dddde0'],
            [0.69, '#adadae'],
            [0.81, '#77777c'],
            [0.9, '#525258'],
            [1, '#39393f'],
        ] as const)
            hub.addColorStop(offset, color)
        this.#drawDisc(ctx, 57, hub, 4.5)
        ctx.save()
        ctx.clip()
        this.#radial(
            ctx,
            centerX - 4,
            centerY - 6,
            21,
            21,
            'rgba(255, 255, 255, 0.44)'
        )
        ctx.restore()
    }

    #turnPoint([x, y]: [number, number], angle: number): [number, number] {
        return [
            x * Math.cos(angle) - y * Math.sin(angle),
            x * Math.sin(angle) + y * Math.cos(angle),
        ]
    }

    #vertical(
        ctx: DrawingContext,
        top: number,
        bottom: number,
        stops: GradientStop[]
    ): CanvasGradient {
        return pipeGradient(ctx, 0, top, 0, bottom, stops)
    }

    #horizontal(
        ctx: DrawingContext,
        left: number,
        right: number,
        stops: GradientStop[]
    ): CanvasGradient {
        return pipeGradient(ctx, left, 0, right, 0, stops)
    }

    #paint(
        ctx: DrawingContext,
        fill: string | CanvasGradient,
        stroke: string,
        width: number
    ): void {
        ctx.fillStyle = fill
        ctx.fill()
        ctx.strokeStyle = stroke
        ctx.lineWidth = width
        ctx.stroke()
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
}

export interface SideOutletBlowerBlock extends OwnOptionAccessors<
    SideOutletBlowerBlockOptions,
    PipeJoinOptions
> {}
