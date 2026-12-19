import {
    PipeJoinBlock,
    type PipeJoinOptions,
    type PipePortId,
    type PipeFlange,
} from '../utilities/PipeEndpoints'
import { type OwnOptionAccessors } from '@2flexible/2flex'
import { drawBeveledPipeFlange } from '../utilities/PipeFittingDrawing'

export interface BoilerDrumBlockOptions extends PipeJoinOptions {
    /**
     * The level of the drum, in percent.
     */
    level?: number
    /**
     * The phase of the wave on the surface of the water.
     *
     * The value is between zero and one, the animation of the vessel moves
     * it.
     */
    phase?: number
    /**
     * The duration of one wave on the surface of the water.
     */
    waveDuration?: number
    /** Shows the left flanged pipe on top of the drum. */
    topLeftPort?: boolean
    /** Shows the right flanged pipe on top of the drum. */
    topRightPort?: boolean
    /** Shows the upper flanged pipe on the left side. */
    upperLeftPort?: boolean
    /** Shows the upper flanged pipe on the right side. */
    upperRightPort?: boolean
    /** Shows the lower flanged pipe on the left side. */
    lowerLeftPort?: boolean
    /** Shows the lower flanged pipe on the right side. */
    lowerRightPort?: boolean
}

const DEFAULT_WIDTH = 480
const DEFAULT_HEIGHT = 254
const DEFAULT_WAVE_DURATION = 4200

const DESIGN_LEFT = 261
const DESIGN_TOP = 299
const DESIGN_WIDTH = 2281
const DESIGN_HEIGHT = 1209
const PORTS_LEFT = -8
const PORTS_RIGHT = 2856
const PORTS_TOP = -14
const PORT_KEYS = [
    'topLeftPort',
    'topRightPort',
    'upperLeftPort',
    'upperRightPort',
    'lowerLeftPort',
    'lowerRightPort',
] as const

const WINDOW_TOP = 419
const WINDOW_BOTTOM = 1170
const WAVE_LEFT = 475
const WAVE_RIGHT = 2390
const WAVE_STEPS = 120

type GradientStop = [offset: number, color: string]
type DrawingContext = OffscreenCanvasRenderingContext2D

const PORT_STEEL: GradientStop[] = [
    [0, '#29292b'],
    [0.15, '#404043'],
    [0.31, '#5b5a5e'],
    [0.48, '#47464b'],
    [0.75, '#2c2c32'],
    [0.93, '#24242a'],
    [1, '#34343a'],
]

/** Draws the cutaway boiler drum and its live water level. */
export class BoilerDrumBlock extends PipeJoinBlock<BoilerDrumBlockOptions> {
    constructor(options: BoilerDrumBlockOptions) {
        super(options)
        this.addProperty('level', 51.2)
        this.addProperty('phase', 0)
        this.addProperty('waveDuration', DEFAULT_WAVE_DURATION)
        for (const port of PORT_KEYS) this.addProperty(port, false)
        const bounds = this.#designBounds()
        if (this.options.get('width') === undefined)
            this.width(
                Math.round((DEFAULT_WIDTH * bounds.width) / DESIGN_WIDTH)
            )
        if (this.options.get('height') === undefined)
            this.height(
                Math.round((DEFAULT_HEIGHT * bounds.height) / DESIGN_HEIGHT)
            )
        this.#startWave()
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return

        const width = this.width()
        const height = this.height()
        if (width <= 0 || height <= 0) return

        const level = this.level()
        const fill = Number.isNaN(level)
            ? 0
            : Math.min(100, Math.max(0, level)) / 100

        context.save()
        // Map the vessel contours to the box resolved by 2flex.
        context.translate(this.x(), this.y())
        const bounds = this.#designBounds()
        context.scale(width / bounds.width, height / bounds.height)
        context.translate(-bounds.left, -bounds.top)
        context.lineJoin = 'round'
        this.#drawBase(context)
        this.#drawPorts(context)
        this.#drawShell(context)
        this.#drawWindow(context, fill)
        this.#drawFeet(context)
        context.restore()
    }

