import { type Canvas } from './Canvas'
import { Node } from './Node'
import { initialCorners, RELATIVE_VALUE_PATTERN } from './const'
import {
    type RelativeType,
    type ShortHandRelativeType,
    type XY,
    type CustomEvent,
    type Animator,
    type HotCornerArea,
    type NodeId,
    type AnimationId,
    type ColorType,
    type TextType,
    type ResolvedAs,
    type ResolvedValue,
    type OptionAccessor,
    type OptionAccessors,
    type OwnOptionAccessors,
    type OptionAccessorsWith,
    type BlockOptionsOf,
} from './types'
export type {
    ColorType,
    TextType,
    ResolvedAs,
    ResolvedValue,
    OptionAccessor,
    OptionAccessors,
    OwnOptionAccessors,
    OptionAccessorsWith,
    BlockOptionsOf,
}
import {
    checkInBound,
    fromCm,
    fromEm,
    fromIn,
    fromMm,
    fromPc,
    fromPercentage,
    fromPt,
    fromQ,
    fromRem,
    fromVH,
    fromVW,
    hexToRgba,
    colorToRgba,
    getPrototype,
    rotateCordinatesByRadian,
    namedColors,
    hslToRgba,
    shortHandParser,
    clampSize,
    preOrderTraversal,
    invalidArgument,
    requireCallback,
    requireRecord,
    validateBlockOption,
} from './Utils'

export type AlignSelf =
    | 'normal'
    | 'auto'
    | 'center'
    | 'start'
    | 'end'
    | 'stertch'
export type JustifySelf =
    | 'normal'
    | 'auto'
    | 'center'
    | 'start'
    | 'end'
    | 'stertch'
    // for rtl, ltr writind mode
    | 'left'
    | 'right'
export type FlexGrow = number
export type FlexShrink = number
export type Flex = [FlexGrow, FlexShrink, FlexBasis]
export type PlaceSelf = AlignSelf & JustifySelf
export type Position = 'relative' | 'absolute' | 'sticky' | 'fixed'
export type MarginType = ShortHandRelativeType
export type PaddingType = ShortHandRelativeType
export type FlexBasis = ResolvedAs<RelativeType | 'auto', number | 'auto'>
export type SelfType = 'self' | 'parent'
export type onRender = (block: BaseBlock) => void
export type Dependencies = BaseBlock[]

/**
 * The options every block understands.
 *
 * The options of the blocks are read through accessors. Calling an option
 * without a value returns the current one, calling it with a value writes the
 * new one.
 */
export interface BaseBlockOptions {
    /**
     * The name of the block.
     *
     * The name is used to find a block with {@link Canvas.find}.
     */
    name?: ResolvedAs<string, string | undefined>
    /**
     * The horizontal position of the block.
     *
     * The value is a number of pixels or a relative value, for example `50%`
     * or `2rem`.
     */
    x?: RelativeType
    /**
     * The vertical position of the block.
     */
    y?: RelativeType
    /**
     * The position of the top left corner of the block.
     *
     * The corners are set by the layout of the parent, setting them by hand
     * takes the block out of the layout.
     */
    cornerTopLeft?: XY
    /**
     * The position of the top right corner of the block.
     */
    cornerTopRight?: XY
    /**
     * The position of the bottom left corner of the block.
     */
    cornerBottomLeft?: XY
    /**
     * The position of the bottom right corner of the block.
     */
    cornerBottomRight?: XY
    /**
     * The width of the block.
     */
    width?: RelativeType
    /**
     * The height of the block.
     */
    height?: RelativeType
    /**
     * The smallest width the block can have.
     */
    minWidth?: RelativeType
    /**
     * The smallest height the block can have.
     */
    minHeight?: RelativeType
    /**
     * The biggest width the block can have.
     */
    maxWidth?: RelativeType
    /**
     * The biggest height the block can have.
     */
    maxHeight?: RelativeType
    /**
     * The scale of the block.
     */
    scale?: RelativeType
    /**
     * The way the block is placed in its parent.
     *
     * The value is `relative`, `absolute`, `fixed` or `sticky`.
     */
    position?: Position
    /**
     * The distance to the top edge of the parent.
     */
    top?: RelativeType
    /**
     * The distance to the bottom edge of the parent.
     */
    bottom?: RelativeType
    /**
     * The distance to the left edge of the parent.
     */
    left?: RelativeType
    /**
     * The distance to the right edge of the parent.
     */
    right?: RelativeType
    /**
     * The space between the border of the block and its children.
     */
    padding?: ResolvedAs<PaddingType, PaddingType | undefined>
    /**
     * The space between the top border of the block and its children.
     */
    paddingTop?: RelativeType
    /**
     * The space between the right border of the block and its children.
     */
    paddingRight?: RelativeType
    /**
     * The space between the bottom border of the block and its children.
     */
    paddingBottom?: RelativeType
    /**
     * The space between the left border of the block and its children.
     */
    paddingLeft?: RelativeType
    /**
     * The space around the block.
     */
    margin?: ResolvedAs<MarginType, MarginType | undefined>
    /**
     * The space above the block.
     */
    marginTop?: RelativeType
    /**
     * The space to the right of the block.
     */
    marginRight?: RelativeType
    /**
     * The space below the block.
     */
    marginBottom?: RelativeType
    /**
     * The space to the left of the block.
     */
    marginLeft?: RelativeType
    /**
     * The rotation of the block in radians.
     */
    rotate?: RelativeType
    /**
     * The horizontal coordinate of the centre of the rotation.
     */
    rotationCenterX?: RelativeType
    /**
     * The vertical coordinate of the centre of the rotation.
     */
    rotationCenterY?: RelativeType
    /**
     * The point of the block the rotation turns around.
     *
     * The value is `self`, `parent` or `custom`.
     */
    rotationCenter?: SelfType
    /**
     * Whether the block is mirrored on its vertical axis.
     */
    horizontalFlip?: boolean
    /**
     * Whether the block is mirrored on its horizontal axis.
     */
    verticalFlip?: boolean
    /**
     * The z index of the block.
     *
     * The block takes part in the stacking order of the scene when the value
     * is set.
     */
    zIndex?: number
    /**
     * The order of the block in its parent.
     */
    order?: number
    /**
     * Whether the block is drawn.
     *
     * A hidden block is not drawn and its children are not drawn either.
     */
    hidden?: boolean
    /**
     * The options that are set on the block itself and not on its parent.
     */
    important?: BaseBlockOptions
    // flex: Flex
    // alignSelf?: AlignSelf
    // justifySelf?: JustifySelf
    flexShrink?: number
    flexBasis?: FlexBasis
    flexGrow?: number
    // grid-row: grid-row-start / grid-row-end;
    // gridRow?: number[]
    // gridRowStart?: number
    // gridRowEnd?: number
    // grid-column: grid-column-start / grid-column-end
    // gridColumn?: number[]
    // gridColumnStart?: number
    // gridColumnEnd?: number
    // grid-area: grid-row-start / grid-column-start / grid-row-end / grid-column-end | itemname
    // gridArea?: number[]
    onRender?: onRender
    dependencies?: Dependencies
}
type BlockOptionKeys = keyof BaseBlockOptions

export type OptionsMap = Map<string, unknown>

export interface BindOptions {
    block: BaseBlock
    options: string[]
}

type BlockEvent = {
    [key: string]: CustomEvent<Event>[]
}

export interface BlockPayload {
    nodeId: NodeId
    name: string
    options: Partial<Record<BlockOptionKeys, unknown>>
    cacheOptions: Partial<Record<BlockOptionKeys, unknown>>
    childs: BlockPayload[]
}

type RunningEvents = { [key: string]: boolean }

export interface Pending {
    'events:add': BlockEvent
    'events:remove': BlockEvent
    'animations:add': { [animationId: AnimationId]: Animator }
    'animations:remove': AnimationId[]
    addedChilds: BaseBlock[]
    removedChilds: BaseBlock[]
}

export interface ChildsContainer {
    width: number
    height: number
}

export type ValueConverterFunc<T, O, B extends BaseBlock = BaseBlock> = (
    block: B,
    value: T
) => O

type PropertyFunc = {
    (this: BaseBlock, opt?: unknown): unknown
    valueConverter?: ValueConverterFunc<unknown, unknown, BaseBlock>
    localUpdate?: boolean
}

const DEFAULT_ROTATION_CENTER: SelfType = 'parent'
const DEFAULT_FLEX_SHRINK = 1
const DEFAULT_FLEX_BASIS: FlexBasis = 'auto'
const DEFAULT_FLEX_GROW = 0

const PARENT_LAYOUT_OPTIONS = [
    'position',
    'width',
    'height',
    'paddingLeft',
    'paddingRight',
    'paddingTop',
    'paddingBottom',
    'marginLeft',
    'marginRight',
    'marginTop',
    'marginBottom',
    'flexBasis',
    'flexGrow',
    'flexShrink',
] as const satisfies readonly (keyof BaseBlockOptions)[]

/**
 * The base of every block.
 *
 * A block is a piece of content on a canvas. It has a size, a position, a set
 * of options and, optionally, children. The class holds the state of the
 * options, the tree of the children and the handling of the events.
 *
 * The options of a block are read and written through accessors. Calling an
 * option without a value returns the current one, calling it with a value
 * writes the new one.
 *
 * ```ts
 * const block = new RectangleBlock({ width: 100, height: 50 })
 * block.width(200)
 * ```
 */
