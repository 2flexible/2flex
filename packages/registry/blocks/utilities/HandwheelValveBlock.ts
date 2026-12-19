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
} from './PipeEndpoints'
import {
    drawBeveledPipeFlange,
    pipeGradient,
    type GradientStop,
} from './PipeFittingDrawing'

export interface HandwheelValveOptions {
    /** Highlights the active port while a compatible pipe is within joining range. */
    showPorts?: boolean
    /** Preview brightness adjustment per port, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring saved pipe joins. */
    endpointId?: string
}

type DrawingContext = OffscreenCanvasRenderingContext2D
const METAL_EDGE = '#141318'
const DEFAULT_WIDTH = 250
const CENTER_X = 1376
const MIRROR_X = CENTER_X * 2
const LEFT_PORT_X = 772
const PORT_Y = 967

const BODY_LIGHTING = { start: [0, 751], end: [0, 1178] } as const
const BODY_STEEL: GradientStop[] = [
    [0, '#57565e'],
    [0.023, '#6e6d76'],
    [0.038, '#8b8994'],
    [0.079, '#626168'],
    [0.125, '#58575d'],
    [0.182, '#646368'],
    [0.25, '#838289'],
    [0.302, '#99979f'],
    [0.345, '#9b99a1'],
    [0.408, '#84838a'],
    [0.49, '#69686f'],
    [0.61, '#555459'],
    [0.72, '#47464c'],
    [0.83, '#37363d'],
    [0.9, '#3b3a41'],
    [0.975, '#595860'],
    [1, '#5c5b64'],
]

export interface HandwheelPalette {
    edge: string
    cap: GradientStop[]
    capHighlight: string
    hub: GradientStop[]
    hubGlow: string
    hubShade: GradientStop[]
    hubSeam: string
    rim: GradientStop[]
    rimShade: GradientStop[]
    rimGlow: string
    rimHighlight: GradientStop[]
    rimCrease: string
    rimSeam: string
}

export interface HandwheelValveGeometry {
    bounds: { x: number; y: number; width: number; height: number }
    stem: 'steel' | 'brass'
    wheel: HandwheelPalette
}

type HandwheelValveBlockOptions = PipeJoinOptions & HandwheelValveOptions

/** Shares the flanged casting and handwheel geometry across the two valve models. */
export abstract class HandwheelValveBlock extends PipeJoinBlock<HandwheelValveBlockOptions> {
    #geometry: HandwheelValveGeometry

    constructor(
        options: HandwheelValveBlockOptions,
        geometry: HandwheelValveGeometry
    ) {
        super(options)
        this.#geometry = geometry

        if (options.width === undefined) this.width(DEFAULT_WIDTH)
        if (options.height === undefined)
            this.height(
                (DEFAULT_WIDTH * geometry.bounds.height) / geometry.bounds.width
            )
    }

    /** Returns the port face in canvas coordinates. */
    pipePort(side: PipeSide): PipePoint {
        const { bounds, stem } = this.#geometry
        const xInCasting =
            side === 'left' ? LEFT_PORT_X : MIRROR_X - LEFT_PORT_X
        const portX =
            stem === 'brass'
                ? CENTER_X + (xInCasting - CENTER_X) * 0.947
                : xInCasting
        const portY = stem === 'brass' ? 77 + PORT_Y * 0.951 : PORT_Y
        const x = this.x() + ((portX - bounds.x) / bounds.width) * this.width()
        const y =
            this.y() + ((portY - bounds.y) / bounds.height) * this.height()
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
        const { bounds, stem } = this.#geometry
        context.save()
        context.translate(this.x(), this.y())
        context.scale(
            this.width() / bounds.width,
            this.height() / bounds.height
        )
        context.translate(-bounds.x, -bounds.y)
        if (stem === 'brass') {
            context.save()
            this.#scaleCasting(context, 0.947, 0.951, 77)
            this.#drawBody(context)
            context.restore()

            this.#drawBrassStem(context)
            context.save()
            this.#scaleCasting(context, 0.936, 0.951, 77)
            this.#drawCollar(context)
            context.restore()

            this.#scaleCasting(context, 0.942, 0.931, -74.8)
            this.#drawWheel(context)
        } else {
            this.#drawBody(context)
            this.#drawSteelStem(context)
            this.#drawCollar(context)
            this.#drawWheel(context)
            this.#drawWheelJoint(context)
        }
        context.restore()
    }

