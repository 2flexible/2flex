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

export interface DualLeverValveAssemblyBlockOptions extends PipeJoinOptions {
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring connections to the valve. */
    endpointId?: string
}

const DESIGN_LEFT = 704
const DESIGN_TOP = 317
const DESIGN_WIDTH = 1359
const DESIGN_HEIGHT = 823
const DEFAULT_WIDTH = 270
const PORT_X: Record<PipeSide, number> = { left: 707.5, right: 1970.5 }
const PORT_Y = 914.5
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

const STEEL: GradientStop[] = [
    [0, '#46454d'],
    [0.08, '#36353c'],
    [0.23, '#49484e'],
    [0.41, '#64626a'],
    [0.49, '#817f88'],
    [0.59, '#5c5a62'],
    [0.76, '#414048'],
    [0.91, '#36343c'],
    [1, '#4a4850'],
]

const PIPE_LIGHTING = { start: [0, 784], end: [0, 1046] } as const
const PIPE_STEEL: GradientStop[] = [
    [0, '#35343b'],
    [0.1, '#4d4b52'],
    [0.23, '#85838a'],
    [0.31, '#79777f'],
    [0.45, '#545259'],
    [0.66, '#3e3c43'],
    [0.8, '#2b2a30'],
    [0.89, '#302f35'],
    [1, '#3c3a41'],
]

const END_FLANGE_STEEL: GradientStop[] = [
    [0, '#323137'],
    [0.11, '#4a484f'],
    [0.24, '#77757c'],
    [0.33, '#6b6970'],
    [0.49, '#4d4b53'],
    [0.7, '#37363e'],
    [0.86, '#2a2930'],
    [1, '#38363e'],
]

/** Draws two inline lever valves with a center test cock and two flanged ends. */
export class DualLeverValveAssemblyBlock extends PipeJoinBlock<DualLeverValveAssemblyBlockOptions> {
    constructor(options: DualLeverValveAssemblyBlockOptions) {
        super(options)

        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
    }

    /** Returns the left and right sides of the assembly. */
    pipeSides(): typeof PORT_SIDES {
        return PORT_SIDES
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(side: PipeSide): PipePoint {
        const x =
            this.x() +
            ((PORT_X[side] - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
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
        for (const side of PORT_SIDES) this.#drawEndFlange(context, side)
        this.#drawPipe(context)
        this.#drawBody(context)
        this.#drawNameplate(context, 1022)
        context.save()
        context.translate(559, 0)
        context.save()
        context.translate(2140, 0)
        context.scale(-1, 1)
        this.#drawBody(context)
        context.restore()
        this.#drawNameplate(context, 1016)
        context.restore()
        this.#drawTestCock(context)
        this.#drawBonnet(context)
        context.save()
        context.translate(560, 2)
        this.#drawBonnet(context)
        context.restore()
        context.restore()
    }

    #flangeIntensity(side: PipeSide): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #stroke(ctx: DrawingContext, color: Fill = EDGE, width = 2.8): void {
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

    #band(
        ctx: DrawingContext,
        left: number,
        top: number,
        width: number,
        height: number,
        depth: number
    ): void {
        const right = left + width
        ctx.beginPath()
        ctx.moveTo(left, top)
        ctx.bezierCurveTo(left, top - depth, right, top - depth, right, top)
        ctx.lineTo(right, top + height)
        ctx.bezierCurveTo(
            right,
            top + height + depth,
            left,
            top + height + depth,
            left,
            top + height
        )
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, left, right, STEEL), EDGE, 4)
        ctx.beginPath()
        ctx.moveTo(left, top)
        ctx.bezierCurveTo(left, top + depth, right, top + depth, right, top)
        this.#stroke(ctx, 'rgba(187, 187, 199, 0.44)', 3)
    }

