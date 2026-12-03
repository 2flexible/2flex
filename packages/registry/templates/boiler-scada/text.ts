/**
 * The helpers of the texts of the mimic board.
 */
import { type BaseBlock } from '@2flexible/2flex'

/**
 * Turns a value into a text.
 *
 * The library reads a text that starts with a digit as a length, the
 * converter of an option keeps the value of the option a text.
 *
 * @param value - The value that is turned into a text.
 * @returns The text of the value.
 */
export const toText = (value: unknown): string => {
    if (typeof value === 'string') return value
    if (typeof value === 'number' || typeof value === 'boolean')
        return String(value)
    return ''
}

/**
 * Adds an option that holds a text to a block.
 *
 * The value of the option stays a text, so a value like `12.4 bar` is not
 * read as a length.
 *
 * @param block - The block the option is added to.
 * @param name - The name of the option.
 * @param defaultValue - The value of the option when it is not given.
 */
export const addTextProperty = <TBlock extends BaseBlock>(
    block: TBlock,
    name: string,
    defaultValue = ''
): void => {
    block.addProperty<TBlock, unknown, string>(
        name,
        defaultValue,
        false,
        undefined,
        (owner: TBlock, value: unknown) =>
            value === undefined
                ? toText(owner.getOptionCurrent(name) ?? defaultValue)
                : toText(value)
    )
}
