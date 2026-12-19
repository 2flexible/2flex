import {
    ShapeBlock,
    rotateCordinatesByRadian,
    type BaseBlock,
    type Canvas,
    type OwnOptionAccessors,
    type ShapeBlockOptions,
} from '@2flexible/2flex'

export type PipeSide = 'left' | 'right'
export type PipePortSide = PipeSide | 'top' | 'bottom'
export type PipePortId =
    | PipePortSide
    | 'fuel-a'
    | 'fuel-b'
    | 'outlet'
    | 'upper-inlet'
    | 'lower-inlet'
    | 'upper-left'
    | 'upper-right'
    | 'lower-left'
    | 'lower-right'
    | 'top-left'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-right'
export type PipeFinish = 'current' | 'solid-metal' | 'water-flow'
export const PIPE_SIDES: readonly PipeSide[] = ['left', 'right']

export interface PipePoint {
    x: number
    y: number
}

export interface PipeFlange extends PipePoint {
    angle: number
}

export type PipePortBlock = BaseBlock & {
    pipePort(side: PipePortId): PipePoint
    pipeFlange(side: PipePortId): PipeFlange
    pipeSides?(): readonly PipePortId[]
}

export interface PipeConnection {
    readonly block: PipePortBlock
    readonly side: PipePortId
}

export interface SavedPipeConnection {
    key: PipePortId
    target: string
    port: PipePortId
}

interface Follower {
    readonly block: PipePortBlock
    readonly key: PipePortId
}

const outgoing = new WeakMap<
    PipePortBlock,
    ReadonlyMap<PipePortId, PipeConnection>
>()
const incoming = new WeakMap<PipePortBlock, Map<PipePortId, Follower>>()

/** Shades the existing flange gradient toward white or black. */
export function shadeFlangeStops(
    stops: [offset: number, color: string][],
    intensity: number
): [offset: number, color: string][] {
    if (!Number.isFinite(intensity) || intensity === 0) return stops
    const amount = Math.min(1, Math.abs(intensity))
    const shade = intensity > 0 ? 255 : 0
    return stops.map(([offset, color]) => {
        const channels = [1, 3, 5].map((start) => {
            const channel = Number.parseInt(color.slice(start, start + 2), 16)
            return Math.round(channel + (shade - channel) * amount)
        })
        return [offset, `rgb(${channels.join(', ')})`]
    })
}

type PipePortPreview = 'moving' | 'target'
const previews = new WeakMap<
    PipePortBlock,
    Partial<Record<PipePortId, PipePortPreview>>
>()

export function pipePortPreview(
    block: PipePortBlock,
    side: PipePortId
): PipePortPreview | undefined {
    return previews.get(block)?.[side]
}

export function setPipePortPreview(
    block: PipePortBlock,
    side: PipePortId,
    preview?: PipePortPreview
): void {
    const ports = previews.get(block) ?? {}
    if (ports[side] === preview) return
    ports[side] = preview
    previews.set(block, ports)
    block.canvas?.demandInvoke(block)
}

export const isPipeSide = (value: unknown): value is PipeSide =>
    value === 'left' || value === 'right'

/** Returns the flange sides supported by a block. */
export const pipePortSides = (block: PipePortBlock): readonly PipePortId[] =>
    block.pipeSides?.() ?? PIPE_SIDES

export const isPipePortBlock = (block?: BaseBlock): block is PipePortBlock =>
    !!block &&
    'pipePort' in block &&
    typeof block.pipePort === 'function' &&
    'pipeFlange' in block &&
    typeof block.pipeFlange === 'function'

/** Creates an ID independent of canvas-assigned node IDs. */
export const createEndpointId = (): string => {
    const random = globalThis.crypto.getRandomValues(new Uint32Array(4))
    return `port-${Array.from(random, (value) => value.toString(16).padStart(8, '0')).join('')}`
}

