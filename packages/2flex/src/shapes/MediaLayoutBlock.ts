import { type DrawFunc, type ShapeBlockOptions } from '../ShapeBlock'
import { ShapeBlock } from '../ShapeBlock'
import { type OwnOptionAccessors, type ResolvedAs } from '../BaseBlock'
import { type RelativeType } from '../types'

type ObjectFit = 'contain' | 'cover' | 'fill' | 'scale-down'
type Repeat = number | 'fill'

export interface MediaLayoutBlockOptions extends ShapeBlockOptions {
    /** The source drawn inside the block. */
    source: ResolvedAs<
        string | CanvasImageSource,
        string | CanvasImageSource | undefined
    >
    /** Horizontal sampling offset in the source. Defaults to 0. Cover fitting computes its own offset. */
    clipX?: RelativeType
    /** Vertical sampling offset in the source. Defaults to 0. Cover fitting computes its own offset. */
    clipY?: RelativeType
    /** Requested source sampling width. Fitting can recalculate it, and tiling uses the remaining source width. */
    clipWidth?: RelativeType
    /** Requested source sampling height. Fitting can recalculate it, and tiling uses the remaining source height. */
    clipHeight?: RelativeType
    /**
     * Fits the source within the block using `contain`, `cover`, `fill` or
     * `scale-down` (default). Tiling takes precedence when either repeat option
     * is set.
     */
    objectFit?: ObjectFit
    /**
     * Horizontal tiling. A positive tile count divides the block width into
     * equal tiles. Use `'fill'` to draw whole source-sized tiles where they fit.
     * An unset axis uses the full block width.
     */
    repeatX?: Repeat
    /**
     * Vertical tiling. A positive tile count divides the block height into
     * equal tiles. Use `'fill'` to draw whole source-sized tiles where they fit.
     * An unset axis uses the full block height.
     */
    repeatY?: Repeat
}

const DEFAULT_OBJECT_FIT: ObjectFit = 'scale-down'

export class MediaLayoutBlock<
    T extends MediaLayoutBlockOptions = MediaLayoutBlockOptions,
