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

export interface PressureRegulatorBlockOptions extends PipeJoinOptions {
    /** Highlights the active port while a compatible pipe is within joining range. */
    showPorts?: boolean
    /** Preview brightness adjustment per port, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring saved pipe joins. */
    endpointId?: string
}

type DrawingContext = OffscreenCanvasRenderingContext2D
const TRIM = '#15141d'
const EDGE = '#16161d'
const DESIGN_LEFT = 548
const DESIGN_TOP = 52
const DESIGN_WIDTH = 1661
const DESIGN_HEIGHT = 1367
const DEFAULT_WIDTH = 250
const MIRROR_X = 2757
const LEFT_PORT_X = 551
const PORT_Y = 1141

const BODY_LIGHTING = { start: [0, 848], end: [0, 1417] } as const
const BODY_STEEL: GradientStop[] = [
    [0, '#34333a'],
    [0.1, '#3e3d43'],
    [0.224, '#6f6c73'],
    [0.268, '#59585e'],
    [0.373, '#97949b'],
    [0.425, '#8a888f'],
    [0.5, '#6c6a70'],
    [0.59, '#515057'],
    [0.637, '#4c4a50'],
    [0.643, '#414047'],
    [0.7, '#38373d'],
    [0.742, '#3b3a40'],
    [0.774, '#56545b'],
    [0.8, '#55535a'],
    [0.94, '#4a484f'],
    [1, '#38373e'],
]

const DIAPHRAGM_METAL: GradientStop[] = [
    [0, '#77757c'],
    [0.028, '#656369'],
    [0.09, '#444249'],
    [0.185, '#5b595f'],
    [0.334, '#66646b'],
    [0.5, '#a6a3ab'],
    [0.64, '#6b6970'],
    [0.813, '#58565d'],
    [0.91, '#444249'],
    [0.973, '#646268'],
    [1, '#77757c'],
]

/** Draws a pressure regulator with a brass T-handle and two flanged ports. */
export class PressureRegulatorBlock extends PipeJoinBlock<PressureRegulatorBlockOptions> {
    constructor(options: PressureRegulatorBlockOptions) {
        super(options)

        if (options.width === undefined) this.width(DEFAULT_WIDTH)
        if (options.height === undefined)
            this.height((DEFAULT_WIDTH * DESIGN_HEIGHT) / DESIGN_WIDTH)
    }

