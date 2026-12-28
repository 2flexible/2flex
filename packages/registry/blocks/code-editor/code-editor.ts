import {
    RectangleBlock,
    type ColorType,
    type OwnOptionAccessors,
    type RectangleBlockOptions,
} from '@2flexible/2flex'

export interface CodeEditorBlockOptions extends RectangleBlockOptions {
    value?: string
    placeholder?: string
    textColor?: ColorType
    gutterColor?: ColorType
    caretColor?: ColorType
    selectionColor?: ColorType
    dark?: boolean
    readOnly?: boolean
    /** When enabled, Shift + Enter inserts a newline. */
    submitOnEnter?: boolean
    onValueChange?: (value: string) => void
    onSubmit?: (value: string) => void
    onCancel?: () => void
}

const lineHeight = 22
const top = 14
const left = 46
const font = 'monospace'
const size = 13
const tokens =
    /\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|function|return|true|false)\b|\b\d+(?:\.\d+)?\b|[\w$]+|=>|[^\w$]/g

function highlight(token: string, dark: boolean) {
    if (token.startsWith('//')) return dark ? '#94a3b8' : '#64748b'
    if (/^["']/.test(token)) return dark ? '#86efac' : '#15803d'
    if (/^\d/.test(token)) return dark ? '#fdba74' : '#b45309'
    if (/^(const|let|function|return|true|false|=>)$/.test(token))
        return dark ? '#c4b5fd' : '#7c3aed'
    if (/^[a-z_$]/i.test(token)) return dark ? '#93c5fd' : '#1d4ed8'
}

/** A canvas text editor with JavaScript highlighting. It never evaluates its contents. */
export class CodeEditorBlock extends RectangleBlock<CodeEditorBlockOptions> {
    #events?: AbortController
    #anchor = 0
    #caret = 0
    #row = 0
    #column = 0
    #advance = 8
    #dragging = false

    constructor(options: CodeEditorBlockOptions) {
        super({
            width: 440,
            height: 260,
            backgroundColor: '#f1f5f9',
            borderRadius: 10,
            ...options,
        })
        this.addProperty(
            'value',
            '',
            false,
            undefined,
            (block: CodeEditorBlock, value: unknown) =>
                String(value ?? block.getOptionCurrent('value') ?? '')
        )
        this.addProperty('placeholder', '')
        this.addProperty('textColor', '#18212f')
        this.addProperty('gutterColor', '#64748b')
        this.addProperty('caretColor', '#2563eb')
        this.addProperty('selectionColor', '#c7ddff')
        this.addProperty('dark', false)
        this.addProperty('readOnly', false)
        this.addProperty('submitOnEnter', false)
        this.addProperty('onValueChange', undefined)
        this.addProperty('onSubmit', undefined)
        this.addProperty('onCancel', undefined)
        this.mousedown((event) => {
            if (event.button !== 0 || this.readOnly()) return
            this.focus()
            this.#dragging = true
            this.#place(event, event.shiftKey)
        })
    }

    get editing() {
        return !!this.#events
    }

    get #source() {
        return this.getOptionCurrent<string>('value') ?? ''
    }

    focus() {
        const canvas = this.canvas
        if (!canvas || this.editing || this.readOnly()) return
        const surface = canvas.canvas
        this.#events = new AbortController()
        const options = { capture: true, signal: this.#events.signal }
        surface.focus({ preventScroll: true })
        window.addEventListener(
            'pointerdown',
            (event) => {
                if (event.target !== surface || !this.checkInBound(event))
                    this.close()
            },
            options
        )
        window.addEventListener(
            'mousemove',
            (event) => {
                if (this.#dragging) this.#place(event, true)
            },
            options
        )
        window.addEventListener(
            'mouseup',
            () => {
                this.#dragging = false
            },
            options
        )
        surface.addEventListener('blur', () => this.close(), options)
        window.addEventListener('blur', () => this.close(), options)
        surface.addEventListener(
            'wheel',
            (event) => {
                if (event.ctrlKey || event.metaKey || !this.checkInBound(event))
                    return
                event.preventDefault()
                event.stopImmediatePropagation()
                this.#row = Math.max(
                    0,
                    Math.min(
                        this.#lines().length - this.#capacity(),
                        this.#row + Math.sign(event.deltaY)
                    )
                )
                canvas.demandInvoke(this)
            },
            { ...options, passive: false }
        )
        window.addEventListener(
            'keydown',
            (event) => {
                if (event.isComposing) return
                const modified = event.ctrlKey || event.metaKey
                if (
                    modified &&
                    ['c', 'v', 'x'].includes(event.key.toLowerCase())
                )
                    return
                event.preventDefault()
                event.stopImmediatePropagation()
                if (event.key === 'Escape') {
                    this.close()
                    this.onCancel()?.()
                } else if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    this.submitOnEnter()
                ) {
                    this.onSubmit()?.(this.#source)
                } else if (modified && event.key.toLowerCase() === 'a') {
                    this.#anchor = 0
                    this.#caret = this.#source.length
                    this.#reveal()
                } else if (!modified && !event.altKey) this.#edit(event)
            },
            options
        )
        surface.addEventListener(
            'paste',
            (event) => {
                event.preventDefault()
                this.#replace(
                    event.clipboardData
                        ?.getData('text/plain')
                        .replace(/\r\n?/g, '\n') ?? ''
                )
            },
            options
        )
        for (const type of ['copy', 'cut'] as const) {
            surface.addEventListener(
                type,
                (event) => {
                    if (this.#anchor === this.#caret) return
                    event.preventDefault()
                    event.clipboardData?.setData(
                        'text/plain',
                        this.#source.slice(...this.#selection())
                    )
                    if (type === 'cut') this.#replace('')
                },
                options
            )
        }
        this.#reveal()
    }

    close() {
        this.#events?.abort()
        this.#events = undefined
        this.#dragging = false
        this.canvas?.demandInvoke(this)
    }

    #lines() {
        return this.#source.split('\n')
    }

    #capacity() {
        return Math.max(1, Math.floor((this.height() - top - 12) / lineHeight))
    }

    #columns() {
        return Math.max(
            1,
            Math.floor((this.width() - left - 12) / this.#advance)
        )
    }

    #selection(): [number, number] {
        return [
            Math.min(this.#caret, this.#anchor),
            Math.max(this.#caret, this.#anchor),
        ]
    }

    #position() {
        const lines = this.#source.slice(0, this.#caret).split('\n')
        return { row: lines.length - 1, column: lines.at(-1)!.length }
    }

    #index(row: number, column: number) {
        const lines = this.#lines()
        const index = Math.max(0, Math.min(lines.length - 1, row))
        return (
            lines
                .slice(0, index)
                .reduce((sum, line) => sum + line.length + 1, 0) +
            Math.max(0, Math.min(lines[index].length, column))
        )
    }

    #place(event: MouseEvent, extend: boolean) {
        const point = this.canvas!.getCursorPosition(event)
        const row =
            this.#row + Math.floor((point.y - this.y() - top) / lineHeight)
        const column =
            this.#column +
            Math.round((point.x - this.x() - left) / this.#advance)
        this.#caret = this.#index(row, column)
        if (!extend) this.#anchor = this.#caret
        this.#reveal()
    }

    #reveal() {
        const { row, column } = this.#position()
        this.#row = Math.max(
            row - this.#capacity() + 1,
            Math.min(this.#row, row)
        )
        this.#column = Math.max(
            column - this.#columns(),
            Math.min(this.#column, column)
        )
        this.canvas?.demandInvoke(this)
    }

    #replace(value: string) {
        const [start, end] = this.#selection()
        const next =
            this.#source.slice(0, start) + value + this.#source.slice(end)
        this.value(next)
        this.#caret = this.#anchor = start + value.length
        this.onValueChange()?.(next)
        this.#reveal()
    }

    #edit(event: KeyboardEvent) {
        const key = event.key
        if (key === 'Enter') return this.#replace('\n')
        if (key === 'Tab') return this.#replace('  ')
        if (key.length === 1) return this.#replace(key)
        const [start, end] = this.#selection()
        if (key === 'Backspace' || key === 'Delete') {
            if (start === end)
                this.#anchor =
                    key === 'Backspace'
                        ? Math.max(0, start - 1)
                        : Math.min(this.#source.length, end + 1)
            return this.#replace('')
        }
        const { row, column } = this.#position()
        if (key === 'ArrowUp' || key === 'ArrowDown')
            this.#caret = this.#index(
                row + (key === 'ArrowUp' ? -1 : 1),
                column
            )
        else if (key === 'Home' || key === 'End')
            this.#caret = this.#index(row, key === 'Home' ? 0 : Infinity)
        else if (key === 'ArrowLeft')
            this.#caret =
                !event.shiftKey && start !== end
                    ? start
                    : Math.max(0, this.#caret - 1)
        else if (key === 'ArrowRight')
            this.#caret =
                !event.shiftKey && start !== end
                    ? end
                    : Math.min(this.#source.length, this.#caret + 1)
        else return
        if (!event.shiftKey) this.#anchor = this.#caret
        this.#reveal()
    }

    draw() {
        super.draw()
        const ctx = this.context
        if (!ctx) return
        ctx.save()
        ctx.translate(this.x(), this.y())
        ctx.beginPath()
        ctx.rect(0, 0, this.width(), this.height())
        ctx.clip()
        ctx.font = size + 'px ' + font
        this.#advance = ctx.measureText('M').width
        ctx.textBaseline = 'alphabetic'
        const placeholder = !this.#source
        const lines = placeholder
            ? String(this.placeholder()).split('\n')
            : this.#lines()
        const [start, end] = this.#selection()
        const position = this.#position()
        const column = this.#column
        const limit = column + this.#columns()
        const dark = this.dark()
        const ink = this.textColor()
        ctx.fillStyle = this.gutterColor()
        ctx.fillRect(34, 10, 1, Math.max(0, this.height() - 20))
        let offset = 0
        for (const [row, line] of lines.entries()) {
            const lineStart = offset
            offset += line.length + 1
            if (row < this.#row || row >= this.#row + this.#capacity()) continue
            const y = top + (row - this.#row) * lineHeight
            ctx.fillStyle = this.gutterColor()
            ctx.font = '11px system-ui, sans-serif'
            ctx.fillText(String(row + 1), 8, y + 11, 22)
            const from = Math.max(column, start - lineStart)
            const to = Math.min(limit, end - lineStart, line.length)
            if (this.editing && to > from) {
                ctx.fillStyle = this.selectionColor()
                ctx.fillRect(
                    left + (from - column) * this.#advance,
                    y - 2,
                    (to - from) * this.#advance,
                    19
                )
            }
            ctx.font = size + 'px ' + font
            ctx.save()
            if (placeholder) ctx.globalAlpha *= 0.55
            for (const token of line.matchAll(tokens)) {
                const begin = Math.max(column, token.index)
                const finish = Math.min(limit, token.index + token[0].length)
                if (finish <= begin) continue
                ctx.fillStyle = highlight(token[0], dark) ?? ink
                ctx.fillText(
                    line.slice(begin, finish),
                    left + (begin - column) * this.#advance,
                    y + 11
                )
            }
            ctx.restore()
            if (this.editing && position.row === row && start === end) {
                ctx.fillStyle = this.caretColor()
                ctx.fillRect(
                    left + (position.column - column) * this.#advance,
                    y - 2,
                    1.5,
                    18
                )
            }
        }
        ctx.restore()
    }
}

export interface CodeEditorBlock extends OwnOptionAccessors<
    CodeEditorBlockOptions,
    RectangleBlockOptions
> {}