export function readEndpointId(block: PipePortBlock): string | undefined {
    const id = block.getOptionCurrent('endpointId')
    return typeof id === 'string' && id.length > 0 ? id : undefined
}

const PORT_IDS: readonly PipePortId[] = [
    'left',
    'right',
    'top',
    'bottom',
    'fuel-a',
    'fuel-b',
    'outlet',
    'upper-inlet',
    'lower-inlet',
    'upper-left',
    'upper-right',
    'lower-left',
    'lower-right',
    'top-left',
    'top-right',
    'bottom-left',
    'bottom-right',
]

const isPortId = (value: unknown): value is PipePortId =>
    PORT_IDS.some((side) => side === value)

export const isSavedPipeConnection = (
    value: unknown
): value is SavedPipeConnection =>
    !!value &&
    typeof value === 'object' &&
    'key' in value &&
    isPortId(value.key) &&
    'port' in value &&
    isPortId(value.port) &&
    'target' in value &&
    typeof value.target === 'string' &&
    value.target.length > 0

function isInScene(block: PipePortBlock): boolean {
    // A block without an ID may have been connected before the first render.
    if (!block.canvas || block.nodeId === undefined) return true
    return block.canvas.find({ nodeId: block.nodeId })[0] === block
}

export function pipePortFollower(
    block: PipePortBlock,
    side: PipePortId
): Follower | undefined {
    const owner = incoming.get(block)?.get(side)
    return owner &&
        pipePortSides(block).includes(side) &&
        pipePortSides(owner.block).includes(owner.key) &&
        isInScene(owner.block)
        ? owner
        : undefined
}

export const createPipeConnections = (owner: PipePortBlock) =>
    new PipeConnections(owner)

class PipeConnections {
    #owner: PipePortBlock
    #links = new Map<PipePortId, PipeConnection>()

