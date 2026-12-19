import { type ShapeBlockOptions } from '@2flexible/2flex'
import {
    PipeFittingBlock,
    type PipeFittingGeometry,
    type PipeFittingOptions,
} from '../utilities/PipeFittingBlock'
import {
    pipeGradient,
    type GradientStop,
} from '../utilities/PipeFittingDrawing'

export interface YBranchBlockOptions
    extends ShapeBlockOptions, PipeFittingOptions {
    /** Preview brightness by flange, from -1 to 1. */
    flangeHighlightIntensity?: Partial<
        Record<'left' | 'right' | 'bottom', number>
    >
}

const GEOMETRY = {
    bounds: { x: 595, y: 55, width: 1564, height: 1420 },
    flanges: {
        left: {
            x: 822,
            y: 275,
            angle: -Math.PI * 0.75,
            half: 309,
            depth: 160,
            neckHalf: 250,
        },
        right: {
            x: 1931,
            y: 275,
            angle: -Math.PI / 4,
            half: 309,
            depth: 160,
            neckHalf: 250,
        },
        bottom: {
            x: 1377,
            y: 1472,
            angle: Math.PI / 2,
            half: 312,
            depth: 178,
            neckHalf: 235,
            direction: -1,
        },
    },
    lighting: { start: [780, 400], end: [1865, 1250] },
    solidBodyIncludesNecks: true,
    water: {
        opening:
            'M849 554 L1067 333 L1166 366 L1377 590 L1589 366 L1687 333 L1905 554 L1861 640 C1595 870 1538 1049 1538 1209 L1377 1277 L1217 1209 C1213 1047 1159 869 894 641 Z',
        bounds: { left: 849, top: 333, right: 1905, bottom: 1277 },
        level: 700,
        current: [1069, 671, 1206, 832, 1415, 907, 1384, 1247],
    },
} satisfies PipeFittingGeometry