    #drawEndFlange(ctx: DrawingContext, side: PipeSide): void {
        const left = side === 'left'
        drawBeveledPipeFlange(
            ctx,
            {
                x: PORT_X[side],
                y: PORT_Y,
                angle: left ? Math.PI : 0,
                half: 222,
                depth: 149,
                neckHalf: 120,
                collarHalf: 143,
            },
            PIPE_STEEL,
            left ? -1 : 1,
            this.#flangeIntensity(side),
            END_FLANGE_STEEL,
            PIPE_LIGHTING
        )
    }

    #drawPipe(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(796, 780)
        ctx.quadraticCurveTo(813, 791, 835, 794)
        ctx.lineTo(930, 794)
        ctx.quadraticCurveTo(949, 787, 960, 777)
        ctx.lineTo(1750, 778)
        ctx.quadraticCurveTo(1763, 792, 1772, 795)
        ctx.lineTo(1854, 795)
        ctx.quadraticCurveTo(1875, 795, 1887, 781)
        ctx.lineTo(1887, 1048)
        ctx.quadraticCurveTo(1874, 1034, 1851, 1034)
        ctx.lineTo(1778, 1034)
        ctx.quadraticCurveTo(1767, 1034, 1755, 1047)
        ctx.lineTo(958, 1047)
        ctx.quadraticCurveTo(945, 1040, 932, 1034)
        ctx.lineTo(843, 1034)
        ctx.quadraticCurveTo(817, 1035, 796, 1048)
        ctx.lineTo(796, 780)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(
                ctx,
                ...PIPE_LIGHTING.start,
                ...PIPE_LIGHTING.end,
                PIPE_STEEL
            ),
            EDGE,
            3.8
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 871, 853, 83, 33, 'rgba(212, 210, 217, 0.38)')
        this.#radial(ctx, 1349, 849, 174, 38, 'rgba(210, 208, 220, 0.27)')
        this.#radial(ctx, 1811, 853, 83, 33, 'rgba(212, 210, 217, 0.38)')
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(811, 788)
        ctx.bezierCurveTo(799, 825, 799, 1000, 814, 1040)
        ctx.moveTo(1870, 788)
        ctx.bezierCurveTo(1883, 825, 1883, 1001, 1868, 1040)
        this.#stroke(ctx)
    }

    #drawBody(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(948, 783)
        ctx.bezierCurveTo(967, 764, 1174, 762, 1194, 783)
        ctx.bezierCurveTo(1182, 843, 1179, 1007, 1201, 1042)
        ctx.quadraticCurveTo(1197, 1059, 1185, 1060)
        ctx.lineTo(962, 1057)
        ctx.quadraticCurveTo(945, 1057, 932, 1034)
        ctx.bezierCurveTo(916, 954, 922, 810, 948, 783)
        ctx.closePath()
        this.#paint(ctx, this.#vertical(ctx, 775, 1060, PIPE_STEEL), EDGE, 4.1)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1080, 853, 159, 48, 'rgba(186, 181, 194, 0.26)')
        this.#radial(ctx, 945, 876, 21, 103, 'rgba(187, 180, 195, 0.19)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(949, 744)
        ctx.lineTo(1191, 744)
        ctx.lineTo(1191, 787)
        ctx.bezierCurveTo(1167, 803, 1163, 823, 1123, 845)
        ctx.bezierCurveTo(1092, 862, 1055, 863, 1025, 844)
        ctx.bezierCurveTo(990, 824, 974, 803, 949, 790)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 950, 1191, STEEL), EDGE, 3.3)
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1069, 746, 206, 54, 'rgba(18, 17, 24, 0.65)')
        ctx.restore()

        this.#oval(
            ctx,
            1073,
            813,
            44,
            42,
            this.#vertical(ctx, 771, 855, [
                [0, '#77757e'],
                [0.26, '#4c4a52'],
                [0.74, '#2c2a32'],
                [1, '#3a3840'],
            ]),
            3.3
        )
        this.#oval(
            ctx,
            1071,
            812,
            34,
            34,
            this.#vertical(ctx, 778, 846, [
                [0, '#39373e'],
                [0.4, '#55535e'],
                [1, '#4d4a54'],
            ]),
            3
        )
        this.#oval(ctx, 1071, 811, 17, 18, '#34323b', 3.2)
        this.#oval(ctx, 1072, 810, 12, 13, '#43414a', 1.8)

        ctx.beginPath()
        ctx.moveTo(958, 885)
        ctx.quadraticCurveTo(960, 827, 963, 804)
        ctx.moveTo(970, 1047)
        ctx.quadraticCurveTo(960, 1002, 960, 965)
        ctx.moveTo(1186, 795)
        ctx.bezierCurveTo(1175, 833, 1173, 1028, 1188, 1050)
        this.#stroke(ctx)

        ctx.beginPath()
        ctx.moveTo(966, 893)
        ctx.lineTo(990, 893)
        ctx.lineTo(990, 878)
        ctx.quadraticCurveTo(990, 868, 1001, 868)
        ctx.lineTo(1139, 868)
        ctx.quadraticCurveTo(1150, 868, 1150, 879)
        ctx.bezierCurveTo(1150, 936, 1150, 1039, 1164, 1062)
        ctx.quadraticCurveTo(1159, 1067, 1150, 1067)
        ctx.lineTo(1015, 1067)
        ctx.quadraticCurveTo(1006, 1067, 1002, 1058)
        ctx.quadraticCurveTo(992, 1033, 992, 972)
        ctx.lineTo(962, 972)
        ctx.quadraticCurveTo(956, 972, 956, 965)
        ctx.lineTo(955, 902)
        ctx.quadraticCurveTo(955, 893, 966, 893)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 868, 1066, [
                [0, '#53515a'],
                [0.18, '#4d4a54'],
                [0.48, '#46444d'],
                [0.67, '#3d3b44'],
                [0.84, '#2e2c34'],
                [1, '#3a3840'],
            ]),
            EDGE,
            3.5
        )

        ctx.beginPath()
        ctx.moveTo(959, 907)
        ctx.quadraticCurveTo(959, 898, 965, 898)
        ctx.lineTo(995, 898)
        ctx.lineTo(995, 879)
        ctx.quadraticCurveTo(995, 873, 1001, 873)
        ctx.lineTo(1138, 873)
        ctx.quadraticCurveTo(1145, 873, 1145, 881)
        ctx.bezierCurveTo(1145, 945, 1146, 1039, 1159, 1061)
        this.#stroke(ctx, 'rgba(153, 149, 163, 0.33)', 2.8)
    }

    #drawNameplate(ctx: DrawingContext, x: number): void {
        this.#box(ctx, x, 892, 94, 68, 5, '#494751', 3.4)
        this.#box(ctx, x + 4, 896, 86, 60, 3, '#494751', 1.5)
        for (const [dx, y] of [
            [8, 900],
            [86, 900],
            [8, 951],
            [86, 951],
        ]) {
            this.#oval(ctx, x + dx, y, 2.4, 2.4, '#282630', 1.6)
        }
        ctx.beginPath()
        for (const [dx, y, length] of [
            [15, 903, 30],
            [9, 913, 26],
            [46, 913, 40],
            [9, 927, 28],
            [9, 940, 21],
            [46, 939, 38],
            [21, 949, 54],
        ]) {
            ctx.moveTo(x + dx, y)
            ctx.lineTo(x + dx + length, y)
        }
        ctx.setLineDash([2, 2.7, 8, 1.7])
        this.#stroke(ctx, 'rgba(191, 188, 198, 0.58)', 1.3)
        ctx.setLineDash([])
    }

    #drawBonnet(ctx: DrawingContext): void {
        this.#box(ctx, 913, 681, 310, 37, 12, '#2c2a32', 3.7)
        this.#band(ctx, 910, 711, 317, 29, 22)
        this.#band(ctx, 909, 662, 318, 34, 19)

        ctx.beginPath()
        ctx.moveTo(974, 572)
        ctx.lineTo(1160, 572)
        ctx.lineTo(1159, 649)
        ctx.bezierCurveTo(1159, 665, 974, 665, 974, 649)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 974, 1160, STEEL), EDGE, 3.4)

        for (const [x, y] of [
            [940, 635],
            [967, 643],
            [1057, 647],
            [1155, 644],
            [1196, 635],
        ]) {
            this.#box(ctx, x - 13, y - 12, 26, 15, 6, '#4c4a54', 2.6)
            this.#box(
                ctx,
                x - 22,
                y - 4,
                44,
                27,
                7,
                this.#horizontal(ctx, x - 22, x + 22, STEEL),
                3
            )
            ctx.beginPath()
            ctx.moveTo(x - 10, y + 2)
            ctx.lineTo(x - 10, y + 21)
            ctx.moveTo(x + 10, y + 2)
            ctx.lineTo(x + 10, y + 21)
            this.#stroke(ctx, EDGE, 1.9)
        }

        ctx.beginPath()
        ctx.moveTo(970, 512)
        ctx.bezierCurveTo(1002, 509, 1137, 509, 1164, 512)
        ctx.quadraticCurveTo(1177, 513, 1177, 527)
        ctx.lineTo(1177, 571)
        ctx.quadraticCurveTo(1175, 578, 1158, 590)
        ctx.lineTo(975, 590)
        ctx.quadraticCurveTo(960, 580, 958, 571)
        ctx.lineTo(958, 525)
        ctx.quadraticCurveTo(959, 514, 970, 512)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 958, 1177, STEEL), EDGE, 3.8)

        for (const [left, right] of [
            [981, 1032],
            [1079, 1125],
        ]) {
            ctx.beginPath()
            ctx.moveTo(left + 5, 516)
            ctx.quadraticCurveTo(left, 517, left, 524)
            ctx.lineTo(left, 577)
            ctx.lineTo(left + 13, 589)
            ctx.lineTo(right - 11, 586)
            ctx.lineTo(right, 576)
            ctx.lineTo(right, 515)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#horizontal(ctx, left, right, STEEL),
                EDGE,
                2.7
            )
            ctx.beginPath()
            ctx.moveTo(left + 20, 515)
            ctx.lineTo(left + 18, 579)
            this.#stroke(ctx, EDGE, 2)
        }
        ctx.beginPath()
        ctx.moveTo(1036, 534)
        ctx.lineTo(1074, 534)
        ctx.quadraticCurveTo(1080, 534, 1080, 541)
        ctx.lineTo(1080, 573)
        ctx.lineTo(1027, 573)
        ctx.lineTo(1027, 541)
        ctx.quadraticCurveTo(1027, 535, 1036, 534)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 1027, 1080, STEEL), EDGE, 2.5)
        ctx.beginPath()
        ctx.moveTo(1125, 534)
        ctx.lineTo(1131, 534)
        ctx.quadraticCurveTo(1137, 534, 1137, 544)
        ctx.lineTo(1139, 572)
        ctx.lineTo(1158, 590)
        this.#stroke(ctx, EDGE, 2.5)

        this.#box(
            ctx,
            1025,
            481,
            85,
            30,
            5,
            this.#horizontal(ctx, 1025, 1110, STEEL),
            3.6
        )
        this.#box(
            ctx,
            1039,
            383,
            53,
            29,
            8,
            this.#horizontal(ctx, 1039, 1092, STEEL),
            3.4
        )
        ctx.beginPath()
        ctx.moveTo(1048, 388)
        ctx.lineTo(1085, 388)
        this.#stroke(ctx, 'rgba(184, 180, 192, 0.4)', 2.4)

        ctx.beginPath()
        ctx.moveTo(1028, 401)
        ctx.lineTo(1124, 401)
        ctx.bezierCurveTo(1145, 401, 1159, 371, 1185, 341)
        ctx.quadraticCurveTo(1202, 319, 1228, 320)
        ctx.lineTo(1486, 323)
        ctx.bezierCurveTo(1504, 324, 1503, 354, 1483, 355)
        ctx.lineTo(1238, 361)
        ctx.quadraticCurveTo(1217, 361, 1202, 385)
        ctx.lineTo(1134, 478)
        ctx.quadraticCurveTo(1123, 494, 1107, 494)
        ctx.lineTo(1029, 492)
        ctx.quadraticCurveTo(1014, 492, 1014, 480)
        ctx.lineTo(1014, 415)
        ctx.quadraticCurveTo(1014, 403, 1028, 401)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 320, 494, [
                [0, '#55535e'],
                [0.055, '#6e6b76'],
                [0.15, '#55535c'],
                [0.35, '#3d3b43'],
                [0.61, '#504e58'],
                [1, '#34323b'],
            ]),
            EDGE,
            3.9
        )
        ctx.beginPath()
        ctx.moveTo(1095, 406)
        ctx.lineTo(1125, 406)
        ctx.bezierCurveTo(1147, 406, 1167, 372, 1190, 345)
        ctx.quadraticCurveTo(1206, 325, 1231, 326)
        ctx.lineTo(1484, 329)
        this.#stroke(ctx, 'rgba(168, 165, 178, 0.50)', 3.9)
        ctx.beginPath()
        ctx.moveTo(1106, 487)
        ctx.quadraticCurveTo(1119, 488, 1129, 473)
        ctx.lineTo(1198, 379)
        ctx.quadraticCurveTo(1214, 352, 1238, 352)
        ctx.lineTo(1480, 346)
        this.#stroke(ctx, '#2c2a32', 3.5)

        this.#box(
            ctx,
            1014,
            407,
            88,
            86,
            10,
            this.#horizontal(ctx, 1014, 1102, [
                [0, '#403e47'],
                [0.29, '#54515b'],
                [0.51, '#777580'],
                [0.57, '#605e67'],
                [0.83, '#47454e'],
                [1, '#37353e'],
            ]),
            2.9
        )
        ctx.beginPath()
        ctx.moveTo(1024, 411)
        ctx.lineTo(1092, 411)
        this.#stroke(ctx, 'rgba(181, 177, 188, 0.36)', 2.5)
    }

    #drawTestCock(ctx: DrawingContext): void {
        // The mounting boss meets the uninterrupted center pipe.
        ctx.beginPath()
        ctx.moveTo(1320, 743)
        ctx.lineTo(1380, 743)
        ctx.lineTo(1380, 791)
        ctx.quadraticCurveTo(1380, 798, 1388, 802)
        ctx.bezierCurveTo(1381, 824, 1318, 824, 1312, 802)
        ctx.quadraticCurveTo(1320, 798, 1320, 791)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 1312, 1388, STEEL), EDGE, 3.8)
        this.#box(ctx, 1319, 727, 62, 28, 8, '#302f37', 3.4)
        ctx.beginPath()
        ctx.moveTo(1325, 756)
        ctx.lineTo(1325, 794)
        ctx.quadraticCurveTo(1325, 803, 1345, 806)
        this.#stroke(ctx, 'rgba(175, 171, 184, 0.29)', 3)
        this.#oval(ctx, 1317, 687, 19, 23, '#37363d', 3.6)
        this.#box(
            ctx,
            1311,
            652,
            77,
            89,
            11,
            this.#horizontal(ctx, 1311, 1388, STEEL),
            3.9
        )
        this.#box(
            ctx,
            1319,
            634,
            61,
            23,
            8,
            this.#horizontal(ctx, 1319, 1380, STEEL),
            3.7
        )
        this.#box(
            ctx,
            1328,
            607,
            44,
            28,
            7,
            this.#horizontal(ctx, 1328, 1372, STEEL),
            3.4
        )
        this.#box(
            ctx,
            1293,
            579,
            116,
            18,
            7,
            this.#vertical(ctx, 579, 597, PIPE_STEEL),
            3.5
        )
        this.#box(
            ctx,
            1333,
            573,
            34,
            37,
            7,
            this.#horizontal(ctx, 1333, 1367, STEEL),
            3.5
        )
        this.#oval(ctx, 1350, 575, 15, 4.5, '#686671', 2.5)

        this.#oval(
            ctx,
            1368,
            691,
            35,
            33,
            this.#vertical(ctx, 658, 724, STEEL),
            3.8
        )
        this.#oval(
            ctx,
            1378,
            691,
            29,
            27,
            this.#horizontal(ctx, 1349, 1407, STEEL),
            3.5
        )
        this.#oval(
            ctx,
            1390,
            691,
            23,
            21,
            this.#horizontal(ctx, 1367, 1413, STEEL),
            3.2
        )
        this.#oval(ctx, 1400, 691, 13, 14, '#504f58', 3)
        this.#oval(ctx, 1401, 691, 7, 9, '#24232a', 2.7)
    }
}

export interface DualLeverValveAssemblyBlock extends OwnOptionAccessors<
    DualLeverValveAssemblyBlockOptions,
    PipeJoinOptions
> {}