export class BaseBlock<
    T extends BaseBlockOptions = BaseBlockOptions,
> extends Node {
    /**
     * The block this block is a child of.
     */
    declare parentNode?: BaseBlock
    /**
     * The children of the block.
     */
    declare childNodes: Set<BaseBlock>

    /**
     * The canvas the block is drawn on.
     */
    canvas?: Canvas
    /**
     * The rendering context of the canvas.
     */
    context?: OffscreenCanvasRenderingContext2D | null
    /**
     * The options of the block.
     */
    options: OptionsMap
    /**
     * The options of the block that were measured and cached.
     */
    cacheOptions: OptionsMap
    /**
     * The options the block was created with.
     */
    initOptions: OptionsMap

    /**
     * The width of the block in pixels.
     */
    realWidth: number
    /**
     * The height of the block in pixels.
     */
    realHeight: number
    /**
     * The horizontal centre of the block in pixels.
     */
    realCenterX: number
    /**
     * The vertical centre of the block in pixels.
     */
    realCenterY: number
    /**
     * The area of the block that holds the handles of the transformation.
     */
    boundingBox: HotCornerArea
    #higestChildOrder?: number
    #definingBaseProperties = true

    __childAdjustment?: (b: BaseBlock) => void
    __childClipping?: (b: BaseBlock) => void
    __childsContainer: ChildsContainer
    // the path a block clips its childs with, it is set by the blocks which
    // clip, so it is known by every block
    __clipPath?: Path2D
    __parentHidden = false
    __parentRotate = 0
    __rotateCache = 0
    __applyOptionsOnly = false

    #zIndex?: number
    #order?: number
    #pending: Pending
    #runningEvents: RunningEvents
    #bindOptions: BindOptions[]
    #dependendBlocks: Set<BaseBlock>
    #lastHidden: boolean | undefined = false
    // every handler keeps its own state
    #isMouseOver = false
    #isMouseOut = false

    constructor(options: BaseBlockOptions) {
        super()
        this.options = new Map()
        this.cacheOptions = new Map()
        this.initOptions = new Map()
        this.#buildOptions(options)
        this.#defineProperties()
        this.#definingBaseProperties = false

        this.realWidth = 0
        this.realHeight = 0
        this.realCenterX = 0
        this.realCenterY = 0

        this.boundingBox = initialCorners
        this.__childsContainer = { width: 0, height: 0 }

        this.#bindOptions = []
        this.#dependendBlocks = new Set()

        this.#runningEvents = {}

        this.#pending = {
            'events:add': {},
            'events:remove': {},
            'animations:add': {},
            'animations:remove': [],
            addedChilds: [],
            removedChilds: [],
        }
    }
    /**
     * Draws the block on the canvas.
     *
     * The method is called by the canvas. A block that draws something of its
     * own overrides it.
     */
    render() {
        if (this.__isHidden()) return
        this.onRender()?.(this)
    }
    updateCords() {
        const currentRotate = this.__rotation()
        const cacheRotate = this.__rotationCache()
        const diffR = currentRotate - cacheRotate
        // reset rotation to before value
        if (currentRotate !== 0 || cacheRotate !== 0)
            this.rotateCordinates(-cacheRotate)
        this.#resolveInitOptions()
        const sizeChanged = this.__deriveSizeFromChilds()
        this.__childAdjustment?.(this)
        this.updateCordinates()
        this.updateChildsCordinate()
        // after cordiantes calculated restore rotation
        if (currentRotate !== 0 || cacheRotate !== 0)
            this.rotateCordinates(cacheRotate + diffR)
        this.__rotateCache = currentRotate
        this.#calculateBoundingBox()
        this.#calculateRealWidth()
        this.#calculateRealHeight()
        this.#calculateRealCenterX()
        this.#calculateRealCenterY()
        this.#updateOptionsCache()
        this.#handleBindOptions()
        if (sizeChanged) {
            this.__hasParentBlock &&
                this.parentNode?.__invokeDerivedSizeChanged()
        }
    }
    init() {
        this.__applyOptions()
        this.#initializeCordinates()
        this.#updateOptionsCache()
        this.updateCordinates()
        this.rotateCordinates(this.__rotation())
        this.__rotateCache = this.__rotation()
        // need to again take cache after updating cordiantes
        this.#updateOptionsCache()
        this.#calculateBoundingBox()
        this.#calculateRealWidth()
        this.#calculateRealHeight()
        this.#calculateRealCenterX()
        this.#calculateRealCenterY()
        this.#collectQueueAddEvents()
        this.#collectQueueRemoveEvents()
        this.#collectQueueAddAnimations()
        this.#collectQueueRemoveAnimations()
        this.#collectQueueAddedChilds()
        this.#collectQueueRemovedChilds()
        this.#clearPendings()
        this.__refreshHeadBlock()
    }
    #buildOptions(options: BaseBlockOptions) {
        const method = `new ${this.constructor.name}()`
        requireRecord(method, 'options (pass {} for defaults)', options)
        const ownOptions = this.options
        const initOptions = this.initOptions
        for (const [key, value] of Object.entries(options)) {
            validateBlockOption(method, 'options.' + key, key, value, BaseBlock)
            ownOptions.set(key, value)
            initOptions.set(key, value)
        }
    }
    #defineProperties() {
        this.addProperty('name', undefined, false, undefined, (block, val) => {
            return val
        })
        this.addProperty('x', 0, true)
        this.addProperty('y', 0, false)
        this.addProperty('cornerTopLeft', undefined)
        this.addProperty('cornerTopRight', undefined)
        this.addProperty('cornerBottomLeft', undefined)
        this.addProperty('cornerBottomRight', undefined)
        this.addProperty('width', 0, true, (block: BaseBlock, opt: number) =>
            this.#width(block, opt)
        )
        this.addProperty('height', 0, false, (block: BaseBlock, opt: number) =>
            this.#height(block, opt)
        )
        this.addProperty('minWidth', undefined, true)
        this.addProperty('minHeight', undefined, false)
        this.addProperty('maxWidth', undefined, true)
        this.addProperty('maxHeight', undefined, false)
        this.addProperty('scale', undefined)
        this.addProperty('position', undefined)
        this.addProperty('top', undefined, false)
        this.addProperty('bottom', undefined, false)
        this.addProperty('left', undefined, true)
        this.addProperty('right', undefined, true)
        this.addProperty(
            'padding',
            undefined,
            false,
            undefined,
            (block: BaseBlock, opt?: PaddingType) => {
                block.#parsePadding(block, opt)
                return opt
            }
        )
        this.addProperty('paddingTop', 0, false)
        this.addProperty('paddingBottom', 0, false)
        this.addProperty('paddingLeft', 0, true)
        this.addProperty('paddingRight', 0, true)
        this.addProperty(
            'margin',
            undefined,
            false,
            undefined,
            (block: BaseBlock, opt?: MarginType) => {
                block.#parseMargin(block, opt)
                return opt
            }
        )
        this.addProperty('marginTop', 0, false)
        this.addProperty('marginBottom', 0, false)
        this.addProperty('marginLeft', 0, true)
        this.addProperty('marginRight', 0, true)
        this.addProperty('rotate', 0)
        this.addProperty('rotationCenterX', undefined, true)
        this.addProperty('rotationCenterY', undefined, false)
        this.addProperty('rotationCenter', DEFAULT_ROTATION_CENTER, true)
        this.addProperty('horizontalFlip', false)
        this.addProperty('verticalFlip', false)
        this.addProperty(
            'zIndex',
            undefined,
            false,
            (block: BaseBlock, zIndex: number | undefined) =>
                this.#hasZIndexChanged(block, zIndex),
            (_block: BaseBlock, value: unknown) => this.#zIndexConverter(value)
        )
        this.addProperty(
            'order',
            undefined,
            false,
            (block: BaseBlock, order: number | undefined) =>
                this.#hasOrderChanged(block, order)
        )
        this.addProperty(
            'hidden',
            false,
            false,
            (block: BaseBlock, opt?: boolean) =>
                this.#onHiddenChanged(block, opt)
        )
        this.addProperty(
            'important',
            {},
            false,
            (block: BaseBlock, opt?: Partial<T>) => {
                if (!opt) return
                for (const [key, value] of Object.entries(opt))
                    block.initOptions.set(key, value)
            }
        )
        // this.addProperty('flex', [])
        // this.addProperty('alignSelf', 'auto')
        // this.addProperty('justifySelf', 'auto')
        this.addProperty('flexShrink', DEFAULT_FLEX_SHRINK)
        this.addProperty('flexBasis', DEFAULT_FLEX_BASIS)
        this.addProperty('flexGrow', DEFAULT_FLEX_GROW)
        // this.addProperty('gridRow', [])
        // this.addProperty('gridRowStart', 0)
        // this.addProperty('gridRowEnd', 0)
        // this.addProperty('gridColumn', [])
        // this.addProperty('gridColumnStart', 0)
        // this.addProperty('gridColumnEnd', 0)
        // this.addProperty('gridArea', [])
        this.addProperty('onRender', undefined)
        this.addProperty(
            'dependencies',
            [],
            false,
            (block: BaseBlock, opt: Dependencies) =>
                this.#dependency(block, opt)
        )
    }
    #onHiddenChanged(block: BaseBlock, opt?: boolean) {
        const hidden = !!opt
        if (block.#lastHidden === hidden) return
        block.#lastHidden = hidden
        block.__invokeChange()
    }
    __isHidden(): boolean {
        return !!(this.hidden() || this.__parentHidden)
    }
    #updateOptionsCache() {
        const options = this.options
        const cacheOptions = this.cacheOptions
        for (const [key, value] of options) {
            cacheOptions.set(key, value)
        }
    }
    #resolveInitOptions() {
        const scale = this.getOptionCurrent('scale') ?? 1
        const scaleChanged =
            (this.getOptionCurrent('scale') || 0) !==
            (this.getOptionCache('scale') || 0)
        for (const [key, value] of this.initOptions) {
            if (!this.#isRelativeValue(value)) continue
            if (key === 'width' || key === 'height') {
                if (scaleChanged) continue
                if (!this.#ownsItsSize()) continue
            }
            const resolved = this.__initResolved(key as string)
            if (typeof resolved !== 'number') continue
            if (key === 'width')
                this.setOptionCurrent('width', clampSize(resolved * scale))
            else if (key === 'height')
                this.setOptionCurrent('height', clampSize(resolved * scale))
        }
    }
    #isRelativeValue(value: unknown): boolean {
        if (typeof value === 'string') return RELATIVE_VALUE_PATTERN.test(value)
        if (value instanceof Array)
            return value.some(
                (item) =>
                    typeof item === 'string' &&
                    RELATIVE_VALUE_PATTERN.test(item)
            )
        return false
    }
    #ownsItsSize(): boolean {
        if (!this.__hasParentBlock) return true
        const position = this.position()
        return position === 'absolute' || position === 'fixed'
    }
    #initializeCordinates() {
        // calling some requried options to be initialized
        const x = this.x()
        const y = this.y()
        let scale: number | undefined = this.scale()
        const padding = this.padding()
        const margin = this.margin()

        if (padding !== undefined) this.#parsePadding(this, padding)
        if (margin !== undefined) this.#parseMargin(this, margin)
        scale = scale !== undefined ? scale : 1
        const contentWidth = this.getOptionCurrent('width') ?? 0
        const contentHeight = this.getOptionCurrent('height') ?? 0
        this.setOptionCurrent('width', clampSize(contentWidth * scale))
        this.setOptionCurrent('height', clampSize(contentHeight * scale))
        const width = this.__boxWidth()
        const height = this.__boxHeight()
        // a corner which was given by the user can be malformed, so it is only
        // kept when both of its coordinates are finite
        const isValidCorner = (corner: unknown): corner is XY =>
            !!corner &&
            typeof corner === 'object' &&
            typeof (corner as XY).x === 'number' &&
            typeof (corner as XY).y === 'number' &&
            Number.isFinite((corner as XY).x) &&
            Number.isFinite((corner as XY).y)
        if (!isValidCorner(this.getOptionCurrent('cornerTopLeft')))
            this.setOptionCurrent('cornerTopLeft', {
                x: x,
                y: y,
            })
        if (!isValidCorner(this.getOptionCurrent('cornerTopRight')))
            this.setOptionCurrent('cornerTopRight', {
                x: x + width,
                y: y,
            })
        if (!isValidCorner(this.getOptionCurrent('cornerBottomLeft')))
            this.setOptionCurrent('cornerBottomLeft', {
                x: x,
                y: y + height,
            })
        if (!isValidCorner(this.getOptionCurrent('cornerBottomRight')))
            this.setOptionCurrent('cornerBottomRight', {
                x: x + width,
                y: y + height,
            })
        this.#calculateBoundingBox()
        this.#calculateRealWidth()
        this.#calculateRealHeight()
        this.#calculateRealCenterX()
        this.#calculateRealCenterY()
        if (
            this.getOptionCurrent('rotationCenterX') === undefined ||
            !Number.isFinite(this.getOptionCurrent('rotationCenterX'))
        )
            this.setOptionCurrent('rotationCenterX', this.realCenterX)
        if (
            this.getOptionCurrent('rotationCenterY') === undefined ||
            !Number.isFinite(this.getOptionCurrent('rotationCenterY'))
        )
            this.setOptionCurrent('rotationCenterY', this.realCenterY)
    }
    #collectQueueAddEvents() {
        const events = this.#pending['events:add']
        if (events) {
            for (const [event, eventFuncts] of Object.entries(events)) {
                for (const func of eventFuncts) {
                    this.canvas?.demandAddEvent(this, event, func)
                }
            }
        }
    }
    #collectQueueRemoveEvents() {
        const events = this.#pending['events:remove']
        if (events) {
            for (const [event, eventFuncts] of Object.entries(events)) {
                for (const func of eventFuncts) {
                    this.canvas?.demandRemoveEvent(event, func)
                }
            }
        }
    }
    #collectQueueAddAnimations() {
        const animations = this.#pending['animations:add']
        if (animations) {
            for (const [animationId, func] of Object.entries(animations)) {
                this.canvas?.demandAddAnimation(animationId, func)
            }
        }
    }
    #collectQueueRemoveAnimations() {
        const animations = this.#pending['animations:remove']
        if (animations) {
            for (const animationId of animations) {
                this.canvas?.demandRemoveAnimation(animationId)
            }
        }
    }
    #collectQueueAddedChilds() {
        const childs = this.#pending['addedChilds']
        if (childs) {
            for (const child of childs) {
                this.canvas?.demandAddBlock(child)
            }
        }
    }
    #collectQueueRemovedChilds() {
        const childs = this.#pending['removedChilds']
        if (childs) {
            for (const child of childs) {
                this.canvas?.demandRemoveBlock(child)
            }
        }
    }
    #clearPendings() {
        this.#pending = {
            'events:add': {},
            'events:remove': {},
            'animations:add': {},
            'animations:remove': [],
            addedChilds: [],
            removedChilds: [],
        }
    }
    #handleBindOptions() {
        for (const opt of this.#bindOptions) {
            for (const key of opt.options) {
                getPrototype(this, key)?.value.call(
                    this,
                    opt.block.getOptionCurrent(key)
                )
            }
        }
    }
    #zIndexConverter(value: unknown) {
        if (value === undefined || value === null) return undefined
        const numeric = typeof value === 'number' ? value : Number(value)
        return Number.isNaN(numeric) ? undefined : numeric
    }
    __zIndex() {
        return this.#zIndexConverter(this.getOptionCurrent('zIndex'))
    }
    __opensStackingContext() {
        return this.__zIndex() !== undefined
    }
    __getdHighestChildOrder() {
        if (this.#higestChildOrder === undefined) {
            this.#higestChildOrder ??= 0
            this.listAllChilds((block: BaseBlock) => {
                const bOrder = block.order()
                if (bOrder !== undefined && bOrder > this.#higestChildOrder!) {
                    this.#higestChildOrder = bOrder
                }
            })
        }
        return this.#higestChildOrder
    }
    #calculateRealWidth() {
        this.realWidth =
            this.boundingBox.topRight.x - this.boundingBox.topLeft.x
    }
    #calculateRealHeight() {
        this.realHeight =
            this.boundingBox.bottomLeft.y - this.boundingBox.topLeft.y
    }
    #calculateRealCenterX() {
        this.realCenterX = this.boundingBox.topLeft.x + this.realWidth / 2
    }
    #calculateRealCenterY() {
        this.realCenterY = this.boundingBox.topLeft.y + this.realHeight / 2
    }
    #calculateBoundingBox() {
        const topLeftCorner = this.cornerTopLeft()
        const topRightCorner = this.cornerTopRight()
        const bottomLeftCorner = this.cornerBottomLeft()
        const bottomRightCorner = this.cornerBottomRight()
        const minCordX = Math.min(
            topLeftCorner.x,
            topRightCorner.x,
            bottomLeftCorner.x,
            bottomRightCorner.x
        )
        const minCordY = Math.min(
            topLeftCorner.y,
            topRightCorner.y,
            bottomLeftCorner.y,
            bottomRightCorner.y
        )
        const maxCordX = Math.max(
            topLeftCorner.x,
            topRightCorner.x,
            bottomLeftCorner.x,
            bottomRightCorner.x
        )
        const maxCordY = Math.max(
            topLeftCorner.y,
            topRightCorner.y,
            bottomLeftCorner.y,
            bottomRightCorner.y
        )
        // a corner which is not finite would spread into the whole box, so the
        // last box which was calculated is kept instead
        if (
            !Number.isFinite(minCordX) ||
            !Number.isFinite(minCordY) ||
            !Number.isFinite(maxCordX) ||
            !Number.isFinite(maxCordY)
        ) {
            return
        }
        this.boundingBox = {
            topLeft: {
                x: minCordX,
                y: minCordY,
            },
            topRight: {
                x: maxCordX,
                y: minCordY,
            },
            bottomLeft: {
                x: minCordX,
                y: maxCordY,
            },
            bottomRight: {
                x: maxCordX,
                y: maxCordY,
            },
        }
    }
    #width(block: BaseBlock, value: number) {
        block.setOptionCurrent('width', clampSize(value))
    }
    #height(block: BaseBlock, value: number) {
        block.setOptionCurrent('height', clampSize(value))
    }
    #parseMargin(block: BaseBlock, margin: MarginType | undefined) {
        if (margin === undefined) return
        const parsedShortHand = shortHandParser(margin)
        block.marginTop(parsedShortHand[0])
        block.marginRight(parsedShortHand[1])
        block.marginBottom(parsedShortHand[2])
        block.marginLeft(parsedShortHand[3])
    }
    #parsePadding(block: BaseBlock, padding: PaddingType | undefined) {
        if (padding === undefined) return
        const parsedShortHand = shortHandParser(padding)
        block.paddingTop(parsedShortHand[0])
        block.paddingRight(parsedShortHand[1])
        block.paddingBottom(parsedShortHand[2])
        block.paddingLeft(parsedShortHand[3])
    }
    // @TODO: need to impliment in layout
    // #parseFlex() {
    //     const flex = this.flex()
    //     this.flexGrow(flex[0])
    //     this.flexShrink(flex[1])
    //     this.flexBasis(flex[2])
    // }
    // #parseGridArea() {
    //     const gridArea = this.gridArea()
    //     this.gridRowStart(gridArea[0] || 'auto')
    //     this.gridColumnStart(gridArea[1] || 'auto')
    //     this.gridRowEnd(gridArea[2] || 'auto')
    //     this.gridColumnEnd(gridArea[3] || 'auto')
    // }
    #hasZIndexChanged(block: BaseBlock, zIndex: number | undefined) {
        if (block.#zIndex !== zIndex) {
            block.canvas?.demandRefreshHead()
            block.__refreshHeadBlock()
        }
        block.#zIndex = zIndex
    }
    #hasOrderChanged(block: BaseBlock, order: number | undefined) {
        if (block.#order !== order) {
            block.__refreshHeadBlock()
        }
        block.#order = order
    }
    #dependency(block: BaseBlock, dependencies: Dependencies) {
        if (dependencies) block.#dependendBlocks = new Set(dependencies)
    }
    #invokeDependencies() {
        const canvas = this.canvas
        if (!canvas) return
        for (const dependend of this.#dependendBlocks) {
            canvas.demandInvoke(dependend)
        }
    }
    updateCordinates() {
        let currentX = this.getOptionCurrent('x') ?? 0
        let currentY = this.getOptionCurrent('y') ?? 0
        const cacheX = this.getOptionCache('x') ?? 0
        const cacheY = this.getOptionCache('y') ?? 0

        let currentWidth = this.getOptionCurrent('width') ?? 0
        let currentHeight = this.getOptionCurrent('height') ?? 0
        const cacheWidth = this.getOptionCache('width') ?? 0
        const cacheHeight = this.getOptionCache('height') ?? 0
        const minWidth = this.getOptionCurrent('minWidth')
        const maxWidth = this.getOptionCurrent('maxWidth')
        const minHeight = this.getOptionCurrent('minHeight')
        const maxHeight = this.getOptionCurrent('maxHeight')

        const rotationCenterX = this.getOptionCurrent('rotationCenterX')
        const rotationCenterY = this.getOptionCurrent('rotationCenterY')

        // a position which is not finite would spread into every corner of the
        // block, so it falls back to the last known finite position
        if (!Number.isFinite(currentX))
            currentX = Number.isFinite(cacheX) ? cacheX : 0
        if (!Number.isFinite(currentY))
            currentY = Number.isFinite(cacheY) ? cacheY : 0

        const position = this.getOptionCurrent('position')
        const top = this.getOptionCurrent('top')
        const bottom = this.getOptionCurrent('bottom')
        const left = this.getOptionCurrent('left')
        const right = this.getOptionCurrent('right')

        let cornerTopLeftCurrent = this.getOptionCurrent('cornerTopLeft') ?? {
            x: 0,
            y: 0,
        }
        let cornerTopRightCurrent = this.getOptionCurrent('cornerTopRight') ?? {
            x: 0,
            y: 0,
        }
        let cornerBottomLeftCurrent = this.getOptionCurrent(
            'cornerBottomLeft'
        ) ?? { x: 0, y: 0 }
        let cornerBottomRightCurrent = this.getOptionCurrent(
            'cornerBottomRight'
        ) ?? { x: 0, y: 0 }

        const diffScale =
            (this.getOptionCurrent('scale') || 0) -
            (this.getOptionCache('scale') || 0)

        if (diffScale) {
            currentWidth *= diffScale
            currentHeight *= diffScale
        }
        if (maxWidth !== undefined)
            currentWidth = Math.min(currentWidth, maxWidth)
        if (minWidth !== undefined)
            currentWidth = Math.max(minWidth, currentWidth)

        if (maxHeight !== undefined)
            currentHeight = Math.min(currentHeight, maxHeight)
        if (minHeight !== undefined)
            currentHeight = Math.max(minHeight, currentHeight)

        const borderWidth =
            currentWidth + this.paddingLeft() + this.paddingRight()
        const borderHeight =
            currentHeight + this.paddingTop() + this.paddingBottom()

        if (position === 'fixed') {
            const tx = this.canvas?.view.tx ?? 0
            const ty = this.canvas?.view.ty ?? 0
            const scale = this.canvas?.view.scale ?? 1
            const invScale = 1 / scale
            if (top !== undefined) currentY = (top - ty) * invScale
            else if (bottom !== undefined)
                currentY =
                    ((Math.abs((this.canvas?.height || 1) - borderHeight) -
                        bottom -
                        ty) *
                        invScale) /
                    1
            if (left !== undefined) currentX = (left - tx) * invScale
            else if (right !== undefined)
                currentX =
                    ((Math.abs((this.canvas?.width || 1) - borderWidth) -
                        right -
                        tx) *
                        invScale) /
                    1
        } else if (position === 'absolute') {
            if (top !== undefined) currentY = top
            else if (bottom !== undefined)
                currentY =
                    Math.abs((this.canvas?.height || 1) - borderHeight) - bottom
            if (left !== undefined) currentX = left
            else if (right !== undefined)
                currentX =
                    Math.abs((this.canvas?.width || 1) - borderWidth) - right
        } else if (position === 'sticky' && !this.__hasParentBlock) {
            const tx = this.canvas?.view.tx ?? 0
            const ty = this.canvas?.view.ty ?? 0
            const scale = this.canvas?.view.scale ?? 1
            const invScale = 1 / scale
            const canvasH = this.canvas?.height || 1
            const canvasW = this.canvas?.width || 1
            if (top !== undefined && currentY * scale + ty < top) {
                currentY = (top - ty) * invScale
            } else if (
                bottom !== undefined &&
                (currentY + borderHeight) * scale + ty > canvasH - bottom
            ) {
                currentY =
                    ((canvasH - borderHeight - bottom - ty) * invScale) / 1
            }
            if (left !== undefined && currentX * scale + tx < left) {
                currentX = (left - tx) * invScale
            } else if (
                right !== undefined &&
                (currentX + borderWidth) * scale + tx > canvasW - right
            ) {
                currentX = ((canvasW - borderWidth - right - tx) * invScale) / 1
            }
        } else if (position === 'relative' && !this.__hasParentBlock) {
            if (left !== undefined) currentX = left
            else if (right !== undefined) currentX = -right
            if (top !== undefined) currentY = top
            else if (bottom !== undefined) currentY = -bottom
        }
        const diffX = currentX - cacheX
        const diffY = currentY - cacheY
        const diffW =
            borderWidth -
            (cacheWidth +
                (this.getOptionCache('paddingLeft') ?? 0) +
                (this.getOptionCache('paddingRight') ?? 0))
        const diffH =
            borderHeight -
            (cacheHeight +
                (this.getOptionCache('paddingTop') ?? 0) +
                (this.getOptionCache('paddingBottom') ?? 0))
        const dX = diffX + diffW
        const dY = diffY + diffH

        cornerTopLeftCurrent = {
            x: cornerTopLeftCurrent.x + diffX,
            y: cornerTopLeftCurrent.y + diffY,
        }
        cornerTopRightCurrent = {
            x: cornerTopRightCurrent.x + dX,
            y: cornerTopRightCurrent.y + diffY,
        }
        cornerBottomLeftCurrent = {
            x: cornerBottomLeftCurrent.x + diffX,
            y: cornerBottomLeftCurrent.y + dY,
        }
        cornerBottomRightCurrent = {
            x: cornerBottomRightCurrent.x + dX,
            y: cornerBottomRightCurrent.y + dY,
        }

        if (
            cornerTopLeftCurrent.x > cornerTopRightCurrent.x ||
            cornerBottomLeftCurrent.x > cornerBottomRightCurrent.x
        )
            this.setOptionCurrent('horizontalFlip', true)
        else this.setOptionCurrent('horizontalFlip', false)
        if (
            cornerTopLeftCurrent.y > cornerBottomLeftCurrent.y ||
            cornerTopRightCurrent.y > cornerBottomRightCurrent.y
        )
            this.setOptionCurrent('verticalFlip', true)
        else this.setOptionCurrent('verticalFlip', false)

        const shouldTrackOwnCenter =
            this.rotationCenter() !== 'parent' || !this.__hasParentBlock
        if (shouldTrackOwnCenter) {
            const centerX =
                rotationCenterX !== undefined &&
                Number.isFinite(rotationCenterX)
                    ? rotationCenterX
                    : currentX + currentWidth / 2
            const centerY =
                rotationCenterY !== undefined &&
                Number.isFinite(rotationCenterY)
                    ? rotationCenterY
                    : currentY + currentHeight / 2
            this.setOptionCurrent(
                'rotationCenterX',
                centerX + diffX + diffW / 2
            )
            this.setOptionCurrent(
                'rotationCenterY',
                centerY + diffY + diffH / 2
            )
        }
        this.setOptionCurrent('x', currentX)
        this.setOptionCurrent('y', currentY)
        this.setOptionCurrent('width', currentWidth)
        this.setOptionCurrent('height', currentHeight)
        this.setOptionCurrent('cornerTopLeft', cornerTopLeftCurrent)
        this.setOptionCurrent('cornerTopRight', cornerTopRightCurrent)
        this.setOptionCurrent('cornerBottomLeft', cornerBottomLeftCurrent)
        this.setOptionCurrent('cornerBottomRight', cornerBottomRightCurrent)
    }
    updateChildsCordinate() {
        const pWidth = this.width()
        const pHeight = this.height()

        const pPaddingLeft = this.paddingLeft()
        const pPaddingTop = this.paddingTop()

        const centerX = this.rotationCenterX()
        const centerY = this.rotationCenterY()

        const pCurrentRotate = this.__rotation()

        const cornerLeftX = this.cornerTopLeft().x
        const cornerTopY = this.cornerTopLeft().y

        const blockHorizontalFlip = this.horizontalFlip()
        const blockVerticalFlip = this.verticalFlip()

        const horiztionalFlipSign = blockHorizontalFlip ? -1 : 1
        const verticalFlipSign = blockVerticalFlip ? -1 : 1

        let startX = 0
        let startY = 0
        let containerW = 0
        let containerH = 0
        let wrapWidth = 0

        let blocksContainerWidth = 0
        let blocksContainerHeight = 0

        this.listOnlyChilds((b: BaseBlock, currIdx, arrLen) => {
            const blockPosition = b.position()
            b.__parentHidden = this.__isHidden()
            if (blockPosition === 'absolute' || blockPosition === 'fixed') {
                b.__childAdjustment = undefined
                b.__resetParentRotation()
                b.canvas?.demandInvoke(b)
                return
            }

            const blockMarginTop = b.marginTop() * verticalFlipSign
            const blockMarginBottom = b.marginBottom() * verticalFlipSign
            const blockMarginLeft = b.marginLeft() * horiztionalFlipSign
            const blockMarginRight = b.marginRight() * horiztionalFlipSign

            let blockW = Math.abs(b.__boxWidth())
            let blockH = Math.abs(b.__boxHeight())

            const blockInitW = b.__initResolved('width') as number
            const blockInitH = b.__initResolved('height') as number
            // a child without a size keeps the size it measured for itself
            const blockOwnsWidth = blockInitW === undefined
            const blockOwnsHeight = blockInitH === undefined

            const blockWidthSpaces = blockW + blockMarginLeft + blockMarginRight
            const blockHeightSpaces =
                blockH + blockMarginTop + blockMarginBottom

            wrapWidth += blockWidthSpaces
            if (wrapWidth > pWidth) {
                startX = 0
                blocksContainerHeight += containerH
                wrapWidth = blockWidthSpaces
                startY += containerH

                containerW = 0
                containerH = 0
            }

            let blockXStart =
                startX + pPaddingLeft + blockMarginLeft + cornerLeftX
            let blockYStart = startY + pPaddingTop + blockMarginTop + cornerTopY

            if (blockPosition === 'relative') {
                if (b.left() !== undefined) blockXStart += b.left()!
                else if (b.right() !== undefined) blockXStart -= b.right()!

                if (b.top() !== undefined) blockYStart += b.top()!
                else if (b.bottom() !== undefined) blockYStart -= b.bottom()!
            }

            startX += blockWidthSpaces
            containerW += blockWidthSpaces

            if (containerH < blockHeightSpaces) containerH = blockHeightSpaces
            if (containerW > blocksContainerWidth)
                blocksContainerWidth = containerW

            if (currIdx === arrLen - 1) blocksContainerHeight += containerH

            blockW = blockInitW !== undefined ? blockInitW : blockW
            blockH = blockInitH !== undefined ? blockInitH : blockH

            b.__parentRotate = pCurrentRotate
            b.__childAdjustment = (b: BaseBlock) => {
                if (b.rotationCenter() === 'parent') {
                    b.setOptionCurrent('rotationCenterX', centerX)
                    b.setOptionCurrent('rotationCenterY', centerY)
                }
                b.setOptionCurrent('x', blockXStart)
                b.setOptionCurrent('y', blockYStart)
                const childPaddingW = b.paddingLeft() + b.paddingRight()
                const childPaddingH = b.paddingTop() + b.paddingBottom()
                // the size of the child is read again, it may have measured
                // itself after the parent measured it
                const childW = blockOwnsWidth ? Math.abs(b.width()) : blockW
                const childH = blockOwnsHeight ? Math.abs(b.height()) : blockH
                let borderW = childW + childPaddingW
                let borderH = childH + childPaddingH
                if (blockHorizontalFlip) borderW = -borderW
                if (blockVerticalFlip) borderH = -borderH
                b.setOptionCurrent('width', clampSize(borderW - childPaddingW))
                b.setOptionCurrent('height', clampSize(borderH - childPaddingH))
            }
            b.canvas?.demandInvoke(b)
        })
        this.__childsContainer = {
            width: blocksContainerWidth,
            height: blocksContainerHeight,
        }
    }
    __deriveSizeFromChilds(): boolean {
        const needsWidth = this.__initResolved('width') === undefined
        const needsHeight = this.__initResolved('height') === undefined
        if (!needsWidth && !needsHeight) return false

        const extent = this.#childsExtent()
        const paddingW = this.paddingLeft() + this.paddingRight()
        const paddingH = this.paddingTop() + this.paddingBottom()

        const widthChanged = needsWidth
            ? this.__setDerivedWidth(extent.width + paddingW)
            : false
        const heightChanged = needsHeight
            ? this.__setDerivedHeight(extent.height + paddingH)
            : false
        return widthChanged || heightChanged
    }
    #childsExtent(): { width: number; height: number } {
        let width = 0
        let height = 0
        this.listOnlyChilds((b: BaseBlock) => {
            const position = b.position()
            if (position === 'absolute' || position === 'fixed') return
            const childW =
                Math.abs(b.__boxWidth()) + b.marginLeft() + b.marginRight()
            const childH =
                Math.abs(b.__boxHeight()) + b.marginTop() + b.marginBottom()
            if (childW > width) width = childW
            if (childH > height) height = childH
        })
        return { width, height }
    }
    __setDerivedWidth(width: number): boolean {
        const clamped = clampSize(this.#clampWidth(width))
        if (this.getOptionCurrent('width') === clamped) return false
        this.setOptionCurrent('width', clamped)
        return true
    }
    __setDerivedHeight(height: number): boolean {
        const clamped = clampSize(this.#clampHeight(height))
        if (this.getOptionCurrent('height') === clamped) return false
        this.setOptionCurrent('height', clamped)
        return true
    }
    #clampWidth(width: number): number {
        const min = this.minWidth()
        const max = this.maxWidth()
        if (min !== undefined && width < min) return min
        if (max !== undefined && width > max) return max
        return width
    }
    #clampHeight(height: number): number {
        const min = this.minHeight()
        const max = this.maxHeight()
        if (min !== undefined && height < min) return min
        if (max !== undefined && height > max) return max
        return height
    }
    #rotateCornerCordinates(
        corner:
            | 'cornerTopLeft'
            | 'cornerTopRight'
            | 'cornerBottomLeft'
            | 'cornerBottomRight',
        diffR: number
    ) {
        const cordsAreaCurrent = this.getOptionCurrent(corner)
        const cordsAreaCache = this.getOptionCache(corner)
        if (!cordsAreaCurrent || !cordsAreaCache) return
        const currentCords = this.__rotateCordiantesByCenter(
            cordsAreaCurrent.x,
            cordsAreaCurrent.y,
            diffR
        )
        const cacheCords = this.__rotateCordiantesByCenter(
            cordsAreaCache.x,
            cordsAreaCache.y,
            diffR
        )
        this.setOptionCurrent(corner, currentCords)
        this.setOptionCache(corner, cacheCords)
    }
    rotateCordinates(radian: number) {
        this.#rotateCornerCordinates('cornerTopLeft', radian)
        this.#rotateCornerCordinates('cornerTopRight', radian)
        this.#rotateCornerCordinates('cornerBottomLeft', radian)
        this.#rotateCornerCordinates('cornerBottomRight', radian)
    }
    addProperty<
        TBlock extends BaseBlock = BaseBlock,
        TVal = unknown,
        TResolved = TVal,
    >(
        method: string,
        defaultValue: TResolved,
        widthRelated?: boolean,
        func?: (block: TBlock, opt: TResolved) => void,
        valueConverter?: ValueConverterFunc<TVal, TResolved, TBlock>
    ): void {
        const property = function (this: BaseBlock, opt?: TVal) {
            const value = this.__valueHandler<TVal, TResolved>(
                opt,
                method,
                defaultValue,
                widthRelated,
                valueConverter as
                    | ValueConverterFunc<TVal, TResolved>
                    | undefined
            )
            func?.(this as TBlock, value)
            return value
        } as PropertyFunc
        property.localUpdate =
            !this.#definingBaseProperties && !func && !valueConverter
        property.valueConverter = valueConverter as
            | ValueConverterFunc<unknown, unknown, BaseBlock>
            | undefined
        ;(this.constructor.prototype as Record<string, PropertyFunc>)[method] =
            property
    }
    removeProperty(method: string): void {
        delete (this.constructor.prototype as Record<string, PropertyFunc>)[
            method
        ]
        this.options.delete(method)
        this.cacheOptions.delete(method)
    }
    getOptionCache<K extends keyof BaseBlockOptions>(
        key: K
    ): ResolvedValue<NonNullable<BaseBlockOptions[K]>> | undefined
    getOptionCache<V = unknown>(key: string): V | undefined
    getOptionCache(key: string): unknown {
        return this.cacheOptions.get(key)
    }
    getOptionCurrent<K extends keyof BaseBlockOptions>(
        key: K
    ): ResolvedValue<NonNullable<BaseBlockOptions[K]>> | undefined
    getOptionCurrent<V = unknown>(key: string): V | undefined
    getOptionCurrent(key: string): unknown {
        return this.options.get(key)
    }
    setOptionCache(key: string, value: unknown) {
        this.cacheOptions.set(key, value)
    }
    setOptionCurrent(key: string, value: unknown) {
        this.options.set(key, value)
    }
    __refreshHeadBlock() {
        if (this.__hasParentBlock) this.parentNode?.__refreshHeadBlock()
        this.#higestChildOrder = undefined
    }
    get isMouseEventAllowed() {
        return this.canvas?.isMouseEventAllowed || false
    }
    get __hasParentBlock() {
        if (
            this.parentNode &&
            Object.getPrototypeOf(this.parentNode).constructor !== Node
        )
            return true
        return false
    }
    __boxWidth(): number {
        return this.width() + this.paddingLeft() + this.paddingRight()
    }
    __boxHeight(): number {
        return this.height() + this.paddingTop() + this.paddingBottom()
    }
    get __parentWidth(): number {
        if (this.__hasParentBlock) return this.parentNode?.width?.() || 1
        return this.canvas?.width || 1
    }
    get __parentHeight(): number {
        if (this.__hasParentBlock) return this.parentNode?.height?.() || 1
        return this.canvas?.height || 1
    }
    __valueHandler<T, O>(
        opt: T | undefined,
        option: string,
        defaultOpt: O,
        widthRelated?: boolean,
        valueConverter?: ValueConverterFunc<T, O>
    ): O {
        if (opt !== undefined)
            validateBlockOption(
                `${this.constructor.name}.${option}()`,
                'value',
                option,
                opt,
                BaseBlock
            )
        let rawValue: T | undefined = opt
        const important = this.getOptionCurrent('important')
        if (important && Object.hasOwn(important, option))
            rawValue = (important as Record<string, T | undefined>)[option]
        if (opt !== undefined && !this.__applyOptionsOnly)
            this.initOptions.set(option, rawValue)
        const resolvedValue =
            valueConverter === undefined
                ? this.__valueConverter<T, O>({
                      val: rawValue,
                      widthRelated: widthRelated,
                  })
                : valueConverter(this, rawValue as T)
        return this.__cacheOption(resolvedValue, option, defaultOpt) as O
    }
    __initResolved(key: string): unknown {
        const value = this.initOptions.get(key)
        if (value === undefined) return undefined
        const property = getPrototype(this, key)?.value as
            | PropertyFunc
            | undefined
        if (!property || property.valueConverter) return undefined
        return property.call(this, value)
    }
    __cacheOption<I, O>(opt: I, option: string, defaultOpt: O) {
        const value = this.getOptionCurrent(option)
        if (opt !== undefined) {
            this.setOptionCurrent(option, opt)
            return opt
        } else if (value === undefined) {
            this.setOptionCurrent(option, defaultOpt)
            return defaultOpt
        }
        return value
    }
    __valueConverter<T, O>({
        val,
        widthRelated,
    }: {
        val?: T
        widthRelated?: boolean
    }): O {
        if (typeof val === 'string') {
            if (/^\d/.test(val)) {
                return this.__unitConverter(val, widthRelated) as O
            }
            return this.__colorConverter(val) as O
        } else if (val instanceof Array) {
            const vals = []
            for (let i = 0, len = val.length; i < len; i++) {
                vals.push(this.__valueConverter({ val: val[i], widthRelated }))
            }
            return vals as O
        }
        return val as O
    }
    __unitConverter(value: string, widthRelated?: boolean) {
        const size = widthRelated ? this.__parentWidth : this.__parentHeight
        if (value.endsWith('px')) return Number(value.split('px')[0])
        else if (value.endsWith('%'))
            return fromPercentage(Number(value.split('%')[0]), size || 1)
        else if (value.endsWith('rem'))
            return fromRem(
                Number(value.split('rem')[0]),
                this.canvas?.width || 1
            )
        else if (value.endsWith('em'))
            return fromEm(Number(value.split('em')[0]), size || 1)
        else if (value.endsWith('vh'))
            return fromVH(
                Number(value.split('vh')[0]),
                this.canvas?.height || 1
            )
        else if (value.endsWith('vw'))
            return fromVW(Number(value.split('vw')[0]), this.canvas?.width || 1)
        else if (value.endsWith('cm'))
            return fromCm(Number(value.split('cm')[0]))
        else if (value.endsWith('mm'))
            return fromMm(Number(value.split('mm')[0]))
        else if (value.endsWith('q')) return fromQ(Number(value.split('q')[0]))
        else if (value.endsWith('in'))
            return fromIn(Number(value.split('in')[0]))
        else if (value.endsWith('pc'))
            return fromPc(Number(value.split('pc')[0]))
        else if (value.endsWith('pt'))
            return fromPt(Number(value.split('pt')[0]))
        return Number(value)
    }
    __colorConverter(value: string) {
        if (namedColors[value]) {
            return colorToRgba(value)
        } else if (value.startsWith('#')) {
            return hexToRgba(value)
        } else if (value.startsWith('hsl')) {
            return hslToRgba(value)
        }
        return value
    }
    __translateX(x: number) {
        const position = this.position()
        if (position === 'fixed') return
        this.x(this.x() + x)
        if (position === 'absolute' || position === 'relative') {
            if (this.left() !== undefined) this.left(this.left()! + x)
            else if (this.right() !== undefined) this.right(this.right()! - x)
        }
    }
    __translateY(y: number) {
        const position = this.position()
        if (position === 'fixed') return
        this.y(this.y() + y)
        if (position === 'absolute' || position === 'relative') {
            if (this.top() !== undefined) this.top(this.top()! + y)
            else if (this.bottom() !== undefined)
                this.bottom(this.bottom()! - y)
        }
    }
    __addEvent<E extends Event>(type: string, func: CustomEvent<E>) {
        if (this.canvas) {
            this.canvas.demandAddEvent(this, type, func as CustomEvent<Event>)
        } else
            (this.#pending['events:add'][type] ??= []).push(
                func as CustomEvent<Event>
            )
    }
    __removeEvent<E extends Event>(type: string, func: CustomEvent<E>) {
        if (this.canvas) {
            this.canvas.demandRemoveEvent(type, func as CustomEvent<Event>)
        } else
            (this.#pending['events:remove'][type] ??= []).push(
                func as CustomEvent<Event>
            )
    }
    __addAnimation(animationId: AnimationId, animator: Animator) {
        if (this.canvas) this.canvas.demandAddAnimation(animationId, animator)
        else this.#pending['animations:add'][animationId] = animator
    }
    __removeAnimation(animationId: AnimationId) {
        if (this.canvas) this.canvas.demandRemoveAnimation(animationId)
        else this.#pending['animations:remove'].push(animationId)
    }
    __registerZIndex() {
        if (this.nodeId) this.canvas?.registerZIndex(this.nodeId, this.zIndex())
    }
    __unregisterZIndex() {
        if (this.nodeId) this.canvas?.unregisterZIndex(this.nodeId)
    }
    __ImFirst() {
        if (this.nodeId) return this.canvas?.whoIsTheFirst(this.nodeId)
        return false
    }
    __addChildInternal(block: BaseBlock) {
        super.addChild(block)
    }
    __removeChildInternal(block: BaseBlock): void {
        super.removeChild(block)
        block.__childAdjustment = undefined
        block.__resetParentRotation()
    }
    __hasRenderCallback(): boolean {
        return this.getOptionCurrent('onRender') !== undefined
    }
    #canUpdateLocally(options?: readonly string[]): boolean {
        if (!this.__hasParentBlock || !options?.length) return false
        for (const key of options) {
            const property = getPrototype(this, key)?.value as
                | PropertyFunc
                | undefined
            if (!property?.localUpdate) return false
        }
        for (
            let parent = this.parentNode;
            parent;
            parent = parent.__hasParentBlock ? parent.parentNode : undefined
        ) {
            if (parent.__hasRenderCallback()) return false
        }
        return true
    }
    __invokeChange(options?: readonly string[]) {
        if (this.canvas && this.#canUpdateLocally(options)) {
            // Dependencies still see the same block and ancestor notifications.
            this.#invokeDependencies()
            for (
                let parent = this.parentNode;
                parent;
                parent = parent.__hasParentBlock ? parent.parentNode : undefined
            )
                parent.#invokeDependencies()
            this.canvas.demandLocalUpdate(this)
            return
        }
        this.#invokeDependencies()
        if (this.__hasParentBlock) {
            this.parentNode?.__invokeChange()
            return
        }
        this.canvas?.demandInvoke(this)
    }
    __updateLocalOptions(): void {
        const before = this.boundingBox
        const previousLayout = PARENT_LAYOUT_OPTIONS.map((key) =>
            this.getOptionCache(key)
        )
        this.updateCords()
        const after = this.boundingBox
        if (
            PARENT_LAYOUT_OPTIONS.some(
                (key, index) =>
                    this.getOptionCurrent(key) !== previousLayout[index]
            ) ||
            before.topLeft.x !== after.topLeft.x ||
            before.topLeft.y !== after.topLeft.y ||
            before.bottomRight.x !== after.bottomRight.x ||
            before.bottomRight.y !== after.bottomRight.y
        )
            this.parentNode?.__invokeChange()
    }
    __invokeDerivedSizeChanged() {
        this.__deriveSizeFromChilds()
        // the childs are laid out against the new size
        this.updateChildsCordinate()
        this.__hasParentBlock && this.parentNode?.__invokeDerivedSizeChanged()
    }
    __applyOptions() {
        this.__applyOptionsOnly = true
        for (const [key, value] of this.options) {
            getPrototype(this, key as string)?.value.call(this, value)
        }
        this.__applyOptionsOnly = false
    }
    __selectCursor(cursor: string) {
        if (this.nodeId !== undefined)
            this.canvas?.registerCursor(this.nodeId, cursor)
    }
    __resetCursor(cursor: string) {
        if (this.nodeId !== undefined)
            this.canvas?.unregisterCursor(this.nodeId, cursor)
    }
    __invokeHistory(
        before: Record<string, unknown>,
        after: Record<string, unknown>
    ) {
        if (this.nodeId) this.canvas?.demandHistory(this.nodeId, before, after)
    }
    __generatePayload(): BlockPayload {
        const childs: BlockPayload[] = []
        this.listOnlyChilds((b: BaseBlock) => {
            childs.push(b.__generatePayload())
        })
        return {
            nodeId: this.nodeId,
            name: this.constructor.name,
            options: Object.fromEntries(this.options),
            cacheOptions: Object.fromEntries(this.cacheOptions),
            childs: childs,
        }
    }
    __updateRunningEvent(event: string, isActive: boolean) {
        this.#runningEvents[event] = isActive
    }
    __isRunningEventActive(event: string) {
        return this.#runningEvents[event] || false
    }
    __disableRunningEvents() {
        for (const key of Object.keys(this.#runningEvents)) {
            this.#runningEvents[key] = false
        }
    }
    __rotateCordiantesByCenter(x: number, y: number, radian: number) {
        return rotateCordinatesByRadian(
            x,
            y,
            this.rotationCenterX(),
            this.rotationCenterY(),
            radian
        )
    }
    __rotation(): number {
        return this.rotate() + this.__parentRotate
    }
    __rotationCache(): number {
        return this.__rotateCache
    }
    __resetParentRotation() {
        this.__parentRotate = 0
    }
    /**
     * Tells whether a point of the canvas is inside of the block.
     *
     * @param event - The event the position is read from.
     */
    checkInBound(event: MouseEvent): boolean {
        const { x, y } = this.canvas?.getCursorPosition(event)!
        let topLeft = this.cornerTopLeft()
        let topRight = this.cornerTopRight()
        let bottomLeft = this.cornerBottomLeft()
        let bottomRight = this.cornerBottomRight()
        if (this.verticalFlip() !== this.horizontalFlip()) {
            if (this.verticalFlip()) {
                topLeft = this.cornerBottomLeft()
                topRight = this.cornerBottomRight()
                bottomLeft = this.cornerTopLeft()
                bottomRight = this.cornerTopRight()
            } else if (this.horizontalFlip()) {
                topLeft = this.cornerTopRight()
                topRight = this.cornerTopLeft()
                bottomLeft = this.cornerBottomRight()
                bottomRight = this.cornerBottomLeft()
            }
        }
        return checkInBound(
            x,
            y,
            topLeft.x,
            topLeft.y,
            topRight.x,
            topRight.y,
            bottomLeft.x,
            bottomLeft.y,
            bottomRight.x,
            bottomRight.y
        )
    }
    // the pointer is inside of this block or of one of its descendants
    __isInBoundTree(event: MouseEvent): boolean {
        if (this.checkInBound(event)) return true
        let isInside = false
        this.listAllChilds((b: BaseBlock) => {
            if (isInside) return
            if (b.checkInBound(event)) isInside = true
        })
        return isInside
    }
    listOnlyChilds<T extends BaseBlock>(
        _func: (block: T, currIdx: number, arrLen: number) => void
    ): void {
        requireCallback(
            `${this.constructor.name}.listOnlyChilds()`,
            'callback',
            _func
        )
        const childNodes = [...this.childNodes]
        for (let i = 0, len = childNodes.length; i < len; i++) {
            _func(childNodes[i] as T, i, len)
        }
    }
    /**
     * Calls a function for every child of the block and for every child of
     * its children.
     *
     * @param _func - The function that is called for every block.
     */
    listAllChilds(_func: (block: BaseBlock) => void): void {
        requireCallback(
            `${this.constructor.name}.listAllChilds()`,
            'callback',
            _func
        )
        preOrderTraversal(this, _func)
    }
    __isOption(key: string): boolean {
        const property = getPrototype(this, key)?.value
        if (typeof property !== 'function') return false
        return (
            Object.hasOwn(property, 'valueConverter') ||
            /\.__valueHandler\(/.test(property.toString())
        )
    }
    /**
     * Writes a set of options at once.
     *
     * The change is scheduled for the next frame, the block is not drawn
     * again right away.
     *
     * @param options - The options to write.
     */
    set(options: T): void {
        const method = `${this.constructor.name}.set()`
        requireRecord(method, 'options', options)
        const entries = Object.entries(options)
        for (const [key, value] of entries) {
            if (!this.__isOption(key))
                throw new TypeError(
                    `[2flex] ${method} does not recognize option "${key}".`
                )
            validateBlockOption(method, 'options.' + key, key, value, BaseBlock)
        }
        const before: Record<string, unknown> = {}
        const after: Record<string, unknown> = {}
        for (const [key, value] of entries) {
            const obj = getPrototype(this, key)
            const beforeValue =
                this.initOptions.get(key) ?? obj?.value.call(this)
            const handledVal = obj?.value.call(this, value)
            this.setOptionCurrent(
                key,
                value === undefined ? undefined : handledVal
            )
            before[key] = beforeValue
            after[key] = value
        }
        if (Object.keys(before).length !== 0) {
            this.__invokeHistory(before, after)
            this.__invokeChange(Object.keys(after))
        }
    }
    addDependency(target: BaseBlock) {
        const method = `${this.constructor.name}.addDependency()`
        if (!(target instanceof BaseBlock))
            invalidArgument(method, 'target', 'a BaseBlock', target)
        if (target === this) return
        target.#dependendBlocks.add(this)
        this.__invokeChange()
    }
    removeDependency(target: BaseBlock) {
        const method = `${this.constructor.name}.removeDependency()`
        if (!(target instanceof BaseBlock))
            invalidArgument(method, 'target', 'a BaseBlock', target)
        target.#dependendBlocks.delete(this)
    }
    bindTo(block: BaseBlock, options: string[]) {
        const method = `${this.constructor.name}.bindTo()`
        if (!(block instanceof BaseBlock))
            invalidArgument(method, 'block', 'a BaseBlock', block)
        if (
            !Array.isArray(options) ||
            !options.every((key) => typeof key === 'string' && key.trim())
        )
            invalidArgument(
                method,
                'options',
                'an array of nonempty option names',
                options
            )
        this.#bindOptions.push({ block, options })
    }
    unbind(block: BaseBlock) {
        const method = `${this.constructor.name}.unbind()`
        if (!(block instanceof BaseBlock))
            invalidArgument(method, 'block', 'a BaseBlock', block)
        this.#bindOptions = this.#bindOptions.filter((i) => i.block !== block)
    }
    findChilds<TQuery extends Partial<BaseBlockOptions>>(queries: TQuery) {
        requireRecord(
            `${this.constructor.name}.findChilds()`,
            'queries',
            queries
        )
        const blocks: BaseBlock[] = []
        this.listAllChilds((block: BaseBlock) => {
            for (const [k, v] of Object.entries(queries)) {
                if (block.getOptionCurrent(k) === v) blocks.push(block)
            }
        })
        return blocks
    }
    /**
     * Adds a child to the block.
     *
     * The child is added to the scene on the next frame.
     *
     * @param block - The block to add.
     */
    addChild(block: BaseBlock): void {
        const method = `${this.constructor.name}.addChild()`
        if (!(block instanceof BaseBlock))
            invalidArgument(method, 'block', 'a BaseBlock', block)
        for (
            let ancestor: Node | undefined = this;
            ancestor;
            ancestor = ancestor.parentNode
        ) {
            if (ancestor === block)
                throw new TypeError(
                    `[2flex] ${method} cannot add itself or an ancestor as a child.`
                )
        }
        super.addChild(block)
        block.__parentHidden = this.__isHidden()
        if (this.canvas) this.canvas.demandAddBlock(block)
        else this.#pending['addedChilds'].push(block)
        this.__invokeHistory({ removeChild: block }, { addChild: block })
        this.canvas?.demandInvoke(this)
    }
    /**
     * Removes a child from the block.
     *
     * The child is removed from the scene on the next frame.
     *
     * @param block - The block to remove.
     */
    removeChild(block: BaseBlock): void {
        const method = `${this.constructor.name}.removeChild()`
        if (!(block instanceof BaseBlock))
            invalidArgument(method, 'block', 'a BaseBlock', block)
        super.removeChild(block)
        block.__childAdjustment = undefined
        block.__resetParentRotation()
        block.__parentHidden = false
        if (this.canvas) this.canvas.demandRemoveBlock(block)
        else this.#pending['removedChilds'].push(block)
        this.__invokeHistory({ addChild: block }, { removeChild: block })
        this.canvas?.demandInvoke(this)
    }
    /**
     * Registers a handler for the event `contextmenu`.
     *
     * @param _func - The handler of the event.
     */
    contextMenu(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.contextMenu()`,
            'callback',
            _func
        )
        const out = (event: MouseEvent) => {
            if (this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__registerZIndex()
                if (this.__ImFirst()) {
                    _func(event)
                    this.__invokeChange()
                }
            } else this.__unregisterZIndex()
        }
        this.__addEvent<MouseEvent>('contextmenu', out)
    }
    /**
     * Registers a handler for the event `click`.
     *
     * @param _func - The handler of the event.
     */
    click(_func: (event: MouseEvent) => void) {
        requireCallback(`${this.constructor.name}.click()`, 'callback', _func)
        const out = (event: MouseEvent) => {
            if (this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__registerZIndex()
                if (this.__ImFirst()) {
                    _func(event)
                    this.__invokeChange()
                }
            } else this.__unregisterZIndex()
        }
        this.__addEvent<MouseEvent>('click', out)
    }
    /**
     * Registers a handler for the event `dblclick`.
     *
     * @param _func - The handler of the event.
     */
    dblclick(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.dblclick()`,
            'callback',
            _func
        )
        const out = (event: MouseEvent) => {
            if (this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__registerZIndex()
                if (this.__ImFirst()) {
                    _func(event)
                    this.__invokeChange()
                }
            } else this.__unregisterZIndex()
        }
        this.__addEvent<MouseEvent>('dblclick', out)
    }
    /**
     * Registers a handler for the event `mousedown`.
     *
     * @param _func - The handler of the event.
     */
    mousedown(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.mousedown()`,
            'callback',
            _func
        )
        const out = (event: MouseEvent) => {
            if (this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__registerZIndex()
                if (this.__ImFirst()) {
                    _func(event)
                    this.__invokeChange()
                }
            } else this.__unregisterZIndex()
        }
        this.__addEvent<MouseEvent>('mousedown', out)
    }
    /**
     * Registers a handler for the event `mouseup`.
     *
     * @param _func - The handler of the event.
     */
    mouseup(_func: (event: MouseEvent) => void) {
        requireCallback(`${this.constructor.name}.mouseup()`, 'callback', _func)
        const out = (event: MouseEvent) => {
            if (this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__registerZIndex()
                if (this.__ImFirst()) {
                    _func(event)
                    this.__invokeChange()
                }
            } else this.__unregisterZIndex()
        }
        this.__addEvent<MouseEvent>('mouseup', out)
    }
    /**
     * Registers a handler for the event `mousemove`.
     *
     * @param _func - The handler of the event.
     */
    mousemove(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.mousemove()`,
            'callback',
            _func
        )
        const out = (event: MouseEvent) => {
            if (this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__registerZIndex()
                if (this.__ImFirst()) {
                    _func(event)
                    this.__invokeChange()
                }
            } else this.__unregisterZIndex()
        }
        this.__addEvent<MouseEvent>('mousemove', out)
    }
    /**
     * Registers a handler for the event `mouseenter`.
     *
     * @param _func - The handler of the event.
     */
    mouseenter(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.mouseenter()`,
            'callback',
            _func
        )
        let isMouseEnter = false
        const enter = (event: MouseEvent) => {
            if (this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__registerZIndex()
                if (this.__ImFirst()) {
                    if (!isMouseEnter) {
                        _func(event)
                        this.__invokeChange()
                        isMouseEnter = true
                    }
                } else {
                    this.__unregisterZIndex()
                }
            } else {
                isMouseEnter = false
                this.__unregisterZIndex()
            }
        }
        this.__addEvent<MouseEvent>('mousemove', enter)
    }
    /**
     * Registers a handler for the event `mouseleave`.
     *
     * @param _func - The handler of the event.
     */
    mouseleave(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.mouseleave()`,
            'callback',
            _func
        )
        let isMouseLeave = false
        const leave = (event: MouseEvent) => {
            if (!this.checkInBound(event) && this.isMouseEventAllowed) {
                this.__unregisterZIndex()
                if (!isMouseLeave) {
                    _func(event)
                    this.__invokeChange()
                    isMouseLeave = true
                }
            } else {
                isMouseLeave = false
            }
        }
        this.__addEvent<MouseEvent>('mousemove', leave)
    }
    /**
     * Registers a handler for the event `mouseover`.
     *
     * @param _func - The handler of the event.
     */
    mouseover(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.mouseover()`,
            'callback',
            _func
        )
        const over = (event: MouseEvent) => {
            if (!this.isMouseEventAllowed) return
            if (!this.__isInBoundTree(event)) {
                this.#isMouseOver = false
                return
            }
            this.__registerZIndex()
            // the block above this one is visited first, so a covered block
            // is not reported as hovered
            if (!this.__ImFirst()) {
                this.__unregisterZIndex()
                this.#isMouseOver = false
                return
            }
            if (!this.#isMouseOver) {
                this.#isMouseOver = true
                _func(event)
                this.__invokeChange()
            }
        }
        this.__addEvent<MouseEvent>('mousemove', over)
    }
    /**
     * Registers a handler for the event `mouseout`.
     *
     * @param _func - The handler of the event.
     */
    mouseout(_func: (event: MouseEvent) => void) {
        requireCallback(
            `${this.constructor.name}.mouseout()`,
            'callback',
            _func
        )
        const out = (event: MouseEvent) => {
            if (!this.isMouseEventAllowed) {
                // the pointer left the canvas
                if (this.#isMouseOut) {
                    this.#isMouseOut = false
                    _func(event)
                    this.__invokeChange()
                }
                return
            }
            if (this.__isInBoundTree(event)) {
                this.__registerZIndex()
                // the block is still the topmost one, so it is not left, a
                // covered block is left
                if (this.__ImFirst()) {
                    this.#isMouseOut = false
                } else {
                    this.__unregisterZIndex()
                    if (!this.#isMouseOut) {
                        this.#isMouseOut = true
                        _func(event)
                        this.__invokeChange()
                    }
                }
                return
            }
            // the pointer is not inside of this block
            this.__unregisterZIndex()
            if (!this.#isMouseOut) {
                this.#isMouseOut = true
                _func(event)
                this.__invokeChange()
            }
        }
        this.__addEvent<MouseEvent>('mousemove', out)
    }
    /**
     * Registers a handler for the event `keydown`.
     *
     * @param _func - The handler of the event.
     */
    keydown(_func: (event: KeyboardEvent) => void) {
        requireCallback(`${this.constructor.name}.keydown()`, 'callback', _func)
        const down = (event: KeyboardEvent) => {
            if (this.canvas?.isFocused) {
                event.preventDefault()
                _func(event)
                this.__invokeChange()
            }
        }
        this.__addEvent<KeyboardEvent>('keydown', down)
    }
    /**
     * Registers a handler for the event `keyup`.
     *
     * @param _func - The handler of the event.
     */
    keyup(_func: (event: KeyboardEvent) => void) {
        requireCallback(`${this.constructor.name}.keyup()`, 'callback', _func)
        const up = (event: KeyboardEvent) => {
            if (this.canvas?.isFocused) {
                event.preventDefault()
                _func(event)
                this.__invokeChange()
            }
        }
        this.__addEvent<KeyboardEvent>('keyup', up)
    }
    /**
     * Registers a handler for the event `wheel`.
     *
     * @param _func - The handler of the event.
     */
    wheel(_func: (event: WheelEvent) => void) {
        requireCallback(`${this.constructor.name}.wheel()`, 'callback', _func)
        const wheel = (event: WheelEvent) => {
            if (this.canvas?.isFocused) {
                event.preventDefault()
                _func(event)
                this.__invokeChange()
            }
        }
        this.__addEvent<WheelEvent>('wheel', wheel)
    }
}

export interface BaseBlock extends OptionAccessors<BaseBlockOptions> {}