    /** Returns the port face in canvas coordinates. */
    pipePort(side: PipeSide): PipePoint {
        const portX = side === 'left' ? LEFT_PORT_X : MIRROR_X - LEFT_PORT_X
        const x =
            this.x() + ((portX - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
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
        this.#drawDiaphragm(context)
        this.#drawHandle(context)
        this.#drawBonnet(context)
        context.restore()
    }

    #drawPort(ctx: DrawingContext, side: PipeSide): void {
        const preview = this.showPorts() && pipePortPreview(this, side)
        const intensity = preview
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
        drawBeveledPipeFlange(
            ctx,
            {
                x: LEFT_PORT_X,
                y: PORT_Y,
                angle: Math.PI,
                half: 236,
                depth: 181,
                neckHalf: 167,
            },
            BODY_STEEL,
            -1,
            intensity,
            BODY_STEEL,
            BODY_LIGHTING
        )
    }

    #drawBody(ctx: DrawingContext): void {
        this.#drawPort(ctx, 'left')
        ctx.save()
        ctx.translate(MIRROR_X, 0)
        ctx.scale(-1, 1)
        this.#drawPort(ctx, 'right')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(724, 976)
        ctx.lineTo(1074, 975)
        ctx.quadraticCurveTo(1096, 975, 1097, 956)
        ctx.bezierCurveTo(1099, 930, 1097, 883, 1094, 848)
        ctx.lineTo(1674, 848)
        ctx.bezierCurveTo(1670, 875, 1669, 936, 1670, 956)
        ctx.quadraticCurveTo(1671, 976, 1691, 976)
        ctx.lineTo(2035, 976)
        ctx.bezierCurveTo(2056, 976, 2057, 1308, 2035, 1308)
        ctx.lineTo(1584, 1308)
        ctx.quadraticCurveTo(1560, 1309, 1548, 1332)
        ctx.bezierCurveTo(1514, 1384, 1446, 1417, 1380, 1417)
        ctx.bezierCurveTo(1312, 1417, 1245, 1383, 1212, 1330)
        ctx.quadraticCurveTo(1199, 1308, 1176, 1308)
        ctx.lineTo(724, 1308)
        ctx.bezierCurveTo(696, 1308, 695, 976, 724, 976)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(
                ctx,
                ...BODY_LIGHTING.start,
                ...BODY_LIGHTING.end,
                BODY_STEEL
            ),
            TRIM,
            3.6
        )

        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1087, 1108, 67, 181, 'rgba(32, 30, 38, 0.09)')
        this.#radial(ctx, 1673, 1108, 64, 181, 'rgba(32, 30, 38, 0.09)')

        ctx.beginPath()
        ctx.moveTo(1096, 848)
        ctx.lineTo(1674, 848)
        ctx.bezierCurveTo(1646, 888, 1639, 939, 1661, 987)
        ctx.bezierCurveTo(1586, 1062, 1527, 1132, 1532, 1208)
        ctx.quadraticCurveTo(1536, 1257, 1558, 1297)
        ctx.bezierCurveTo(1516, 1383, 1444, 1415, 1380, 1416)
        ctx.bezierCurveTo(1300, 1416, 1243, 1377, 1204, 1298)
        ctx.quadraticCurveTo(1228, 1250, 1231, 1207)
        ctx.bezierCurveTo(1231, 1127, 1168, 1059, 1105, 984)
        ctx.bezierCurveTo(1124, 949, 1121, 881, 1096, 848)
        ctx.closePath()
        ctx.fillStyle = this.#vertical(ctx, 848, 1416, [
            [0, '#34333a'],
            [0.18, '#37363c'],
            [0.7, '#39383e'],
            [0.94, '#504e55'],
            [1, '#3e3d44'],
        ])
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(1230, 902)
        ctx.lineTo(1526, 901)
        ctx.bezierCurveTo(1573, 901, 1602, 924, 1603, 968)
        ctx.bezierCurveTo(1607, 1011, 1583, 1056, 1557, 1092)
        ctx.bezierCurveTo(1539, 1118, 1526, 1157, 1530, 1212)
        ctx.bezierCurveTo(1543, 1318, 1467, 1372, 1380, 1374)
        ctx.bezierCurveTo(1296, 1376, 1221, 1316, 1230, 1211)
        ctx.bezierCurveTo(1234, 1160, 1216, 1113, 1191, 1076)
        ctx.bezierCurveTo(1163, 1038, 1148, 1004, 1153, 963)
        ctx.bezierCurveTo(1157, 924, 1188, 902, 1230, 902)
        ctx.closePath()
        ctx.fillStyle = this.#horizontal(ctx, 1149, 1604, [
            [0, '#46444a'],
            [0.2, '#55535a'],
            [0.35, '#717077'],
            [0.51, '#99969d'],
            [0.64, '#7d7b82'],
            [0.8, '#535157'],
            [1, '#403f45'],
        ])
        ctx.fill()
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 900, 1375, [
            [0, 'rgba(45,43,49,0.52)'],
            [0.19, 'rgba(45,43,49,0.03)'],
            [0.72, 'rgba(55,53,59,0)'],
            [0.82, 'rgba(53,51,58,0.24)'],
            [0.91, 'rgba(53,51,58,0.68)'],
            [1, 'rgba(56,54,61,0.89)'],
        ])
        ctx.fillRect(1148, 899, 458, 477)
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1105, 984)
        ctx.bezierCurveTo(1193, 1076, 1274, 1166, 1204, 1298)
        ctx.moveTo(1663, 985)
        ctx.bezierCurveTo(1587, 1056, 1483, 1155, 1558, 1295)
        ctx.strokeStyle = '#22212a'
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.restore()
    }

    #drawDiaphragm(ctx: DrawingContext): void {
        for (const [x, y] of [
            [1026, 840],
            [1169, 847],
            [1383, 852],
            [1597, 847],
            [1740, 840],
        ]) {
            ctx.beginPath()
            ctx.moveTo(x - 27, y)
            ctx.lineTo(x + 27, y)
            ctx.lineTo(x + 27, y + 14)
            ctx.bezierCurveTo(x + 27, y + 28, x - 27, y + 28, x - 27, y + 14)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#horizontal(ctx, x - 27, x + 27, [
                    [0, '#36353d'],
                    [0.48, '#49474e'],
                    [1, '#34333b'],
                ]),
                TRIM,
                3.4
            )
        }

        ctx.beginPath()
        ctx.moveTo(940, 760)
        ctx.bezierCurveTo(957, 742, 1807, 740, 1827, 760)
        ctx.lineTo(1842, 776)
        ctx.quadraticCurveTo(1844, 779, 1844, 787)
        ctx.lineTo(1844, 822)
        ctx.quadraticCurveTo(1843, 831, 1832, 837)
        ctx.bezierCurveTo(1792, 862, 974, 864, 935, 839)
        ctx.quadraticCurveTo(923, 831, 923, 822)
        ctx.lineTo(923, 784)
        ctx.quadraticCurveTo(923, 775, 940, 760)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 923, 1844, DIAPHRAGM_METAL),
            TRIM,
            3.8
        )
        ctx.beginPath()
        ctx.moveTo(924, 825)
        ctx.bezierCurveTo(960, 852, 1805, 852, 1843, 825)
        ctx.quadraticCurveTo(1840, 833, 1832, 837)
        ctx.bezierCurveTo(1792, 862, 974, 864, 935, 839)
        ctx.quadraticCurveTo(926, 834, 924, 825)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 924, 1843, [
                [0, '#66646c'],
                [0.25, '#424149'],
                [0.5, '#585760'],
                [0.75, '#424149'],
                [1, '#66646c'],
            ]),
            TRIM,
            2.7
        )
        ctx.beginPath()
        ctx.moveTo(925, 777)
        ctx.bezierCurveTo(976, 796, 1788, 798, 1841, 777)
        ctx.lineTo(1841, 782)
        ctx.bezierCurveTo(1788, 803, 976, 801, 925, 782)
        ctx.closePath()
        ctx.fillStyle = this.#horizontal(ctx, 925, 1841, [
            [0, '#77757d'],
            [0.18, '#79777f'],
            [0.5, '#afadb5'],
            [0.82, '#79777f'],
            [1, '#77757d'],
        ])
        ctx.fill()
        ctx.strokeStyle = TRIM
        ctx.lineWidth = 2
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(932, 733)
        ctx.lineTo(1834, 733)
        ctx.lineTo(1829, 765)
        ctx.bezierCurveTo(1788, 790, 974, 790, 938, 766)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 932, 1834, [
                [0, '#36353d'],
                [0.22, '#2d2c35'],
                [0.49, '#48474e'],
                [0.77, '#302f38'],
                [1, '#36353d'],
            ]),
            TRIM,
            3.4
        )

        ctx.beginPath()
        ctx.moveTo(924, 694)
        ctx.bezierCurveTo(924, 666, 1843, 666, 1843, 694)
        ctx.lineTo(1843, 738)
        ctx.quadraticCurveTo(1842, 747, 1831, 751)
        ctx.bezierCurveTo(1773, 773, 993, 773, 935, 752)
        ctx.quadraticCurveTo(923, 747, 923, 738)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 923, 1843, DIAPHRAGM_METAL),
            TRIM,
            3.6
        )
        ctx.beginPath()
        ctx.moveTo(924, 741)
        ctx.bezierCurveTo(984, 767, 1771, 767, 1842, 741)
        ctx.quadraticCurveTo(1839, 748, 1831, 751)
        ctx.bezierCurveTo(1773, 773, 993, 773, 935, 752)
        ctx.quadraticCurveTo(926, 748, 924, 741)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 924, 1842, [
                [0, '#64616a'],
                [0.25, '#46444c'],
                [0.5, '#63616b'],
                [0.75, '#46444c'],
                [1, '#64616a'],
            ]),
            TRIM,
            2.7
        )
        ctx.beginPath()
        ctx.moveTo(924, 694)
        ctx.bezierCurveTo(930, 660, 1835, 660, 1842, 693)
        ctx.bezierCurveTo(1791, 713, 972, 713, 924, 694)
        ctx.closePath()
        this.#paint(ctx, '#77757d', TRIM, 3.1)
        ctx.beginPath()
        ctx.moveTo(931, 698)
        ctx.bezierCurveTo(982, 720, 1778, 720, 1836, 698)
        ctx.strokeStyle = 'rgba(208, 206, 216, 0.43)'
        ctx.lineWidth = 4
        ctx.stroke()
    }

    #drawHandle(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1306, 54)
        ctx.lineTo(1458, 54)
        ctx.bezierCurveTo(1472, 55, 1471, 103, 1458, 103)
        ctx.lineTo(1306, 103)
        ctx.bezierCurveTo(1293, 103, 1293, 55, 1306, 54)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 54, 103, [
                [0, '#73624d'],
                [0.16, '#c7af8e'],
                [0.33, '#f3e3ba'],
                [0.48, '#b4a07c'],
                [0.69, '#796448'],
                [0.86, '#655338'],
                [1, '#9c896b'],
            ]),
            '#231d17',
            3.3
        )
        for (const x of [1306, 1458]) {
            ctx.beginPath()
            ctx.moveTo(x, 55)
            ctx.bezierCurveTo(x - 2, 73, x - 2, 89, x, 102)
            ctx.strokeStyle = '#352b22'
            ctx.lineWidth = 2.6
            ctx.stroke()
        }
        ctx.beginPath()
        ctx.moveTo(1358, 55)
        ctx.quadraticCurveTo(1382, 83, 1407, 55)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 55, 70, [
                [0, '#c3ae8d'],
                [1, '#685741'],
            ]),
            '#2d241b',
            2.6
        )

        ctx.beginPath()
        ctx.moveTo(1361, 149)
        ctx.lineTo(1361, 106)
        ctx.bezierCurveTo(1363, 99, 1375, 87, 1382, 87)
        ctx.bezierCurveTo(1389, 86, 1399, 98, 1403, 106)
        ctx.lineTo(1404, 149)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1361, 1404, [
                [0, '#624e34'],
                [0.22, '#a48a66'],
                [0.52, '#eddbb5'],
                [0.74, '#ad9470'],
                [1, '#634f38'],
            ]),
            '#2d241b',
            3.1
        )

        ctx.beginPath()
        ctx.moveTo(1333, 184)
        ctx.lineTo(1333, 155)
        ctx.bezierCurveTo(1334, 145, 1430, 145, 1432, 155)
        ctx.lineTo(1432, 184)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1333, 1432, [
                [0, '#34333d'],
                [0.2, '#5b5962'],
                [0.48, '#a5a4ac'],
                [0.75, '#707078'],
                [1, '#42414a'],
            ]),
            EDGE,
            3.8
        )
        ctx.beginPath()
        ctx.moveTo(1354, 150)
        ctx.lineTo(1356, 183)
        ctx.moveTo(1409, 150)
        ctx.lineTo(1408, 183)
        ctx.strokeStyle = '#25242c'
        ctx.lineWidth = 2.8
        ctx.stroke()
    }

    #drawBonnet(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1107, 680)
        ctx.bezierCurveTo(1131, 664, 1157, 647, 1165, 610)
        ctx.bezierCurveTo(1181, 510, 1199, 337, 1215, 235)
        ctx.bezierCurveTo(1221, 198, 1261, 184, 1383, 181)
        ctx.bezierCurveTo(1496, 184, 1545, 197, 1551, 232)
        ctx.bezierCurveTo(1564, 330, 1586, 510, 1601, 608)
        ctx.bezierCurveTo(1607, 647, 1629, 665, 1660, 680)
        ctx.bezierCurveTo(1618, 696, 1159, 695, 1107, 680)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1158, 1608, [
                [0, '#646168'],
                [0.1, '#4f4d54'],
                [0.205, '#5b595f'],
                [0.28, '#69676e'],
                [0.37, '#79777e'],
                [0.49, '#a8a5ad'],
                [0.56, '#9a979e'],
                [0.66, '#77757c'],
                [0.77, '#68666d'],
                [0.9, '#4e4c53'],
                [1, '#626067'],
            ]),
            TRIM,
            3.8
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1379, 602, 188, 108, 'rgba(161, 158, 169, 0.10)')
        this.#radial(ctx, 1242, 604, 102, 115, 'rgba(151, 148, 160, 0.20)')
        this.#radial(ctx, 1528, 602, 102, 115, 'rgba(151, 148, 160, 0.20)')
        this.#radial(ctx, 1525, 344, 59, 160, 'rgba(20, 19, 25, 0.21)')
        this.#radial(ctx, 1234, 352, 54, 153, 'rgba(20, 19, 25, 0.11)')
        ctx.beginPath()
        ctx.moveTo(1217, 228)
        ctx.bezierCurveTo(1227, 197, 1258, 184, 1383, 181)
        ctx.bezierCurveTo(1496, 184, 1543, 196, 1550, 230)
        ctx.bezierCurveTo(1495, 198, 1277, 198, 1217, 228)
        ctx.closePath()
        ctx.fillStyle = this.#horizontal(ctx, 1215, 1550, [
            [0, '#74727a'],
            [0.26, '#929197'],
            [0.51, '#bdbbc3'],
            [0.77, '#96939a'],
            [1, '#6d6b73'],
        ])
        ctx.fill()
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(1233, 222)
        ctx.bezierCurveTo(1297, 200, 1468, 200, 1535, 222)
        ctx.strokeStyle = '#25232c'
        ctx.lineWidth = 2.8
        ctx.stroke()

        for (const [x, y] of [
            [1025, 667],
            [1173, 674],
            [1383, 676],
            [1593, 674],
            [1740, 667],
        ]) {
            const fill = this.#horizontal(ctx, x - 27, x + 27, [
                [0, '#66646d'],
                [0.2, '#84828b'],
                [0.49, '#aaa8af'],
                [0.72, '#696770'],
                [1, '#62616a'],
            ])
            ctx.beginPath()
            ctx.moveTo(x - 27, y)
            ctx.lineTo(x + 27, y)
            ctx.lineTo(x + 27, y + 15)
            ctx.bezierCurveTo(x + 27, y + 22, x - 27, y + 22, x - 27, y + 15)
            ctx.closePath()
            this.#paint(ctx, fill, TRIM, 3)
            this.#oval(
                ctx,
                x,
                y,
                27,
                7,
                this.#vertical(ctx, y - 7, y + 7, [
                    [0, '#a3a0a7'],
                    [1, '#64636b'],
                ]),
                3
            )
        }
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

    #oval(
        ctx: DrawingContext,
        x: number,
        y: number,
        rx: number,
        ry: number,
        fill: CanvasGradient,
        width: number
    ): void {
        ctx.beginPath()
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        this.#paint(ctx, fill, EDGE, width)
    }

    #radial(
        ctx: DrawingContext,
        x: number,
        y: number,
        rx: number,
        ry: number,
        color: string
    ): void {
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(rx, ry)
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        gradient.addColorStop(0, color)
        gradient.addColorStop(1, 'transparent')
        ctx.fillStyle = gradient
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
    }
}

export interface PressureRegulatorBlock extends OwnOptionAccessors<
    PressureRegulatorBlockOptions,
    PipeJoinOptions
> {}
