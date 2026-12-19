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

export interface MakeupWaterFlowMeterBlockOptions extends PipeJoinOptions {
    /** Whether water and the turbine move through the cutaway. */
    running?: boolean
    /** Position in the flow animation loop, from 0 to 1. */
    phase?: number
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring connections to the meter. */
    endpointId?: string
}

const DESIGN_LEFT = 238
const DESIGN_TOP = 167
const DESIGN_WIDTH = 2290
const DESIGN_HEIGHT = 1225
const DEFAULT_WIDTH = 290
const PIPE_CENTER_X = 1383
const LEFT_FLANGE_X = 262
const PORT_Y = 918.5
const EDGE = '#18171e'
const FLOW_LOOP_SECONDS = 60

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

const PIPE_LIGHTING = { start: [0, 665], end: [0, 1171] } as const
const PIPE_STEEL: GradientStop[] = [
    [0, '#48464e'],
    [0.1, '#3d3c44'],
    [0.23, '#696770'],
    [0.31, '#797780'],
    [0.4, '#57565e'],
    [0.62, '#3c3b43'],
    [0.84, '#23232b'],
    [0.95, '#2a2931'],
    [1, '#34333c'],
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

/** Draws a flanged make-up water flow meter with an animated turbine cutaway. */
export class MakeupWaterFlowMeterBlock extends PipeJoinBlock<MakeupWaterFlowMeterBlockOptions> {
    #animation?: string
    #running = false

    constructor(options: MakeupWaterFlowMeterBlockOptions) {
        super(options)

        this.addProperty('phase', 0)
        this.addProperty(
            'running',
            true,
            false,
            (block: MakeupWaterFlowMeterBlock, running) =>
                block.#setRunning(running)
        )

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
        this.phase(options.phase ?? 0)
        this.running(options.running ?? true)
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
        this.#drawBody(context)
        this.#drawStand(context)
        this.#drawCutaway(context, this.#normalizedPhase())
        this.#drawSensorConnection(context)
        this.#drawInstrument(context)
        this.#drawDisplay(context)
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

    #flangeIntensity(side: PipeSide): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #stroke(ctx: DrawingContext, color: Fill = EDGE, width = 3.7): void {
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
                half: 342,
                depth: 165,
                neckHalf: 253,
                collarHalf: 267,
            },
            PIPE_STEEL,
            left ? -1 : 1,
            this.#flangeIntensity(side),
            PIPE_STEEL,
            PIPE_LIGHTING
        )
    }

    #drawBody(ctx: DrawingContext): void {
        for (const side of PORT_SIDES) this.#drawFlange(ctx, side)

        const left = 385
        const right = 2 * PIPE_CENTER_X - left
        ctx.beginPath()
        ctx.rect(left, 665, right - left, 506)
        this.#paint(
            ctx,
            pipeGradient(
                ctx,
                ...PIPE_LIGHTING.start,
                ...PIPE_LIGHTING.end,
                PIPE_STEEL
            ),
            EDGE,
            4.5
        )

        ctx.beginPath()
        ctx.moveTo(1006, 660)
        ctx.lineTo(1763, 660)
        ctx.bezierCurveTo(1794, 679, 1794, 1154, 1766, 1178)
        ctx.lineTo(1005, 1178)
        ctx.bezierCurveTo(977, 1152, 976, 681, 1006, 660)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 660, 1178, PIPE_STEEL), EDGE, 4)

        ctx.beginPath()
        ctx.moveTo(1058, 627)
        ctx.lineTo(1711, 627)
        ctx.bezierCurveTo(1766, 627, 1765, 1222, 1710, 1222)
        ctx.lineTo(1057, 1222)
        ctx.bezierCurveTo(999, 1221, 998, 627, 1058, 627)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 627, 1222, PIPE_STEEL), EDGE, 4.5)

        for (const x of [1060, 1085]) {
            ctx.beginPath()
            ctx.moveTo(x, 628)
            ctx.bezierCurveTo(x - 27, 689, x - 26, 1139, x, 1221)
            this.#stroke(ctx, EDGE, 3)
            this.#mirror(ctx, PIPE_CENTER_X, () => {
                ctx.beginPath()
                ctx.moveTo(x, 628)
                ctx.bezierCurveTo(x - 27, 689, x - 26, 1139, x, 1221)
                this.#stroke(ctx, EDGE, 3)
            })
        }
        for (const [x, y] of [
            [1105, 651],
            [1099, 724],
            [1100, 1120],
            [1105, 1202],
            [1662, 651],
            [1668, 724],
            [1668, 1120],
            [1662, 1202],
        ]) {
            this.#oval(
                ctx,
                x,
                y,
                10.8,
                8.5,
                this.#vertical(ctx, y - 9, y + 9, [
                    [0, '#777681'],
                    [0.47, '#61606a'],
                    [1, '#35343e'],
                ]),
                2.8
            )
        }
    }

    #drawStand(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1127, 1309)
        ctx.quadraticCurveTo(1133, 1307, 1159, 1307)
        ctx.lineTo(1609, 1307)
        ctx.quadraticCurveTo(1634, 1307, 1644, 1315)
        ctx.lineTo(1672, 1353)
        ctx.lineTo(1672, 1380)
        ctx.quadraticCurveTo(1658, 1388, 1624, 1388)
        ctx.lineTo(1130, 1388)
        ctx.quadraticCurveTo(1108, 1387, 1096, 1380)
        ctx.lineTo(1096, 1353)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1096, 1672, [
                [0, '#34333c'],
                [0.18, '#52515a'],
                [0.51, '#4a4952'],
                [0.87, '#41404a'],
                [1, '#313039'],
            ]),
            EDGE,
            4
        )
        ctx.beginPath()
        ctx.moveTo(1097, 1352)
        ctx.quadraticCurveTo(1108, 1359, 1159, 1359)
        ctx.lineTo(1628, 1359)
        ctx.quadraticCurveTo(1654, 1359, 1672, 1352)
        this.#stroke(ctx)
        for (const [x, y, size] of [
            [1138, 1349, 19],
            [1629, 1349, 18],
            [1154, 1317, 11],
            [1614, 1317, 12],
        ]) {
            this.#oval(ctx, x, y, size, 3.6, '#2d2c34', 2.5)
        }

        ctx.beginPath()
        ctx.moveTo(1192, 1183)
        ctx.lineTo(1576, 1183)
        ctx.lineTo(1589, 1204)
        ctx.lineTo(1589, 1338)
        ctx.lineTo(1576, 1344)
        ctx.lineTo(1192, 1344)
        ctx.lineTo(1178, 1338)
        ctx.lineTo(1178, 1204)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 1183, 1344, [
                [0, '#24232b'],
                [0.19, '#33323b'],
                [0.63, '#42414a'],
                [1, '#4a4952'],
            ]),
            EDGE,
            4
        )
        ctx.beginPath()
        ctx.moveTo(1192, 1193)
        ctx.lineTo(1192, 1339)
        ctx.moveTo(1576, 1193)
        ctx.lineTo(1576, 1340)
        this.#stroke(ctx, 'rgba(137, 133, 147, 0.23)', 4.2)
    }

    #drawTurbine(ctx: DrawingContext, phase: number): void {
        ctx.beginPath()
        ctx.moveTo(1315, 845)
        ctx.lineTo(1259, 892)
        ctx.lineTo(1259, 968)
        ctx.lineTo(1316, 1014)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1260, 875, 1321, 1007, [
                [0, '#234554'],
                [0.26, '#608997'],
                [0.52, '#2a4552'],
                [1, '#263a44'],
            ]),
            '#1a2d3b',
            4.1
        )
        ctx.beginPath()
        ctx.moveTo(1268, 884)
        ctx.lineTo(1268, 978)
        this.#stroke(ctx, '#304857', 2.9)

        ctx.beginPath()
        ctx.moveTo(1320, 756)
        ctx.lineTo(1452, 756)
        ctx.bezierCurveTo(1486, 843, 1480, 1002, 1456, 1103)
        ctx.lineTo(1320, 1103)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1356, 850, 1479, 945, [
                [0, '#172b36'],
                [0.43, '#293e48'],
                [0.76, '#568598'],
                [1, '#2c4756'],
            ]),
            '#172933',
            4
        )

        // Project the blades of the side-on rotor as they turn around the pipe axis.
        const blades = Array.from({ length: 8 }, (_, index) => {
            const angle = phase * 2 * Math.PI * 22 + (index * Math.PI) / 4
            return { angle, depth: Math.cos(angle) }
        }).sort((a, b) => a.depth - b.depth)

        ctx.save()
        for (const { angle, depth } of blades) {
            if (depth <= -0.08) continue

            const start = this.#projectBlade(1334, 46, angle + 0.25)
            const tip = this.#projectBlade(1432, 175, angle + 0.37)
            const trailingTip = this.#projectBlade(1465, 157, angle - 0.1)
            const base = this.#projectBlade(1396, 47, angle - 0.22)

            ctx.globalAlpha = Math.min(1, (depth + 0.08) * 2.4)
            ctx.beginPath()
            ctx.moveTo(...start)
            ctx.lineTo(...tip)
            ctx.quadraticCurveTo(
                trailingTip[0] + 6,
                (tip[1] + trailingTip[1]) / 2,
                ...trailingTip
            )
            ctx.lineTo(...base)
            ctx.closePath()
            this.#paint(
                ctx,
                pipeGradient(ctx, start[0], start[1] - 9, tip[0], tip[1] + 9, [
                    [0, '#182a35'],
                    [0.42, '#364c5b'],
                    [0.76, '#34505f'],
                    [1, '#203a48'],
                ]),
                '#152833',
                3.5
            )
            ctx.beginPath()
            ctx.moveTo(start[0], start[1] - 2)
            ctx.lineTo(tip[0], tip[1] - 1)
            this.#stroke(
                ctx,
                `rgba(176, 223, 235, ${0.18 + 0.37 * Math.max(0, depth)})`,
                3.8
            )
        }
        ctx.restore()

        this.#box(
            ctx,
            1311,
            755,
            28,
            355,
            5,
            this.#horizontal(ctx, 1311, 1339, [
                [0, '#1c3e50'],
                [0.36, '#4e7484'],
                [0.48, '#7796a2'],
                [0.73, '#314c5b'],
                [1, '#233b48'],
            ]),
            4.1
        )
    }

    #projectBlade(x: number, radius: number, angle: number): [number, number] {
        return [
            x + (15 * Math.cos(angle) * radius) / 160,
            932 + Math.sin(angle) * radius,
        ]
    }

    #drawFlowRibbons(ctx: DrawingContext, phase: number): void {
        const travel = phase * 2 * Math.PI
        const tint = this.#horizontal(ctx, 625, 2160, [
            [0, 'rgba(109, 244, 255, 0.12)'],
            [0.2, 'rgba(128, 247, 255, 0.52)'],
            [0.43, 'rgba(126, 240, 255, 0.32)'],
            [0.55, 'rgba(106, 233, 255, 0.12)'],
            [0.8, 'rgba(110, 237, 255, 0.42)'],
            [1, 'rgba(148, 245, 255, 0.28)'],
        ])
        for (const [index, lane] of [803, 855, 955, 1014].entries()) {
            const ripple = Math.sin(travel * (index + 1) + index) * 17
            const clearance = lane < 918 ? -68 : 65
            const wake = lane + (lane < 918 ? -23 : 18)
            ctx.beginPath()
            ctx.moveTo(598, lane + ripple)
            ctx.bezierCurveTo(
                870,
                lane + 55,
                1110,
                lane + ripple,
                1368,
                lane + clearance
            )
            ctx.bezierCurveTo(
                1580,
                wake - ripple,
                1810,
                lane + 55,
                2180,
                wake + ripple
            )
            ctx.save()
            ctx.globalAlpha = 0.32
            this.#stroke(ctx, tint, 41)
            ctx.restore()
            this.#stroke(ctx, tint, index % 2 === 0 ? 12 : 16)
        }
    }

    #drawCurrents(ctx: DrawingContext, phase: number): void {
        // Each ribbon travels through the window at a speed set by its distance from the pipe wall.
        for (let index = 0; index < 40; index++) {
            const seed = index * 2.399963
            const lane = 807 + ((index * 79) % 241)
            const distanceFromCore = Math.abs(lane - 930) / 127
            const speed = 0.095 + 0.095 * (1 - distanceFromCore ** 2)
            // Each lane completes a whole number of trips so the animation loops smoothly.
            const trips = Math.round(speed * FLOW_LOOP_SECONDS)
            const progress = (phase * trips + ((index * 53) % 101) / 101) % 1
            const head = 610 + progress * 1595
            const length =
                84 + 81 * (1 - distanceFromCore) + ((index * 29) % 65)

            const heightAt = (x: number) => {
                const nearHub = Math.exp(-(((x - 1306) / 193) ** 2))
                const deflection =
                    Math.sign(lane - 930) *
                    (1 - distanceFromCore) *
                    nearHub *
                    55
                const drift =
                    Math.sin(x * 0.008 + seed) *
                    (7 + 9 * (1 - distanceFromCore))
                return lane + deflection + drift
            }

            const tail = head - length
            const middle = tail + length * 0.55
            const opacity =
                (0.14 + ((index * 17) % 47) / 135) *
                Math.min(1, progress * 15, (1 - progress) * 18)
            const width = 4 + ((index * 23) % 11)
            const tint = (alpha: number) => `rgba(139, 243, 255, ${alpha})`
            const ribbon = this.#horizontal(ctx, tail, head, [
                [0, tint(0)],
                [0.35, tint(opacity * 0.47)],
                [0.68, tint(opacity)],
                [1, tint(0)],
            ])

            ctx.beginPath()
            ctx.moveTo(tail, heightAt(tail))
            ctx.quadraticCurveTo(middle, heightAt(middle), head, heightAt(head))
            ctx.save()
            ctx.globalAlpha = 0.3
            this.#stroke(ctx, ribbon, width + 13)
            ctx.restore()
            this.#stroke(ctx, ribbon, width)
        }
    }

    #drawWake(ctx: DrawingContext, phase: number): void {
        // The wake opens out behind the blades, losing contrast as it moves downstream.
        for (let index = 0; index < 12; index++) {
            const progress = (phase * 14 + index / 6) % 1
            const side = index < 6 ? -1 : 1
            const angle = progress * (2.4 + (index % 3) * 0.16) + index * 2.1
            const x = 1472 + progress * (563 + (index % 3) * 22)
            const y = 932 + side * (37 + progress * 57) + 13 * Math.sin(angle)
            const radius = 15 + progress * 51
            const opacity = Math.sin(progress * Math.PI) * (1 - progress * 0.55)
            const tint = (alpha: number) => `rgba(132, 234, 250, ${alpha})`
            const ripple = this.#horizontal(
                ctx,
                x - radius * 1.8,
                x + radius * 1.8,
                [
                    [0, tint(0)],
                    [0.25, tint(opacity * 0.32)],
                    [0.59, tint(opacity * 0.53)],
                    [1, tint(0)],
                ]
            )

            ctx.beginPath()
            ctx.ellipse(
                x,
                y,
                radius * 1.8,
                radius * 0.55,
                side * 0.25,
                angle,
                angle + Math.PI * 1.3
            )
            ctx.save()
            ctx.globalAlpha = 0.32
            this.#stroke(ctx, ripple, 17)
            ctx.restore()
            this.#stroke(ctx, ripple, 5)
        }
    }

    #drawCutaway(ctx: DrawingContext, phase: number): void {
        const opening = new Path2D()
        opening.moveTo(697, 759)
        opening.lineTo(1006, 759)
        opening.quadraticCurveTo(1030, 760, 1040, 752)
        opening.lineTo(1728, 752)
        opening.quadraticCurveTo(1740, 759, 1763, 759)
        opening.lineTo(2080, 759)
        opening.quadraticCurveTo(2089, 758, 2092, 773)
        opening.lineTo(2109, 875)
        opening.bezierCurveTo(2120, 903, 2162, 946, 2151, 969)
        opening.quadraticCurveTo(2111, 1046, 2082, 1076)
        opening.lineTo(1738, 1076)
        opening.quadraticCurveTo(1726, 1077, 1714, 1084)
        opening.lineTo(1625, 1084)
        opening.quadraticCurveTo(1603, 1094, 1584, 1107)
        opening.lineTo(1178, 1107)
        opening.quadraticCurveTo(1168, 1107, 1136, 1085)
        opening.lineTo(1043, 1085)
        opening.quadraticCurveTo(1036, 1085, 1021, 1076)
        opening.lineTo(697, 1076)
        opening.quadraticCurveTo(683, 1065, 672, 955)
        opening.bezierCurveTo(659, 928, 618, 887, 628, 863)
        opening.closePath()

        ctx.save()
        ctx.clip(opening)
        // A filled pipe keeps the upper and lower walls dark while light travels through the core.
        ctx.fillStyle = this.#vertical(ctx, 752, 1107, [
            [0, '#1b3c58'],
            [0.13, '#429ac2'],
            [0.35, '#56c4e3'],
            [0.54, '#399fce'],
            [0.76, '#41a6cd'],
            [0.94, '#276b98'],
            [1, '#1e476c'],
        ])
        ctx.fill(opening)
        this.#radial(ctx, 800, 893, 370, 137, 'rgba(68, 208, 241, 0.29)')
        this.#radial(ctx, 1970, 936, 326, 155, 'rgba(79, 213, 248, 0.26)')
        this.#radial(ctx, 1372, 943, 238, 229, 'rgba(18, 48, 83, 0.34)')

        ctx.beginPath()
        for (const x of [1075, 1102, 1144, 1180, 1586, 1623, 1661, 1685]) {
            ctx.moveTo(x, 757)
            ctx.bezierCurveTo(x + 13, 846, x - 7, 1028, x + 15, 1094)
        }
        this.#stroke(ctx, 'rgba(27, 68, 102, 0.31)', 3.3)

        this.#drawFlowRibbons(ctx, phase)
        this.#drawCurrents(ctx, phase)
        this.#drawWake(ctx, phase)
        this.#drawTurbine(ctx, phase)
        ctx.restore()

        ctx.save()
        ctx.clip(opening)
        ctx.strokeStyle = '#435d73'
        ctx.lineWidth = 31
        ctx.stroke(opening)
        ctx.strokeStyle = '#20374b'
        ctx.lineWidth = 24
        ctx.stroke(opening)
        ctx.restore()
        ctx.strokeStyle = '#19232f'
        ctx.lineWidth = 4.5
        ctx.stroke(opening)
    }

    #drawSensorConnection(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(900, 579)
        ctx.lineTo(901, 468)
        ctx.bezierCurveTo(901, 425, 927, 408, 970, 411)
        ctx.lineCap = 'round'
        this.#stroke(ctx, EDGE, 28)
        this.#stroke(ctx, '#494852', 21)
        ctx.beginPath()
        ctx.moveTo(894, 549)
        ctx.lineTo(894, 467)
        ctx.bezierCurveTo(895, 435, 913, 418, 937, 410)
        this.#stroke(ctx, 'rgba(191, 187, 198, 0.43)', 4.3)
        ctx.lineCap = 'butt'

        this.#box(
            ctx,
            962,
            381,
            81,
            56,
            13,
            this.#vertical(ctx, 381, 437, PIPE_STEEL),
            3.9
        )
        this.#box(
            ctx,
            975,
            372,
            45,
            76,
            6,
            this.#vertical(ctx, 372, 448, [
                [0, '#777681'],
                [0.23, '#575660'],
                [0.7, '#4c4b55'],
                [1, '#30303a'],
            ]),
            3.4
        )
        ctx.beginPath()
        ctx.moveTo(975, 390)
        ctx.lineTo(1020, 390)
        ctx.moveTo(975, 428)
        ctx.lineTo(1020, 428)
        this.#stroke(ctx, EDGE, 2.9)
        this.#box(
            ctx,
            1027,
            348,
            69,
            119,
            13,
            this.#vertical(ctx, 348, 467, PIPE_STEEL),
            4.1
        )

        this.#box(
            ctx,
            867,
            566,
            69,
            63,
            10,
            this.#horizontal(ctx, 867, 936, [
                [0, '#32323a'],
                [0.13, '#494952'],
                [0.34, '#7b7b84'],
                [0.57, '#4f4f57'],
                [0.82, '#303038'],
                [1, '#45454e'],
            ]),
            3.2
        )
        this.#box(
            ctx,
            861,
            580,
            81,
            39,
            8,
            this.#horizontal(ctx, 861, 942, [
                [0, '#53525d'],
                [0.28, '#8f8d9a'],
                [0.61, '#62616e'],
                [1, '#4a4a54'],
            ]),
            3.5
        )
        ctx.beginPath()
        ctx.moveTo(880, 581)
        ctx.lineTo(881, 618)
        ctx.moveTo(924, 581)
        ctx.lineTo(924, 618)
        this.#stroke(ctx, EDGE, 2.4)

        ctx.beginPath()
        ctx.moveTo(806, 627)
        ctx.lineTo(992, 627)
        ctx.quadraticCurveTo(1008, 635, 999, 677)
        ctx.lineTo(987, 706)
        ctx.lineTo(785, 706)
        ctx.quadraticCurveTo(783, 698, 790, 682)
        ctx.lineTo(795, 644)
        ctx.quadraticCurveTo(799, 628, 806, 627)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 627, 706, PIPE_STEEL), EDGE, 4)
        for (const x of [815, 886, 958]) {
            this.#oval(ctx, x, 687, 10, 5.5, '#5e5e6a', 2.6)
        }
    }

    #drawInstrument(ctx: DrawingContext): void {
        this.#box(
            ctx,
            1193,
            569,
            381,
            44,
            7,
            this.#horizontal(ctx, 1193, 1574, [
                [0, '#30303a'],
                [0.25, '#26262f'],
                [0.53, '#504e58'],
                [0.89, '#3c3a46'],
                [1, '#2e2d36'],
            ]),
            4
        )

        ctx.beginPath()
        ctx.moveTo(1197, 611)
        ctx.lineTo(1571, 611)
        ctx.lineTo(1571, 626)
        ctx.bezierCurveTo(1453, 749, 1304, 748, 1197, 628)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1197, 1571, [
                [0, '#32313a'],
                [0.24, '#292932'],
                [0.47, '#53515b'],
                [0.62, '#47454f'],
                [0.75, '#282832'],
                [1, '#3d3c46'],
            ]),
            EDGE,
            4
        )

        ctx.beginPath()
        ctx.moveTo(1471, 611)
        ctx.lineTo(1471, 696)
        ctx.moveTo(1498, 611)
        ctx.lineTo(1497, 682)
        this.#stroke(ctx, '#262530', 3.1)
        this.#oval(ctx, 1485, 637, 7, 7, '#555560', 2.8)

        const endCap = new Path2D()
        endCap.moveTo(1825, 208)
        endCap.lineTo(1903, 208)
        endCap.bezierCurveTo(1928, 208, 1935, 271, 1936, 312)
        endCap.bezierCurveTo(1939, 357, 1939, 403, 1936, 442)
        endCap.bezierCurveTo(1933, 493, 1924, 543, 1903, 543)
        endCap.lineTo(1816, 543)
        endCap.closePath()

        ctx.save()
        ctx.clip(endCap)
        ctx.fillStyle = this.#vertical(ctx, 208, 543, [
            [0, '#48474c'],
            [0.13, '#4f4e54'],
            [0.19, '#56555b'],
            [0.27, '#838187'],
            [0.32, '#77767b'],
            [0.38, '#57565c'],
            [0.52, '#514f55'],
            [0.66, '#403f45'],
            [0.78, '#313037'],
            [0.9, '#2d2c32'],
            [0.96, '#38373e'],
            [1, '#414047'],
        ])
        ctx.fill(endCap)
        ctx.fillStyle = this.#horizontal(ctx, 1871, 1911, [
            [0, 'rgba(16, 15, 21, 0.34)'],
            [0.46, 'rgba(20, 19, 25, 0.12)'],
            [1, 'transparent'],
        ])
        ctx.fillRect(1824, 208, 89, 335)

        ctx.beginPath()
        ctx.moveTo(1907, 213)
        ctx.bezierCurveTo(1923, 227, 1928, 303, 1927, 375)
        ctx.bezierCurveTo(1928, 446, 1924, 516, 1907, 539)
        ctx.lineTo(1942, 549)
        ctx.lineTo(1942, 205)
        ctx.closePath()
        ctx.fillStyle = 'rgba(30, 29, 36, 0.18)'
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(1907, 213)
        ctx.bezierCurveTo(1923, 227, 1928, 303, 1927, 375)
        ctx.bezierCurveTo(1928, 446, 1924, 516, 1907, 539)
        this.#stroke(ctx, '#29282e', 1.8)

        // The grip recesses run to the outer wall and follow the cap's taper.
        for (const [top, bottom, left, shoulder, upperShade, lowerShade] of [
            [216, 225, 1888, 1907, '#4f4e55', '#48474d'],
            [253, 289, 1896, 1921, '#444349', '#6b6a71'],
            [345, 402, 1901, 1927, '#57565c', '#4b4a50'],
            [459, 496, 1897, 1919, '#39383e', '#2e2d33'],
            [525, 534, 1887, 1907, '#3b3a41', '#35343b'],
        ] as const) {
            ctx.beginPath()
            ctx.moveTo(left, top)
            ctx.lineTo(shoulder, top)
            ctx.quadraticCurveTo(1938, top + 2, 1947, top + 10)
            ctx.lineTo(1947, bottom + 9)
            ctx.quadraticCurveTo(1938, bottom + 3, shoulder, bottom)
            ctx.lineTo(left, bottom)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, top, bottom, [
                    [0, upperShade],
                    [1, lowerShade],
                ]),
                '#26252c',
                2.5
            )
        }
        ctx.restore()
        ctx.strokeStyle = EDGE
        ctx.lineWidth = 3.7
        ctx.stroke(endCap)
        ctx.beginPath()
        ctx.moveTo(1815, 192)
        ctx.lineTo(1866, 192)
        ctx.bezierCurveTo(1889, 192, 1893, 560, 1867, 560)
        ctx.lineTo(1812, 560)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 192, 560, [
                [0, '#49484e'],
                [0.14, '#4e4d53'],
                [0.19, '#77767c'],
                [0.225, '#a3a1a7'],
                [0.254, '#a09fa4'],
                [0.29, '#7a797f'],
                [0.36, '#64636a'],
                [0.48, '#545359'],
                [0.57, '#4e4d54'],
                [0.68, '#424147'],
                [0.76, '#34333a'],
                [0.89, '#29282e'],
                [0.96, '#3c3b41'],
                [1, '#3a3940'],
            ]),
            EDGE,
            4
        )

        ctx.beginPath()
        ctx.moveTo(1119, 171)
        ctx.lineTo(1808, 171)
        ctx.quadraticCurveTo(1819, 171, 1834, 194)
        ctx.bezierCurveTo(1852, 244, 1852, 477, 1833, 559)
        ctx.quadraticCurveTo(1818, 582, 1806, 582)
        ctx.lineTo(1123, 582)
        ctx.bezierCurveTo(1098, 582, 1073, 551, 1064, 535)
        ctx.quadraticCurveTo(1058, 527, 1058, 500)
        ctx.lineTo(1058, 244)
        ctx.quadraticCurveTo(1058, 217, 1074, 203)
        ctx.bezierCurveTo(1087, 190, 1098, 171, 1119, 171)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1090, 172, 1792, 582, [
                [0, '#777580'],
                [0.052, '#3b3a43'],
                [0.34, '#57555f'],
                [0.56, '#3e3d47'],
                [0.78, '#272630'],
                [1, '#34333c'],
            ]),
            EDGE,
            4.7
        )

        ctx.beginPath()
        ctx.moveTo(1150, 210)
        ctx.lineTo(1642, 210)
        ctx.lineTo(1687, 269)
        ctx.lineTo(1812, 269)
        ctx.quadraticCurveTo(1825, 362, 1812, 483)
        ctx.lineTo(1694, 483)
        ctx.lineTo(1642, 542)
        ctx.lineTo(1148, 542)
        ctx.quadraticCurveTo(1140, 541, 1134, 535)
        ctx.lineTo(1109, 500)
        ctx.quadraticCurveTo(1101, 491, 1101, 482)
        ctx.lineTo(1101, 269)
        ctx.quadraticCurveTo(1102, 263, 1109, 257)
        ctx.lineTo(1141, 216)
        ctx.quadraticCurveTo(1146, 210, 1150, 210)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1110, 258, 1807, 485, [
                [0, '#4b4a54'],
                [0.44, '#605e68'],
                [0.67, '#4d4b56'],
                [1, '#42414b'],
            ]),
            EDGE,
            4.6
        )

        ctx.beginPath()
        ctx.moveTo(1110, 469)
        ctx.lineTo(1110, 269)
        ctx.lineTo(1151, 216)
        ctx.lineTo(1640, 215)
        this.#stroke(ctx, 'rgba(160, 156, 169, 0.40)', 4)
        for (const y of [212, 541])
            this.#oval(ctx, 1101, y, 13.4, 13.4, '#383741', 4.3)

        for (const [top, bottom] of [
            [171, 278],
            [474, 581],
        ]) {
            ctx.beginPath()
            ctx.moveTo(1684, top)
            ctx.lineTo(1811, top)
            ctx.quadraticCurveTo(1824, top + 18, 1827, bottom - 9)
            ctx.lineTo(1684, bottom)
            ctx.lineTo(1640, top + 40)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, top, bottom, PIPE_STEEL),
                EDGE,
                3.5
            )
        }

        ctx.beginPath()
        ctx.moveTo(1661, 356)
        ctx.lineTo(1735, 356)
        ctx.lineTo(1735, 339)
        ctx.lineTo(1785, 373)
        ctx.lineTo(1735, 405)
        ctx.lineTo(1735, 388)
        ctx.lineTo(1661, 388)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 338, 406, [
                [0, '#282732'],
                [0.47, '#61616b'],
                [0.73, '#a2a0ab'],
                [1, '#6b6974'],
            ]),
            EDGE,
            3.7
        )
    }

    #drawDisplay(ctx: DrawingContext): void {
        this.#box(
            ctx,
            1163,
            287,
            462,
            156,
            11,
            pipeGradient(ctx, 1163, 288, 1625, 443, [
                [0, '#363640'],
                [0.57, '#4d5661'],
                [1, '#3d3e48'],
            ]),
            4.3
        )
        this.#box(
            ctx,
            1177,
            301,
            433,
            130,
            4,
            this.#vertical(ctx, 301, 431, [
                [0, '#1c2936'],
                [0.27, '#1e2f3c'],
                [0.67, '#233745'],
                [1, '#1d2c39'],
            ]),
            3.7
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1385, 368, 193, 70, 'rgba(34, 193, 214, 0.23)')
        this.#radial(ctx, 1529, 369, 103, 57, 'rgba(53, 182, 203, 0.23)')
        ctx.restore()

        ctx.fillStyle = '#8dffff'
        ctx.shadowColor = 'rgba(77, 228, 248, 0.64)'
        ctx.shadowBlur =
            8.5 * Math.hypot(ctx.getTransform().a, ctx.getTransform().b)
        const digits = [
            [1237, ['b', 'c']],
            [1291, ['a', 'c', 'd', 'f', 'g']],
            [1362, ['b', 'c', 'f', 'g']],
            [1437, ['a', 'c', 'd', 'e', 'f', 'g']],
            [1489, ['a', 'b', 'e', 'f', 'g']],
            [1538, ['a', 'b', 'c', 'e', 'f']],
        ] as const
        for (const [x, bars] of digits) {
            ctx.save()
            ctx.translate(x, 332)
            ctx.scale(0.94, 0.91)
            this.#drawDigit(ctx, bars)
            ctx.restore()
        }
        ctx.beginPath()
        ctx.roundRect(1343, 392, 9.5, 9, 2)
        ctx.roundRect(1556, 338, 6.5, 38, 2)
        ctx.fill()
        ctx.shadowBlur = 0

        this.#box(
            ctx,
            1163,
            457,
            462,
            57,
            5,
            this.#vertical(ctx, 457, 514, [
                [0, '#23232c'],
                [0.3, '#34343c'],
                [1, '#26262f'],
            ]),
            3.4
        )
        ctx.fillStyle = '#d1d2d3'
        ctx.font =
            'bold 45px "Liberation Sans Narrow", "Arial Narrow", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('MAKE-UP WATER FLOW', 1394, 502, 443)
    }
}

export interface MakeupWaterFlowMeterBlock extends OwnOptionAccessors<
    MakeupWaterFlowMeterBlockOptions,
    PipeJoinOptions
> {}
