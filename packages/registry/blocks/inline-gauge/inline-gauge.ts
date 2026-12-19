import {
    PipeJoinBlock,
    type PipeJoinOptions,
    type PipePortId,
    type PipeFlange,
} from '../utilities/PipeEndpoints'
import { type OwnOptionAccessors } from '@2flexible/2flex'
import { drawBeveledPipeFlange } from '../utilities/PipeFittingDrawing'

export interface InlineGaugeBlockOptions extends PipeJoinOptions {
    /** Position of the highlight within the waveform pulse cycle. */
    phase?: number
    /** Duration of one waveform pulse in milliseconds. */
    pulseDuration?: number
}

const DESIGN_LEFT = 347
const DESIGN_TOP = 299
const DESIGN_WIDTH = 2089
const DESIGN_HEIGHT = 966
const DEFAULT_WIDTH = 480
const DEFAULT_HEIGHT = 222
const DEFAULT_PULSE_DURATION = 1900
const DIAL_X = 1391
const DIAL_Y = 784
const OUTLINE = '#12121b'
const WAVEFORM_BASELINE = 778

type DrawingContext = OffscreenCanvasRenderingContext2D
type GradientStop = [offset: number, color: string]

const WAVEFORM_POINTS = [
    [1215, 0],
    [1277, 0],
    [1300, -44],
    [1344, 59],
    [1399, -63],
    [1450, 59],
    [1477, 1],
    [1551, 1],
]

