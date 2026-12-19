import {
    PipeJoinBlock,
    type PipeJoinOptions,
    type PipePortId,
    type PipeFlange,
} from '../utilities/PipeEndpoints'
import { type OwnOptionAccessors } from '@2flexible/2flex'
import { drawBeveledPipeFlange } from '../utilities/PipeFittingDrawing'

export interface VerticalDrumBlockOptions extends PipeJoinOptions {
    /** Water level as a percentage of the cutaway height. */
    level?: number
    /** Position of the surface wave within its animation cycle. */
    phase?: number
    /** Length of one wave cycle in milliseconds. */
    waveDuration?: number
    /** Shows a flanged pipe at the upper left. Hidden by default. */
    upperLeftPort?: boolean
    /** Shows a flanged pipe at the upper right. Hidden by default. */
    upperRightPort?: boolean
    /** Shows a flanged pipe at the lower left. Hidden by default. */
    lowerLeftPort?: boolean
    /** Shows a flanged pipe at the lower right. Hidden by default. */
    lowerRightPort?: boolean
}

const DESIGN_LEFT = 1009
const DESIGN_TOP = 88
const DESIGN_WIDTH = 734
const DESIGN_HEIGHT = 1416
const DEFAULT_WIDTH = 236
const DEFAULT_HEIGHT = 455
const DEFAULT_LEVEL = 71.6
const DEFAULT_WAVE_DURATION = 4200
const PORT_GUTTER = 255
const UPPER_PORT_Y = 479
const LOWER_PORT_Y = 1154

const WINDOW_TOP = 301
const WINDOW_BOTTOM = 1315
const WATER_LEFT = 1100
const WATER_RIGHT = 1652
const WAVE_STEPS = 72

type DrawingContext = OffscreenCanvasRenderingContext2D
type GradientStop = [offset: number, color: string]

const PORT_STEEL: GradientStop[] = [
    [0, '#2d2d34'],
    [0.14, '#42424a'],
    [0.32, '#56555f'],
    [0.48, '#46454f'],
    [0.76, '#2e2e37'],
    [0.92, '#27272e'],
    [1, '#3a3942'],
]