/** Draws a flanged Y branch with an optional animated water cutaway. */
export class YBranchBlock extends PipeFittingBlock {
    #body = new Path2D(
        'M736 562 L1088 207 C1196 315 1299 407 1362 484 Q1376 503 1392 484 C1450 412 1559 309 1665 207 L2018 561 C1928 652 1834 726 1767 815 C1661 950 1600 1090 1612 1298 H1142 C1150 1099 1093 944 988 815 C910 720 811 638 736 562 Z'
    )

    #solidBody = new Path2D(
        'M701 527 L1053 172 L1088 207 C1196 315 1299 407 1362 484 Q1376 503 1392 484 C1450 412 1559 309 1665 207 L1700 172 L2053 526 L2018 561 C1928 652 1834 726 1767 815 C1661 950 1600 1090 1612 1298 V1371 H1142 V1298 C1150 1099 1093 944 988 815 C910 720 811 638 736 562 Z'
    )

    constructor(options: YBranchBlockOptions) {
        super(options, GEOMETRY)
    }

    drawFittingBody(
        context: OffscreenCanvasRenderingContext2D,
        stops: GradientStop[]
    ): void {
        if (this.finish() === 'solid-metal') {
            this.#drawSolidBody(context)
            return
        }
        if (this.finish() === 'current') {
            this.#drawBlackBody(context)
            return
        }
        context.fillStyle = pipeGradient(
            context,
            ...GEOMETRY.lighting.start,
            ...GEOMETRY.lighting.end,
            stops
        )
        context.fill(this.#body)
        context.strokeStyle = '#15151b'
        context.lineWidth = 4
        context.stroke(this.#body)

        context.save()
        context.clip(this.#body)
        this.#sheen(context, 1145, 680, -0.72)
        this.#sheen(context, 1594, 492, 0.78)
        this.#sheen(context, 1270, 1130, 0)
        context.restore()
    }

    #drawBlackBody(context: OffscreenCanvasRenderingContext2D): void {
        context.fillStyle = pipeGradient(context, 0, 240, 0, 1298, [
            [0, '#27272a'],
            [0.43, '#29292e'],
            [0.75, '#242429'],
            [1, '#2b2b2f'],
        ])
        context.fill(this.#body)

        context.save()
        context.clip(this.#body)
        const scale = Math.hypot(
            context.getTransform().a,
            context.getTransform().b
        )
        context.lineCap = 'round'
        context.filter = `blur(${66 * scale}px)`
        context.strokeStyle = 'rgba(12, 12, 15, 0.46)'
        context.lineWidth = 190
        context.stroke(new Path2D('M1376 436 C1371 557 1362 649 1352 771'))
        context.stroke(new Path2D('M1888 497 C1716 665 1538 901 1525 1298'))

        context.strokeStyle = 'rgba(114, 113, 122, 0.32)'
        context.lineWidth = 226
        const leftArm = new Path2D('M909 451 C1008 535 1111 671 1200 856')
        const rightArm = new Path2D('M1755 375 C1646 462 1514 604 1452 759')
        context.stroke(leftArm)
        context.stroke(rightArm)

        context.filter = `blur(${42 * scale}px)`
        context.strokeStyle = pipeGradient(context, 0, 350, 0, 1298, [
            [0, 'rgba(165, 163, 170, 0)'],
            [0.39, 'rgba(165, 163, 170, 0.04)'],
            [0.73, 'rgba(173, 172, 179, 0.26)'],
            [1, 'rgba(182, 180, 188, 0.40)'],
        ])
        context.lineWidth = 102
        context.stroke(new Path2D('M1073 658 C1207 795 1240 996 1256 1298'))

        context.strokeStyle = pipeGradient(context, 0, 320, 0, 770, [
            [0, 'rgba(161, 158, 166, 0.26)'],
            [0.48, 'rgba(159, 157, 166, 0.21)'],
            [1, 'rgba(159, 157, 166, 0)'],
        ])
        context.lineWidth = 111
        context.stroke(rightArm)
        context.restore()

        context.strokeStyle = '#15151b'
        context.lineWidth = 4
        context.stroke(this.#body)
    }

    #drawSolidBody(context: OffscreenCanvasRenderingContext2D): void {
        context.fillStyle = pipeGradient(context, 0, 235, 0, 1298, [
            [0, '#393a3d'],
            [0.34, '#363639'],
            [0.7, '#303134'],
            [1, '#313236'],
        ])
        context.fill(this.#solidBody)

        context.save()
        context.clip(this.#solidBody)
        const leftToStem = new Path2D(
            'M822 356 C958 493 1144 671 1230 847 C1289 1000 1277 1204 1276 1375'
        )
        const rightArm = new Path2D(
            'M1740 297 C1600 413 1507 534 1459 659 C1420 761 1418 830 1397 867'
        )
        const scale = Math.hypot(
            context.getTransform().a,
            context.getTransform().b
        )
        context.lineCap = 'round'

        context.filter = `blur(${57 * scale}px)`
        context.strokeStyle = 'rgba(154, 154, 161, 0.50)'
        context.lineWidth = 239
        context.stroke(leftToStem)
        context.stroke(rightArm)

        context.filter = `blur(${28 * scale}px)`
        context.strokeStyle = pipeGradient(context, 0, 350, 0, 1298, [
            [0, 'rgba(208, 207, 210, 0.12)'],
            [0.3, 'rgba(208, 207, 210, 0.24)'],
            [0.68, 'rgba(209, 209, 213, 0.45)'],
            [1, 'rgba(219, 218, 221, 0.57)'],
        ])
        context.lineWidth = 76
        context.stroke(leftToStem)
        context.strokeStyle = pipeGradient(context, 0, 330, 0, 850, [
            [0, 'rgba(214, 214, 218, 0.42)'],
            [0.42, 'rgba(205, 205, 211, 0.33)'],
            [1, 'rgba(200, 200, 207, 0)'],
        ])
        context.stroke(rightArm)
        context.restore()

        context.strokeStyle = '#15151b'
        context.lineWidth = 4
        context.stroke(this.#solidBody)
    }

    #sheen(
        context: OffscreenCanvasRenderingContext2D,
        x: number,
        y: number,
        rotation: number
    ): void {
        context.save()
        context.translate(x, y)
        context.rotate(rotation)
        context.scale(140, 365)
        const highlight = context.createRadialGradient(0, 0, 0, 0, 0, 1)
        highlight.addColorStop(0, 'rgba(174, 172, 182, 0.28)')
        highlight.addColorStop(1, 'transparent')
        context.fillStyle = highlight
        context.fillRect(-1, -1, 2, 2)
        context.restore()
    }
}