/** Draws a flanged inline gauge with a graduated dial and a waveform pulse. */
export class InlineGaugeBlock extends PipeJoinBlock<InlineGaugeBlockOptions> {
    constructor(options: InlineGaugeBlockOptions) {
        super(options)
        this.addProperty('phase', 0)
        this.addProperty('pulseDuration', DEFAULT_PULSE_DURATION)
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        const phase = options.phase ?? 0
        const start = Number.isFinite(phase) ? phase - Math.floor(phase) : 0
        const duration = this.pulseDuration(
            options.pulseDuration ?? DEFAULT_PULSE_DURATION
        )
        this.animate({
            phase: [start, start + 1],
            duration:
                Number.isFinite(duration) && duration > 0
                    ? duration
                    : DEFAULT_PULSE_DURATION,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    pipeSides(): readonly PipePortId[] {
        return ['left', 'right']
    }

    pipeFlange(side: PipePortId): PipeFlange {
        const ports: Partial<Record<PipePortId, PipeFlange>> = {
            left: { x: 351, y: 785, angle: Math.PI },
            right: { x: DIAL_X * 2 - 351, y: 785, angle: 0 },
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
        if (!context) return

        const width = this.width()
        const height = this.height()
        if (width <= 0 || height <= 0) return

        context.save()
        context.translate(this.x(), this.y())
        context.scale(width / DESIGN_WIDTH, height / DESIGN_HEIGHT)
        context.translate(-DESIGN_LEFT, -DESIGN_TOP)
        context.lineJoin = 'round'
        this.#drawPipe(context, 'left')
        context.save()
        context.translate(DIAL_X * 2, 0)
        context.scale(-1, 1)
        this.#drawPipe(context, 'right')
        context.restore()
        this.#drawBody(context)
        this.#drawDial(context)
        context.restore()
    }

    #diagonalGradient(
        context: DrawingContext,
        startX: number,
        startY: number,
        endX: number,
        endY: number,
        stops: GradientStop[]
    ): CanvasGradient {
        const gradient = context.createLinearGradient(
            startX,
            startY,
            endX,
            endY
        )
        for (const [offset, color] of stops)
            gradient.addColorStop(offset, color)
        return gradient
    }

    #drawEllipse(
        context: DrawingContext,
        x: number,
        y: number,
        radiusX: number,
        radiusY: number,
        fill: CanvasGradient,
        width = 5
    ): void {
        context.beginPath()
        context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2)
        this.#paint(context, fill, OUTLINE, width)
    }

    #drawPipe(context: DrawingContext, side: PipePortId): void {
        const pipeSteel: GradientStop[] = [
            [0, '#393941'],
            [0.13, '#53535d'],
            [0.24, '#676770'],
            [0.43, '#45454e'],
            [0.69, '#282830'],
            [0.83, '#24242c'],
            [1, '#45454e'],
        ]
        drawBeveledPipeFlange(
            context,
            {
                x: 351,
                y: 785,
                angle: Math.PI,
                half: 282,
                depth: 184,
                neckHalf: 197,
                collarHalf: 215,
            },
            pipeSteel,
            -1,
            this.flangePreviewIntensity(side),
            pipeSteel
        )

        context.beginPath()
        context.rect(480, 588, 393, 394)
        context.fillStyle = this.#verticalGradient(context, 588, 982, pipeSteel)
        context.fill()
        context.save()
        context.clip()
        this.#glow(context, 678, 681, 199, 81, 'rgba(183, 182, 195, 0.17)')
        this.#glow(context, 789, 792, 69, 184, 'rgba(21, 21, 29, 0.24)')
        context.restore()

        context.beginPath()
        context.moveTo(480, 588)
        context.lineTo(873, 588)
        context.moveTo(480, 982)
        context.lineTo(873, 982)
        context.strokeStyle = OUTLINE
        context.lineWidth = 4.5
        context.stroke()

        context.beginPath()
        context.moveTo(836, 530)
        context.lineTo(913, 530)
        context.lineTo(913, 1038)
        context.lineTo(836, 1038)
        context.bezierCurveTo(791, 1038, 791, 530, 836, 530)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 530, 1038, [
                [0, '#60606a'],
                [0.2, '#a6a5af'],
                [0.32, '#696973'],
                [0.57, '#41414b'],
                [0.84, '#33333d'],
                [1, '#5c5c67'],
            ]),
            OUTLINE,
            5
        )

        context.beginPath()
        context.moveTo(863, 530)
        context.lineTo(913, 530)
        context.lineTo(913, 1038)
        context.lineTo(863, 1038)
        context.bezierCurveTo(825, 1038, 825, 530, 863, 530)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 530, 1038, [
                [0, '#34343d'],
                [0.25, '#575761'],
                [0.47, '#3b3b45'],
                [0.83, '#25252e'],
                [1, '#41414b'],
            ]),
            OUTLINE,
            4
        )
    }

    #drawDial(context: DrawingContext): void {
        const brushedSteel: GradientStop[] = [
            [0, '#62626d'],
            [0.16, '#d1d0d7'],
            [0.32, '#787880'],
            [0.56, '#474751'],
            [0.75, '#64646f'],
            [0.91, '#c0c0c9'],
            [1, '#7c7b85'],
        ]

        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y - 2,
            466,
            478,
            this.#diagonalGradient(context, 1026, 351, 1744, 1219, [
                [0, '#71717b'],
                [0.37, '#43434c'],
                [0.63, '#303039'],
                [1, '#4a4a55'],
            ]),
            7
        )
        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y - 2,
            451,
            462,
            this.#verticalGradient(context, 319, 1245, [
                [0, '#45454d'],
                [0.19, '#505059'],
                [0.49, '#373740'],
                [0.8, '#27272f'],
                [1, '#3c3c44'],
            ]),
            4.5
        )
        context.save()
        context.clip()
        this.#glow(context, 1144, 457, 225, 199, 'rgba(180, 179, 191, 0.13)')
        this.#glow(context, 1394, 833, 445, 441, 'rgba(16, 16, 25, 0.40)')
        context.restore()

        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y + 1,
            397,
            401,
            this.#diagonalGradient(
                context,
                1080,
                419,
                1684,
                1150,
                brushedSteel
            ),
            7
        )
        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y + 1,
            354,
            358,
            this.#diagonalGradient(context, 1162, 490, 1611, 1093, [
                [0, '#33333d'],
                [0.45, '#494952'],
                [0.68, '#44444e'],
                [1, '#656570'],
            ]),
            5
        )
        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y + 1,
            333,
            337,
            this.#verticalGradient(context, 448, 1122, [
                [0, '#25252c'],
                [0.27, '#434548'],
                [0.66, '#29292f'],
                [1, '#333538'],
            ]),
            7
        )
        context.save()
        context.clip()
        this.#glow(context, 1264, 560, 241, 148, 'rgba(172, 191, 184, 0.21)')
        this.#glow(context, 1575, 965, 203, 221, 'rgba(157, 166, 158, 0.11)')
        context.restore()

        context.save()
        context.translate(DIAL_X, DIAL_Y + 1)
        for (let tick = 0; tick < 60; tick++) {
            const angle = (tick * Math.PI) / 30
            const major = tick % 5 === 0
            const innerRadius = major ? 289 : 303
            context.beginPath()
            context.moveTo(
                innerRadius * Math.sin(angle),
                innerRadius * Math.cos(angle)
            )
            context.lineTo(318 * Math.sin(angle), 318 * Math.cos(angle))
            context.strokeStyle = 'rgba(188, 191, 187, 0.37)'
            context.lineWidth = major ? 7 : 3.5
            context.stroke()
        }
        context.restore()

        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y,
            263,
            264,
            this.#diagonalGradient(
                context,
                1214,
                532,
                1565,
                1037,
                brushedSteel
            ),
            5
        )
        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y,
            247,
            248,
            this.#diagonalGradient(
                context,
                1225,
                535,
                1563,
                1025,
                brushedSteel
            ),
            4
        )
        this.#drawEllipse(
            context,
            DIAL_X,
            DIAL_Y,
            212,
            212,
            this.#verticalGradient(context, 572, 996, [
                [0, '#222229'],
                [0.3, '#2d2e33'],
                [0.7, '#2c2d32'],
                [1, '#35383a'],
            ]),
            5
        )
        context.save()
        context.clip()
        this.#glow(context, 1290, 657, 188, 125, 'rgba(163, 176, 156, 0.19)')
        this.#glow(context, 1437, 957, 153, 98, 'rgba(145, 156, 129, 0.13)')
        context.beginPath()
        context.moveTo(1181, 790)
        context.quadraticCurveTo(1182, 565, 1390, 595)
        context.quadraticCurveTo(1442, 595, 1473, 622)
        context.quadraticCurveTo(1327, 797, 1189, 857)
        context.closePath()
        context.fillStyle = this.#diagonalGradient(
            context,
            1190,
            629,
            1400,
            784,
            [
                [0, 'rgba(160, 170, 155, 0.14)'],
                [1, 'rgba(160, 170, 155, 0)'],
            ]
        )
        context.fill()
        context.restore()

        this.#drawWaveform(context)
    }
    #drawBody(context: DrawingContext): void {
        context.beginPath()
        context.roundRect(882, 478, 1007, 609, 29)
        this.#paint(
            context,
            this.#verticalGradient(context, 478, 1087, [
                [0, '#35353e'],
                [0.045, '#63636b'],
                [0.09, '#45454e'],
                [0.74, '#33333e'],
                [0.92, '#282831'],
                [0.97, '#3c3c47'],
                [1, '#25252e'],
            ]),
            OUTLINE,
            7
        )
    }

    #drawWaveform(context: DrawingContext): void {
        const phase = this.phase()
        const progress = Number.isFinite(phase) ? phase - Math.floor(phase) : 0
        const pulseX = 1196 + 392 * progress
        const pulseStrength = Math.sin(Math.PI * progress) ** 0.55

        const lead = new Path2D()
        lead.moveTo(1196, 779)
        lead.lineTo(1216, 779)
        lead.moveTo(1550, 779)
        lead.lineTo(1588, 779)

        const trace = new Path2D()
        const [startX, startOffset] = WAVEFORM_POINTS[0]
        trace.moveTo(startX, WAVEFORM_BASELINE + startOffset)
        for (let index = 1; index < WAVEFORM_POINTS.length; index++) {
            const [x, offset] = WAVEFORM_POINTS[index]
            const distance = (x - pulseX) / 78
            const emphasis =
                0.25 * pulseStrength * Math.exp(-(distance * distance))
            trace.lineTo(x, WAVEFORM_BASELINE + offset * (1 + emphasis))
        }

        context.save()
        context.lineJoin = 'round'
        context.strokeStyle = '#dedee2'
        context.lineWidth = 4.5
        context.stroke(lead)
        context.lineWidth = 13.5
        context.stroke(trace)

        if (pulseStrength > 0) {
            const highlight = context.createLinearGradient(
                pulseX - 82,
                0,
                pulseX + 82,
                0
            )
            highlight.addColorStop(0, 'rgba(137, 221, 255, 0)')
            highlight.addColorStop(0.28, 'rgba(153, 225, 255, 0.3)')
            highlight.addColorStop(0.5, '#f4fdff')
            highlight.addColorStop(0.68, 'rgba(161, 235, 255, 0.56)')
            highlight.addColorStop(1, 'rgba(137, 221, 255, 0)')

            context.globalAlpha *= pulseStrength
            context.strokeStyle = highlight
            context.shadowColor = 'rgba(105, 204, 255, 0.85)'
            const { a, b } = context.getTransform()
            context.shadowBlur = 19 * Math.hypot(a, b)
            context.lineWidth = 4.5
            context.stroke(lead)
            context.lineWidth = 13.5
            context.stroke(trace)
        }
        context.restore()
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

export interface InlineGaugeBlock extends OwnOptionAccessors<
    InlineGaugeBlockOptions,
    PipeJoinOptions
> {}