    #designBounds() {
        const sidePorts =
            this.upperLeftPort() ||
            this.upperRightPort() ||
            this.lowerLeftPort() ||
            this.lowerRightPort()
        const top =
            this.topLeftPort() || this.topRightPort() ? PORTS_TOP : DESIGN_TOP
        return {
            left: sidePorts ? PORTS_LEFT : DESIGN_LEFT,
            top,
            width: sidePorts ? PORTS_RIGHT - PORTS_LEFT : DESIGN_WIDTH,
            height: DESIGN_TOP + DESIGN_HEIGHT - top,
        }
    }

    #ports(): {
        side: PipePortId
        x: number
        y: number
        turn: -1 | 0 | 1
        enabled: boolean
    }[] {
        return [
            {
                side: 'top-left',
                x: 825,
                y: -5,
                turn: 0,
                enabled: this.topLeftPort(),
            },
            {
                side: 'top-right',
                x: 2045,
                y: -5,
                turn: 0,
                enabled: this.topRightPort(),
            },
            {
                side: 'upper-left',
                x: 0,
                y: 535,
                turn: -1,
                enabled: this.upperLeftPort(),
            },
            {
                side: 'upper-right',
                x: 2848,
                y: 535,
                turn: 1,
                enabled: this.upperRightPort(),
            },
            {
                side: 'lower-left',
                x: 0,
                y: 1080,
                turn: -1,
                enabled: this.lowerLeftPort(),
            },
            {
                side: 'lower-right',
                x: 2848,
                y: 1080,
                turn: 1,
                enabled: this.lowerRightPort(),
            },
        ]
    }

    pipeSides(): readonly PipePortId[] {
        return this.#ports()
            .filter((port) => port.enabled)
            .map((port) => port.side)
    }

    pipeFlange(side: PipePortId): PipeFlange {
        const port = this.#ports().find(
            (port) => port.side === side && port.enabled
        )
        if (!port)
            throw new RangeError(
                `[2flex] This boiler drum has no ${side} flange.`
            )
        const bounds = this.#designBounds()
        return this.designFlange(
            {
                x: bounds.left,
                y: bounds.top,
                width: bounds.width,
                height: bounds.height,
            },
            { x: port.x, y: port.y, angle: ((port.turn - 1) * Math.PI) / 2 }
        )
    }

    #drawPorts(context: DrawingContext): void {
        for (const port of this.#ports())
            if (port.enabled)
                this.#drawPort(context, port.x, port.y, port.turn, port.side)
    }

    #drawPort(
        context: DrawingContext,
        x: number,
        y: number,
        turn: -1 | 0 | 1,
        side: PipePortId
    ): void {
        const top = turn === 0
        const pipeHalf = top ? 83 : 61
        const flangeHalf = top ? 127 : 94
        const rootHalf = top ? 123 : 78
        const rootStart = top ? 260 : 280
        const rootEnd = top ? 317 : 356

        context.save()
        context.translate(x, y)
        context.rotate((turn * Math.PI) / 2)
        if (turn === -1) context.scale(-1, 1)
        const steel = context.createLinearGradient(-pipeHalf, 0, pipeHalf, 0)
        for (const [offset, color] of PORT_STEEL)
            steel.addColorStop(offset, color)

        context.beginPath()
        context.rect(-pipeHalf, 69, pipeHalf * 2, rootStart - 64)
        this.#paint(context, steel)
        drawBeveledPipeFlange(
            context,
            {
                x: 0,
                y: 0,
                angle: -Math.PI / 2,
                half: flangeHalf,
                depth: top ? 92 : 78,
                neckHalf: pipeHalf,
                collarHalf: pipeHalf + 10,
            },
            PORT_STEEL,
            1,
            this.flangePreviewIntensity(side),
            PORT_STEEL
        )

        context.beginPath()
        context.roundRect(
            -rootHalf,
            rootStart,
            rootHalf * 2,
            rootEnd - rootStart,
            15
        )
        this.#paint(context, steel)
        context.beginPath()
        context.moveTo(-rootHalf + 5, rootStart + 12)
        context.quadraticCurveTo(0, rootStart + 4, rootHalf - 5, rootStart + 12)
        context.strokeStyle = '#656369'
        context.lineWidth = 2
        context.stroke()
        context.restore()
    }

    /**
     * Starts the wave on the surface of the water.
     */
    #startWave(): void {
        this.animate({
            phase: [0, 1],
            duration: this.waveDuration(),
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #verticalGradient(
        context: OffscreenCanvasRenderingContext2D,
        top: number,
        bottom: number,
        stops: GradientStop[]
    ) {
        const gradient = context.createLinearGradient(0, top, 0, bottom)
        for (const [offset, color] of stops)
            gradient.addColorStop(offset, color)
        return gradient
    }

    #glow(
        context: OffscreenCanvasRenderingContext2D,
        x: number,
        y: number,
        radiusX: number,
        radiusY: number,
        color: string
    ): void {
        context.save()
        context.translate(x, y)
        context.scale(radiusX, radiusY)
        const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1)
        gradient.addColorStop(0, color)
        gradient.addColorStop(1, 'transparent')
        context.fillStyle = gradient
        context.fillRect(-1, -1, 2, 2)
        context.restore()
    }

    #paint(
        context: OffscreenCanvasRenderingContext2D,
        color: string | CanvasGradient,
        stroke = '#141419',
        width = 3
    ): void {
        context.fillStyle = color
        context.fill()
        context.strokeStyle = stroke
        context.lineWidth = width
        context.stroke()
    }

    #polygonPath(
        context: OffscreenCanvasRenderingContext2D,
        points: [number, number][]
    ): void {
        context.beginPath()
        context.moveTo(...points[0])
        for (const point of points.slice(1)) context.lineTo(...point)
        context.closePath()
    }

    #drawBase(context: OffscreenCanvasRenderingContext2D): void {
        context.beginPath()
        context.roundRect(571, 1386, 1711, 98, [33, 33, 3, 3])
        this.#paint(
            context,
            this.#verticalGradient(context, 1386, 1484, [
                [0, '#313136'],
                [0.33, '#17171b'],
                [0.8, '#18181d'],
                [1, '#26262b'],
            ])
        )

        context.beginPath()
        context.moveTo(527, 1506)
        context.lineTo(527, 1484)
        context.quadraticCurveTo(548, 1460, 572, 1460)
        context.lineTo(2281, 1460)
        context.quadraticCurveTo(2306, 1460, 2326, 1484)
        context.lineTo(2326, 1506)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 1460, 1506, [
                [0, '#252529'],
                [0.45, '#303035'],
                [0.52, '#202024'],
                [1, '#29292e'],
            ])
        )
    }

    #drawShell(context: OffscreenCanvasRenderingContext2D): void {
        context.beginPath()
        context.moveTo(454, 301)
        context.lineTo(2396, 301)
        context.bezierCurveTo(2436, 301, 2468, 331, 2487, 376)
        context.bezierCurveTo(2554, 531, 2559, 1051, 2497, 1210)
        context.bezierCurveTo(2481, 1265, 2453, 1298, 2400, 1298)
        context.lineTo(448, 1298)
        context.bezierCurveTo(401, 1298, 372, 1268, 355, 1215)
        context.bezierCurveTo(291, 1052, 291, 552, 360, 383)
        context.bezierCurveTo(379, 337, 403, 310, 454, 301)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 301, 1298, [
                [0, '#37363d'],
                [0.045, '#2f2e34'],
                [0.16, '#46454c'],
                [0.29, '#58575e'],
                [0.46, '#35343b'],
                [0.57, '#404047'],
                [0.72, '#35353b'],
                [0.83, '#25252b'],
                [0.92, '#2c2b31'],
                [1, '#222228'],
            ])
        )

        context.save()
        context.clip()
        this.#glow(context, 366, 599, 111, 331, 'rgba(203, 199, 210, 0.28)')
        this.#glow(context, 2482, 599, 100, 308, 'rgba(203, 199, 210, 0.25)')
        this.#glow(context, 1030, 439, 1040, 138, 'rgba(178, 175, 184, 0.08)')
        this.#glow(context, 1430, 1098, 1040, 181, 'rgba(68, 119, 158, 0.13)')
        context.restore()

        context.beginPath()
        context.moveTo(454, 301)
        context.bezierCurveTo(397, 469, 387, 1065, 448, 1298)
        context.moveTo(2394, 301)
        context.bezierCurveTo(2450, 469, 2460, 1065, 2399, 1298)
        context.strokeStyle = '#16161b'
        context.lineWidth = 4
        context.stroke()
    }

    #windowPath(
        context: OffscreenCanvasRenderingContext2D,
        inset: boolean
    ): void {
        context.beginPath()
        if (inset) {
            context.moveTo(539, 419)
            context.lineTo(2334, 419)
            context.quadraticCurveTo(2340, 419, 2341, 429)
            context.quadraticCurveTo(2359, 608, 2362, 805)
            context.quadraticCurveTo(2362, 811, 2357, 816)
            context.lineTo(2250, 915)
            context.quadraticCurveTo(2244, 921, 2243, 930)
            context.lineTo(2234, 990)
            context.lineTo(2130, 1004)
            context.quadraticCurveTo(2123, 1005, 2119, 1014)
            context.lineTo(2084, 1098)
            context.lineTo(1973, 1165)
            context.quadraticCurveTo(1966, 1170, 1958, 1170)
            context.lineTo(906, 1170)
            context.quadraticCurveTo(897, 1170, 890, 1166)
            context.lineTo(807, 1112)
            context.quadraticCurveTo(796, 1105, 789, 1093)
            context.lineTo(755, 1044)
            context.quadraticCurveTo(747, 1034, 736, 1029)
            context.lineTo(669, 999)
            context.lineTo(667, 934)
            context.quadraticCurveTo(667, 923, 659, 915)
            context.lineTo(558, 815)
            context.quadraticCurveTo(553, 810, 553, 801)
            context.bezierCurveTo(556, 728, 530, 666, 504, 573)
            context.quadraticCurveTo(501, 565, 504, 557)
        } else {
            context.moveTo(527, 398)
            context.lineTo(2350, 398)
            context.quadraticCurveTo(2377, 585, 2382, 811)
            context.quadraticCurveTo(2382, 821, 2376, 826)
            context.lineTo(2267, 925)
            context.quadraticCurveTo(2262, 931, 2261, 939)
            context.lineTo(2253, 1007)
            context.lineTo(2140, 1021)
            context.lineTo(2104, 1107)
            context.quadraticCurveTo(2100, 1115, 2092, 1120)
            context.lineTo(1986, 1184)
            context.quadraticCurveTo(1975, 1190, 1962, 1190)
            context.lineTo(903, 1190)
            context.quadraticCurveTo(893, 1190, 882, 1184)
            context.lineTo(795, 1127)
            context.quadraticCurveTo(784, 1120, 775, 1106)
            context.lineTo(743, 1058)
            context.quadraticCurveTo(738, 1051, 727, 1046)
            context.lineTo(652, 1014)
            context.lineTo(649, 935)
            context.quadraticCurveTo(649, 930, 643, 924)
            context.lineTo(541, 824)
            context.quadraticCurveTo(535, 819, 535, 810)
            context.bezierCurveTo(538, 731, 509, 660, 484, 574)
            context.quadraticCurveTo(481, 566, 484, 556)
        }
        context.closePath()
    }

    #drawFeet(context: OffscreenCanvasRenderingContext2D): void {
        context.beginPath()
        context.moveTo(744, 1213)
        context.bezierCurveTo(756, 1227, 747, 1298, 781, 1298)
        context.lineTo(781, 1387)
        context.lineTo(745, 1461)
        context.closePath()
        this.#paint(context, '#1b1b21')

        context.beginPath()
        context.moveTo(2108, 1213)
        context.bezierCurveTo(2096, 1227, 2105, 1298, 2072, 1298)
        context.lineTo(2072, 1387)
        context.lineTo(2108, 1461)
        context.closePath()
        this.#paint(context, '#1b1b21')

        this.#polygonPath(context, [
            [661, 1213],
            [745, 1213],
            [745, 1461],
            [662, 1461],
        ])
        this.#paint(
            context,
            this.#verticalGradient(context, 1213, 1461, [
                [0, '#19191e'],
                [1, '#303037'],
            ])
        )

        this.#polygonPath(context, [
            [2108, 1213],
            [2191, 1213],
            [2192, 1461],
            [2108, 1461],
        ])
        const rightFace = context.createLinearGradient(2108, 1213, 2192, 1213)
        rightFace.addColorStop(0, '#28282e')
        rightFace.addColorStop(0.24, '#38383f')
        rightFace.addColorStop(0.82, '#414148')
        rightFace.addColorStop(1, '#303037')
        this.#paint(context, rightFace)
    }

    #drawWater(
        context: OffscreenCanvasRenderingContext2D,
        surface: number,
        fill: number
    ): void {
        const depth = WINDOW_BOTTOM - surface

        if (fill < 1) {
            // One turn per phase cycle keeps the surface continuous at wraparound.
            const phase = this.phase()
            const angle = Number.isFinite(phase) ? phase * Math.PI * 2 : 0
            const amplitude = Math.min(1, (surface - WINDOW_TOP) / 7, depth / 7)
            const surfacePoint = (x: number) =>
                surface +
                amplitude *
                    (5 * Math.sin(x * 0.008 - angle) +
                        2 * Math.sin(x * 0.016 + angle))
            const bandDepth = Math.min(27, depth)
            const highlightPoint = (x: number) =>
                surfacePoint(x) +
                bandDepth * (1 + 0.3 * Math.sin(x * 0.007 - angle + 0.6))

            const water = new Path2D()
            this.#traceWave(water, WAVE_LEFT, WAVE_RIGHT, surfacePoint)
            water.lineTo(WAVE_RIGHT, WINDOW_BOTTOM + 1)
            water.lineTo(WAVE_LEFT, WINDOW_BOTTOM + 1)
            water.closePath()
            context.clip(water)

            const highlight = new Path2D()
            this.#traceWave(highlight, WAVE_LEFT, WAVE_RIGHT, surfacePoint)
            this.#traceWave(highlight, WAVE_RIGHT, WAVE_LEFT, highlightPoint)
            highlight.closePath()
            this.#paintWater(context, surface)

            context.fillStyle = this.#verticalGradient(
                context,
                surface,
                surface + bandDepth,
                [
                    [0, 'rgba(140, 233, 255, 0.05)'],
                    [1, 'rgba(163, 245, 255, 0.55)'],
                ]
            )
            context.fill(highlight)
            const crest = new Path2D()
            this.#traceWave(crest, WAVE_LEFT, WAVE_RIGHT, highlightPoint)
            context.strokeStyle = 'rgba(176, 251, 255, 0.66)'
            context.lineWidth = 5
            context.stroke(crest)
        } else {
            this.#paintWater(context, surface)
        }
    }

    #paintWater(
        context: OffscreenCanvasRenderingContext2D,
        surface: number
    ): void {
        context.fillStyle = this.#verticalGradient(
            context,
            surface,
            WINDOW_BOTTOM,
            [
                [0, '#3798c9'],
                [0.09, '#62d8f5'],
                [0.26, '#51c4ed'],
                [0.63, '#359bd0'],
                [0.9, '#3396cc'],
                [1, '#286eae'],
            ]
        )
        context.fillRect(
            WAVE_LEFT,
            WINDOW_TOP,
            WAVE_RIGHT - WAVE_LEFT,
            WINDOW_BOTTOM - WINDOW_TOP
        )

        this.#glow(context, 804, 873, 226, 324, 'rgba(134, 254, 255, 0.66)')
        this.#glow(context, 1002, 1091, 133, 268, 'rgba(129, 246, 253, 0.4)')
        this.#glow(context, 1725, 859, 310, 340, 'rgba(132, 251, 255, 0.65)')
        this.#glow(context, 1917, 1072, 139, 260, 'rgba(116, 230, 255, 0.44)')
        this.#glow(context, 2318, 883, 171, 272, 'rgba(29, 110, 188, 0.43)')
        this.#glow(context, 533, 925, 176, 264, 'rgba(20, 68, 136, 0.75)')
    }

    #drawWindow(
        context: OffscreenCanvasRenderingContext2D,
        fill: number
    ): void {
        const surface = WINDOW_BOTTOM - (WINDOW_BOTTOM - WINDOW_TOP) * fill

        this.#windowPath(context, false)
        this.#paint(
            context,
            this.#verticalGradient(context, 398, 1190, [
                [0, '#2c2b32'],
                [0.29, '#33343d'],
                [0.46, '#333843'],
                [0.67, '#354253'],
                [1, '#293a50'],
            ]),
            '#17181e',
            4
        )

        this.#windowPath(context, true)
        context.save()
        context.clip()
        context.fillStyle = this.#verticalGradient(
            context,
            WINDOW_TOP,
            WINDOW_BOTTOM,
            [
                [0, '#111115'],
                [0.22, '#121217'],
                [0.55, '#1b1b21'],
                [1, '#141a24'],
            ]
        )
        context.fill()

        if (fill > 0 && fill < 1) {
            const reflectionTop = surface - 140
            context.fillStyle = this.#verticalGradient(
                context,
                reflectionTop,
                surface,
                [
                    [0, 'rgba(36, 123, 171, 0)'],
                    [1, 'rgba(36, 123, 171, 0.48)'],
                ]
            )
            context.fillRect(
                WAVE_LEFT,
                reflectionTop,
                WAVE_RIGHT - WAVE_LEFT,
                148
            )
        }

        if (fill > 0) {
            context.save()
            this.#drawWater(context, surface, fill)
            context.restore()
        }

        // Paint the rim over the steam and water so its shadow follows each step.
        this.#windowPath(context, true)
        context.strokeStyle = 'rgba(3, 14, 31, 0.36)'
        context.lineWidth = 13
        context.stroke()
        context.restore()

        context.beginPath()
        context.moveTo(527, 398)
        context.lineTo(539, 419)
        context.moveTo(2350, 398)
        context.lineTo(2337, 419)
        context.strokeStyle = '#17181e'
        context.lineWidth = 3
        context.stroke()
    }

    #traceWave(
        path: Path2D,
        from: number,
        to: number,
        heightAt: (x: number) => number
    ): void {
        for (let step = 0; step <= WAVE_STEPS; step++) {
            const x = from + ((to - from) * step) / WAVE_STEPS
            path.lineTo(x, heightAt(x))
        }
    }
}

export interface BoilerDrumBlock extends OwnOptionAccessors<
    BoilerDrumBlockOptions,
    PipeJoinOptions
> {}