/** Draws an upright domed drum with a cutaway and live water level. */
export class VerticalDrumBlock extends PipeJoinBlock<VerticalDrumBlockOptions> {
    constructor(options: VerticalDrumBlockOptions) {
        super(options)
        this.addProperty('level', DEFAULT_LEVEL)
        this.addProperty('phase', 0)
        this.addProperty('waveDuration', DEFAULT_WAVE_DURATION)
        this.addProperty('upperLeftPort', false)
        this.addProperty('upperRightPort', false)
        this.addProperty('lowerLeftPort', false)
        this.addProperty('lowerRightPort', false)
        const designWidth = DESIGN_WIDTH + this.#portGutter() * 2
        if (this.options.get('width') === undefined)
            this.width(Math.round((DEFAULT_WIDTH * designWidth) / DESIGN_WIDTH))
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.animate({
            phase: [0, 1],
            duration: this.waveDuration(),
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    pipeSides(): readonly PipePortId[] {
        const sides: PipePortId[] = []
        if (this.upperLeftPort()) sides.push('upper-left')
        if (this.upperRightPort()) sides.push('upper-right')
        if (this.lowerLeftPort()) sides.push('lower-left')
        if (this.lowerRightPort()) sides.push('lower-right')
        return sides
    }

    pipeFlange(side: PipePortId): PipeFlange {
        if (!this.pipeSides().includes(side))
            throw new RangeError(
                `[2flex] This vertical drum has no ${side} flange.`
            )
        const left = side.endsWith('left')
        const gutter = this.#portGutter()
        return this.designFlange(
            {
                x: DESIGN_LEFT - gutter,
                y: DESIGN_TOP,
                width: DESIGN_WIDTH + gutter * 2,
                height: DESIGN_HEIGHT,
            },
            {
                x: left ? 758 : DESIGN_LEFT * 2 + DESIGN_WIDTH - 758,
                y: side.startsWith('upper') ? UPPER_PORT_Y : LOWER_PORT_Y,
                angle: left ? Math.PI : 0,
            }
        )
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
        context.translate(this.x(), this.y())
        const gutter = this.#portGutter()
        context.scale(
            width / (DESIGN_WIDTH + gutter * 2),
            height / DESIGN_HEIGHT
        )
        context.translate(gutter - DESIGN_LEFT, -DESIGN_TOP)
        context.lineJoin = 'round'
        this.#drawShell(context)
        this.#drawWindow(context, fill)
        if (this.upperLeftPort())
            this.#drawSidePort(context, UPPER_PORT_Y, 'upper-left')
        if (this.lowerLeftPort())
            this.#drawSidePort(context, LOWER_PORT_Y, 'lower-left')
        if (this.upperRightPort() || this.lowerRightPort()) {
            context.translate(DESIGN_LEFT * 2 + DESIGN_WIDTH, 0)
            context.scale(-1, 1)
            if (this.upperRightPort())
                this.#drawSidePort(context, UPPER_PORT_Y, 'upper-right')
            if (this.lowerRightPort())
                this.#drawSidePort(context, LOWER_PORT_Y, 'lower-right')
        }
        context.restore()
    }

    #portGutter(): number {
        return this.upperLeftPort() ||
            this.upperRightPort() ||
            this.lowerLeftPort() ||
            this.lowerRightPort()
            ? PORT_GUTTER
            : 0
    }

    #drawSidePort(context: DrawingContext, y: number, side: PipePortId): void {
        const radius = 93
        const lighting = {
            start: [0, y - radius],
            end: [0, y + radius],
        } as const

        context.beginPath()
        context.rect(854, y - radius, 157, radius * 2)
        this.#paint(
            context,
            this.#verticalGradient(context, y - radius, y + radius, PORT_STEEL),
            '#17171d'
        )
        drawBeveledPipeFlange(
            context,
            {
                x: 758,
                y,
                angle: Math.PI,
                half: 166,
                depth: 106,
                neckHalf: radius,
                collarHalf: 109,
            },
            PORT_STEEL,
            -1,
            this.flangePreviewIntensity(side),
            PORT_STEEL,
            lighting
        )

        context.beginPath()
        context.moveTo(982, y - 118)
        context.lineTo(1012, y - 118)
        context.bezierCurveTo(1050, y - 95, 1054, y + 94, 1012, y + 118)
        context.lineTo(982, y + 118)
        context.quadraticCurveTo(978, y, 982, y - 118)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, y - 118, y + 118, PORT_STEEL),
            '#17171d'
        )
    }

    #drawShell(context: DrawingContext): void {
        context.beginPath()
        context.moveTo(1012, 257)
        context.bezierCurveTo(1013, 158, 1178, 90, 1377, 90)
        context.bezierCurveTo(1575, 90, 1741, 158, 1741, 257)
        context.lineTo(1741, 1337)
        context.bezierCurveTo(1741, 1441, 1631, 1502, 1377, 1502)
        context.bezierCurveTo(1123, 1502, 1011, 1440, 1011, 1337)
        context.closePath()

        const shell = context.createLinearGradient(1011, 0, 1741, 0)
        shell.addColorStop(0, '#292930')
        shell.addColorStop(0.17, '#47464f')
        shell.addColorStop(0.29, '#535259')
        shell.addColorStop(0.49, '#3a3941')
        shell.addColorStop(0.74, '#46454d')
        shell.addColorStop(0.93, '#33323a')
        shell.addColorStop(1, '#292930')
        this.#paint(context, shell, '#17171d', 3)

        context.save()
        context.clip()
        this.#glow(context, 1375, 87, 404, 171, 'rgba(192, 190, 204, 0.26)')
        this.#glow(context, 1165, 223, 92, 147, 'rgba(204, 203, 218, 0.42)')
        this.#glow(context, 1570, 251, 185, 144, 'rgba(202, 196, 209, 0.12)')
        this.#glow(context, 1202, 1388, 172, 116, 'rgba(183, 178, 193, 0.31)')
        this.#glow(context, 1430, 1503, 465, 125, 'rgba(12, 13, 20, 0.53)')
        context.restore()

        context.beginPath()
        context.moveTo(1012, 283)
        context.bezierCurveTo(1123, 208, 1634, 205, 1740, 282)
        context.moveTo(1012, 1335)
        context.bezierCurveTo(1111, 1409, 1639, 1408, 1740, 1335)
        context.strokeStyle = '#1a1a21'
        context.lineWidth = 3
        context.stroke()
    }

    #drawWindow(context: DrawingContext, fill: number): void {
        context.beginPath()
        context.moveTo(1083, 324)
        context.bezierCurveTo(1230, 274, 1528, 272, 1671, 324)
        context.lineTo(1671, 1164)
        context.lineTo(1601, 1229)
        context.lineTo(1505, 1245)
        context.lineTo(1451, 1313)
        context.quadraticCurveTo(1448, 1317, 1443, 1317)
        context.quadraticCurveTo(1331, 1317, 1237, 1332)
        context.quadraticCurveTo(1150, 1314, 1083, 1283)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 286, 1332, [
                [0, '#2d2d35'],
                [0.45, '#33343c'],
                [0.83, '#344451'],
                [1, '#333842'],
            ]),
            '#1a1a22'
        )

        context.beginPath()
        context.moveTo(1100, 337)
        context.bezierCurveTo(1244, 291, 1513, 291, 1652, 337)
        context.lineTo(1652, 1154)
        context.quadraticCurveTo(1652, 1159, 1646, 1164)
        context.lineTo(1593, 1212)
        context.quadraticCurveTo(1588, 1217, 1580, 1218)
        context.lineTo(1497, 1231)
        context.lineTo(1443, 1297)
        context.quadraticCurveTo(1440, 1301, 1434, 1301)
        context.quadraticCurveTo(1325, 1301, 1235, 1315)
        context.quadraticCurveTo(1156, 1296, 1100, 1271)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, WINDOW_TOP, WINDOW_BOTTOM, [
                [0, '#18191e'],
                [0.39, '#2c2d34'],
                [0.74, '#292c35'],
                [1, '#212a34'],
            ]),
            '#1a1b23',
            3
        )

        context.save()
        context.clip()
        this.#glow(context, 1360, 487, 296, 186, 'rgba(140, 144, 157, 0.20)')
        if (fill > 0) {
            const surface = WINDOW_BOTTOM - (WINDOW_BOTTOM - WINDOW_TOP) * fill
            if (fill < 1) {
                this.#glow(
                    context,
                    1285,
                    surface,
                    226,
                    81,
                    'rgba(94, 171, 211, 0.25)'
                )
            }
            this.#drawWater(context, surface)
        }
        context.restore()

        context.beginPath()
        context.moveTo(1083, 324)
        context.lineTo(1100, 337)
        context.moveTo(1671, 324)
        context.lineTo(1652, 337)
        context.moveTo(1083, 1283)
        context.lineTo(1100, 1271)
        context.moveTo(1671, 1164)
        context.lineTo(1652, 1156)
        context.strokeStyle = '#20212a'
        context.lineWidth = 2
        context.stroke()
    }

    #drawWater(context: DrawingContext, surface: number): void {
        if (surface === WINDOW_TOP) {
            this.#paintWater(context, surface)
            return
        }

        const phase = this.phase()
        const angle = Number.isFinite(phase) ? phase * Math.PI * 2 : 0
        // Flatten the wave near full and empty, where the cutaway has less room.
        const amplitude = Math.min(
            1,
            (surface - WINDOW_TOP) / 30,
            (WINDOW_BOTTOM - surface) / 66
        )
        const rearWave = (progress: number) => {
            const edgeFade = Math.sin(Math.PI * progress) ** 0.65
            return (
                surface -
                amplitude *
                    edgeFade *
                    (20 * Math.sin(3.3 * Math.PI * progress - angle) +
                        10 * Math.sin(5.1 * Math.PI * progress + angle))
            )
        }
        const frontWave = (progress: number) => {
            const surfaceDepth = Math.sin(Math.PI * progress) ** 0.82
            const ripple =
                23 + 13 * Math.sin(2.4 * Math.PI * progress - 2 - angle)
            return rearWave(progress) + amplitude * surfaceDepth * ripple
        }

        const water = new Path2D()
        this.#traceWave(water, rearWave)
        water.lineTo(WATER_RIGHT, WINDOW_BOTTOM + 1)
        water.lineTo(WATER_LEFT, WINDOW_BOTTOM + 1)
        water.closePath()
        context.save()
        context.clip(water)
        this.#paintWater(context, surface)
        context.restore()

        const surfaceBand = new Path2D()
        this.#traceWave(surfaceBand, rearWave)
        this.#traceWave(surfaceBand, frontWave, true)
        surfaceBand.closePath()
        context.fillStyle = this.#verticalGradient(
            context,
            surface - 31,
            surface + 46,
            [
                [0, 'rgba(200, 241, 251, 0.76)'],
                [0.31, 'rgba(161, 219, 235, 0.50)'],
                [0.62, 'rgba(47, 96, 122, 0.30)'],
                [1, 'rgba(189, 239, 250, 0.64)'],
            ]
        )
        context.fill(surfaceBand)
        context.save()
        context.clip(surfaceBand)
        const gleam = 0.29 + 0.06 * Math.sin(angle)
        this.#glow(
            context,
            WATER_LEFT + (WATER_RIGHT - WATER_LEFT) * gleam,
            surface - 4,
            125,
            43,
            'rgba(238, 254, 255, 0.66)'
        )
        context.restore()

        const reflection = context.createLinearGradient(
            WATER_LEFT,
            0,
            WATER_RIGHT,
            0
        )
        reflection.addColorStop(0, 'rgba(193, 238, 248, 0.16)')
        reflection.addColorStop(0.28, 'rgba(223, 250, 255, 0.77)')
        reflection.addColorStop(0.58, 'rgba(178, 231, 246, 0.29)')
        reflection.addColorStop(0.86, 'rgba(218, 250, 255, 0.68)')
        reflection.addColorStop(1, 'rgba(193, 238, 248, 0.20)')
        const crest = new Path2D()
        this.#traceWave(crest, frontWave)
        context.strokeStyle = reflection
        context.lineWidth = 3
        context.stroke(crest)
    }

    #paintWater(context: DrawingContext, surface: number): void {
        context.fillStyle = this.#verticalGradient(
            context,
            surface - 25,
            WINDOW_BOTTOM,
            [
                [0, '#86b8c4'],
                [0.14, '#478ea4'],
                [0.4, '#31677f'],
                [0.8, '#2d5972'],
                [1, '#214059'],
            ]
        )
        context.fillRect(
            WATER_LEFT,
            WINDOW_TOP,
            WATER_RIGHT - WATER_LEFT,
            WINDOW_BOTTOM - WINDOW_TOP
        )
        this.#glow(
            context,
            1380,
            surface + 50,
            284,
            210,
            'rgba(102, 232, 246, 0.45)'
        )
        this.#glow(context, 1215, 942, 128, 317, 'rgba(141, 205, 231, 0.17)')
        this.#glow(context, 1508, 1057, 196, 310, 'rgba(88, 177, 209, 0.19)')
        this.#glow(context, 1100, 925, 67, 477, 'rgba(8, 23, 42, 0.28)')
        this.#glow(context, 1652, 937, 92, 454, 'rgba(12, 26, 46, 0.30)')
    }

    #traceWave(
        path: Path2D,
        heightAt: (progress: number) => number,
        reverse = false
    ): void {
        for (let step = 0; step <= WAVE_STEPS; step++) {
            const progress = (reverse ? WAVE_STEPS - step : step) / WAVE_STEPS
            const x = WATER_LEFT + (WATER_RIGHT - WATER_LEFT) * progress
            path.lineTo(x, heightAt(progress))
        }
    }

    #verticalGradient(
        context: DrawingContext,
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
        fill: CanvasGradient,
        stroke: string,
        width = 3
    ): void {
        context.fillStyle = fill
        context.fill()
        context.strokeStyle = stroke
        context.lineWidth = width
        context.stroke()
    }
}

export interface VerticalDrumBlock extends OwnOptionAccessors<
    VerticalDrumBlockOptions,
    PipeJoinOptions
> {}
