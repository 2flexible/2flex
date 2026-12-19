import {
    rotateCordinatesByRadian,
    type OwnOptionAccessors,
} from '@2flexible/2flex'
import {
    PipeJoinBlock,
    type PipeJoinOptions,
    pipePortPreview,
    type PipeConnection,
    type PipeFinish,
    type PipeFlange,
    type PipePoint,
    type PipePortBlock,
    type PipeSide,
} from '../utilities/PipeEndpoints'
import { drawBeveledPipeFlange } from '../utilities/PipeFittingDrawing'

/** One of the two flanged ends of a pipe. */
export type StraightPipeSide = PipeSide
export type StraightPipePoint = PipePoint
export type StraightPipeFlange = PipeFlange
export type StraightPipeTarget = PipePortBlock
export type StraightPipeConnection = PipeConnection

/** Appearance of the pipe body and its flanges. */
export type StraightPipeFinish = PipeFinish

export interface StraightPipeBlockOptions extends PipeJoinOptions {
    /** The pipe finish. Water flow shows the animated cutaway. */
    finish?: StraightPipeFinish
    /** Position of the water flow within its animation cycle. */
    phase?: number
    /** Duration in milliseconds of the water flow cycle. */
    flowDuration?: number
    /** Shows highlights only while previewing a possible join. */
    showPorts?: boolean
    /** Preview brightness adjustment from -1 to 1 for the left flange. */
    leftFlangeHighlightIntensity?: number
    /** Preview brightness adjustment from -1 to 1 for the right flange. */
    rightFlangeHighlightIntensity?: number
    /** Stable identity for restoring references to this pipe. */
    endpointId?: string
}

const DESIGN_LEFT = 110
const DESIGN_TOP = 530
const DESIGN_WIDTH = 2534
const DESIGN_HEIGHT = 470
const DEFAULT_WIDTH = 480
const DEFAULT_HEIGHT = 89
const DEFAULT_FLOW_DURATION = 5800
const OUTLINE = '#15151b'

const WINDOW_LEFT = 329
const WINDOW_RIGHT = 2421
const WINDOW_TOP = 625
const WINDOW_BOTTOM = 907
const SURFACE_Y = 755
const WAVE_LENGTH = 625
const WAVE_HEIGHT = 14

type DrawingContext = OffscreenCanvasRenderingContext2D
type GradientStop = [offset: number, color: string]

const STEEL: GradientStop[] = [
    [0, '#29292f'],
    [0.11, '#37373f'],
    [0.27, '#5a5a64'],
    [0.45, '#42424b'],
    [0.71, '#2b2b33'],
    [0.84, '#25252c'],
    [0.96, '#383840'],
    [1, '#303037'],
]
const SOLID_STEEL: GradientStop[] = [
    [0, 61],
    [0.07, 88],
    [0.14, 122],
    [0.19, 161],
    [0.25, 189],
    [0.31, 159],
    [0.4, 121],
    [0.51, 101],
    [0.63, 73],
    [0.76, 43],
    [0.85, 56],
    [0.96, 75],
    [1, 61],
].map(([offset, gray]) => {
    const channel = gray.toString(16).padStart(2, '0')
    const blue = (gray + 4).toString(16).padStart(2, '0')
    return [offset, `#${channel}${channel}${blue}`]
})
/** Draws a straight pipe with two bolted flanges and an optional water cutaway. */
export class StraightPipeBlock extends PipeJoinBlock<StraightPipeBlockOptions> {
    #animation?: string
    #flowing = false
    #grain?: CanvasPattern

    constructor(options: StraightPipeBlockOptions) {
        super(options)

        this.addProperty('leftFlangeHighlightIntensity', undefined)
        this.addProperty('rightFlangeHighlightIntensity', undefined)

        this.addProperty('phase', 0)
        this.addProperty('flowDuration', DEFAULT_FLOW_DURATION)
        this.addProperty<StraightPipeBlock, StraightPipeFinish>(
            'finish',
            'current',
            false,
            (block: StraightPipeBlock, finish) =>
                block.#setFlowing(finish === 'water-flow')
        )
        if (this.options.get('width') === undefined) this.width(DEFAULT_WIDTH)
        if (this.options.get('height') === undefined)
            this.height(DEFAULT_HEIGHT)
        this.phase(options.phase ?? 0)
        this.flowDuration(options.flowDuration ?? DEFAULT_FLOW_DURATION)
        this.finish(options.finish ?? 'current')
    }

