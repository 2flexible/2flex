import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
} from '../utilities/PipeEndpoints'
import { drawBeveledPipeFlange } from '../utilities/PipeFittingDrawing'

export interface CentrifugalBlowerBlockOptions extends PipeJoinOptions {
    /** Whether the impeller is turning. */
    running?: boolean
    /** Impeller angle in turns. One turn is a full revolution. */
    phase?: number
    /** Duration in milliseconds of one revolution when the impeller first starts. */
    rotationDuration?: number
    /** Shows highlights only while previewing a possible join. */
    showPorts?: boolean
    /** Preview brightness adjustment from -1 to 1 for the left flange. */
    leftFlangeHighlightIntensity?: number
    /** Preview brightness adjustment from -1 to 1 for the right flange. */
    rightFlangeHighlightIntensity?: number
    /** Stable identity for restoring connections to the blower. */
    endpointId?: string
}

const DESIGN_LEFT = 798
const DESIGN_TOP = 162
const DESIGN_WIDTH = 1177
const DESIGN_HEIGHT = 1256
const DEFAULT_WIDTH = 300
const DEFAULT_HEIGHT = 320
const DEFAULT_ROTATION_DURATION = 2540
const IMPELLER_X = 1393
const IMPELLER_Y = 788

type DrawingContext = OffscreenCanvasRenderingContext2D
type GradientStop = [offset: number, color: string]

const OUTLINE = '#15151d'
const STEEL: GradientStop[] = [
    [0, '#393942'],
    [0.2, '#56565f'],
    [0.42, '#3e3d45'],
    [0.74, '#27272e'],
    [1, '#3d3d45'],
]
const SILVER: GradientStop[] = [
    [0, '#7c7476'],
    [0.17, '#a9a1a0'],
    [0.29, '#e1dadd'],
    [0.53, '#9b9496'],
    [0.78, '#665f64'],
    [1, '#a59da0'],
]

/** Draws a centrifugal blower with three flanged ports and a visible impeller. */
export class CentrifugalBlowerBlock extends PipeJoinBlock<CentrifugalBlowerBlockOptions> {
    #animation?: string
    #spinning = false

    constructor(options: CentrifugalBlowerBlockOptions) {
        super(options)

        this.addProperty('leftFlangeHighlightIntensity', undefined)
        this.addProperty('rightFlangeHighlightIntensity', undefined)

        this.addProperty('phase', 0)
        this.addProperty('rotationDuration', DEFAULT_ROTATION_DURATION)
        this.addProperty(
            'running',
            true,
            false,
            (block: CentrifugalBlowerBlock, running) =>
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

    pipeSides(): readonly ('left' | 'right' | 'top')[] {
        return ['left', 'right', 'top']
    }

    /** Returns the center of the left or right side flange in canvas coordinates. */
    pipePort(side: 'left' | 'right' | 'top'): { x: number; y: number } {
        if (side === 'top') {
            const { x, y } = this.pipeFlange(side)
            return { x, y }
        }
        const portX = side === 'left' ? 802 : 1972
        const x =
            this.x() + ((portX - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
        const y =
            this.y() + ((826 - DESIGN_TOP) / DESIGN_HEIGHT) * this.height()
        const centerX = this.rotationCenterX() ?? this.x() + this.width() / 2
        const centerY = this.rotationCenterY() ?? this.y() + this.height() / 2
        return rotateCordinatesByRadian(
            this.horizontalFlip() ? 2 * centerX - x : x,
            this.verticalFlip() ? 2 * centerY - y : y,
            centerX,
            centerY,
            this.__rotation()
        )
    }

    /** Returns the flange center and the angle pointing out of the side port. */
    pipeFlange(side: 'left' | 'right' | 'top'): {
        x: number
        y: number
        angle: number
    } {
        if (side === 'top')
            return this.designFlange(
                {
                    x: DESIGN_LEFT,
                    y: DESIGN_TOP,
                    width: DESIGN_WIDTH,
                    height: DESIGN_HEIGHT,
                },
                { x: 1091, y: 170, angle: -Math.PI / 2 }
            )
        const facesLeft = (side === 'left') !== this.horizontalFlip()
        return {
            ...this.pipePort(side),
            angle: this.__rotation() + (facesLeft ? Math.PI : 0),
        }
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
        this.#drawMount(context)
        this.#drawSidePort(context, 'left')
        context.save()
        context.translate(2774, 0)
        context.scale(-1, 1)
        this.#drawSidePort(context, 'right')
        context.restore()
        this.#drawHousing(context)
        this.#drawTopFlange(context)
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

    #drawMount(context: DrawingContext): void {
        for (const left of [998, 1702]) {
            context.beginPath()
            context.moveTo(left, 1339)
            context.lineTo(left + 101, 1339)
            context.lineTo(left + 100, 1398)
            context.bezierCurveTo(left + 100, 1418, left, 1420, left, 1399)
            context.closePath()
            this.#paint(
                context,
                this.#verticalGradient(context, 1339, 1414, [
                    [0, '#17171e'],
                    [0.54, '#24242c'],
                    [0.83, '#34343d'],
                    [1, '#25252d'],
                ]),
                OUTLINE,
                4
            )
        }

        context.beginPath()
        context.moveTo(948, 1293)
        context.lineTo(1851, 1293)
        context.lineTo(1851, 1333)
        context.quadraticCurveTo(1850, 1352, 1786, 1352)
        context.lineTo(1009, 1352)
        context.quadraticCurveTo(958, 1352, 948, 1334)
        context.closePath()
        this.#paint(
            context,
            this.#horizontalGradient(context, 948, 1851, [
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

        context.beginPath()
        context.moveTo(948, 1293)
        context.lineTo(993, 1240)
        context.quadraticCurveTo(1004, 1228, 1044, 1226)
        context.lineTo(1753, 1226)
        context.quadraticCurveTo(1799, 1229, 1809, 1241)
        context.lineTo(1851, 1293)
        context.quadraticCurveTo(1827, 1308, 1775, 1308)
        context.lineTo(1024, 1308)
        context.quadraticCurveTo(971, 1307, 948, 1293)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 1226, 1308, [
                [0, '#33333b'],
                [0.8, '#52525c'],
                [1, '#3e3e48'],
            ]),
            OUTLINE,
            4
        )

