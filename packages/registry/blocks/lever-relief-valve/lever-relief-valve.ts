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
} from '../utilities/PipeEndpoints'
import {
    drawBeveledPipeFlange,
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

const PORT_SIDES = ['bottom', 'right'] as const

type LeverReliefValveSide = (typeof PORT_SIDES)[number]

export interface LeverReliefValveBlockOptions extends PipeJoinOptions {
    /** Shows the active flange highlight during a compatible pipe drag. */
    showPorts?: boolean
    /** Preview brightness adjustment per flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<LeverReliefValveSide, number>>
    /** Stable identity for restoring connections to the valve. */
    endpointId?: string
}

const DESIGN_LEFT = 1049
const DESIGN_TOP = 37
const DESIGN_WIDTH = 756
const DESIGN_HEIGHT = 1482
const DEFAULT_HEIGHT = 250
const PORTS: Record<LeverReliefValveSide, PipePoint> = {
    bottom: { x: 1351, y: 1517 },
    right: { x: 1794, y: 952.5 },
}
const EDGE = '#16161d'

type DrawingContext = OffscreenCanvasRenderingContext2D
type Fill = CanvasGradient | string

const CAST_STEEL: GradientStop[] = [
    [0, '#46444c'],
    [0.055, '#36343c'],
    [0.12, '#302f36'],
    [0.3, '#46434b'],
    [0.47, '#79777f'],
    [0.53, '#77757e'],
    [0.64, '#49464e'],
    [0.83, '#2a292f'],
    [0.94, '#2e2d34'],
    [1, '#45434a'],
]

const INLET_LIGHTING = { start: [1206, 0], end: [1497, 0] } as const
const INLET_STEEL: GradientStop[] = [
    [0, '#48454e'],
    [0.075, '#3a383f'],
    [0.23, '#424048'],
    [0.46, '#6e6c75'],
    [0.56, '#65636c'],
    [0.7, '#43414a'],
    [0.9, '#2e2d34'],
    [1, '#48464e'],
]

const DISCHARGE_LIGHTING = { start: [0, 808], end: [0, 1108] } as const
const DISCHARGE_STEEL: GradientStop[] = [
    [0, '#37353c'],
    [0.12, '#49474e'],
    [0.28, '#77757e'],
    [0.43, '#5a5861'],
    [0.65, '#37353d'],
    [0.78, '#29282f'],
    [0.9, '#2d2c33'],
    [1, '#44424a'],
]

/** Draws a lever relief valve with a flanged bottom inlet and right discharge. */
export class LeverReliefValveBlock extends PipeJoinBlock<LeverReliefValveBlockOptions> {
    constructor(options: LeverReliefValveBlockOptions) {
        super(options)

        if (this.options.get('width') === undefined)
            this.width((DEFAULT_HEIGHT * DESIGN_WIDTH) / DESIGN_HEIGHT)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
    }

    /** Returns the valve's inlet and discharge sides. */
    pipeSides(): typeof PORT_SIDES {
        return PORT_SIDES
    }

    /** Returns the center of the given flange in canvas coordinates. */
    pipePort(side: LeverReliefValveSide): PipePoint {
        const port = PORTS[side]
        const x =
            this.x() + ((port.x - DESIGN_LEFT) / DESIGN_WIDTH) * this.width()
        const y =
            this.y() + ((port.y - DESIGN_TOP) / DESIGN_HEIGHT) * this.height()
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
    pipeFlange(side: LeverReliefValveSide): PipeFlange {
        const angle =
            side === 'bottom'
                ? (this.verticalFlip() ? -Math.PI : Math.PI) / 2
                : this.horizontalFlip()
                  ? Math.PI
                  : 0
        return {
            ...this.pipePort(side),
            angle: this.__rotation() + angle,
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
        this.#drawInlet(context)
        this.#drawDischargeFlange(context)
        this.#drawBody(context)
        this.#drawMarkings(context)
        this.#drawBonnet(context)
        this.#drawCollars(context)
        context.restore()
    }

    #flangeIntensity(side: LeverReliefValveSide): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #stroke(ctx: DrawingContext, color = EDGE, width = 2.8): void {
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

    #drawInlet(ctx: DrawingContext): void {
        drawBeveledPipeFlange(
            ctx,
            {
                ...PORTS.bottom,
                angle: Math.PI / 2,
                half: 297,
                depth: 141,
                neckHalf: 146,
            },
            INLET_STEEL,
            -1,
            this.#flangeIntensity('bottom'),
            INLET_STEEL,
            INLET_LIGHTING
        )

        ctx.beginPath()
        ctx.moveTo(1193, 1224)
        ctx.lineTo(1508, 1224)
        ctx.lineTo(1485, 1253)
        ctx.lineTo(1487, 1375)
        ctx.quadraticCurveTo(1488, 1384, 1497, 1392)
        ctx.bezierCurveTo(1435, 1419, 1267, 1420, 1205, 1392)
        ctx.quadraticCurveTo(1214, 1384, 1215, 1375)
        ctx.lineTo(1215, 1253)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(
                ctx,
                ...INLET_LIGHTING.start,
                ...INLET_LIGHTING.end,
                INLET_STEEL
            ),
            EDGE,
            3.7
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1350, 1240, 270, 70, 'rgba(15, 14, 19, 0.55)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1222, 1251)
        ctx.bezierCurveTo(1280, 1264, 1421, 1265, 1476, 1250)
        ctx.moveTo(1223, 1379)
        ctx.quadraticCurveTo(1262, 1392, 1324, 1394)
        ctx.moveTo(1334, 1394)
        ctx.quadraticCurveTo(1425, 1396, 1477, 1378)
        this.#stroke(ctx)

        ctx.beginPath()
        ctx.moveTo(1186, 1190)
        ctx.lineTo(1515, 1190)
        ctx.lineTo(1512, 1218)
        ctx.quadraticCurveTo(1511, 1232, 1500, 1234)
        ctx.bezierCurveTo(1452, 1250, 1248, 1250, 1200, 1235)
        ctx.quadraticCurveTo(1189, 1231, 1188, 1220)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 1190, 1246, [
                [0, '#25242b'],
                [0.75, '#3b3942'],
                [1, '#4b4952'],
            ]),
            EDGE,
            3.8
        )
    }

    #drawDischargeFlange(ctx: DrawingContext): void {
        drawBeveledPipeFlange(
            ctx,
            {
                ...PORTS.right,
                angle: 0,
                half: 202,
                depth: 118,
                neckHalf: 146,
                collarHalf: 155,
            },
            DISCHARGE_STEEL,
            1,
            this.#flangeIntensity('right'),
            DISCHARGE_STEEL,
            DISCHARGE_LIGHTING
        )
    }

    #drawBody(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1116, 788)
        ctx.lineTo(1576, 788)
        ctx.quadraticCurveTo(1574, 813, 1598, 815)
        ctx.bezierCurveTo(1648, 816, 1685, 819, 1698, 805)
        ctx.bezierCurveTo(1716, 805, 1718, 1005, 1707, 1094)
        ctx.quadraticCurveTo(1705, 1112, 1696, 1104)
        ctx.quadraticCurveTo(1689, 1097, 1672, 1097)
        ctx.lineTo(1605, 1098)
        ctx.quadraticCurveTo(1578, 1098, 1577, 1119)
        ctx.lineTo(1576, 1156)
        ctx.quadraticCurveTo(1574, 1190, 1553, 1195)
        ctx.bezierCurveTo(1464, 1209, 1231, 1209, 1148, 1197)
        ctx.quadraticCurveTo(1120, 1190, 1119, 1155)
        ctx.lineTo(1113, 846)
        ctx.quadraticCurveTo(1116, 817, 1116, 788)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1115, 1709, [
                [0, '#323038'],
                [0.08, '#35333c'],
                [0.2, '#47454d'],
                [0.38, '#6d6a74'],
                [0.52, '#423f48'],
                [0.69, '#29282f'],
                [1, '#3f3d44'],
            ]),
            EDGE,
            4.2
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1320, 801, 278, 65, 'rgba(18, 17, 24, 0.72)')
        this.#radial(ctx, 1330, 1120, 151, 96, 'rgba(149, 146, 155, 0.28)')
        this.#radial(ctx, 1350, 1205, 260, 38, 'rgba(17, 16, 22, 0.49)')

        ctx.beginPath()
        ctx.moveTo(1570, 818)
        ctx.bezierCurveTo(1650, 817, 1683, 821, 1711, 801)
        ctx.lineTo(1721, 1110)
        ctx.lineTo(1564, 1104)
        ctx.bezierCurveTo(1481, 1038, 1484, 894, 1570, 818)
        ctx.closePath()
        ctx.fillStyle = pipeGradient(
            ctx,
            ...DISCHARGE_LIGHTING.start,
            ...DISCHARGE_LIGHTING.end,
            DISCHARGE_STEEL
        )
        ctx.fill()
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1571, 818)
        ctx.bezierCurveTo(1492, 884, 1475, 1031, 1563, 1103)
        ctx.moveTo(1691, 820)
        ctx.bezierCurveTo(1699, 873, 1701, 1016, 1691, 1083)
        ctx.moveTo(1139, 1170)
        ctx.quadraticCurveTo(1179, 1186, 1322, 1188)
        ctx.moveTo(1359, 1188)
        ctx.quadraticCurveTo(1441, 1188, 1485, 1182)
        ctx.moveTo(1517, 1179)
        ctx.quadraticCurveTo(1549, 1174, 1562, 1168)
        this.#stroke(ctx)
    }

    #drawMarkings(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1064, 812)
        ctx.lineTo(1091, 809)
        ctx.lineTo(1099, 912)
        ctx.quadraticCurveTo(1084, 918, 1067, 916)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1064, 0, 1099, 0, [
                [0, '#424148'],
                [0.34, '#737176'],
                [0.75, '#37363d'],
                [1, '#525256'],
            ]),
            EDGE,
            3.4
        )
        this.#box(ctx, 1052, 790, 43, 37, 10, '#5b5a5e', 3.3)
        ctx.beginPath()
        ctx.moveTo(1058, 792)
        ctx.lineTo(1091, 784)
        ctx.lineTo(1094, 793)
        this.#stroke(ctx, EDGE, 2.8)

        this.#box(ctx, 1089, 1031, 27, 96, 7, '#4c4a53', 3.5)
        ctx.beginPath()
        ctx.moveTo(1094, 832)
        ctx.lineTo(1128, 827)
        ctx.lineTo(1153, 834)
        ctx.quadraticCurveTo(1159, 1022, 1155, 1149)
        ctx.lineTo(1101, 1150)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1094, 1158, [
                [0, '#48464e'],
                [0.25, '#2e2c33'],
                [0.63, '#48464f'],
                [1, '#3d3a44'],
            ]),
            EDGE,
            3.4
        )

        ctx.beginPath()
        ctx.moveTo(1088, 833)
        ctx.quadraticCurveTo(1105, 833, 1121, 842)
        ctx.lineTo(1124, 984)
        ctx.quadraticCurveTo(1123, 991, 1117, 989)
        ctx.lineTo(1094, 982)
        ctx.quadraticCurveTo(1090, 981, 1090, 975)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 832, 990, [
                [0, '#8d8a8e'],
                [0.45, '#727176'],
                [1, '#99969a'],
            ]),
            EDGE,
            2.8
        )

        // Reproduce the etched texture without adding legible readings to the artwork.
        ctx.beginPath()
        for (const [x, y, count] of [
            [1094, 850, 7],
            [1094, 869, 5],
            [1095, 948, 5],
            [1096, 967, 6],
        ]) {
            for (let mark = 0; mark < count; mark++) {
                ctx.moveTo(x + mark * 3.4, y + mark * 0.5)
                ctx.lineTo(
                    x + mark * 3.4 + 0.8,
                    y + mark * 0.5 + 4 + (mark % 3)
                )
            }
        }
        for (const [y, width] of [
            [889, 16],
            [901, 11],
            [916, 10],
            [935, 17],
        ]) {
            ctx.moveTo(1095, y)
            ctx.lineTo(1095 + width, y + 4)
        }
        this.#stroke(ctx, '#302e32', 1.5)

        ctx.beginPath()
        ctx.moveTo(1106, 1016)
        ctx.lineTo(1107, 1127)
        ctx.moveTo(1111, 1007)
        ctx.lineTo(1147, 1006)
        ctx.moveTo(1127, 839)
        ctx.lineTo(1152, 834)
        this.#stroke(ctx, EDGE, 2)

        this.#box(
            ctx,
            1270,
            896,
            153,
            117,
            9,
            this.#horizontal(ctx, 1270, 1423, [
                [0, '#424049'],
                [0.42, '#69666f'],
                [0.64, '#4b4952'],
                [1, '#33313a'],
            ]),
            3.5
        )
        for (const [x, y] of [
            [1282, 910],
            [1411, 909],
            [1281, 1001],
            [1411, 1000],
        ]) {
            this.#oval(ctx, x, y, 4, 4, '#53515a', 2.3)
        }
        ctx.beginPath()
        ctx.moveTo(1281, 955)
        ctx.lineTo(1322, 956)
        ctx.moveTo(1347, 974)
        ctx.lineTo(1411, 974)
        ctx.moveTo(1299, 992)
        ctx.quadraticCurveTo(1340, 997, 1382, 994)
        ctx.moveTo(1301, 917)
        ctx.quadraticCurveTo(1306, 911, 1312, 916)
        ctx.lineTo(1327, 917)
        ctx.lineTo(1342, 914)
        this.#stroke(ctx, '#b5b2bc', 1.4)

        ctx.beginPath()
        for (const [x, y, count] of [
            [1283, 931, 9],
            [1348, 932, 5],
            [1372, 931, 4],
            [1392, 932, 6],
            [1284, 978, 7],
            [1390, 993, 4],
        ]) {
            for (let mark = 0; mark < count; mark++) {
                const left = x + mark * 3.3
                ctx.moveTo(left, y + (mark % 2))
                ctx.lineTo(left + 1.5 + (mark % 3), y)
            }
        }
        this.#stroke(ctx, '#b9b5be', 1.2)
    }

    #drawBonnet(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1430, 169)
        ctx.lineTo(1525, 235)
        ctx.quadraticCurveTo(1552, 254, 1557, 278)
        ctx.lineTo(1605, 595)
        ctx.quadraticCurveTo(1609, 616, 1591, 617)
        ctx.quadraticCurveTo(1579, 618, 1576, 606)
        ctx.lineTo(1516, 313)
        ctx.quadraticCurveTo(1512, 293, 1503, 288)
        ctx.lineTo(1427, 236)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, 1442, 239, 1516, 211, [
                [0, '#26252c'],
                [0.38, '#3e3c45'],
                [0.75, '#4f4d55'],
                [1, '#82808a'],
            ]),
            EDGE,
            4
        )
        ctx.beginPath()
        ctx.moveTo(1435, 177)
        ctx.lineTo(1525, 242)
        ctx.quadraticCurveTo(1548, 259, 1551, 280)
        ctx.lineTo(1600, 599)
        this.#stroke(ctx, 'rgba(170, 168, 178, 0.48)', 3.5)
        this.#oval(ctx, 1452, 230, 8, 8, '#4b4950', 3)

        ctx.beginPath()
        ctx.moveTo(1260, 248)
        ctx.lineTo(1259, 107)
        ctx.bezierCurveTo(1259, 65, 1309, 39, 1349, 39)
        ctx.bezierCurveTo(1384, 39, 1431, 65, 1431, 107)
        ctx.lineTo(1432, 248)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1259, 1432, [
                [0, '#46454b'],
                [0.065, '#39373f'],
                [0.18, '#49464e'],
                [0.33, '#777680'],
                [0.38, '#85838d'],
                [0.48, '#5b5962'],
                [0.68, '#3d3b43'],
                [0.85, '#2e2c34'],
                [0.96, '#383740'],
                [1, '#4a4851'],
            ]),
            EDGE,
            4
        )

        ctx.beginPath()
        ctx.moveTo(1260, 102)
        ctx.bezierCurveTo(1262, 67, 1309, 39, 1349, 39)
        ctx.bezierCurveTo(1387, 39, 1427, 67, 1430, 102)
        ctx.bezierCurveTo(1411, 68, 1294, 65, 1260, 102)
        ctx.closePath()
        ctx.fillStyle = this.#vertical(ctx, 39, 101, [
            [0, 'rgba(188, 184, 196, 0.22)'],
            [0.32, 'rgba(156, 154, 164, 0.04)'],
            [0.67, 'rgba(184, 181, 190, 0.31)'],
            [1, 'rgba(35, 34, 40, 0.36)'],
        ])
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(1269, 85)
        ctx.bezierCurveTo(1301, 70, 1389, 70, 1420, 84)
        this.#stroke(ctx, EDGE, 2.4)

        this.#box(
            ctx,
            1244,
            252,
            204,
            62,
            19,
            this.#horizontal(ctx, 1244, 1448, CAST_STEEL),
            4
        )
        ctx.beginPath()
        ctx.moveTo(1297, 263)
        ctx.lineTo(1299, 300)
        ctx.moveTo(1395, 262)
        ctx.lineTo(1394, 301)
        this.#stroke(ctx)

        ctx.beginPath()
        ctx.moveTo(1172, 280)
        ctx.quadraticCurveTo(1178, 245, 1211, 245)
        ctx.lineTo(1290, 244)
        ctx.bezierCurveTo(1343, 235, 1416, 240, 1442, 252)
        ctx.quadraticCurveTo(1449, 256, 1446, 267)
        ctx.quadraticCurveTo(1445, 272, 1439, 272)
        ctx.bezierCurveTo(1352, 249, 1282, 264, 1245, 276)
        ctx.lineTo(1211, 276)
        ctx.quadraticCurveTo(1202, 276, 1198, 291)
        ctx.lineTo(1112, 647)
        ctx.quadraticCurveTo(1108, 657, 1094, 651)
        ctx.quadraticCurveTo(1084, 646, 1086, 631)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 240, 654, [
                [0, '#504e57'],
                [0.074, '#34323a'],
                [0.32, '#494751'],
                [0.83, '#393740'],
                [1, '#55535d'],
            ]),
            EDGE,
            4
        )
        ctx.beginPath()
        ctx.moveTo(1094, 644)
        ctx.lineTo(1179, 282)
        ctx.quadraticCurveTo(1185, 251, 1210, 251)
        ctx.lineTo(1290, 250)
        ctx.bezierCurveTo(1337, 241, 1413, 244, 1440, 256)
        this.#stroke(ctx, 'rgba(173, 171, 182, 0.39)', 4.4)

        ctx.beginPath()
        ctx.moveTo(1195, 644)
        ctx.lineTo(1197, 377)
        ctx.bezierCurveTo(1197, 331, 1234, 296, 1343, 296)
        ctx.bezierCurveTo(1441, 296, 1494, 322, 1494, 377)
        ctx.lineTo(1500, 644)
        ctx.quadraticCurveTo(1500, 661, 1517, 674)
        ctx.lineTo(1177, 674)
        ctx.quadraticCurveTo(1195, 663, 1195, 644)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1196, 1496, CAST_STEEL),
            EDGE,
            4.2
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1339, 333, 166, 38, 'rgba(189, 184, 198, 0.32)')
        this.#radial(ctx, 1337, 656, 114, 54, 'rgba(202, 196, 209, 0.11)')
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(1207, 350)
        ctx.bezierCurveTo(1238, 329, 1449, 329, 1481, 348)
        this.#stroke(ctx, EDGE, 2.6)

        for (const [index, x] of [1142, 1254, 1438, 1551].entries()) {
            this.#box(ctx, x - 20, 631, 40, 22, 8, '#46434e', 3.4)
            this.#box(
                ctx,
                x - 36,
                642,
                72,
                41,
                8,
                this.#horizontal(ctx, x - 36, x + 36, [
                    [0, '#33313a'],
                    [0.41, '#59565f'],
                    [0.84, '#38363d'],
                    [1, '#34323a'],
                ]),
                3.6
            )
            ctx.beginPath()
            const seam =
                index < 2
                    ? x + (index === 0 ? 5 : 15)
                    : x - (index === 2 ? 16 : 4)
            ctx.moveTo(seam, 648)
            ctx.lineTo(seam, 676)
            this.#stroke(ctx, EDGE, 2.6)
        }
    }

    #drawCollars(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1098, 720)
        ctx.lineTo(1598, 720)
        ctx.lineTo(1598, 751)
        ctx.quadraticCurveTo(1347, 764, 1098, 751)
        ctx.closePath()
        this.#paint(ctx, '#25242b', EDGE, 3.8)

        ctx.beginPath()
        ctx.moveTo(1098, 737)
        ctx.quadraticCurveTo(1350, 750, 1597, 736)
        ctx.quadraticCurveTo(1606, 737, 1606, 749)
        ctx.lineTo(1605, 785)
        ctx.quadraticCurveTo(1605, 798, 1592, 799)
        ctx.bezierCurveTo(1500, 809, 1197, 809, 1104, 799)
        ctx.quadraticCurveTo(1091, 798, 1091, 785)
        ctx.lineTo(1090, 753)
        ctx.quadraticCurveTo(1090, 738, 1098, 737)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 1090, 1606, CAST_STEEL), EDGE, 4)

        ctx.beginPath()
        ctx.moveTo(1101, 673)
        ctx.lineTo(1594, 673)
        ctx.quadraticCurveTo(1605, 673, 1605, 683)
        ctx.lineTo(1605, 720)
        ctx.quadraticCurveTo(1605, 729, 1597, 730)
        ctx.quadraticCurveTo(1347, 733, 1098, 730)
        ctx.quadraticCurveTo(1090, 730, 1090, 720)
        ctx.lineTo(1090, 688)
        ctx.quadraticCurveTo(1090, 675, 1101, 673)
        ctx.closePath()
        this.#paint(ctx, this.#horizontal(ctx, 1090, 1605, CAST_STEEL), EDGE, 4)

        ctx.beginPath()
        ctx.moveTo(1101, 677)
        ctx.lineTo(1594, 677)
        this.#stroke(ctx, 'rgba(171, 166, 179, 0.23)', 2)
    }
}

export interface LeverReliefValveBlock extends OwnOptionAccessors<
    LeverReliefValveBlockOptions,
    PipeJoinOptions
> {}