    /** Returns the center of an end flange in canvas coordinates. */
    pipePort(side: StraightPipeSide): StraightPipePoint {
        return this.#nativePort(side)
    }

    /** Returns the end flange's center and outward angle in canvas coordinates. */
    pipeFlange(side: StraightPipeSide): StraightPipeFlange {
        const left = this.#nativePort('left')
        const right = this.#nativePort('right')
        const angle = Math.atan2(right.y - left.y, right.x - left.x)
        return {
            ...(side === 'left' ? left : right),
            angle: side === 'left' ? angle + Math.PI : angle,
        }
    }

    #nativePort(side: StraightPipeSide): StraightPipePoint {
        const x = this.x() + (side === 'left' ? 0 : this.width())
        const y = this.y() + this.height() / 2
        const centerX = this.rotationCenterX() ?? this.x() + this.width() / 2
        const centerY = this.rotationCenterY() ?? y
        return rotateCordinatesByRadian(
            this.horizontalFlip() ? 2 * centerX - x : x,
            this.verticalFlip() ? 2 * centerY - y : y,
            centerX,
            centerY,
            this.__rotation()
        )
    }

    init(): void {
        this.#restoreLegacyAxis()
        super.init()
    }

    #restoreLegacyAxis(): void {
        // Older snapshots stored an independent visual axis. Convert it once
        // to native dimensions and discard the obsolete editing properties.
        const left = this.getOptionCurrent<PipePoint>('freeLeft')
        const right = this.getOptionCurrent<PipePoint>('freeRight')
        const hasLegacyAxis =
            left &&
            right &&
            [left.x, left.y, right.x, right.y].every(Number.isFinite)
        if (hasLegacyAxis) {
            const width = Math.hypot(right.x - left.x, right.y - left.y)
            if (width > 0) {
                this.width(width)
                this.x((left.x + right.x - width) / 2)
                this.y((left.y + right.y - this.height()) / 2)
                this.rotate(Math.atan2(right.y - left.y, right.x - left.x))
                this.rotationCenter('self')
                this.rotationCenterX((left.x + right.x) / 2)
                this.rotationCenterY((left.y + right.y) / 2)
                this.horizontalFlip(false)
                this.verticalFlip(false)
                for (const key of [
                    'cornerTopLeft',
                    'cornerTopRight',
                    'cornerBottomLeft',
                    'cornerBottomRight',
                ])
                    this.setOptionCurrent(key, undefined)
            }
        }
        for (const key of ['freeLeft', 'freeRight', 'editableEndpoints']) {
            this.options.delete(key)
            this.initOptions.delete(key)
        }
    }

    draw(): void {
        super.draw()
        const context = this.context
        if (!context) return

        const width = this.width()
        const height = this.height()
        if (width <= 0 || height <= 0) return

        const finish = this.finish()
        const solid = finish === 'solid-metal'
        context.save()
        context.translate(this.x(), this.y())
        context.scale(width / DESIGN_WIDTH, height / DESIGN_HEIGHT)
        context.translate(-DESIGN_LEFT, -DESIGN_TOP)
        context.lineJoin = 'round'
        this.#drawBody(context, solid)
        this.#drawFlange(context, 'left', solid)
        this.#drawFlange(context, 'right', solid)
        if (finish === 'water-flow') this.#drawWater(context)
        context.restore()
    }

    #setFlowing(flowing: boolean): void {
        if (flowing === this.#flowing) return
        this.#flowing = flowing

        if (this.#animation) {
            if (flowing) this.animationStart(this.#animation)
            else this.animationStop(this.#animation)
            return
        }

        const phase = this.#normalizedPhase()
        const duration = this.flowDuration()
        this.#animation = this.animate({
            phase: [phase, phase + 1],
            duration:
                Number.isFinite(duration) && duration > 0
                    ? duration
                    : DEFAULT_FLOW_DURATION,
            iterations: Infinity,
            easing: 'linear',
            autoStart: true,
        })
    }

    #normalizedPhase(): number {
        const phase = this.phase()
        return Number.isFinite(phase) ? phase - Math.floor(phase) : 0
    }

    #drawBody(context: DrawingContext, solid: boolean): void {
        context.beginPath()
        context.rect(242, 592, 2269, 346)
        this.#paint(
            context,
            this.#verticalGradient(
                context,
                592,
                938,
                solid ? SOLID_STEEL : STEEL
            ),
            4.5
        )
        if (!solid) return

        context.save()
        context.clip()
        context.save()
        context.translate(1135, 680)
        context.scale(880, 55)
        const sheen = context.createRadialGradient(0, 0, 0, 0, 0, 1)
        sheen.addColorStop(0, 'rgba(229, 227, 235, 0.24)')
        sheen.addColorStop(1, 'transparent')
        context.fillStyle = sheen
        context.fillRect(-1, -1, 2, 2)
        context.restore()

        this.#grain ??= this.#createGrain(context)
        if (this.#grain) {
            context.fillStyle = this.#grain
            context.fillRect(242, 592, 2269, 346)
        }
        context.restore()
    }

    #createGrain(context: DrawingContext): CanvasPattern | undefined {
        const tile = new OffscreenCanvas(96, 96)
        const tileContext = tile.getContext('2d')
        if (!tileContext) return
        const pixels = tileContext.createImageData(tile.width, tile.height)
        let seed = 13259
        for (let index = 0; index < pixels.data.length; index += 4) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
            const gray = seed & 128 ? 255 : 0
            pixels.data[index] = gray
            pixels.data[index + 1] = gray
            pixels.data[index + 2] = gray
            pixels.data[index + 3] = (seed >>> 24) * 0.06
        }
        tileContext.putImageData(pixels, 0, 0)
        return context.createPattern(tile, 'repeat') ?? undefined
    }

    #drawFlange(
        context: DrawingContext,
        side: StraightPipeSide,
        solid: boolean
    ): void {
        const left = side === 'left'
        const preview = this.showPorts() && pipePortPreview(this, side)
        const intensity = left
            ? this.leftFlangeHighlightIntensity()
            : this.rightFlangeHighlightIntensity()
        drawBeveledPipeFlange(
            context,
            {
                x: left ? 113 : 2641,
                y: 765,
                angle: left ? Math.PI : 0,
                half: 232,
                depth: 140,
                neckHalf: 173,
            },
            solid ? SOLID_STEEL : STEEL,
            left ? -1 : 1,
            preview ? (intensity ?? (preview === 'target' ? 0.38 : 0.28)) : 0,
            solid ? SOLID_STEEL : undefined
        )
    }

    #drawWater(context: DrawingContext): void {
        const opening = new Path2D(
            'M 405 625 H 2348 L 2421 764 L 2348 907 H 405 L 329 764 Z'
        )
        const phase = this.#normalizedPhase()
        const angle = phase * Math.PI * 2
        const wave = (x: number) => {
            const distance = ((x - WINDOW_LEFT) / WAVE_LENGTH) * Math.PI
            return (
                SURFACE_Y +
                WAVE_HEIGHT * Math.sin(distance * 2 - angle * 2) +
                WAVE_HEIGHT * 0.44 * Math.sin(distance * 3.3 - angle * 3 + 1)
            )
        }
        const meniscus = this.#sampleSurface(wave)
        const liquid = new Path2D(meniscus)
        liquid.lineTo(WINDOW_RIGHT, WINDOW_BOTTOM + 40)
        liquid.lineTo(WINDOW_LEFT, WINDOW_BOTTOM + 40)
        liquid.closePath()

        context.save()
        context.clip(opening)
        context.fillStyle = this.#verticalGradient(
            context,
            WINDOW_TOP,
            WINDOW_BOTTOM,
            [
                [0, '#11171f'],
                [0.38, '#263741'],
                [0.64, '#344953'],
                [1, '#141e2a'],
            ]
        )
        context.fill(opening)
        context.fillStyle = this.#verticalGradient(
            context,
            WINDOW_TOP,
            WINDOW_BOTTOM,
            [
                [0, '#619cad'],
                [0.38, '#4c9fbe'],
                [0.62, '#308ab4'],
                [0.83, '#267ca8'],
                [1, '#235881'],
            ]
        )
        context.fill(liquid)

        context.save()
        context.clip(liquid)
        this.#drawCurrents(context, wave, phase)
        context.restore()

        context.strokeStyle = '#8fdaf16b'
        context.lineWidth = 15
        context.stroke(meniscus)
        context.strokeStyle = '#d6f6ffbb'
        context.lineWidth = 4
        context.stroke(meniscus)
        context.restore()

        context.strokeStyle = '#191a20'
        context.lineWidth = 15
        context.stroke(opening)
        context.strokeStyle = this.#verticalGradient(
            context,
            WINDOW_TOP,
            WINDOW_BOTTOM,
            [
                [0, '#555660'],
                [0.24, '#757884'],
                [0.48, '#454d58'],
                [0.77, '#2b3440'],
                [1, '#555b65'],
            ]
        )
        context.lineWidth = 6
        context.stroke(opening)
    }

    #drawCurrents(
        context: DrawingContext,
        wave: (x: number) => number,
        phase: number
    ): void {
        const angle = phase * Math.PI * 2
        context.lineCap = 'round'
        for (let index = 0; index < 5; index++) {
            const depth = 16 + index * 27
            const ribbon = this.#sampleSurface(
                (x) =>
                    wave(x) +
                    depth +
                    (16 + index * 3) *
                        Math.sin(
                            ((x - WINDOW_LEFT) * Math.PI) /
                                (WAVE_LENGTH * 0.68) -
                                angle * (2 + (index % 2)) +
                                index
                        )
            )
            context.lineWidth = 12 + index * 5
            context.strokeStyle = index % 2 ? '#c6f3ff24' : '#5bebff32'
            context.stroke(ribbon)
        }
        const alpha = context.globalAlpha
        for (let index = 0; index < 11; index++) {
            const progress =
                (index * 0.61803398875 + phase * (1 + (index % 2))) % 1
            const x = WINDOW_LEFT + (WINDOW_RIGHT - WINDOW_LEFT) * progress
            const depth =
                (WINDOW_BOTTOM - SURFACE_Y) * (0.11 + (index % 4) * 0.15)
            const y = wave(x) + depth + Math.sin(angle + index) * 10
            context.fillStyle = index % 3 ? '#daf5ff80' : '#8fdef3a0'
            // Fade bubbles near the edges so re-entering at the inlet is continuous.
            context.globalAlpha = alpha * Math.sin(Math.PI * progress)
            context.beginPath()
            context.ellipse(
                x,
                y,
                4 + (index % 4) * 2,
                2.5 + (index % 3) * 1.25,
                -0.18,
                0,
                Math.PI * 2
            )
            context.fill()
        }
    }

    #sampleSurface(heightAt: (x: number) => number): Path2D {
        const path = new Path2D()
        const width = WINDOW_RIGHT - WINDOW_LEFT
        const steps = Math.ceil(width / 10)
        path.moveTo(WINDOW_LEFT, heightAt(WINDOW_LEFT))
        for (let step = 1; step <= steps; step++) {
            const x = WINDOW_LEFT + (width * step) / steps
            path.lineTo(x, heightAt(x))
        }
        return path
    }

    #verticalGradient(
        context: DrawingContext,
        top: number,
        bottom: number,
        stops: GradientStop[]
    ): CanvasGradient {
        return this.#gradient(context, 0, top, 0, bottom, stops)
    }

    #gradient(
        context: DrawingContext,
        fromX: number,
        fromY: number,
        toX: number,
        toY: number,
        stops: GradientStop[]
    ): CanvasGradient {
        const gradient = context.createLinearGradient(fromX, fromY, toX, toY)
        for (const [offset, color] of stops)
            gradient.addColorStop(offset, color)
        return gradient
    }

    #paint(
        context: DrawingContext,
        fill: string | CanvasGradient,
        lineWidth: number
    ): void {
        context.fillStyle = fill
        context.fill()
        context.strokeStyle = OUTLINE
        context.lineWidth = lineWidth
        context.stroke()
    }
}

export interface StraightPipeBlock extends OwnOptionAccessors<
    StraightPipeBlockOptions,
    PipeJoinOptions
> {}