        context.beginPath()
        context.moveTo(1012, 1285)
        context.lineTo(1122, 1133)
        context.lineTo(1679, 1133)
        context.lineTo(1788, 1285)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 1133, 1285, [
                [0, '#212128'],
                [0.52, '#292930'],
                [1, '#44434d'],
            ]),
            OUTLINE,
            4
        )
        context.save()
        context.clip()
        this.#glow(context, 1410, 1158, 400, 163, 'rgba(10, 10, 16, 0.65)')
        context.restore()

        for (const x of [1047, 1752]) {
            context.beginPath()
            context.moveTo(x - 24, 1274)
            context.lineTo(x + 24, 1274)
            context.lineTo(x + 24, 1294)
            context.bezierCurveTo(x + 23, 1302, x - 22, 1302, x - 24, 1294)
            context.closePath()
            this.#paint(
                context,
                this.#horizontalGradient(context, x - 24, x + 24, SILVER),
                OUTLINE,
                4
            )

            context.beginPath()
            context.ellipse(x, 1274, 24, 7, 0, 0, Math.PI * 2)
            this.#paint(
                context,
                this.#verticalGradient(context, 1267, 1281, [
                    [0, '#bdb6ba'],
                    [1, '#756f76'],
                ]),
                OUTLINE,
                4
            )
        }
    }

    #drawSidePort(context: DrawingContext, side: 'left' | 'right'): void {
        const preview = this.showPorts() && pipePortPreview(this, side)
        const intensity = preview
            ? ((side === 'left'
                  ? this.leftFlangeHighlightIntensity()
                  : this.rightFlangeHighlightIntensity()) ?? 0.32)
            : 0

        drawBeveledPipeFlange(
            context,
            {
                x: 802,
                y: 826,
                angle: Math.PI,
                half: 228,
                depth: 145,
                neckHalf: 178.5,
                collarHalf: 182,
            },
            STEEL,
            -1,
            intensity,
            STEEL,
            { start: [0, 647], end: [0, 1004] }
        )

        context.beginPath()
        context.moveTo(909, 647)
        context.lineTo(1025, 647)
        context.lineTo(1038, 1004)
        context.lineTo(907, 1004)
        context.bezierCurveTo(876, 1004, 875, 647, 909, 647)
        context.closePath()
        this.#paint(
            context,
            this.#verticalGradient(context, 647, 1004, STEEL),
            OUTLINE,
            4
        )
        context.save()
        context.clip()
        this.#glow(context, 911, 744, 73, 126, 'rgba(187, 186, 196, 0.22)')
        context.restore()
    }

    #drawTopFlange(context: DrawingContext): void {
        context.save()
        context.beginPath()
        context.rect(850, DESIGN_TOP, 482, 105)
        context.clip()
        drawBeveledPipeFlange(
            context,
            {
                x: 1091,
                y: 170,
                angle: -Math.PI / 2,
                half: 231,
                depth: 147,
                neckHalf: 194,
                collarHalf: 200,
            },
            STEEL,
            1,
            this.flangePreviewIntensity('top'),
            STEEL,
            { start: [899, 0], end: [1287, 0] }
        )
        context.restore()
    }

    #drawHousing(context: DrawingContext): void {
        context.beginPath()
        context.moveTo(899, 263)
        context.bezierCurveTo(964, 238, 1219, 237, 1287, 263)
        context.lineTo(1276, 380)
        context.bezierCurveTo(1324, 364, 1360, 357, 1411, 357)
        context.bezierCurveTo(1648, 357, 1842, 548, 1842, 781)
        context.bezierCurveTo(1842, 1043, 1654, 1240, 1394, 1240)
        context.bezierCurveTo(1147, 1240, 979, 1078, 951, 834)
        context.lineTo(899, 263)
        context.closePath()

        const shell = context.createRadialGradient(
            1397,
            779,
            184,
            1397,
            779,
            469
        )
        for (const [offset, color] of [
            [0, '#25252b'],
            [0.34, '#26262d'],
            [0.54, '#39393f'],
            [0.7, '#505057'],
            [0.84, '#39383f'],
            [1, '#29292f'],
        ] as const)
            shell.addColorStop(offset, color)
        this.#paint(context, shell, OUTLINE, 4.5)

        context.save()
        context.clip()
        this.#glow(context, 1454, 401, 303, 131, 'rgba(187, 186, 196, 0.23)')
        this.#glow(context, 995, 568, 161, 440, 'rgba(174, 173, 186, 0.38)')
        this.#glow(context, 976, 355, 111, 114, 'rgba(195, 195, 207, 0.27)')
        this.#glow(context, 1160, 488, 112, 294, 'rgba(14, 14, 19, 0.36)')
        this.#glow(context, 1093, 251, 258, 72, 'rgba(12, 12, 20, 0.49)')
        this.#glow(context, 1752, 670, 105, 264, 'rgba(156, 155, 169, 0.18)')
        this.#glow(context, 1350, 1120, 286, 96, 'rgba(166, 164, 180, 0.19)')
        this.#glow(context, 1410, 1223, 423, 69, 'rgba(15, 15, 21, 0.34)')
        context.restore()

        context.beginPath()
        context.moveTo(1267, 392)
        context.quadraticCurveTo(1214, 475, 1217, 567)
        context.strokeStyle = OUTLINE
        context.lineWidth = 3.5
        context.lineCap = 'round'
        context.stroke()
    }

    #drawImpeller(context: DrawingContext): void {
        this.#drawDisc(
            context,
            264,
            this.#verticalGradient(context, 524, 1052, [
                [0, '#50505a'],
                [0.35, '#3c3c45'],
                [0.66, '#42424b'],
                [1, '#282830'],
            ])
        )

        const ring = context.createLinearGradient(1150, 543, 1625, 1045)
        for (const [offset, color] of [
            [0, '#8c8589'],
            [0.2, '#d1c7c7'],
            [0.39, '#999295'],
            [0.6, '#797275'],
            [0.81, '#b9aeb0'],
            [1, '#82797d'],
        ] as const)
            ring.addColorStop(offset, color)
        this.#drawDisc(context, 248, ring)
        this.#drawDisc(
            context,
            207,
            this.#verticalGradient(context, 581, 995, [
                [0, '#1e1e25'],
                [0.46, '#27272f'],
                [0.83, '#41414a'],
                [1, '#505059'],
            ])
        )
        this.#drawDisc(context, 170, '#17171e')

        context.save()
        context.clip()
        context.translate(IMPELLER_X, IMPELLER_Y)
        context.rotate(this.#normalizedPhase() * Math.PI * 2)
        const bladeCount = 7

        for (let blade = 0; blade < bladeCount; blade++) {
            context.save()
            context.rotate(-0.23 + (blade * Math.PI * 2) / bladeCount)
            const slope = context.createLinearGradient(85, -24, 120, 87)
            slope.addColorStop(0, blade % 3 === 2 ? '#5e5e67' : '#777780')
            slope.addColorStop(0.22, '#45454e')
            slope.addColorStop(0.62, '#2d2d35')
            slope.addColorStop(1, '#212128')

            context.beginPath()
            context.moveTo(38, 3)
            context.bezierCurveTo(78, 10, 123, -1, 174, -19)
            context.quadraticCurveTo(182, 50, 138, 115)
            context.bezierCurveTo(100, 93, 60, 49, 37, 23)
            context.closePath()
            this.#paint(context, slope, '#101017', 3.3)

            context.beginPath()
            context.moveTo(38, 3)
            context.bezierCurveTo(78, 10, 123, -1, 174, -19)
            context.strokeStyle = 'rgba(191, 191, 204, 0.16)'
            context.lineWidth = 2
            context.stroke()
            context.restore()
        }
        context.restore()

        this.#drawDisc(
            context,
            54,
            this.#verticalGradient(context, 734, 842, [
                [0, '#585862'],
                [0.48, '#383840'],
                [1, '#2a2a31'],
            ])
        )
        this.#drawDisc(
            context,
            43,
            this.#verticalGradient(context, 745, 831, [
                [0, '#494952'],
                [1, '#27272e'],
            ]),
            3.5
        )
        this.#drawDisc(
            context,
            28,
            this.#verticalGradient(context, 760, 816, [
                [0, '#62626c'],
                [0.52, '#41414a'],
                [1, '#303039'],
            ]),
            4
        )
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
        fill: CanvasGradient | string,
        stroke: string = OUTLINE,
        width = 3
    ): void {
        context.fillStyle = fill
        context.fill()
        context.strokeStyle = stroke
        context.lineWidth = width
        context.stroke()
    }
}

export interface CentrifugalBlowerBlock extends OwnOptionAccessors<
    CentrifugalBlowerBlockOptions,
    PipeJoinOptions
> {}
