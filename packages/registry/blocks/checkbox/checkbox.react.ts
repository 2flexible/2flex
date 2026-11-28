/**
 * A checkbox as a react component.
 *
 * The props of the component are the options of the block, so a checkbox
 * knows the `checked` of a checkbox.
 */
import { makeBlockComponent } from '@2flexible/2flex-react'
import { CheckboxBlock } from './checkbox'

export const Checkbox = makeBlockComponent(CheckboxBlock)
