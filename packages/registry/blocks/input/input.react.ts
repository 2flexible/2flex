/**
 * A field of text as a react component.
 *
 * The props of the component are the options of the block, so an input knows
 * the `value` of an input.
 */
import { makeBlockComponent } from '@2flexible/2flex-react'
import { InputBlock } from './input'

export const Input = makeBlockComponent(InputBlock)
