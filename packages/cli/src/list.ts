import { loadConfig } from './config'
import { isRegistryItem, loadRegistry } from './registry'
import { type CliOptions } from './types'

/**
 * Prints the items of a registry.
 *
 * @param options - The options of the command.
 */
export async function list(options: CliOptions): Promise<void> {
    const { config, root } = await loadConfig(options.cwd)
    const source = await loadRegistry(config.registry, root)
    const items = isRegistryItem(source.registry)
        ? [source.registry]
        : source.registry.items
    if (items.length === 0) {
        console.log('The registry holds no items.')
        return
    }
    const width = Math.max(...items.map((item) => item.name.length))
    for (const item of items) {
        const description = item.description ?? item.title ?? ''
        const kind = item.type ?? 'block'
        console.log(
            `  ${item.name.padEnd(width)}  ${kind.padEnd(8)}  ${description}`
        )
    }
}
