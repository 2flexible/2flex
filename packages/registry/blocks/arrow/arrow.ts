import {
    ShapeBlock,
    type ShapeBlockOptions,
    type ColorType,
    type OwnOptionAccessors,
} from '@2flexible/2flex'

/** Coordinates are fractions of the block's width and height. */
export interface ArrowBlockOptions extends ShapeBlockOptions {
    startX?: number
    startY?: number
    endX?: number
    endY?: number
    /** Set both control points for a cubic curve. */
    control1X?: number
    control1Y?: number
    control2X?: number
    control2Y?: number
    strokeColor?: ColorType
    strokeWidth?: number
    headLength?: number
    headAngle?: number
    label?: string
    labelColor?: ColorType
    labelSize?: number
}

/** A scalable straight or curved arrow with an optional midpoint label. */
export class ArrowBlock extends ShapeBlock<ArrowBlockOptions> {
    constructor(options: ArrowBlockOptions) {
        super({ width: 160, height: 64, ...options })
        this.addProperty('startX', 0.06)
        this.addProperty('startY', 0.5)
        this.addProperty('endX', 0.94)
        this.addProperty('endY', 0.5)
        this.addProperty('control1X', undefined)
        this.addProperty('control1Y', undefined)
        this.addProperty('control2X', undefined)
        this.addProperty('control2Y', undefined)
        this.addProperty('strokeColor', '#2563eb')
        this.addProperty('strokeWidth', 2)
        this.addProperty('headLength', 10)
        this.addProperty('headAngle', 0.55)
        this.addProperty('label', '')
        this.addProperty('labelColor', undefined)
        this.addProperty('labelSize', 13)
    }

    draw() {
        const ctx = this.context
        if (!ctx) return
        const x = this.startX() * this.width()
        const y = this.startY() * this.height()
        const endX = this.endX() * this.width()
        const endY = this.endY() * this.height()
        const a = (this.control1X() ?? this.startX()) * this.width()
        const b = (this.control1Y() ?? this.startY()) * this.height()
        const c = (this.control2X() ?? this.endX()) * this.width()
        const d = (this.control2Y() ?? this.endY()) * this.height()
        const length = Math.max(0, this.headLength())
        const angle = Math.atan2(endY - d, endX - c)
        const tangent =
            endX === c && endY === d ? Math.atan2(endY - b, endX - a) : angle

        ctx.save()
        ctx.translate(this.x(), this.y())
        ctx.strokeStyle = this.strokeColor()
        ctx.lineWidth = this.strokeWidth()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.bezierCurveTo(a, b, c, d, endX, endY)
        for (const side of [-1, 1]) {
            const direction = tangent + side * this.headAngle()
            ctx.moveTo(endX, endY)
            ctx.lineTo(
                endX - length * Math.cos(direction),
                endY - length * Math.sin(direction)
            )
        }
        ctx.stroke()
        if (this.label()) {
            ctx.font = this.labelSize() + 'px system-ui, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'bottom'
            ctx.fillStyle = this.labelColor() ?? this.strokeColor()
            ctx.fillText(
                String(this.label()),
                (x + 3 * a + 3 * c + endX) / 8,
                (y + 3 * b + 3 * d + endY) / 8 - 5
            )
        }
        ctx.restore()
    }
}

export interface ArrowBlock extends OwnOptionAccessors<
    ArrowBlockOptions,
    ShapeBlockOptions
> {}
