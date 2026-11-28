import { describe, expect, it } from 'vite-plus/test'
import { Checkbox } from '../../blocks/checkbox/checkbox.react'
import { Input } from '../../blocks/input/input.react'
import { Selectbox } from '../../blocks/selectbox/selectbox.react'

describe('the react components of the registry', () => {
    it('should make a component of the checkbox', () => {
        expect(Checkbox.displayName).toBe('CheckboxBlock')
    })

    it('should make a component of the input', () => {
        expect(Input.displayName).toBe('InputBlock')
    })

    it('should make a component of the selectbox', () => {
        expect(Selectbox.displayName).toBe('SelectboxBlock')
    })
})
