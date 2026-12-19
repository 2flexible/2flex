import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
    shadeFlangeStops,
    type PipeFlange,
    type PipePoint,
    type PipeSide,
} from '../utilities/PipeEndpoints'
import {
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface GearedValveBlockOptions extends PipeJoinOptions {
    /** Highlights the active port while a compatible pipe is within joining range. */
    showPorts?: boolean
    /** Preview brightness adjustment per port, from -1 to 1. */
    flangeHighlightIntensity?: Partial<Record<PipeSide, number>>
    /** Stable identity for restoring saved pipe joins. */
    endpointId?: string
}

type DrawingContext = OffscreenCanvasRenderingContext2D
const METAL_EDGE = '#101014'
const DESIGN_LEFT = 300
const DESIGN_TOP = 98
const DESIGN_WIDTH = 2152
const DESIGN_HEIGHT = 1305
const DEFAULT_WIDTH = 250
const MIRROR_X = 2752
const LEFT_PORT_X = 323
const PORT_Y = 1009

const PORT_LIGHTING = { start: [0, 727], end: [0, 1290] } as const
const CONE_PROFILE = [
    [0, 77],
    [0.08, 65],
    [0.16, 101],
    [0.225, 152],
    [0.28, 175],
    [0.32, 171],
    [0.38, 133],
    [0.48, 91],
    [0.61, 63],
    [0.75, 40],
    [0.83, 31],
    [0.92, 43],
    [1, 57],
]
const PORT_STEEL: GradientStop[] = CONE_PROFILE.map(([offset, value]) => {
    // Carry the cone profile into the shaded edge where it meets the flange.
    const gray = Math.round(value * 0.83 + 5)
    const channel = gray.toString(16).padStart(2, '0')
    const blue = (gray + 5).toString(16).padStart(2, '0')
    return [offset, `#${channel}${channel}${blue}`]
})

const HOUSING_METAL: GradientStop[] = [
    [0, '#36363a'],
    [0.04, '#48484d'],
    [0.15, '#454548'],
    [0.28, '#646469'],
    [0.44, '#9b9ba0'],
    [0.475, '#a6a6ab'],
    [0.58, '#84848a'],
    [0.73, '#535358'],
    [0.89, '#35353b'],
    [0.96, '#38383d'],
    [1, '#4a4a50'],
]

/** Draws a geared valve with its gearbox, handwheel, and two bolted ports. */
export class GearedValveBlock extends PipeJoinBlock<GearedValveBlockOptions> {
    constructor(options: GearedValveBlockOptions) {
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
        this.#drawPort(context, 'left')
        context.save()
        context.translate(MIRROR_X, 0)
        context.scale(-1, 1)
        this.#drawPort(context, 'right')
        context.restore()
        this.#drawBody(context)
        this.#drawHandwheel(context)
        this.#drawBonnet(context)
        context.restore()
    }

    #stroke(
        ctx: DrawingContext,
        color: string | CanvasGradient,
        width: number
    ): void {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke()
    }

    #drawFlanges(ctx: DrawingContext, side: PipeSide): void {
        const preview = this.showPorts() && pipePortPreview(this, side)
        const intensity = preview
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
        const { start, end } = PORT_LIGHTING
        ctx.beginPath()
        ctx.moveTo(420, 706)
        ctx.quadraticCurveTo(472, 707, 533, 716)
        ctx.bezierCurveTo(507, 732, 507, 1286, 533, 1302)
        ctx.quadraticCurveTo(475, 1312, 420, 1312)
        ctx.closePath()
        this.#paint(
            ctx,
            pipeGradient(ctx, ...start, ...end, PORT_STEEL),
            METAL_EDGE,
            4
        )

        for (const [x, y, height] of [
            [436, 678, 57],
            [430, 913, 56],
            [430, 1125, 56],
            [436, 1340, 57],
        ]) {
            ctx.beginPath()
            ctx.moveTo(x, y - height / 2)
            ctx.lineTo(x + 29, y - height / 2)
            ctx.lineTo(x + 43, y - height * 0.28)
            ctx.lineTo(x + 43, y + height * 0.28)
            ctx.lineTo(x + 29, y + height / 2)
            ctx.lineTo(x, y + height / 2)
            ctx.closePath()
            this.#paint(
                ctx,
                this.#vertical(ctx, y - height / 2, y + height / 2, [
                    [0, '#77767e'],
                    [0.2, '#94929a'],
                    [0.24, '#616068'],
                    [0.72, '#4b4a50'],
                    [0.76, '#29282e'],
                    [1, '#424148'],
                ]),
                METAL_EDGE,
                3.1
            )
            ctx.beginPath()
            ctx.moveTo(x + 29, y - height / 2 + 4)
            ctx.lineTo(x + 29, y + height / 2 - 4)
            this.#stroke(ctx, 'rgba(20, 20, 25, 0.66)', 2)
        }
        for (const y of [783, 1257]) {
            this.#oval(ctx, 450, y, 14, 16, '#48474e', 3.2)
            this.#oval(ctx, 446, y - 4, 4, 7, '#77767e', 1.2)
        }

        const rimStops: GradientStop[] = [
            [0, '#55545c'],
            [0.12, '#44434a'],
            [0.26, '#aaa9af'],
            [0.38, '#85848c'],
            [0.55, '#525157'],
            [0.76, '#303037'],
            [0.91, '#323138'],
            [1, '#46454e'],
        ]
        ctx.beginPath()
        ctx.moveTo(355, 622)
        ctx.lineTo(443, 622)
        ctx.bezierCurveTo(429, 622, 425, 863, 425, PORT_Y)
        ctx.bezierCurveTo(425, 1160, 429, 1396, 443, 1396)
        ctx.lineTo(355, 1396)
        ctx.bezierCurveTo(332, 1396, LEFT_PORT_X, 1160, LEFT_PORT_X, PORT_Y)
        ctx.bezierCurveTo(LEFT_PORT_X, 863, 332, 622, 355, 622)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(
                ctx,
                622,
                1396,
                shadeFlangeStops(rimStops, intensity)
            ),
            METAL_EDGE,
            4.5
        )

        ctx.beginPath()
        ctx.moveTo(439, 629)
        ctx.bezierCurveTo(424, 653, 420, 878, 420, PORT_Y)
        ctx.bezierCurveTo(420, 1140, 424, 1365, 439, 1389)
        this.#stroke(
            ctx,
            this.#vertical(ctx, 622, 1396, [
                [0, 'rgba(193, 192, 201, 0.25)'],
                [0.27, 'rgba(226, 225, 233, 0.62)'],
                [0.55, 'rgba(194, 193, 202, 0.25)'],
                [1, 'rgba(176, 175, 186, 0.12)'],
            ]),
            3.5
        )
    }

    #drawCone(ctx: DrawingContext): void {
        const cone = new Path2D()
        cone.moveTo(529, 727)
        cone.quadraticCurveTo(545, 724, 581, 733)
        cone.lineTo(1014, 819)
        cone.lineTo(1014, 1199)
        cone.lineTo(581, 1286)
        cone.quadraticCurveTo(548, 1293, 529, 1290)
        cone.bezierCurveTo(482, 1290, 482, 727, 529, 727)
        cone.closePath()

        ctx.save()
        ctx.clip(cone)
        // A cross-section narrows along the pipe, carrying the highlight with it.
        const bands = 96
        let stop = 0
        for (let band = 0; band < bands; band++) {
            const midpoint = (band + 0.5) / bands
            if (midpoint > CONE_PROFILE[stop + 1][0]) stop++
            const [start, low] = CONE_PROFILE[stop]
            const [end, high] = CONE_PROFILE[stop + 1]
            const t = (midpoint - start) / (end - start)
            const gray = Math.round(low + (high - low) * t * t * (3 - 2 * t))
            const from = (band - 0.28) / bands
            const to = (band + 1.28) / bands
            ctx.beginPath()
            ctx.moveTo(477, 717 + from * 583)
            ctx.lineTo(1023, 817 + from * 384)
            ctx.lineTo(1023, 817 + to * 384)
            ctx.lineTo(477, 717 + to * 583)
            ctx.closePath()
            ctx.fillStyle = `rgb(${gray}, ${gray}, ${gray + 5})`
            ctx.fill()
        }
        this.#radial(ctx, 523, 994, 62, 326, 'rgba(24,24,28,0.36)')
        this.#radial(ctx, 989, 983, 82, 240, 'rgba(30,30,33,0.22)')
        this.#radial(ctx, 592, 869, 118, 62, 'rgba(213,213,218,0.34)')
        this.#radial(ctx, 664, 897, 159, 55, 'rgba(206,206,212,0.15)')
        this.#radial(ctx, 905, 915, 149, 52, 'rgba(178,178,184,0.09)')
        ctx.restore()
        ctx.strokeStyle = METAL_EDGE
        ctx.lineWidth = 4.7
        ctx.stroke(cone)

        ctx.beginPath()
        ctx.moveTo(575, 731)
        ctx.bezierCurveTo(533, 768, 530, 1207, 574, 1288)
        this.#stroke(ctx, '#252427', 3)

        ctx.beginPath()
        ctx.moveTo(1011, 817)
        ctx.lineTo(1050, 817)
        ctx.lineTo(1050, 1202)
        ctx.lineTo(1010, 1202)
        ctx.bezierCurveTo(994, 1140, 993, 891, 1011, 817)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 817, 1202, [
                [0, '#444447'],
                [0.29, '#69696d'],
                [0.63, '#3c3c40'],
                [0.83, '#252529'],
                [1, '#38383c'],
            ]),
            METAL_EDGE,
            3.8
        )
        for (const y of [828, 911, 1024, 1137]) {
            this.#box(
                ctx,
                1006,
                y - 11,
                25,
                23,
                6,
                this.#vertical(ctx, y - 11, y + 12, [
                    [0, '#626267'],
                    [0.28, '#87878c'],
                    [1, '#38383c'],
                ]),
                3
            )
        }

        ctx.beginPath()
        ctx.moveTo(1044, 766)
        ctx.lineTo(1121, 766)
        ctx.lineTo(1121, 1257)
        ctx.lineTo(1044, 1257)
        ctx.bezierCurveTo(1018, 1257, 1018, 766, 1044, 766)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 766, 1257, [
                [0, '#4f4f54'],
                [0.1, '#444449'],
                [0.24, '#a7a7ad'],
                [0.284, '#c6c6cb'],
                [0.4, '#797981'],
                [0.59, '#4b4b50'],
                [0.75, '#252529'],
                [1, '#3e3e44'],
            ]),
            METAL_EDGE,
            4
        )
        ctx.beginPath()
        ctx.moveTo(1080, 766)
        ctx.lineTo(1121, 766)
        ctx.lineTo(1121, 1257)
        ctx.lineTo(1079, 1257)
        ctx.bezierCurveTo(1060, 1257, 1054, 766, 1080, 766)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 766, 1257, [
                [0, '#414146'],
                [0.15, '#39393e'],
                [0.28, '#8a8a91'],
                [0.36, '#85858e'],
                [0.55, '#55555a'],
                [0.74, '#26262b'],
                [1, '#38383d'],
            ]),
            METAL_EDGE,
            3.7
        )
        ctx.beginPath()
        ctx.moveTo(1071, 768)
        ctx.bezierCurveTo(1049, 856, 1051, 1156, 1070, 1254)
        this.#stroke(ctx, 'rgba(196,196,208,0.36)', 3.4)
    }

    #drawPort(ctx: DrawingContext, side: PipeSide): void {
        this.#drawCone(ctx)
        this.#drawFlanges(ctx, side)
    }

    #screw(ctx: DrawingContext, x: number, y: number, radius = 11): void {
        this.#oval(
            ctx,
            x,
            y,
            radius,
            radius,
            this.#vertical(ctx, y - radius, y + radius, [
                [0, '#373738'],
                [0.2, '#696a70'],
                [0.48, '#45454a'],
                [0.77, '#2e2e32'],
                [1, '#3d3c40'],
            ]),
            2.8
        )
        ctx.beginPath()
        ctx.ellipse(
            x,
            y - 2,
            radius - 3,
            radius - 4,
            0,
            Math.PI * 1.06,
            Math.PI * 1.94
        )
        this.#stroke(ctx, 'rgba(164,164,170,0.35)', 1.7)
    }

    #drawBody(ctx: DrawingContext): void {
        const shell = new Path2D()
        shell.moveTo(1102, 662)
        shell.lineTo(1650, 662)
        shell.lineTo(1650, 1278)
        shell.bezierCurveTo(1650, 1357, 1593, 1400, 1527, 1400)
        shell.lineTo(1225, 1400)
        shell.bezierCurveTo(1159, 1400, 1102, 1357, 1102, 1278)
        shell.closePath()
        ctx.fillStyle = this.#horizontal(ctx, 1102, 1650, [
            [0, '#28282b'],
            [0.02, '#46464d'],
            [0.055, '#525258'],
            [0.11, '#37373c'],
            [0.16, '#3a3a3e'],
            [0.35, '#424247'],
            [0.64, '#3d3d43'],
            [0.89, '#29292e'],
            [0.97, '#4d4d53'],
            [1, '#28282d'],
        ])
        ctx.fill(shell)
        ctx.strokeStyle = METAL_EDGE
        ctx.lineWidth = 4.6
        ctx.stroke(shell)
        ctx.save()
        ctx.clip(shell)
        ctx.fillStyle = this.#vertical(ctx, 1280, 1400, [
            [0, 'rgba(24,24,27,0)'],
            [0.56, 'rgba(24,24,27,0.63)'],
            [0.84, 'rgba(24,24,27,0.71)'],
            [1, 'rgba(24,24,27,0.55)'],
        ])
        ctx.fillRect(1102, 1280, 548, 120)
        this.#radial(ctx, 1370, 1319, 245, 51, 'rgba(181,181,188,0.44)')
        this.#radial(ctx, 1115, 829, 44, 162, 'rgba(156,156,164,0.28)')
        this.#radial(ctx, 1118, 1200, 37, 152, 'rgba(173,173,182,0.24)')
        this.#radial(ctx, 1637, 797, 45, 146, 'rgba(156,156,165,0.23)')
        this.#radial(ctx, 1638, 1218, 49, 132, 'rgba(149,149,159,0.25)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1193, 671)
        ctx.lineTo(1559, 671)
        ctx.lineTo(1559, 1278)
        ctx.quadraticCurveTo(1559, 1317, 1518, 1317)
        ctx.lineTo(1234, 1317)
        ctx.quadraticCurveTo(1193, 1317, 1193, 1278)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1193, 1559, [
                [0, '#49494e'],
                [0.07, '#4c4c50'],
                [0.22, '#5c5c61'],
                [0.38, '#77777b'],
                [0.5, '#808084'],
                [0.63, '#69696f'],
                [0.78, '#49494f'],
                [0.93, '#37373e'],
                [1, '#2f2f36'],
            ]),
            METAL_EDGE,
            3.8
        )
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 679, 752, [
            [0, 'rgba(17,17,20,0.83)'],
            [0.35, 'rgba(24,24,27,0.55)'],
            [1, 'rgba(24,24,27,0)'],
        ])
        ctx.fillRect(1193, 679, 366, 73)
        ctx.fillStyle = this.#vertical(ctx, 1000, 1317, [
            [0, 'rgba(29,29,33,0)'],
            [0.69, 'rgba(29,29,33,0.28)'],
            [1, 'rgba(29,29,33,0.46)'],
        ])
        ctx.fillRect(1193, 1000, 366, 317)
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1188, 698)
        ctx.lineTo(1188, 1278)
        ctx.quadraticCurveTo(1188, 1321, 1233, 1321)
        ctx.lineTo(1519, 1321)
        ctx.quadraticCurveTo(1564, 1321, 1564, 1278)
        ctx.lineTo(1564, 699)
        this.#stroke(
            ctx,
            this.#horizontal(ctx, 1188, 1564, [
                [0, 'rgba(184,184,193,0.49)'],
                [0.32, 'rgba(197,197,205,0.29)'],
                [0.52, 'rgba(197,197,205,0.34)'],
                [1, 'rgba(173,173,184,0.16)'],
            ]),
            4
        )
        for (const [x, y] of [
            [1217, 710],
            [1536, 710],
            [1221, 1289],
            [1531, 1289],
        ])
            this.#screw(ctx, x, y)
    }

    #drawBonnet(ctx: DrawingContext): void {
        ctx.beginPath()
        ctx.moveTo(1115, 566)
        ctx.bezierCurveTo(1125, 507, 1159, 458, 1208, 439)
        ctx.bezierCurveTo(1232, 429, 1252, 430, 1270, 430)
        ctx.lineTo(1482, 430)
        ctx.bezierCurveTo(1503, 430, 1524, 429, 1546, 439)
        ctx.bezierCurveTo(1594, 459, 1626, 507, 1636, 566)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1115, 1636, [
                [0, '#525256'],
                [0.07, '#46464a'],
                [0.16, '#3c3c40'],
                [0.35, '#6c6c71'],
                [0.53, '#646469'],
                [0.75, '#39393e'],
                [0.9, '#2e2e32'],
                [1, '#59595f'],
            ]),
            METAL_EDGE,
            4.5
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1295, 438, 199, 37, 'rgba(210,210,219,0.55)')
        this.#radial(ctx, 1160, 512, 31, 56, 'rgba(150,150,163,0.28)')
        this.#radial(ctx, 1609, 509, 47, 67, 'rgba(140,140,153,0.23)')
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1173, 563)
        ctx.bezierCurveTo(1186, 517, 1206, 466, 1225, 456)
        ctx.quadraticCurveTo(1237, 448, 1272, 449)
        ctx.lineTo(1484, 449)
        ctx.quadraticCurveTo(1515, 449, 1525, 457)
        ctx.bezierCurveTo(1544, 468, 1565, 518, 1579, 563)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1173, 1579, [
                [0, '#49494e'],
                [0.15, '#6c6c71'],
                [0.36, '#95959b'],
                [0.48, '#88888e'],
                [0.61, '#6d6d72'],
                [0.8, '#525258'],
                [1, '#424247'],
            ]),
            METAL_EDGE,
            3.3
        )
        ctx.save()
        ctx.clip()
        this.#radial(ctx, 1311, 478, 194, 94, 'rgba(210,209,218,0.36)')
        ctx.fillStyle = this.#vertical(ctx, 450, 556, [
            [0, 'rgba(7,7,10,0.12)'],
            [0.35, 'rgba(7,7,10,0)'],
            [1, 'rgba(7,7,10,0.11)'],
        ])
        ctx.fillRect(1174, 449, 405, 113)
        ctx.restore()
        this.#screw(ctx, 1239, 478)
        this.#screw(ctx, 1514, 478)

        for (const x of [1082, 1376, 1670]) {
            this.#box(
                ctx,
                x - 22,
                543,
                44,
                155,
                6,
                this.#horizontal(ctx, x - 22, x + 22, [
                    [0, '#39393f'],
                    [0.15, '#66666d'],
                    [0.4, '#a7a7b1'],
                    [0.57, '#a0a0aa'],
                    [0.79, '#58585e'],
                    [1, '#2e2e34'],
                ]),
                3.8
            )
            this.#box(
                ctx,
                x - 19,
                673,
                38,
                25,
                2,
                this.#horizontal(ctx, x - 19, x + 19, [
                    [0, '#333339'],
                    [0.37, '#4c4c53'],
                    [0.76, '#404047'],
                    [1, '#25252a'],
                ]),
                2.7
            )
        }

        this.#drawLid(ctx, 563, 60)
        this.#drawLid(ctx, 623, 57)
    }

    #drawLid(ctx: DrawingContext, y: number, height: number): void {
        this.#box(
            ctx,
            1036,
            y,
            680,
            height,
            13,
            this.#horizontal(ctx, 1036, 1716, HOUSING_METAL),
            4.6
        )
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, y, y + height, [
            [0, 'rgba(215,215,226,0.42)'],
            [0.18, 'rgba(228,228,234,0.05)'],
            [0.52, 'rgba(24,24,27,0)'],
            [0.78, 'rgba(17,17,22,0.19)'],
            [0.87, 'rgba(17,17,22,0.52)'],
            [1, 'rgba(17,17,22,0.76)'],
        ])
        ctx.fillRect(1038, y + 1, 676, height - 2)
        ctx.restore()
        ctx.beginPath()
        ctx.moveTo(1047, y + 7)
        ctx.lineTo(1704, y + 7)
        this.#stroke(
            ctx,
            this.#horizontal(ctx, 1047, 1704, [
                [0, 'rgba(196,196,206,0.18)'],
                [0.29, 'rgba(213,212,222,0.53)'],
                [0.47, 'rgba(232,231,239,0.76)'],
                [0.71, 'rgba(213,212,222,0.29)'],
                [1, 'rgba(196,196,206,0.14)'],
            ]),
            2.8
        )
    }

    #drawHandwheel(ctx: DrawingContext): void {
        // The upright polished stem and the warmer forward facet of its hex nut.
        this.#box(
            ctx,
            1318,
            232,
            116,
            153,
            3,
            this.#horizontal(ctx, 1318, 1434, [
                [0, '#3f3f42'],
                [0.1, '#515155'],
                [0.22, '#6f6e72'],
                [0.42, '#c1bec1'],
                [0.51, '#a8a5a7'],
                [0.66, '#68676c'],
                [0.87, '#29292c'],
                [1, '#3d3d42'],
            ]),
            4.4
        )
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 243, 276, [
            [0, 'rgba(20,20,23,0.77)'],
            [1, 'rgba(20,20,23,0)'],
        ])
        ctx.fillRect(1319, 242, 114, 35)
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1267, 431)
        ctx.lineTo(1267, 396)
        ctx.quadraticCurveTo(1273, 381, 1287, 381)
        ctx.lineTo(1467, 381)
        ctx.quadraticCurveTo(1485, 385, 1485, 397)
        ctx.lineTo(1485, 431)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1267, 1485, [
                [0, '#5e5858'],
                [0.2, '#383638'],
                [0.31, '#7f6c64'],
                [0.48, '#a28a7c'],
                [0.62, '#9d8173'],
                [0.8, '#38373c'],
                [1, '#48484e'],
            ]),
            METAL_EDGE,
            4.4
        )
        ctx.beginPath()
        ctx.moveTo(1271, 395)
        ctx.bezierCurveTo(1284, 383, 1309, 383, 1328, 396)
        ctx.bezierCurveTo(1354, 381, 1397, 380, 1424, 396)
        ctx.bezierCurveTo(1442, 383, 1467, 381, 1481, 394)
        ctx.moveTo(1328, 396)
        ctx.lineTo(1328, 430)
        ctx.moveTo(1424, 396)
        ctx.lineTo(1424, 430)
        this.#stroke(
            ctx,
            this.#horizontal(ctx, 1271, 1481, [
                [0, '#8e8581'],
                [0.22, '#bfb0a9'],
                [0.45, '#f9e8dc'],
                [0.68, '#e8d5ca'],
                [1, '#858289'],
            ]),
            2.8
        )

        ctx.beginPath()
        ctx.moveTo(1100, 127)
        ctx.quadraticCurveTo(1104, 116, 1114, 115)
        ctx.bezierCurveTo(1183, 99, 1551, 93, 1638, 115)
        ctx.quadraticCurveTo(1654, 118, 1654, 129)
        ctx.lineTo(1654, 187)
        ctx.quadraticCurveTo(1653, 196, 1642, 201)
        ctx.bezierCurveTo(1589, 220, 1163, 220, 1111, 201)
        ctx.quadraticCurveTo(1098, 195, 1098, 187)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#vertical(ctx, 102, 216, [
                [0, '#b5b4b9'],
                [0.13, '#8c8b91'],
                [0.23, '#56565d'],
                [0.65, '#4d4c51'],
                [0.83, '#2f2e32'],
                [1, '#29282c'],
            ]),
            METAL_EDGE,
            4
        )
        ctx.beginPath()
        ctx.moveTo(1110, 199)
        ctx.bezierCurveTo(1187, 221, 1564, 220, 1643, 199)
        ctx.bezierCurveTo(1635, 178, 1123, 177, 1110, 199)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1110, 1643, [
                [0, '#343337'],
                [0.22, '#272629'],
                [0.46, '#3d3c3f'],
                [0.68, '#2b2a2e'],
                [1, '#302f32'],
            ]),
            METAL_EDGE,
            3
        )

        ctx.beginPath()
        ctx.moveTo(1348, 119)
        ctx.lineTo(1404, 119)
        ctx.lineTo(1404, 170)
        ctx.lineTo(1348, 170)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1348, 1404, [
                [0, '#857b77'],
                [0.37, '#ac9e94'],
                [0.62, '#b9a99d'],
                [1, '#6f696b'],
            ]),
            '#d2c3ba',
            2.6
        )

        this.#drawFacet(ctx, false)
        ctx.save()
        ctx.translate(MIRROR_X, 0)
        ctx.scale(-1, 1)
        this.#drawFacet(ctx, true)
        ctx.restore()

        ctx.beginPath()
        ctx.moveTo(1297, 185)
        ctx.lineTo(1455, 185)
        ctx.lineTo(1455, 238)
        ctx.bezierCurveTo(1455, 257, 1297, 257, 1297, 238)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(ctx, 1297, 1455, [
                [0, '#29292d'],
                [0.14, '#444449'],
                [0.4, '#5c5c61'],
                [0.58, '#424247'],
                [0.81, '#252529'],
                [1, '#3e3e43'],
            ]),
            METAL_EDGE,
            4.1
        )
        ctx.save()
        ctx.clip()
        ctx.fillStyle = this.#vertical(ctx, 185, 244, [
            [0, 'rgba(12,12,17,0.45)'],
            [0.52, 'rgba(12,12,17,0)'],
            [0.86, 'rgba(165,164,174,0.16)'],
            [1, 'rgba(12,12,17,0.43)'],
        ])
        ctx.fillRect(1298, 185, 156, 62)
        this.#radial(ctx, 1360, 225, 58, 25, 'rgba(167,165,173,0.30)')
        ctx.restore()
    }

    #drawFacet(ctx: DrawingContext, mirrored: boolean): void {
        ctx.beginPath()
        ctx.moveTo(1142, 124)
        ctx.lineTo(1155, 114)
        ctx.bezierCurveTo(1212, 111, 1297, 108, 1334, 108)
        ctx.lineTo(1348, 119)
        ctx.lineTo(1348, 170)
        ctx.lineTo(1333, 182)
        ctx.bezierCurveTo(1270, 183, 1202, 185, 1159, 189)
        ctx.lineTo(1142, 178)
        ctx.closePath()
        this.#paint(
            ctx,
            this.#horizontal(
                ctx,
                1142,
                1348,
                mirrored
                    ? [
                          [0, '#66666e'],
                          [0.11, '#35353b'],
                          [0.3, '#3d3d43'],
                          [0.6, '#57575d'],
                          [0.83, '#4c4c53'],
                          [1, '#36363c'],
                      ]
                    : [
                          [0, '#66666e'],
                          [0.1, '#414147'],
                          [0.36, '#64646a'],
                          [0.7, '#929297'],
                          [0.85, '#85858c'],
                          [1, '#57575f'],
                      ]
            ),
            '#8e8b8d',
            2.4
        )
        ctx.beginPath()
        ctx.moveTo(1144, 123)
        ctx.lineTo(1156, 115)
        ctx.bezierCurveTo(1212, 111, 1297, 108, 1334, 109)
        ctx.lineTo(1348, 119)
        ctx.lineTo(1348, 168)
        this.#stroke(ctx, 'rgba(238,230,229,0.42)', 2)
    }

    #box(
        ctx: DrawingContext,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fill: CanvasGradient,
        line: number
    ): void {
        ctx.beginPath()
        ctx.roundRect(x, y, width, height, radius)
        this.#paint(ctx, fill, METAL_EDGE, line)
    }

    #oval(
        ctx: DrawingContext,
        x: number,
        y: number,
        rx: number,
        ry: number,
        fill: string | CanvasGradient,
        line: number
    ): void {
        ctx.beginPath()
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        this.#paint(ctx, fill, METAL_EDGE, line)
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

export interface GearedValveBlock extends OwnOptionAccessors<
    GearedValveBlockOptions,
    PipeJoinOptions
> {}