    constructor(owner: PipePortBlock) {
        this.#owner = owner
        outgoing.set(owner, this.#links)
    }

    get(side: PipePortId): PipeConnection | undefined {
        const link = this.#links.get(side)
        return link &&
            pipePortSides(this.#owner).includes(side) &&
            pipePortSides(link.block).includes(link.side) &&
            isInScene(link.block)
            ? link
            : undefined
    }

    canConnect(
        key: PipePortId,
        block: PipePortBlock,
        port: PipePortId
    ): boolean {
        if (
            !pipePortSides(this.#owner).includes(key) ||
            !pipePortSides(block).includes(port)
        )
            return false
        const canvas = this.#owner.canvas
        if (canvas && block.canvas && canvas !== block.canvas) return false
        if (!isInScene(block) || this.#reaches(block, this.#owner, new Set()))
            return false

        if (pipePortFollower(this.#owner, key)) return false
        const targetLink = outgoing.get(block)?.get(port)
        if (targetLink && isInScene(targetLink.block)) return false
        const follower = pipePortFollower(block, port)
        return (
            !follower ||
            (follower.block === this.#owner && follower.key === key)
        )
    }

    connect(key: PipePortId, link: PipeConnection): boolean {
        if (!this.canConnect(key, link.block, link.side)) return false
        const previous = this.#links.get(key)
        if (previous?.block === link.block && previous.side === link.side)
            return true

        this.#removeIncoming(key, previous)
        this.#links.set(key, link)
        let ports = incoming.get(link.block)
        if (!ports) {
            ports = new Map()
            incoming.set(link.block, ports)
        }
        ports.set(link.side, { block: this.#owner, key })
        this.#releaseDependency(previous)
        this.#owner.addDependency(link.block)
        link.block.canvas?.demandInvoke(link.block)
        return true
    }

    disconnect(key: PipePortId): void {
        const previous = this.#links.get(key)
        if (!previous) return
        this.#links.delete(key)
        this.#removeIncoming(key, previous)
        this.#releaseDependency(previous)
        this.#owner.__invokeChange()
    }

    clear(): void {
        for (const key of this.#links.keys()) this.disconnect(key)
    }

    prune(): void {
        for (const [key, link] of this.#links) {
            if (
                !pipePortSides(this.#owner).includes(key) ||
                !pipePortSides(link.block).includes(link.side) ||
                !isInScene(link.block)
            )
                this.disconnect(key)
        }
    }

    save(): SavedPipeConnection[] {
        const saved: SavedPipeConnection[] = []
        for (const [key, { block, side }] of this.#links) {
            const target = readEndpointId(block)
            if (
                target &&
                block.canvas === this.#owner.canvas &&
                isInScene(block)
            )
                saved.push({ key, target, port: side })
        }
        return saved
    }

    #reaches(
        from: PipePortBlock,
        target: PipePortBlock,
        seen: Set<PipePortBlock>
    ): boolean {
        if (from === target) return true
        if (seen.has(from)) return false
        seen.add(from)
        for (const { block } of outgoing.get(from)?.values() ?? [])
            if (isInScene(block) && this.#reaches(block, target, seen))
                return true
        return false
    }

    #removeIncoming(key: PipePortId, link?: PipeConnection): void {
        if (!link) return
        const ports = incoming.get(link.block)
        const follower = ports?.get(link.side)
        if (follower?.block === this.#owner && follower.key === key)
            ports?.delete(link.side)
        if (isInScene(link.block)) link.block.canvas?.demandInvoke(link.block)
    }

    #releaseDependency(link?: PipeConnection): void {
        if (!link) return
        for (const { block } of this.#links.values())
            if (block === link.block) return
        this.#owner.removeDependency(link.block)
    }
}

/** Converts a pointer on a scaled canvas into scene coordinates. */
export function endpointPointer(canvas: Canvas, event: PointerEvent) {
    const rect = canvas.canvas.getBoundingClientRect()
    const view = canvas.currentPosition
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
        point: {
            x: ((event.clientX - rect.left) * scaleX - view.x) / view.z,
            y: ((event.clientY - rect.top) * scaleY - view.y) / view.z,
        },
        scale: view.z / scaleX,
    }
}

/** Options shared by boiler blocks with external flanges. */
export interface PipeJoinOptions extends ShapeBlockOptions {
    showPorts?: boolean
    endpointId?: string
    flangeHighlightIntensity?: Partial<Record<PipePortId, number>>
}

/** Lets every flanged boiler shape snap using native whole-block dragging. */
export abstract class PipeJoinBlock<
    T extends PipeJoinOptions = PipeJoinOptions,
> extends ShapeBlock<T> {
    #endpoints = createPipeConnections(this)
    #savedConnections: SavedPipeConnection[] = []
    #dragging = false
    #dragEventsAdded = false
    #followQueued = false
    #preview?: { side: PipePortId; target: PipeConnection }

    constructor(options: T) {
        super({ rotationCenter: 'self', ...options })
        this.addProperty('showPorts', true)
        this.addProperty('endpointId', undefined)
        this.endpointId(options.endpointId ?? createEndpointId())
        this.addProperty('flangeHighlightIntensity', undefined)
        this.addProperty('pipeConnections', undefined)
    }

    pipePort(side: PipePortId): PipePoint {
        const { x, y } = this.pipeFlange(side)
        return { x, y }
    }
    abstract pipeFlange(side: PipePortId): PipeFlange

    pipeSides(): readonly PipePortId[] {
        return PIPE_SIDES
    }

    /** Resolves a flange drawn in the block's design coordinate system. */
    designFlange(
        bounds: { x: number; y: number; width: number; height: number },
        flange: PipeFlange
    ): PipeFlange {
        const x =
            this.x() + ((flange.x - bounds.x) * this.width()) / bounds.width
        const y =
            this.y() + ((flange.y - bounds.y) * this.height()) / bounds.height
        const cx = this.rotationCenterX() ?? this.x() + this.width() / 2
        const cy = this.rotationCenterY() ?? this.y() + this.height() / 2
        const dx = Math.cos(flange.angle) * (this.horizontalFlip() ? -1 : 1)
        const dy = Math.sin(flange.angle) * (this.verticalFlip() ? -1 : 1)
        return {
            ...rotateCordinatesByRadian(
                this.horizontalFlip() ? 2 * cx - x : x,
                this.verticalFlip() ? 2 * cy - y : y,
                cx,
                cy,
                this.__rotation()
            ),
            angle:
                Math.atan2(
                    dy * bounds.height * this.width(),
                    dx * bounds.width * this.height()
                ) + this.__rotation(),
        }
    }

    flangePreviewIntensity(side: PipePortId): number {
        return this.showPorts() && pipePortPreview(this, side)
            ? (this.flangeHighlightIntensity()?.[side] ?? 0.34)
            : 0
    }

    #anchor(
        exclude?: PipePortId
    ): { side: PipePortId; target: PipeFlange } | undefined {
        for (const side of this.pipeSides()) {
            if (side === exclude) continue
            const link = this.connectionAt(side)
            if (link) return { side, target: link.block.pipeFlange(link.side) }
        }
    }

    #projectFlange(
        side: PipePortId,
        anchor: PipePortId,
        target: PipeFlange
    ): PipeFlange {
        const source = this.pipeFlange(anchor)
        const flange = this.pipeFlange(side)
        const turn = target.angle + Math.PI - source.angle
        const rotated = rotateCordinatesByRadian(
            flange.x,
            flange.y,
            source.x,
            source.y,
            turn
        )
        return {
            x: rotated.x + target.x - source.x,
            y: rotated.y + target.y - source.y,
            angle: flange.angle + turn,
        }
    }

    #matches(source: PipeFlange, target: PipeFlange): boolean {
        return (
            Math.hypot(source.x - target.x, source.y - target.y) < 0.001 &&
            Math.cos(source.angle - target.angle) < -0.999999
        )
    }

    connectionAt(side: PipePortId): PipeConnection | undefined {
        return this.#endpoints.get(side)
    }

    /** Checks whether an available target can mate with the flange without changing dimensions. */
    canStickEndpoint(
        side: PipePortId,
        block: PipePortBlock,
        targetSide: PipePortId
    ): boolean {
        if (!this.#endpoints.canConnect(side, block, targetSide)) return false
        const anchor = this.#anchor(side)
        if (!anchor) return true
        return this.#matches(
            this.#projectFlange(side, anchor.side, anchor.target),
            block.pipeFlange(targetSide)
        )
    }

    /** Attaches and aligns an endpoint with the target flange. */
    joinEndpoint(
        side: PipePortId,
        block: PipePortBlock,
        targetSide: PipePortId
    ): boolean {
        if (!this.canStickEndpoint(side, block, targetSide)) return false
        if (!this.#endpoints.connect(side, { block, side: targetSide }))
            return false
        if (!this.#anchor(side))
            this.#alignTo(side, block.pipeFlange(targetSide))
        return true
    }

    /** Releases the joint without changing the pipe's geometry. */
    unstickEndpoint(side: PipePortId): void {
        this.#endpoints.disconnect(side)
    }

    __generatePayload(): ReturnType<ShapeBlock['__generatePayload']> {
        const payload = super.__generatePayload()
        Object.assign(payload.options, {
            pipeConnections: this.#endpoints.save(),
        })
        return payload
    }

    #restoreConnections(): void {
        const canvas = this.canvas
        if (!canvas || this.#savedConnections.length === 0) return
        // updateCords runs after the added blocks have initialized on this canvas.
        const targets = canvas.find({}).filter(isPipePortBlock)
        const ids = new Map<string, PipePortBlock | undefined>()
        for (const block of targets) {
            const id = readEndpointId(block)
            if (id) ids.set(id, ids.has(id) ? undefined : block)
        }
        const saved = this.#savedConnections
        this.#savedConnections = []
        for (const { key, target, port } of saved) {
            const block = ids.get(target)
            if (block) this.#endpoints.connect(key, { block, side: port })
        }
    }

    /** Aligns the entire shape using native position and rotation. */
    #alignTo(side: PipePortId, target: PipeFlange): boolean {
        const port = this.pipeFlange(side)
        const angle = target.angle + Math.PI - port.angle
        const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
        if (
            Math.abs(turn) < 1e-9 &&
            Math.hypot(target.x - port.x, target.y - port.y) < 1e-9
        )
            return false
        const cx = this.rotationCenterX() ?? this.x() + this.width() / 2
        const cy = this.rotationCenterY() ?? this.y() + this.height() / 2
        const rotated = rotateCordinatesByRadian(port.x, port.y, cx, cy, turn)
        this.rotate(this.rotate() + turn)
        this.__translateX(target.x - rotated.x)
        this.__translateY(target.y - rotated.y)
        this.__invokeChange()
        return true
    }

    init(): void {
        this.#restoreNativeGeometry()
        super.init()
        const saved = this.getOptionCurrent<unknown>('pipeConnections')
        if (Array.isArray(saved)) {
            this.#endpoints.clear()
            this.#savedConnections = saved.filter(isSavedPipeConnection)
            this.setOptionCurrent('pipeConnections', undefined)
        }
        // Observe native body dragging after the core has applied its translation.
        if (!this.#dragEventsAdded) {
            this.#dragEventsAdded = true
            this.__addEvent<MouseEvent>('mousemove', () => {
                if (
                    !this.draggable() ||
                    !this.__isRunningEventActive('dragging')
                )
                    return
                // A native drag handler registered after initialization runs later in this event.
                if (
                    this.x() === this.getOptionCache('x') &&
                    this.y() === this.getOptionCache('y')
                )
                    queueMicrotask(() => this.#dragMove())
                else this.#dragMove()
            })
            this.__addEvent<MouseEvent>('mouseup', () => this.#dragEnd())
            this.__addEvent<MouseEvent>('mouseleave', () => {
                this.#setPreview()
                this.#dragging = false
            })
        }
    }

    #restoreNativeGeometry(): void {
        if (!this.getOptionCurrent('cornerTopLeft')) return
        if (
            ![this.x(), this.y(), this.width(), this.height()].every(
                Number.isFinite
            )
        )
            return
        // A straight pipe is rectangular. Rebuild its local corners from its
        // native dimensions so loading a rotated pipe cannot rotate them twice.
        const x = this.x()
        const y = this.y()
        const xEnd = x + this.width()
        const yEnd = y + this.height()
        const leftX = this.horizontalFlip() ? xEnd : x
        const rightX = this.horizontalFlip() ? x : xEnd
        const topY = this.verticalFlip() ? yEnd : y
        const bottomY = this.verticalFlip() ? y : yEnd
        this.cornerTopLeft({ x: leftX, y: topY })
        this.cornerTopRight({ x: rightX, y: topY })
        this.cornerBottomLeft({ x: leftX, y: bottomY })
        this.cornerBottomRight({ x: rightX, y: bottomY })
    }

    #targetsSettled(): boolean {
        for (const side of this.pipeSides()) {
            const block = this.connectionAt(side)?.block
            if (!block) continue
            if (
                ['x', 'y', 'width', 'height', 'rotate'].some(
                    (key) =>
                        block.getOptionCurrent(key) !==
                        block.getOptionCache(key)
                )
            ) {
                if (!this.#followQueued) {
                    this.#followQueued = true
                    queueMicrotask(() => {
                        this.#followQueued = false
                        this.canvas?.demandInvoke(this)
                    })
                }
                return false
            }
        }
        return true
    }

    updateCords(): void {
        super.updateCords()
        this.#restoreConnections()
        this.#endpoints.prune()
        if (this.#dragging || !this.#targetsSettled()) return
        if (
            this.__isRunningEventActive('resizing') ||
            this.__isRunningEventActive('rotating')
        ) {
            this.#releaseJoins()
            return
        }
        const anchor = this.#anchor()
        if (!anchor) return
        if (this.#alignTo(anchor.side, anchor.target)) {
            super.updateCords()
            queueMicrotask(() => this.__invokeChange())
        }
        for (const side of this.pipeSides()) {
            if (side === anchor.side) continue
            const link = this.connectionAt(side)
            if (
                link &&
                !this.#matches(
                    this.pipeFlange(side),
                    link.block.pipeFlange(link.side)
                )
            )
                this.#endpoints.disconnect(side)
        }
    }

    #releaseJoins(): void {
        for (const side of this.pipeSides()) {
            this.#endpoints.disconnect(side)
            const follower = pipePortFollower(this, side)
            if (follower?.block instanceof PipeJoinBlock)
                follower.block.unstickEndpoint(follower.key)
        }
    }

    #nearestTarget(): { side: PipePortId; target: PipeConnection } | undefined {
        const canvas = this.canvas
        if (!canvas) return
        const rect = canvas.canvas.getBoundingClientRect()
        let closest =
            (24 * canvas.width) / (rect.width * canvas.currentPosition.z)
        let preview: { side: PipePortId; target: PipeConnection } | undefined
        const targets = canvas.find({}).filter(isPipePortBlock)
        for (const side of this.pipeSides()) {
            const point = this.pipePort(side)
            for (const block of targets) {
                if (block.__isHidden()) continue
                for (const targetSide of pipePortSides(block)) {
                    if (
                        this.connectionAt(side) ||
                        !this.canStickEndpoint(side, block, targetSide)
                    )
                        continue
                    const port = block.pipePort(targetSide)
                    const distance = Math.hypot(
                        port.x - point.x,
                        port.y - point.y
                    )
                    if (distance >= closest) continue
                    closest = distance
                    preview = { side, target: { block, side: targetSide } }
                }
            }
        }
        return preview
    }

    #setPreview(preview?: { side: PipePortId; target: PipeConnection }): void {
        const previous = this.#preview
        if (
            previous?.side === preview?.side &&
            previous?.target.block === preview?.target.block &&
            previous?.target.side === preview?.target.side
        )
            return
        if (previous) {
            setPipePortPreview(this, previous.side)
            setPipePortPreview(previous.target.block, previous.target.side)
        }
        if (preview) {
            setPipePortPreview(this, preview.side, 'moving')
            setPipePortPreview(
                preview.target.block,
                preview.target.side,
                'target'
            )
        }
        this.#preview = preview
    }

    #dragMove(): void {
        if (
            !this.draggable() ||
            !this.__isRunningEventActive('dragging') ||
            !this.__ImFirst() ||
            !this.isMouseEventAllowed ||
            this.__isRunningEventActive('resizing') ||
            this.__isRunningEventActive('rotating')
        )
            return
        if (!this.#dragging) {
            if (
                this.x() === this.getOptionCache('x') &&
                this.y() === this.getOptionCache('y')
            )
                return
            this.#dragging = true
            this.#releaseJoins()
        }
        this.updateCords()
        this.#setPreview(this.#nearestTarget())
    }

    #dragEnd(): void {
        if (!this.#dragging) return
        const preview = this.#preview
        this.#setPreview()
        this.#dragging = false
        if (
            !preview ||
            !this.joinEndpoint(
                preview.side,
                preview.target.block,
                preview.target.side
            )
        )
            return
        // Connect any additional flanges that fit the resulting rigid pose.
        this.updateCords()
        for (const side of this.pipeSides()) {
            if (this.connectionAt(side)) continue
            const next = this.#nearestTarget()
            if (!next) break
            if (
                !this.joinEndpoint(
                    next.side,
                    next.target.block,
                    next.target.side
                )
            )
                break
        }
    }
}

export interface PipeJoinBlock<
    T extends PipeJoinOptions = PipeJoinOptions,
> extends OwnOptionAccessors<PipeJoinOptions, ShapeBlockOptions> {}
