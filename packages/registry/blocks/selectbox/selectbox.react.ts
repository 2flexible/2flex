/**
 * A box of a list of values as a react component.
 *
 * The props of the component are the options of the block, so a selectbox
 * knows the `options` of a selectbox.
 */
import { makeBlockComponent } from '@2flexible/2flex-react'
import { SelectboxBlock } from './selectbox'

export const Selectbox = makeBlockComponent(SelectboxBlock)