    #scaleCasting(
        ctx: DrawingContext,
        x: number,
        y: number,
        offsetY: number
    ): void {
        ctx.translate(CENTER_X, offsetY)
        ctx.scale(x, y)
        ctx.translate(-CENTER_X, 0)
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
                half: 312,
                depth: 157,
                neckHalf: 214,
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
        ctx.moveTo(922, 750)
        ctx.quadraticCurveTo(932, 760, 948, 758)
        ctx.lineTo(1155, 758)
        ctx.bezierCurveTo(1178, 756, 1188, 745, 1203, 733)
        ctx.bezierCurveTo(1218, 720, 1239, 719, 1244, 700)
        ctx.quadraticCurveTo(1249, 684, 1238, 670)
        ctx.lineTo(1514, 670)
        ctx.quadraticCurveTo(1503, 685, 1508, 700)
        ctx.bezierCurveTo(1513, 719, 1534, 720, 1549, 733)
        ctx.bezierCurveTo(1564, 745, 1575, 756, 1597, 758)
        ctx.lineTo(1804, 758)
        ctx.quadraticCurveTo(1820, 760, 1830, 750)
        ctx.bezierCurveTo(1857, 778, 1852, 1152, 1833, 1185)
        ctx.quadraticCurveTo(1823, 1177, 1809, 1175)
        ctx.lineTo(1600, 1175)
        ctx.bezierCurveTo(1557, 1176, 1547, 1200, 1504, 1221)
        ctx.bezierCurveTo(1415, 1265, 1337, 1265, 1248, 1222)
        ctx.bezierCurveTo(1205, 1200, 1195, 1176, 1152, 1175)
        ctx.lineTo(943, 1175)
        ctx.quadraticCurveTo(929, 1177, 919, 1185)
        ctx.bezierCurveTo(900, 1152, 895, 778, 922, 750)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(
                ctx,
                ...BODY_LIGHTING.start,
                ...BODY_LIGHTING.end,
                BODY_STEEL
            ),
            METAL_EDGE,
            4.4
        )

        ctx.save()
        ctx.clip()
        if (this.#geometry.stem === 'brass') {
            this.#radial(ctx, 1044, 874, 177, 49, 'rgba(211,210,222,0.28)')
            this.#radial(ctx, 1710, 875, 172, 49, 'rgba(214,213,225,0.31)')
            this.#radial(ctx, 947, 876, 81, 41, 'rgba(216,215,228,0.40)')
            this.#radial(ctx, 1805, 877, 86, 42, 'rgba(216,215,228,0.42)')
        } else {
            this.#radial(ctx, 1128, 877, 112, 50, 'rgba(211,210,222,0.40)')
            this.#radial(ctx, 1642, 877, 117, 50, 'rgba(214,213,225,0.43)')
            this.#radial(ctx, 947, 870, 73, 47, 'rgba(216,215,228,0.40)')
            this.#radial(ctx, 1806, 874, 81, 45, 'rgba(216,215,228,0.47)')
        }
        this.#radial(ctx, 915, 920, 30, 254, 'rgba(29,27,35,0.28)')
        this.#radial(ctx, 1837, 920, 30, 254, 'rgba(29,27,35,0.28)')
        this.#radial(ctx, 1159, 893, 64, 116, 'rgba(42,41,46,0.22)')
        this.#radial(ctx, 1593, 893, 64, 116, 'rgba(42,41,46,0.22)')

        ctx.beginPath()
        ctx.moveTo(1175, 778)
        ctx.bezierCurveTo(1184, 746, 1231, 726, 1245, 703)
        ctx.quadraticCurveTo(1252, 687, 1241, 670)
        ctx.lineTo(1511, 670)
        ctx.quadraticCurveTo(1500, 686, 1507, 703)
        ctx.bezierCurveTo(1521, 726, 1568, 746, 1577, 778)
        ctx.bezierCurveTo(1605, 888, 1603, 1071, 1571, 1168)
        ctx.bezierCurveTo(1536, 1214, 1456, 1253, 1376, 1253)
        ctx.bezierCurveTo(1295, 1253, 1216, 1214, 1181, 1168)
        ctx.bezierCurveTo(1149, 1071, 1147, 888, 1175, 778)
        ctx.closePath()
        ctx.fillStyle = this.#vertical(ctx, 670, 1253, [
            [0, '#36353d'],
            [0.1, '#3f3e45'],
            [0.19, '#54535b'],
            [0.32, '#55545a'],
            [0.5, '#4e4d53'],
            [0.62, '#49484f'],
            [0.74, '#3c3b42'],
            [0.86, '#333238'],
            [0.95, '#434249'],
            [1, '#49484e'],
        ])
        ctx.fill()
        ctx.save()
        ctx.clip()
        ctx.translate(1373, 865)
        if (this.#geometry.stem === 'brass') ctx.scale(229, 236)
        else ctx.scale(218, 226)
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        for (const [stop, color] of [
            [0, 'rgba(207,206,216,0.72)'],
            [0.22, 'rgba(198,197,208,0.67)'],
            [0.47, 'rgba(174,173,183,0.49)'],
            [0.7, 'rgba(145,144,154,0.24)'],
            [1, 'rgba(145,144,154,0)'],
        ] as const)
            glow.addColorStop(stop, color)
        ctx.fillStyle = glow
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()

        this.#radial(ctx, 1377, 1072, 226, 117, 'rgba(166,165,173,0.21)')
        this.#radial(ctx, 1245, 882, 91, 119, 'rgba(165,165,171,0.15)')
        this.#radial(ctx, 1512, 890, 92, 125, 'rgba(155,154,161,0.09)')

        ctx.save()
        ctx.beginPath()
        ctx.moveTo(1164, 1168)
        ctx.bezierCurveTo(1210, 1177, 1247, 1240, 1375, 1243)
        ctx.bezierCurveTo(1504, 1240, 1541, 1177, 1588, 1168)
        ctx.strokeStyle = 'rgba(123,121,135,0.39)'
        ctx.lineWidth = 16
        ctx.filter = `blur(${9 * Math.hypot(ctx.getTransform().a, ctx.getTransform().b)}px)`
        ctx.stroke()
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1250, 712)
        ctx.bezierCurveTo(1273, 725, 1320, 739, 1395, 738)
        ctx.moveTo(1430, 734)
        ctx.quadraticCurveTo(1472, 727, 1496, 714)
        ctx.strokeStyle = 'rgba(18,17,22,0.78)'
        ctx.lineWidth = 2.6
        ctx.stroke()

        this.#drawSeams(ctx)
        ctx.translate(MIRROR_X, 0)
        ctx.scale(-1, 1)
        this.#drawSeams(ctx)
        ctx.restore()
    }

    #drawSeams(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(936, 758)
        ctx.bezierCurveTo(913, 871, 914, 1067, 936, 1177)
        ctx.moveTo(1178, 774)
        ctx.bezierCurveTo(1161, 846, 1156, 916, 1157, 969)
        ctx.moveTo(1157, 992)
        ctx.bezierCurveTo(1158, 1052, 1169, 1122, 1182, 1164)
        ctx.strokeStyle = '#25242b'
        ctx.lineWidth = 2.6
        ctx.stroke()
    }

    #drawBrassStem(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1318, 348)
        ctx.lineTo(1434, 348)
        ctx.lineTo(1434, 636)
        ctx.lineTo(1318, 636)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1318, 1434, [
                [0, '#2c1d10'],
                [0.049, '#7b634a'],
                [0.14, '#836546'],
                [0.23, '#ab8963'],
                [0.32, '#d7b88f'],
                [0.37, '#ddbf96'],
                [0.48, '#aa845b'],
                [0.6, '#826442'],
                [0.7, '#583d25'],
                [0.78, '#593f25'],
                [0.88, '#816442'],
                [0.965, '#50361f'],
                [1, '#25180d'],
            ]),
            '#261a11',
            4.2
        )
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 349, 389, [
            [0, 'rgba(30,23,15,0.72)'],
            [0.25, 'rgba(48,36,25,0.57)'],
            [1, 'rgba(48,36,25,0)'],
        ])
        ctx.fillRect(1318, 349, 116, 40)
        this.#radial(ctx, 1358, 378, 25, 12, 'rgba(231,197,155,0.23)')
        this.#radial(ctx, 1358, 496, 22, 108, 'rgba(255,231,181,0.63)')
        ctx.fillStyle = this.#vertical(ctx, 615, 634, [
            [0, 'rgba(42,31,21,0)'],
            [0.68, 'rgba(42,31,21,0.16)'],
            [1, 'rgba(42,31,21,0.60)'],
        ])
        ctx.fillRect(1318, 615, 116, 19)
        ctx.restore()
    }

    #drawSteelStem(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1287, 584)
        ctx.lineTo(1287, 483)
        ctx.quadraticCurveTo(1287, 461, 1307, 461)
        ctx.lineTo(1447, 461)
        ctx.quadraticCurveTo(1466, 461, 1466, 483)
        ctx.lineTo(1466, 584)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1287, 1466, [
                [0, '#45434b'],
                [0.08, '#535259'],
                [0.22, '#555459'],
                [0.36, '#9995a3'],
                [0.48, '#69686c'],
                [0.58, '#514f54'],
                [0.7, '#39383e'],
                [0.91, '#39383f'],
                [1, '#585660'],
            ]),
            METAL_EDGE,
            4.2
        )
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 462, 499, [
            [0, 'rgba(21,20,28,0.78)'],
            [1, 'rgba(21,20,28,0)'],
        ])
        ctx.fillRect(1288, 462, 177, 37)
        this.#radial(ctx, 1353, 482, 58, 8, 'rgba(190,188,204,0.19)')
        ctx.restore()
    }

    #drawCollar(ctx: DrawingContext): void {
        const collar = this.#horizontal(ctx, 1212, 1541, [
            [0, '#65636c'],
            [0.105, '#48474e'],
            [0.28, '#707078'],
            [0.415, '#a3a0ae'],
            [0.56, '#636168'],
            [0.73, '#515057'],
            [0.85, '#414047'],
            [0.95, '#4d4b53'],
            [1, '#77757f'],
        ])
        ctx.beginPath()
        ctx.moveTo(1236, 582)
        ctx.lineTo(1518, 582)
        ctx.quadraticCurveTo(1541, 583, 1541, 604)
        ctx.lineTo(1541, 619)
        ctx.quadraticCurveTo(1540, 623, 1536, 623)
        ctx.lineTo(1217, 623)
        ctx.quadraticCurveTo(1212, 623, 1212, 617)
        ctx.lineTo(1212, 604)
        ctx.quadraticCurveTo(1212, 583, 1236, 582)
        ctx.closePath()
        this.#paint(ctx, collar, METAL_EDGE, 4.2)
        ctx.beginPath()
        ctx.moveTo(1218, 624)
        ctx.lineTo(1535, 624)
        ctx.quadraticCurveTo(1541, 625, 1541, 632)
        ctx.lineTo(1541, 648)
        ctx.quadraticCurveTo(1541, 674, 1518, 674)
        ctx.lineTo(1235, 674)
        ctx.quadraticCurveTo(1212, 674, 1212, 648)
        ctx.lineTo(1212, 633)
        ctx.quadraticCurveTo(1212, 624, 1218, 624)
        ctx.closePath()
        this.#paint(ctx, collar, METAL_EDGE, 4.4)
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 631, 673, [
            [0, 'rgba(208,204,220,0.25)'],
            [0.22, 'rgba(222,219,233,0)'],
            [0.68, 'rgba(38,37,44,0)'],
            [1, 'rgba(23,22,28,0.55)'],
        ])
        ctx.fillRect(1213, 630, 327, 43)
        ctx.restore()

        for (const y of [588, 632]) {
            ctx.beginPath()
            ctx.moveTo(1224, y + 2)
            ctx.quadraticCurveTo(1351, y - 4, 1528, y + 2)
            ctx.strokeStyle = 'rgba(202,199,215,0.32)'
            ctx.lineWidth = 3
            ctx.stroke()
        }
    }

    #drawWheel(ctx: DrawingContext): void {
        const wheelPaint = this.#geometry.wheel
        ctx.beginPath()
        ctx.moveTo(1288, 284)
        ctx.quadraticCurveTo(1297, 260, 1307, 260)
        ctx.bezierCurveTo(1333, 255, 1423, 256, 1444, 260)
        ctx.quadraticCurveTo(1456, 261, 1464, 284)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1288, 1464, wheelPaint.cap),
            wheelPaint.edge,
            4.5
        )
        ctx.beginPath()
        ctx.moveTo(1303, 264)
        ctx.quadraticCurveTo(1375, 254, 1449, 265)
        ctx.strokeStyle = wheelPaint.capHighlight
        ctx.lineWidth = 2.7
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(1269, 390)
        ctx.lineTo(1483, 390)
        ctx.lineTo(1482, 435)
        ctx.quadraticCurveTo(1482, 456, 1460, 456)
        ctx.lineTo(1292, 456)
        ctx.quadraticCurveTo(1271, 456, 1270, 435)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1269, 1483, wheelPaint.hub),
            wheelPaint.edge,
            4.5
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1352, 434, 69, 27, wheelPaint.hubGlow)
        ctx.fillStyle = this.#vertical(ctx, 397, 435, wheelPaint.hubShade)
        ctx.fillRect(1270, 397, 211, 39)
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(1274, 443)
        ctx.lineTo(1478, 443)
        ctx.strokeStyle = wheelPaint.hubSeam
        ctx.lineWidth = 2.8
        ctx.stroke()

        const wheel = new Path2D()
        wheel.moveTo(1040, 275)
        wheel.bezierCurveTo(1084, 273, 1139, 272, 1184, 271)
        wheel.bezierCurveTo(1197, 270, 1203, 282, 1216, 282)
        wheel.lineTo(1536, 282)
        wheel.bezierCurveTo(1549, 282, 1555, 270, 1568, 271)
        wheel.bezierCurveTo(1613, 272, 1668, 273, 1712, 275)
        wheel.bezierCurveTo(1743, 275, 1754, 286, 1755, 312)
        wheel.bezierCurveTo(1757, 330, 1757, 360, 1754, 376)
        wheel.bezierCurveTo(1750, 393, 1739, 399, 1726, 399)
        wheel.lineTo(1027, 399)
        wheel.bezierCurveTo(1012, 399, 1001, 393, 999, 376)
        wheel.bezierCurveTo(996, 357, 996, 326, 999, 306)
        wheel.bezierCurveTo(1002, 285, 1014, 275, 1040, 275)
        wheel.closePath()

        ctx.fillStyle = this.#horizontal(ctx, 998, 1756, wheelPaint.rim)
        ctx.fill(wheel)
        ctx.save()
        ctx.clip(wheel)
        ctx.fillStyle = this.#vertical(ctx, 274, 399, wheelPaint.rimShade)
        ctx.fillRect(994, 270, 764, 131)
        this.#radial(ctx, 1360, 338, 41, 62, wheelPaint.rimGlow)

        ctx.beginPath()
        ctx.moveTo(1003, 323)
        ctx.quadraticCurveTo(1005, 283, 1040, 281)
        ctx.lineTo(1184, 278)
        ctx.quadraticCurveTo(1192, 277, 1198, 292)
        ctx.quadraticCurveTo(1203, 301, 1215, 301)
        ctx.lineTo(1536, 301)
        ctx.quadraticCurveTo(1547, 301, 1554, 292)
        ctx.quadraticCurveTo(1560, 277, 1569, 278)
        ctx.lineTo(1711, 281)
        ctx.quadraticCurveTo(1746, 282, 1750, 320)
        ctx.strokeStyle = this.#horizontal(
            ctx,
            1003,
            1750,
            wheelPaint.rimHighlight
        )
        ctx.lineWidth = 6
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(1187, 274)
        ctx.quadraticCurveTo(1196, 299, 1215, 297)
        ctx.lineTo(1536, 297)
        ctx.quadraticCurveTo(1557, 299, 1568, 273)
        ctx.strokeStyle = wheelPaint.rimCrease
        ctx.lineWidth = 3.4
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(1001, 385)
        ctx.lineTo(1752, 385)
        ctx.strokeStyle = wheelPaint.rimSeam
        ctx.lineWidth = 3.8
        ctx.stroke()
        ctx.restore()

        ctx.strokeStyle = wheelPaint.edge
        ctx.lineWidth = 5
        ctx.stroke(wheel)
    }

    #drawWheelJoint(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1322, 456.8)
        ctx.lineTo(1430, 456.8)
        ctx.quadraticCurveTo(1433, 457.3, 1434, 459.3)
        ctx.quadraticCurveTo(1434, 460.6, 1431, 461)
        ctx.lineTo(1321, 461)
        ctx.quadraticCurveTo(1318, 460.6, 1318, 459.3)
        ctx.quadraticCurveTo(1319, 457.3, 1322, 456.8)
        ctx.closePath()
        ctx.fillStyle = this.#vertical(ctx, 456.8, 461, [
            [0, '#362224'],
            [0.34, '#463936'],
            [0.61, '#3b302d'],
            [1, '#171416'],
        ])
        ctx.fill()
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

export interface HandwheelValveBlock extends OwnOptionAccessors<
    HandwheelValveBlockOptions,
    PipeJoinOptions
> {}