> extends ShapeBlock<T> {
    mediaSource?: CanvasImageSource

    constructor(options: MediaLayoutBlockOptions) {
        super(options as T)
        this.#defineProperties()
    }

    set(options: T): void {
        super.set(options)
    }

    #defineProperties() {
        this.addProperty('source', undefined)
        this.addProperty('repeatX', undefined)
        this.addProperty('repeatY', undefined)
        this.addProperty('clipX', 0)
        this.addProperty('clipY', 0)
        this.addProperty('clipWidth', undefined)
        this.addProperty('clipHeight', undefined)
        this.addProperty('objectFit', DEFAULT_OBJECT_FIT)
    }

    draw(_func?: DrawFunc): void {
        this.__drawMedia()
    }

    __drawMedia() {
        const mediaSource = this.mediaSource
        const context = this.context
        if (!mediaSource || !context) return
        if (!this.#isDrawable(mediaSource)) return
        const fit = this.objectFit()
        const x = this.x()
        const y = this.y()
        const realWidth = this.width()
        const realHeight = this.height()

        const clipX = this.clipX()
        const clipY = this.clipY()
        const clipWidth = this.clipWidth()
        const clipHeight = this.clipHeight()
        const repeatX = this.repeatX()
        const repeatY = this.repeatY()

        const dimensions = this.#getSourceDimensions(mediaSource)
        const imgWidth = dimensions.width
        const imgHeight = dimensions.height

        let wrapW = 0
        let wrapH = 0

        let clipW = clipWidth ?? realWidth
        let clipH = clipHeight ?? realHeight
        if (!(repeatX !== undefined || repeatY !== undefined)) {
            let imgAdjustedWidth = imgWidth
            let imgAdjustedHeight = imgHeight
            let drawX = x
            let drawY = y
            let imgClipX = clipX
            let imgClipY = clipY
            if (fit === 'scale-down') {
                const blockRatio = Math.min(
                    realWidth / imgWidth,
                    realHeight / imgHeight
                )
                const ratio = Math.min(blockRatio, 1)
                const scaledW = imgWidth * ratio
                const scaledH = imgHeight * ratio
                imgAdjustedWidth = scaledW
                imgAdjustedHeight = scaledH
                clipW = imgWidth
                clipH = imgHeight
                drawX = x + (realWidth - scaledW) / 2
                drawY = y + (realHeight - scaledH) / 2
            } else if (fit === 'contain') {
                clipW = imgWidth
                clipH = imgHeight
                if (imgHeight > realHeight) {
                    const aspectH = imgHeight / realHeight
                    clipH *= aspectH
                    clipW *= aspectH
                }
                if (imgWidth > realWidth) {
                    const aspectW = imgWidth / realWidth
                    clipW *= aspectW
                    clipH *= aspectW
                }
            } else if (fit === 'cover') {
                const ratio = Math.max(
                    realWidth / imgWidth,
                    realHeight / imgHeight
                )
                imgAdjustedWidth = realWidth
                imgAdjustedHeight = realHeight
                const visibleSrcW = realWidth / ratio
                const visibleSrcH = realHeight / ratio
                clipW = visibleSrcW
                clipH = visibleSrcH
                imgClipX = (imgWidth - visibleSrcW) / 2
                imgClipY = (imgHeight - visibleSrcH) / 2
            } else if (fit === 'fill') {
                imgAdjustedWidth = realWidth
                imgAdjustedHeight = realHeight
                clipW = imgWidth
                clipH = imgHeight
            }

            context.drawImage(
                mediaSource,
                imgClipX,
                imgClipY,
                clipW,
                clipH,
                drawX,
                drawY,
                imgAdjustedWidth,
                imgAdjustedHeight
            )
        } else {
            if (imgWidth <= 0 || imgHeight <= 0) return
            let wPerImage = realWidth
            let hPerImage = realHeight
            let xPerImage = x
            let yPerImage = y
            if (repeatX !== undefined) {
                if (repeatX === 'fill')
                    wPerImage = imgWidth > realWidth ? realWidth : imgWidth
                else wPerImage = realWidth / repeatX
            }

            if (repeatY !== undefined) {
                if (repeatY === 'fill')
                    hPerImage = imgHeight > realHeight ? realHeight : imgHeight
                else hPerImage = realHeight / repeatY!
            }

            while (realHeight > Math.ceil(wrapH)) {
                while (realWidth > Math.ceil(wrapW)) {
                    if (
                        xPerImage + wPerImage <= x + realWidth &&
                        yPerImage + hPerImage <= y + realHeight
                    ) {
                        context.drawImage(
                            mediaSource,
                            clipX,
                            clipY,
                            imgWidth - clipX,
                            imgHeight - clipY,
                            xPerImage,
                            yPerImage,
                            wPerImage,
                            hPerImage
                        )
                    }
                    wrapW += wPerImage
                    xPerImage += wPerImage
                }
                wrapH += hPerImage
                yPerImage += hPerImage
                wrapW = 0
                xPerImage = x
            }
        }
    }

    // a broken image makes drawImage throw on every frame, which would break the whole render loop
    #isDrawable(source: CanvasImageSource) {
        if (source instanceof HTMLImageElement)
            return source.naturalWidth > 0 && source.naturalHeight > 0
        return true
    }

    #getSourceDimensions(source: CanvasImageSource): {
        width: number
        height: number
    } {
        if (source instanceof VideoFrame) {
            return { width: source.displayWidth, height: source.displayHeight }
        }

        if (source instanceof HTMLVideoElement) {
            return { width: source.videoWidth, height: source.videoHeight }
        }

        if (source instanceof SVGImageElement) {
            const width =
                source.width.baseVal.value ||
                source.getBoundingClientRect().width
            const height =
                source.height.baseVal.value ||
                source.getBoundingClientRect().height
            return { width, height }
        }

        // only the intrinsic size describes the image itself
        if (source instanceof HTMLImageElement) {
            return {
                width: source.naturalWidth || source.width,
                height: source.naturalHeight || source.height,
            }
        }

        return { width: source.width, height: source.height }
    }
}

export interface MediaLayoutBlock extends OwnOptionAccessors<
    MediaLayoutBlockOptions,
    ShapeBlockOptions
> {}
