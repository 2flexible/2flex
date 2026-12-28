import { InputBlock } from '../input/input'
import {
    RectangleBlock,
    ShapeBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
} from '@2flexible/2flex'

export interface ComboboxBlockOptions extends RectangleBlockOptions {
    items?: string[]
    value?: string
    placeholder?: string
    textColor?: ColorType
    listBackgroundColor?: ColorType
    rowHoverColor?: ColorType
    rowHeight?: number
    maxRows?: number
    onValueChange?: (value: string) => void
}

/** A searchable single choice list. Typing filters the list without changing the selection. */
export class ComboboxBlock extends RectangleBlock<ComboboxBlockOptions> {
    #panel: RectangleBlock
    #content: ShapeBlock
    #search: InputBlock
    #cursor: ShapeBlock
    #caret = 0
    #anchor = 0
    #scrolling = false
    #events?: AbortController
    #query = ''
    #matches: string[] = []
    #active = 0
    #rows = 0
    #previousZ?: number

    constructor(options: ComboboxBlockOptions) {
        super({
            width: 200,
            height: 32,
            backgroundColor: '#f1f5f9',
            borderRadius: 8,
            ...options,
        })
        this.addProperty(
            'items',
            [],
            false,
            (block: ComboboxBlock) => block.#filter(),
            (block: ComboboxBlock, value: unknown) =>
                Array.isArray(value)
                    ? value.map(String)
                    : (block.getOptionCurrent('items') ?? [])
        )
        this.addProperty(
            'value',
            '',
            false,
            undefined,
            (block: ComboboxBlock, value: unknown) =>
                String(value ?? block.getOptionCurrent('value') ?? '')
        )
        this.addProperty('placeholder', 'Select an option')
        this.addProperty('textColor', '#18212f')
        this.addProperty('listBackgroundColor', '#ffffff')
        this.addProperty('rowHoverColor', '#e2e8f0')
        this.addProperty('rowHeight', 32)
        this.addProperty('maxRows', 6)
        this.addProperty('onValueChange', undefined)
        this.#search = new InputBlock({
            position: 'absolute',
            hidden: true,
            editable: false,
            zIndex: 2,
            fontSize: 13,
            fontFamily: 'system-ui, sans-serif',
            textMargin: [7, 0, 0, 10],
            overflowX: 'hidden',
            borderRadius: 7,
        })
        this.#cursor = new ShapeBlock({
            position: 'absolute',
            hidden: true,
            zIndex: 3,
        })
        this.#cursor.draw((ctx) => {
            ctx.save()
            ctx.font = '13px system-ui, sans-serif'
            const measure = (index: number) =>
                Math.min(
                    this.width() - 10,
                    10 + ctx.measureText(this.#query.slice(0, index)).width
                )
            const start = measure(this.#anchor)
            const end = measure(this.#caret)
            ctx.fillStyle = this.textColor()
            ctx.globalAlpha = start === end ? 1 : 0.25
            ctx.fillRect(
                this.#search.x() + Math.min(start, end),
                this.#search.y() + 6,
                Math.max(1, Math.abs(start - end)),
                18
            )
            ctx.restore()
        })
        this.#panel = new RectangleBlock({
            position: 'absolute',
            hidden: true,
            zIndex: 1,
            overflowX: 'hidden',
            overflowY: 'scroll',
            borderRadius: 8,
        })
        this.#content = new ShapeBlock({ position: 'relative' })
        this.#content.draw((context) => this.#drawList(context))
        this.#panel.addChild(this.#content)
        this.addChild(this.#panel)
        this.addChild(this.#search)
        this.addChild(this.#cursor)
        this.click(() => this.open())
    }

    get opened() {
        return !!this.#events
    }

    draw() {
        super.draw()
        const ctx = this.context
        if (!ctx) return
        const x = this.x(),
            y = this.y() + this.height() / 2
        ctx.save()
        ctx.font = '13px system-ui, sans-serif'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = this.textColor()
        const label = String(this.value() || this.placeholder())
        ctx.fillText(label, x + 10, y, Math.max(1, this.width() - 36))
        ctx.beginPath()
        ctx.moveTo(x + this.width() - 18, y - 2)
        ctx.lineTo(x + this.width() - 10, y - 2)
        ctx.lineTo(x + this.width() - 14, y + 3)
        ctx.fill()
        ctx.restore()
    }

    #drawList(ctx: OffscreenCanvasRenderingContext2D) {
        const row = this.rowHeight()
        ctx.save()
        ctx.translate(this.#content.x(), this.#content.y())
        ctx.font = '13px system-ui, sans-serif'
        ctx.textBaseline = 'middle'
        const labels = this.#matches.length ? this.#matches : ['No matches']
        labels.forEach((label, index) => {
            if (index === this.#active) {
                ctx.fillStyle = this.rowHoverColor()
                ctx.fillRect(0, row * index, this.#content.width(), row)
            }
            ctx.fillStyle = this.textColor()
            ctx.fillText(
                label,
                10,
                row * (index + 0.5),
                this.#content.width() - 20
            )
        })
        ctx.restore()
    }

    #edit(text: string) {
        const start = Math.min(this.#anchor, this.#caret)
        const end = Math.max(this.#anchor, this.#caret)
        this.#query =
            this.#query.slice(0, start) + text + this.#query.slice(end)
        this.#anchor = this.#caret = start + text.length
        this.#filter()
    }

    #scroll(offset: number) {
        const max = Math.max(0, this.#content.height() - this.#panel.height())
        this.#panel.overflowPositionY(-Math.max(0, Math.min(max, offset)))
        this.canvas?.demandInvoke(this.#panel)
    }

    #filter() {
        if (!this.opened || !this.canvas) return
        const query = this.#query.toLowerCase()
        this.#matches = (this.getOptionCurrent<string[]>('items') ?? []).filter(
            (label) => label.toLowerCase().includes(query)
        )
        this.#search.value(this.#query || 'Search…')
        this.canvas.demandInvoke(this.#cursor)
        this.#active = this.#matches.length ? 0 : -1
        const { ty, scale } = this.canvas.view
        const top = -ty / scale
        const below = this.y() + this.height() + 4
        const space = top + this.canvas.height / scale - below
        const above = this.y() - top - 4
        const row = this.rowHeight()
        const count = Math.min(
            this.maxRows(),
            Math.max(1, this.#matches.length)
        )
        const searchHeight = 34
        const upwards = space < row * count + searchHeight && above > space
        this.#rows = Math.max(
            1,
            Math.min(
                count,
                Math.floor(((upwards ? above : space) - searchHeight) / row)
            )
        )
        const height = row * this.#rows
        const y = upwards ? this.y() - height - searchHeight - 4 : below
        this.#search.set({
            x: this.x(),
            y,
            width: this.width(),
            height: 30,
            backgroundColor: this.listBackgroundColor(),
            textColor: this.textColor(),
            hidden: false,
        })
        this.#cursor.set({
            x: this.x(),
            y,
            width: this.width(),
            height: 30,
            hidden: false,
        })
        this.#content.set({
            x: 0,
            y: 0,
            width: this.width() - 16,
            height: row * Math.max(1, this.#matches.length),
        })
        this.#panel.set({
            x: this.x(),
            y: y + searchHeight,
            backgroundColor: this.listBackgroundColor(),
            overflowPositionY: 0,
            width: this.width(),
            height,
            hidden: false,
        })
        this.canvas.demandInvoke(this)
    }

    #focus(index: number) {
        if (!this.#matches.length) return
        this.#active = Math.max(0, Math.min(index, this.#matches.length - 1))
        const top = this.#active * this.rowHeight()
        const offset = -this.#panel.overflowPositionY()
        this.#scroll(
            Math.max(
                top + this.rowHeight() - this.#panel.height(),
                Math.min(top, offset)
            )
        )
    }

    #choose(index: number) {
        const value = this.#matches[index]
        if (value === undefined) return
        this.close()
        if (value === String(this.value())) return
        this.value(value)
        this.onValueChange()?.(value)
    }

    open() {
        const canvas = this.canvas
        if (!canvas || this.opened) return
        this.#events = new AbortController()
        this.#previousZ = this.zIndex()
        this.set({ zIndex: 1000 })
        this.#query = ''
        this.#anchor = this.#caret = 0
        this.#scrolling = false
        this.#filter()
        const surface = canvas.canvas
        surface.focus({ preventScroll: true })
        const options = { capture: true, signal: this.#events.signal }
        const rowAt = (event: MouseEvent) =>
            Math.floor(
                (canvas.getCursorPosition(event).y - this.#content.y()) /
                    this.rowHeight()
            )
        window.addEventListener(
            'mousedown',
            (event) => {
                this.#scrolling = false
                if (
                    event.target === surface &&
                    this.#search.checkInBound(event)
                ) {
                    const ctx = this.context
                    if (ctx) {
                        ctx.save()
                        ctx.font = '13px system-ui, sans-serif'
                        const x =
                            canvas.getCursorPosition(event).x -
                            this.#search.x() -
                            10
                        this.#caret = 0
                        while (
                            this.#caret < this.#query.length &&
                            ctx.measureText(
                                this.#query.slice(0, this.#caret + 1)
                            ).width < x
                        )
                            this.#caret++
                        ctx.restore()
                        if (!event.shiftKey) this.#anchor = this.#caret
                        canvas.demandInvoke(this.#cursor)
                    }
                    event.stopImmediatePropagation()
                    return
                }
                if (
                    event.target === surface &&
                    this.#panel.checkInBound(event) &&
                    canvas.getCursorPosition(event).x >=
                        this.#panel.x() + this.#panel.width() - 16
                ) {
                    this.#scrolling = true
                    return
                }
                if (
                    event.target !== surface ||
                    (!this.checkInBound(event) &&
                        !this.#panel.checkInBound(event))
                ) {
                    this.close()
                    return
                }
                event.stopImmediatePropagation()
            },
            options
        )
        surface.addEventListener(
            'click',
            (event) => {
                event.stopImmediatePropagation()
                if (this.#scrolling || this.#search.checkInBound(event)) return
                if (this.#panel.checkInBound(event)) this.#choose(rowAt(event))
                else this.close()
            },
            options
        )
        surface.addEventListener(
            'mousemove',
            (event) => {
                if (this.#scrolling || !this.#panel.checkInBound(event)) return
                this.#active = rowAt(event)
                canvas.demandInvoke(this.#content)
            },
            options
        )
        surface.addEventListener(
            'wheel',
            (event) => {
                event.preventDefault()
                event.stopImmediatePropagation()
                const unit =
                    event.deltaMode === 1
                        ? this.rowHeight()
                        : event.deltaMode === 2
                          ? this.#panel.height()
                          : 1
                this.#scroll(
                    -this.#panel.overflowPositionY() + event.deltaY * unit
                )
                this.#active = -1
            },
            { ...options, passive: false }
        )
        window.addEventListener(
            'keydown',
            (event) => {
                if (event.key === 'Tab') return this.close()
                if (event.isComposing || event.altKey) return
                if (event.metaKey || event.ctrlKey) {
                    if (event.key.toLowerCase() === 'a') {
                        this.#anchor = 0
                        this.#caret = this.#query.length
                        canvas.demandInvoke(this.#cursor)
                        event.preventDefault()
                        event.stopImmediatePropagation()
                    }
                    return
                }
                event.preventDefault()
                event.stopImmediatePropagation()
                if (event.key === 'Escape') this.close()
                else if (event.key === 'Enter') this.#choose(this.#active)
                else if (event.key === 'ArrowDown')
                    this.#focus(this.#active + 1)
                else if (event.key === 'ArrowUp') this.#focus(this.#active - 1)
                else if (
                    ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(
                        event.key
                    )
                ) {
                    const next =
                        event.key === 'Home'
                            ? 0
                            : event.key === 'End'
                              ? this.#query.length
                              : this.#caret +
                                (event.key === 'ArrowLeft' ? -1 : 1)
                    this.#caret = Math.max(
                        0,
                        Math.min(this.#query.length, next)
                    )
                    if (!event.shiftKey) this.#anchor = this.#caret
                    canvas.demandInvoke(this.#cursor)
                } else if (
                    event.key === 'Backspace' ||
                    event.key === 'Delete'
                ) {
                    if (this.#anchor === this.#caret) {
                        this.#anchor =
                            event.key === 'Backspace'
                                ? Math.max(0, this.#caret - 1)
                                : Math.min(this.#query.length, this.#caret + 1)
                    }
                    this.#edit('')
                } else if (event.key.length === 1) this.#edit(event.key)
            },
            options
        )
        surface.addEventListener(
            'paste',
            (event) => {
                event.preventDefault()
                this.#edit(
                    event.clipboardData
                        ?.getData('text/plain')
                        .replace(/\s+/g, ' ') ?? ''
                )
            },
            options
        )
        surface.addEventListener('blur', () => this.close(), options)
        window.addEventListener('blur', () => this.close(), options)
    }

    close() {
        if (!this.#events) return
        this.#events.abort()
        this.#events = undefined
        this.#cursor.set({ hidden: true })
        this.#search.set({ hidden: true })
        this.#panel.set({ hidden: true })
        this.set({ zIndex: this.#previousZ })
        this.canvas?.demandInvoke(this)
    }
}

export interface ComboboxBlock extends OwnOptionAccessors<
    ComboboxBlockOptions,
    RectangleBlockOptions
> {}
