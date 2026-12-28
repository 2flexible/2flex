import { afterEach, describe, expect, it } from 'vite-plus/test'
import { Canvas } from '@2flexible/2flex'
import { ArrowBlock } from '../../blocks/arrow/arrow'
import { Arrow } from '../../blocks/arrow/arrow.react'
import { CodeEditorBlock } from '../../blocks/code-editor/code-editor'
import { CodeEditor } from '../../blocks/code-editor/code-editor.react'
import { SwitchBlock } from '../../blocks/switch/switch'
import { Switch } from '../../blocks/switch/switch.react'
import { allowMouse, flush, removeCanvasElements } from './helpers'

describe('Editor controls', () => {
    afterEach(removeCanvasElements)

    it('exposes the three React wrappers', () => {
        expect(Arrow.displayName).toBe('ArrowBlock')
        expect(CodeEditor.displayName).toBe('CodeEditorBlock')
        expect(Switch.displayName).toBe('SwitchBlock')
    })

    it('draws an arrow in local coordinates as its size changes', async () => {
        const canvas = new Canvas('arrow', 400, 300)
        const arrow = new ArrowBlock({
            x: 40,
            y: 20,
            width: 100,
            height: 60,
            strokeColor: '#ff0000',
            startX: 0.1,
            endX: 0.9,
            strokeWidth: 4,
        })
        canvas.add(arrow)
        await flush()
        const pixel = (x: number, y: number) => [
            ...canvas.context!.getImageData(x, y, 1, 1).data,
        ]
        expect(pixel(90, 50)).toEqual([255, 0, 0, 255])
        arrow.set({ width: 200, control1Y: 0, control2Y: 0 })
        await flush()
        expect(pixel(140, 28)).toEqual([255, 0, 0, 255])
        canvas.destroy()
    })

    it('notifies only user toggles and honors the disabled switch', async () => {
        const canvas = new Canvas('switch', 400, 300)
        const values: boolean[] = []
        const control = new SwitchBlock({
            x: 20,
            y: 30,
            selectable: false,
            onCheckedChange: (checked) => values.push(checked),
        })
        canvas.add(control)
        allowMouse(canvas)
        await flush()
        const bounds = canvas.canvas.getBoundingClientRect()
        canvas.canvas.dispatchEvent(
            new MouseEvent('click', {
                clientX: bounds.left + 30,
                clientY: bounds.top + 40,
                bubbles: true,
            })
        )
        await flush()
        expect(control.width()).toBe(36)
        expect(control.checked()).toBe(true)
        control.checked(false)
        control.checkable(false)
        control.toggle()
        expect(control.checked()).toBe(false)
        expect(values).toEqual([true])
        canvas.destroy()
    })

    it('keeps placeholder text out of the value and releases keys on Escape', async () => {
        const canvas = new Canvas('editor', 500, 400)
        const submitted: string[] = []
        const editor = new CodeEditorBlock({
            placeholder: 'example',
            submitOnEnter: true,
            onSubmit: (value) => submitted.push(value),
        })
        canvas.add(editor)
        await flush()
        editor.focus()
        const key = (key: string, shiftKey = false) =>
            window.dispatchEvent(
                new KeyboardEvent('keydown', { key, shiftKey })
            )
        expect(editor.value()).toBe('')
        key('1')
        key('Enter', true)
        key('2')
        key('Enter')
        expect(submitted).toEqual(['1\n2'])
        key('Escape')
        key('3')
        expect(editor.editing).toBe(false)
        expect(editor.value()).toBe('1\n2')
        canvas.destroy()
    })
})
