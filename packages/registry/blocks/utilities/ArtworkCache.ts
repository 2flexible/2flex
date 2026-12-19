import { type ShapeBlock } from '@2flexible/2flex'

interface DrawingBounds {
    x: number
    y: number
    width: number
    height: number
}

interface StaticLayer {
    canvas: OffscreenCanvas
    scaleX: number
    scaleY: number
    revision: string
}

const cache = new WeakMap<ShapeBlock, Map<string, StaticLayer>>()

/** Reuses static artwork at the current tile density. */
export function drawStaticLayer(
    block: ShapeBlock,
    context: OffscreenCanvasRenderingContext2D,
    key: string,
    { x, y, width, height }: DrawingBounds,
    draw: (context: OffscreenCanvasRenderingContext2D) => void,
    revision = ''
): void {
    let layers = cache.get(block)
    if (!layers) {
        layers = new Map()
        cache.set(block, layers)
    }
    const { a, b, c, d } = context.getTransform()
    const scaleX = Math.hypot(a, b)
    const scaleY = Math.hypot(c, d)
    const rasterWidth = Math.ceil(width * scaleX) + 4
    const rasterHeight = Math.ceil(height * scaleY) + 4
    if (rasterWidth * rasterHeight > 4_000_000 || !scaleX || !scaleY) {
        draw(context)
        return
    }

    let layer = layers.get(key)
    if (
        layer?.scaleX !== scaleX ||
        layer.scaleY !== scaleY ||
        layer.revision !== revision
    ) {
        const canvas = new OffscreenCanvas(rasterWidth, rasterHeight)
        const artwork = canvas.getContext('2d')
        if (!artwork) {
            draw(context)
            return
        }
        artwork.setTransform(
            scaleX,
            0,
            0,
            scaleY,
            2 - x * scaleX,
            2 - y * scaleY
        )
        draw(artwork)
        layer = { canvas, scaleX, scaleY, revision }
        layers.set(key, layer)
    }

    context.drawImage(
        layer.canvas,
        x - 2 / scaleX,
        y - 2 / scaleY,
        rasterWidth / scaleX,
        rasterHeight / scaleY
    )
}
