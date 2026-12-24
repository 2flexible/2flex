import {
    PipeJoinBlock,
    type PipeJoinOptions,
    type PipePortId,
    type PipeFlange,
} from '../utilities/PipeEndpoints'
import { type OwnOptionAccessors } from '@2flexible/2flex'
import { drawBeveledPipeFlange } from '../utilities/PipeFittingDrawing'

export interface TopCylinderOutputBlockOptions extends PipeJoinOptions {
    /** Whether the burner shows its flame and heat pulse. */
    firing?: boolean
    /** The current position of the animation cycle, from zero to one. */
    phase?: number
    /** The duration of one heat pulse and flame cycle in milliseconds. */
    cycleDuration?: number
}

const DESIGN_LEFT = 296
const DESIGN_TOP = 710
const DESIGN_WIDTH = 2162
const DESIGN_HEIGHT = 657
const DEFAULT_WIDTH = 540
const DEFAULT_HEIGHT = (DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH

const PORTS = {
    left: { x: 300, y: 1120, angle: Math.PI },
    top: { x: 2242, y: 715, angle: -Math.PI / 2 },
    'bottom-left': { x: 536.5, y: 1360, angle: Math.PI / 2 },
    'bottom-right': { x: 646.5, y: 1360, angle: Math.PI / 2 },
} satisfies Partial<Record<PipePortId, PipeFlange>>
const PORT_SIDES = Object.keys(PORTS) as (keyof typeof PORTS)[]
const DEFAULT_CYCLE_DURATION = 3800
const FLAME_WIDTH = 168
const FLAME_HEIGHT = 64
const FRAMES_PER_CYCLE = 96

type GradientStop = [offset: number, color: string]
type DrawingContext = OffscreenCanvasRenderingContext2D

/**
 * The frames of the flame, drawn once and kept.
 *
 * The flame is drawn from noise, the drawing of it costs more than the rest
 * of the block. Every frame of the cycle is drawn once, the frames are kept
 * in one picture, one under the other, so a frame of the flame is a copy of
 * a picture.
 */
type FlameFrames = {
    canvas: OffscreenCanvas
    image: ImageData
}

const HEAT_ROUTE = [
    [1350, 1130],
    [2050, 1130],
    [2130, 1128],
    [2195, 1107],
    [2232, 1066],
    [2248, 1005],
    [2248, 794],
]
const HEAT_SEGMENTS = HEAT_ROUTE.slice(1).map(([endX, endY], index) => {
    const [x, y] = HEAT_ROUTE[index]
    return {
        x,
        y,
        dx: endX - x,
        dy: endY - y,
        length: Math.hypot(endX - x, endY - y),
    }
})
const HEAT_ROUTE_LENGTH = HEAT_SEGMENTS.reduce(
    (length, segment) => length + segment.length,
    0
)

const BURNER_STEEL: GradientStop[] = [
    [0, '#36343a'],
    [0.12, '#605d64'],
    [0.22, '#89878f'],
    [0.26, '#a7a5ad'],
    [0.34, '#86848c'],
    [0.5, '#5a585f'],
    [0.71, '#3c3a41'],
    [0.88, '#242328'],
    [1, '#343239'],
]
const DARK_STEEL: GradientStop[] = [
    [0, '#28262c'],
    [0.12, '#535057'],
    [0.25, '#848089'],
    [0.3, '#929097'],
    [0.43, '#65626a'],
    [0.63, '#46434a'],
    [0.83, '#2b2a2f'],
    [1, '#1c1b20'],
]

const OUTLET_STEEL: GradientStop[] = [
    [0, '#46444a'],
    [0.16, '#5a575f'],
    [0.29, '#96939c'],
    [0.36, '#d6d3dc'],
    [0.4, '#bebac4'],
    [0.45, '#938f99'],
    [0.53, '#5d5963'],
    [0.68, '#343239'],
    [0.8, '#1f1d22'],
    [0.9, '#312e34'],
    [1, '#504d55'],
]

const FLANGE_STEEL: GradientStop[] = [
    [0, '#323139'],
    [0.16, '#49474f'],
    [0.32, '#63616b'],
    [0.52, '#4a4851'],
    [0.77, '#2f2e35'],
    [1, '#34333b'],
]

/** Draws a burner and its flanged, cutaway outlet pipe. */
export class TopCylinderOutputBlock extends PipeJoinBlock<TopCylinderOutputBlockOptions> {
    #flame?: FlameFrames

    constructor(options: TopCylinderOutputBlockOptions) {
        super(options)
        this.addProperty('firing', true)
        this.addProperty('phase', 0)
        this.addProperty('cycleDuration', DEFAULT_CYCLE_DURATION)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.animate({
            phase: [0, 1],
            duration: this.cycleDuration(),
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    pipeSides(): readonly PipePortId[] {
        return PORT_SIDES
    }

    pipeFlange(side: PipePortId): PipeFlange {
        const flange = (PORTS as Partial<Record<PipePortId, PipeFlange>>)[side]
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
        if (!context) return

        const width = this.width()
        const height = this.height()
        if (width <= 0 || height <= 0) return

        context.save()
        context.translate(this.x(), this.y())
        context.scale(width / DESIGN_WIDTH, height / DESIGN_HEIGHT)
        context.translate(-DESIGN_LEFT, -DESIGN_TOP)
        context.lineJoin = 'round'
        this.#drawTube(context)
        this.#drawCutaway(context)
        this.#drawFlanges(context)
        this.#drawBurner(context)
        context.restore()
    }

    #horizontalGradient(
        context: DrawingContext,
        left: number,
        right: number,
        stops: GradientStop[]
    ): CanvasGradient {
        const gradient = context.createLinearGradient(left, 0, right, 0)
        for (const [position, color] of stops)
            gradient.addColorStop(position, color)
        return gradient
    }

    #drawMetalRect(
        context: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number | number[],
        fill: string | CanvasGradient
    ): void {
        context.beginPath()
        context.roundRect(x, y, width, height, radius)
        this.#paint(context, fill, '#141419', 4)
    }

    #drawBolt(
        context: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number
    ): void {
        this.#drawMetalRect(
            context,
            x,
            y,
            width,
            height,
            4,
            this.#horizontalGradient(context, x, x + width, [
                [0, '#343238'],
                [0.24, '#6e6c73'],
                [0.51, '#9d9aa1'],
                [0.73, '#626067'],
                [1, '#3d3a41'],
            ])
        )
    }

    #drawMetalReflection(context: DrawingContext): void {
        context.beginPath()
        context.moveTo(2362, 797)
        context.lineTo(2362, 1002)
        context.bezierCurveTo(2362, 1125, 2270, 1193, 2160, 1193)
        context.lineCap = 'round'
        for (let width = 90; width >= 6; width -= 6) {
            context.lineWidth = width
            context.strokeStyle = 'rgba(179, 176, 187, 0.036)'
            context.stroke()
        }
    }

    #tubePath(context: DrawingContext): void {
        context.beginPath()
        context.moveTo(2088, 790)
        context.lineTo(2398, 790)
        context.lineTo(2398, 1000)
        context.bezierCurveTo(2398, 1140, 2300, 1226, 2161, 1226)
        context.lineTo(2091, 1226)
        context.lineTo(2049, 1277)
        context.lineTo(1126, 1277)
        context.lineTo(1108, 1313)
        context.lineTo(1047, 1313)
        context.lineTo(1031, 1279)
        context.lineTo(940, 1279)
        context.lineTo(873, 1234)
        context.lineTo(873, 1030)
        context.lineTo(940, 977)
        context.lineTo(1032, 977)
        context.lineTo(1047, 942)
        context.lineTo(1106, 942)
        context.lineTo(1123, 977)
        context.lineTo(2025, 977)
        context.lineTo(2056, 1015)
        context.bezierCurveTo(2080, 1006, 2088, 984, 2088, 949)
        context.closePath()
    }

    #borePath(context: DrawingContext, inset: boolean): void {
        const edge = inset ? 0 : 1
        const innerLeft = 2170 - 14 * edge
        const innerRight = 2327 + 14 * edge
        context.beginPath()
        context.moveTo(innerLeft, 799)
        context.lineTo(innerRight, 799)
        context.lineTo(innerRight, 1001)
        context.bezierCurveTo(
            innerRight,
            1119,
            2250,
            1214 + 10 * edge,
            2156,
            1214 + 10 * edge
        )
        context.lineTo(2085, 1214 + 10 * edge)
        context.lineTo(2042 + 6 * edge, 1265 + 12 * edge)
        context.lineTo(1099 + 27 * edge, 1265 + 12 * edge)
        context.lineTo(1099 + 9 * edge, 1298 + 15 * edge)
        context.lineTo(1057 - 10 * edge, 1298 + 15 * edge)
        context.lineTo(1057 - 26 * edge, 1265 + 14 * edge)
        context.lineTo(946 - 6 * edge, 1265 + 14 * edge)
        context.lineTo(878 - 5 * edge, 1218 + 16 * edge)
        context.lineTo(878 - 5 * edge, 1047 - 17 * edge)
        context.lineTo(946 - 6 * edge, 991 - 14 * edge)
        context.lineTo(1056 - 24 * edge, 991 - 14 * edge)
        context.lineTo(1056 - 9 * edge, 958 - 16 * edge)
        context.lineTo(1099 + 7 * edge, 958 - 16 * edge)
        context.lineTo(1099 + 24 * edge, 991 - 14 * edge)
        context.lineTo(2019 + 4 * edge, 991 - 14 * edge)
        context.lineTo(2058 + 4 * edge, 1045 - 12 * edge)
        context.lineTo(2119, 1045 - 12 * edge)
        context.bezierCurveTo(
            2153,
            1045 - 12 * edge,
            innerLeft,
            1013,
            innerLeft,
            950
        )
        context.closePath()
    }

    #drawHeat(context: DrawingContext): void {
        this.#drawGlow(
            context,
            1490,
            1125,
            670,
            151,
            'rgba(236, 109, 49, 0.56)'
        )
        this.#drawGlow(
            context,
            1920,
            1130,
            570,
            145,
            'rgba(255, 166, 61, 0.65)'
        )
        this.#drawGlow(
            context,
            1010,
            1119,
            300,
            170,
            'rgba(55, 151, 237, 0.82)'
        )

        context.beginPath()
        context.moveTo(1400, 1130)
        context.bezierCurveTo(1630, 1123, 1900, 1129, 2112, 1128)
        context.bezierCurveTo(2215, 1128, 2248, 1074, 2248, 995)
        context.lineTo(2248, 791)

        context.lineCap = 'round'
        context.strokeStyle = this.#horizontalGradient(context, 1380, 2010, [
            [0, 'rgba(255, 143, 41, 0)'],
            [0.65, 'rgba(255, 150, 36, 0.085)'],
            [1, 'rgba(255, 178, 59, 0.16)'],
        ])
        for (let width = 192; width >= 12; width -= 7) {
            context.lineWidth = width
            context.stroke()
        }
    }

    #drawHeatPulse(context: DrawingContext, progress: number): void {
        let distance = progress * HEAT_ROUTE_LENGTH
        for (const segment of HEAT_SEGMENTS) {
            if (distance <= segment.length) {
                const position = distance / segment.length
                const opacity = 0.35 * Math.sin(Math.PI * progress)
                this.#drawGlow(
                    context,
                    segment.x + segment.dx * position,
                    segment.y + segment.dy * position,
                    160,
                    128,
                    `rgba(255, 224, 144, ${opacity})`
                )
                break
            }
            distance -= segment.length
        }
    }
    #verticalGradient(
        context: DrawingContext,
        top: number,
        bottom: number,
        stops: GradientStop[]
    ): CanvasGradient {
        const gradient = context.createLinearGradient(0, top, 0, bottom)
        for (const [offset, color] of stops)
            gradient.addColorStop(offset, color)
        return gradient
    }

    #drawGlow(
        context: DrawingContext,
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
        context: DrawingContext,
        fill: string | CanvasGradient,
        stroke = '#141419',
        width = 3
    ): void {
        context.fillStyle = fill
        context.fill()
        context.strokeStyle = stroke
        context.lineWidth = width
        context.stroke()
    }
    #drawTube(context: DrawingContext): void {
        this.#tubePath(context)
        this.#paint(
            context,
            this.#horizontalGradient(context, 875, 2461, [
                [0, '#2c3341'],
                [0.15, '#33323a'],
                [0.61, '#2d292c'],
                [0.78, '#2c2b30'],
                [0.88, '#29282d'],
                [0.929, '#39373e'],
                [0.974, '#45434b'],
                [1, '#29282e'],
            ]),
            '#15151b',
            5
        )
        context.save()
        context.clip()
        this.#drawMetalReflection(context)
        this.#drawGlow(context, 2365, 860, 38, 172, 'rgba(198, 193, 205, 0.24)')
        this.#drawGlow(context, 2117, 894, 44, 130, 'rgba(165, 162, 173, 0.32)')
        this.#drawGlow(context, 2130, 1018, 77, 77, 'rgba(163, 159, 171, 0.21)')
        context.restore()
    }

    #drawCutaway(context: DrawingContext): void {
        this.#borePath(context, false)
        this.#paint(
            context,
            this.#horizontalGradient(context, 870, 2385, [
                [0, '#395275'],
                [0.11, '#425778'],
                [0.23, '#393a4c'],
                [0.4, '#62483d'],
                [0.61, '#a06d4e'],
                [0.79, '#c68e64'],
                [0.91, '#d99561'],
                [1, '#685048'],
            ]),
            '#16161c',
            4
        )
        context.save()
        context.clip()
        // The opening's edge catches blue light at the burner and copper tones downstream.
        this.#drawGlow(
            context,
            939,
            1095,
            220,
            192,
            'rgba(101, 163, 240, 0.47)'
        )
        this.#drawGlow(
            context,
            2080,
            1125,
            470,
            153,
            'rgba(255, 189, 124, 0.53)'
        )
        this.#drawGlow(
            context,
            2285,
            1010,
            131,
            226,
            'rgba(255, 192, 129, 0.43)'
        )
        this.#drawGlow(
            context,
            2240,
            814,
            126,
            160,
            'rgba(240, 158, 106, 0.38)'
        )
        context.beginPath()
        context.moveTo(2156, 800)
        context.lineTo(2156, 950)
        context.bezierCurveTo(2156, 1013, 2140, 1033, 2119, 1033)
        context.strokeStyle = 'rgba(243, 168, 112, 0.47)'
        context.lineWidth = 4.5
        context.stroke()
        context.restore()

        this.#borePath(context, true)
        context.save()
        context.clip()
        context.fillStyle = '#241f24'
        context.fillRect(870, DESIGN_TOP, 1530, DESIGN_HEIGHT)
        if (this.firing()) {
            const phase = this.phase()
            const progress = Number.isFinite(phase)
                ? phase - Math.floor(phase)
                : 0
            this.#drawHeat(context)
            this.#drawHeatPulse(context, progress)
            this.#drawFlame(context, progress)
        }
        this.#borePath(context, true)
        context.lineWidth = 11
        context.strokeStyle = 'rgba(15, 13, 18, 0.56)'
        context.shadowColor = '#16131b'
        context.shadowBlur = 14 * this.#drawingScale(context)
        context.stroke()
        context.restore()
        this.#borePath(context, true)
        context.strokeStyle = '#19161c'
        context.lineWidth = 4
        context.stroke()
    }

    #drawFlanges(context: DrawingContext): void {
        drawBeveledPipeFlange(
            context,
            {
                ...PORTS.top,
                half: 208,
                depth: 97,
                neckHalf: 155,
                collarHalf: 169,
            },
            FLANGE_STEEL,
            1,
            this.flangePreviewIntensity('top'),
            FLANGE_STEEL,
            { start: [2090, 0], end: [2398, 0] }
        )
        drawBeveledPipeFlange(
            context,
            {
                ...PORTS.left,
                half: 101,
                depth: 77,
                neckHalf: 60,
                collarHalf: 67,
            },
            BURNER_STEEL,
            -1,
            this.flangePreviewIntensity('left'),
            FLANGE_STEEL,
            { start: [0, 1019], end: [0, 1221] }
        )
        for (const side of ['bottom-left', 'bottom-right'] as const) {
            drawBeveledPipeFlange(
                context,
                {
                    ...PORTS[side],
                    half: 49,
                    depth: 61,
                    neckHalf: 25,
                    collarHalf: 32,
                },
                FLANGE_STEEL,
                -1,
                this.flangePreviewIntensity(side),
                FLANGE_STEEL,
                { start: [PORTS[side].x - 49, 0], end: [PORTS[side].x + 49, 0] }
            )
        }
    }

    #drawBurner(context: DrawingContext): void {
        this.#drawMetalRect(
            context,
            545,
            1029,
            35,
            34,
            7,
            this.#horizontalGradient(context, 545, 580, [
                [0, '#20232a'],
                [0.45, '#367453'],
                [0.65, '#498963'],
                [1, '#262c2b'],
            ])
        )
        this.#drawMetalRect(context, 548, 1031, 29, 8, 3, '#66735a')
        this.#drawMetalRect(
            context,
            367,
            1054,
            383,
            130,
            7,
            this.#verticalGradient(context, 1054, 1184, BURNER_STEEL)
        )
        this.#drawMetalRect(
            context,
            518,
            1054,
            103,
            122,
            1,
            this.#verticalGradient(context, 1054, 1176, DARK_STEEL)
        )
        this.#drawMetalRect(
            context,
            620,
            1054,
            141,
            174,
            1,
            this.#verticalGradient(context, 1054, 1228, [
                [0, '#27252a'],
                [0.11, '#55535a'],
                [0.205, '#929098'],
                [0.28, '#75727a'],
                [0.43, '#55535a'],
                [0.66, '#3d3b42'],
                [0.91, '#29282e'],
                [1, '#212026'],
            ])
        )
        context.save()
        context.clip()
        this.#drawGlow(context, 622, 1090, 15, 33, 'rgba(244, 241, 248, 0.42)')
        context.restore()
        this.#drawMetalRect(
            context,
            746,
            1035,
            48,
            200,
            1,
            this.#verticalGradient(context, 1035, 1235, DARK_STEEL)
        )
        this.#drawMetalRect(
            context,
            813,
            1029,
            65,
            205,
            2,
            this.#verticalGradient(context, 1029, 1234, [
                [0, '#3c3a40'],
                [0.13, '#67646d'],
                [0.23, '#a5a1ac'],
                [0.28, '#d4d0da'],
                [0.34, '#a29ea9'],
                [0.47, '#6f6b75'],
                [0.64, '#45434b'],
                [0.8, '#27262d'],
                [1, '#57545e'],
            ])
        )
        this.#drawMetalRect(
            context,
            744,
            1023,
            15,
            232,
            2,
            this.#verticalGradient(context, 1023, 1255, BURNER_STEEL)
        )
        for (const y of [1011, 1060, 1177, 1237])
            this.#drawBolt(context, 780, y, 50, 21)
        this.#drawMetalRect(
            context,
            792,
            999,
            27,
            267,
            3,
            this.#verticalGradient(context, 999, 1266, OUTLET_STEEL)
        )
        context.beginPath()
        context.moveTo(807, 1001)
        context.lineTo(807, 1264)
        context.strokeStyle = '#1a1a21'
        context.lineWidth = 3
        context.stroke()

        this.#drawMetalRect(
            context,
            397,
            1147,
            133,
            159,
            [12, 5, 4, 29],
            this.#verticalGradient(context, 1147, 1306, [
                [0, '#39373e'],
                [0.14, '#757176'],
                [0.32, '#47454b'],
                [1, '#27262a'],
            ])
        )
        this.#drawMetalRect(
            context,
            397,
            1174,
            139,
            144,
            [52, 0, 3, 45],
            this.#verticalGradient(context, 1174, 1318, [
                [0, '#56535a'],
                [0.11, '#8c8992'],
                [0.18, '#97939d'],
                [0.31, '#656268'],
                [0.48, '#47444a'],
                [0.75, '#18171a'],
                [1, '#343339'],
            ])
        )
        this.#drawMetalRect(
            context,
            486,
            1142,
            213,
            177,
            [6, 30, 6, 3],
            this.#verticalGradient(context, 1142, 1319, [
                [0, '#3f3d43'],
                [0.09, '#615e65'],
                [0.178, '#9c99a2'],
                [0.249, '#706d76'],
                [0.33, '#4c4951'],
                [0.38, '#3a383d'],
                [0.5, '#403e44'],
                [0.64, '#414143'],
                [1, '#403e44'],
            ])
        )
        context.save()
        context.clip()
        this.#drawGlow(context, 691, 1187, 19, 42, 'rgba(252, 248, 255, 0.48)')
        this.#drawGlow(context, 694, 1260, 16, 89, 'rgba(188, 185, 196, 0.24)')
        context.restore()
    }

    #drawingScale(context: DrawingContext): number {
        const { a, b } = context.getTransform()
        return Math.hypot(a, b)
    }

    #drawFlame(context: DrawingContext, progress: number): void {
        const frames = this.#flameFrames()
        if (!frames) return

        const index = Math.floor(progress * FRAMES_PER_CYCLE) % FRAMES_PER_CYCLE
        const sourceY = index * FLAME_HEIGHT

        context.save()
        context.globalCompositeOperation = 'screen'
        context.globalAlpha *= 0.3
        context.filter = `blur(${5 * this.#drawingScale(context)}px)`
        context.drawImage(
            frames.canvas,
            0,
            sourceY,
            FLAME_WIDTH,
            FLAME_HEIGHT,
            878,
            982,
            880,
            292
        )
        context.restore()
        context.drawImage(
            frames.canvas,
            0,
            sourceY,
            FLAME_WIDTH,
            FLAME_HEIGHT,
            878,
            982,
            880,
            292
        )
    }

    /**
     * The frames of the flame.
     *
     * The frames are drawn the first time the flame is drawn, they are kept
     * then. The frames are drawn in one picture, one under the other.
     */
    #flameFrames(): FlameFrames | undefined {
        if (this.#flame) return this.#flame

        const canvas = new OffscreenCanvas(
            FLAME_WIDTH,
            FLAME_HEIGHT * FRAMES_PER_CYCLE
        )
        const flameContext = canvas.getContext('2d')
        if (!flameContext) return undefined

        const frames: FlameFrames = {
            canvas,
            image: flameContext.createImageData(FLAME_WIDTH, FLAME_HEIGHT),
        }

        for (let index = 0; index < FRAMES_PER_CYCLE; index++) {
            this.#rasterizeFlame(frames, index / FRAMES_PER_CYCLE)
            flameContext.putImageData(frames.image, 0, index * FLAME_HEIGHT)
        }

        this.#flame = frames

        return frames
    }

    #rasterizeFlame(frames: FlameFrames, progress: number): void {
        const { width, height, data } = frames.image
        // Each noise layer travels one full period per cycle to join at the loop.
        const drift = progress * 16

        // Broad eddies pull the plume sideways. Finer eddies move downstream faster.
        for (let column = 0; column < width; column++) {
            const x = column / (width - 1)
            const downstream = x * 7 - drift
            const expansion = this.#smoothstep(0, 0.26, x)
            const spread =
                1.15 *
                (0.19 + expansion * 0.32 - this.#smoothstep(0.23, 1, x) * 0.31)
            const center =
                (this.#noise(downstream * (10 / 16), 8.4, 10) - 0.5) *
                (0.12 + expansion * 0.32)
            const inlet = 0.68 + 0.32 * this.#smoothstep(0, 0.09, x)
            const orangeZone =
                this.#smoothstep(0.2, 0.41, x) *
                (1 - this.#smoothstep(0.82, 1, x))

            for (let row = 0; row < height; row++) {
                const y = (row / (height - 1)) * 2 - 1
                const roll = this.#noise(downstream, y * 3.3 + 6.8, 16)
                const wisps = this.#noise(
                    downstream * 2.25 + roll * 1.45 - drift * 0.375,
                    y * 8.5 + roll * 2,
                    42
                )
                const texture = this.#noise(
                    downstream * 4.7 + wisps * 1.4 - drift * 0.6125,
                    y * 17 + roll * 2,
                    85
                )
                const displacement = (roll - 0.5) * (0.15 + 0.34 * expansion)
                const distance = Math.abs(y - center - displacement) / spread
                const silhouette = 1 - this.#smoothstep(0.03, 1.26, distance)
                const breakup =
                    (0.62 * roll + 0.28 * wisps + 0.1 * texture - 0.45) *
                    (0.43 + 0.43 * expansion)
                const tail =
                    1 - this.#smoothstep(0.58, 0.99, x + (0.5 - wisps) * 0.26)
                const density =
                    Math.max(0, silhouette + breakup - 0.12) * tail * inlet
                const edgeFade = 1 - this.#smoothstep(0.81, 1, Math.abs(y))
                // Thin folds follow the same moving eddies as the body of the plume.
                const shoulder =
                    this.#smoothstep(0.42, 0.65, distance) *
                    (1 - this.#smoothstep(1.08, 1.47, distance))
                const curl =
                    downstream * ((11 * Math.PI) / 16) +
                    y * 9 +
                    roll * 3.1 +
                    wisps * 0.65
                const fold =
                    1 - this.#smoothstep(0.1, 0.58, Math.abs(Math.sin(curl)))
                const filament =
                    orangeZone *
                    shoulder *
                    fold *
                    this.#smoothstep(0.29, 0.6, wisps) *
                    (0.68 + 0.32 * texture)
                const alpha =
                    Math.max(
                        this.#smoothstep(0.045, 0.83, density),
                        filament * 0.91
                    ) * edgeFade

                const blue =
                    1 - this.#smoothstep(0.1, 0.44, x + (wisps - 0.5) * 0.17)
                const hot = this.#smoothstep(
                    0.28,
                    0.9,
                    density * (0.76 + 0.43 * wisps)
                )
                const whiteCore =
                    hot * (1 - 0.78 * this.#smoothstep(0.4, 0.84, x))
                const index = (row * width + column) * 4
                data[index] = this.#mix(
                    this.#mix(251, 40, blue),
                    255,
                    whiteCore
                )
                data[index + 1] = this.#mix(
                    this.#mix(78 + 83 * filament, 148, blue),
                    252,
                    Math.sqrt(whiteCore)
                )
                data[index + 2] = this.#mix(
                    this.#mix(19, 252, blue),
                    this.#mix(238, 255, blue),
                    whiteCore ** 1.65
                )
                data[index + 3] = alpha * 255
            }
        }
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

    #noise(x: number, y: number, period: number): number {
        const column = Math.floor(x)
        const row = Math.floor(y)
        const left = ((column % period) + period) % period
        const right = (left + 1) % period
        const across = this.#smoothstep(0, 1, x - column)
        const down = this.#smoothstep(0, 1, y - row)
        return this.#mix(
            this.#mix(
                this.#gridValue(left, row),
                this.#gridValue(right, row),
                across
            ),
            this.#mix(
                this.#gridValue(left, row + 1),
                this.#gridValue(right, row + 1),
                across
            ),
            down
        )
    }
}

export interface TopCylinderOutputBlock extends OwnOptionAccessors<
    TopCylinderOutputBlockOptions,
    PipeJoinOptions
> {}
