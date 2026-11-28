import { relative, resolve } from 'node:path'
import { CONFIG_FILE, detectProjectKind, loadConfig } from './config'
import {
    type BarrelExport,
    rewriteImports,
    updateBarrel,
    writeBlockFile,
} from './files'
import { loadRegistry, readRegistryFile, resolveItems } from './registry'
import { type CliOptions } from './types'

/**
 * Adds blocks of a registry to a project.
 *
 * The files of the blocks are written into the folder of the blocks, the
 * barrel of the folder is updated and the classes of the blocks are printed
 * with the line that registers them on a canvas.
 *
 * @param options - The options of the command.
 */
export async function add(options: CliOptions): Promise<void> {
    const { config, root, found } = await loadConfig(options.cwd)
    if (!found)
        console.log(
            `No ${CONFIG_FILE} was found, the defaults of the command line are used.`
        )
    const kind = await detectProjectKind(root, config.react)
    const source = await loadRegistry(config.registry, root)
    const items = await resolveItems(source, options.items)
    const targetDir = resolve(root, config.blocks)

    const barrel: BarrelExport[] = []
    const blocks: string[] = []
    const components: string[] = []
    const skipped: string[] = []
    const skippedItems: string[] = []

    for (const item of items) {
        // an item of a kind is only written into a project of that kind
        if (item.variant && item.variant !== kind) {
            skippedItems.push(
                `${item.name}, it is written for a project of ${item.variant}`
            )
            continue
        }
        for (const file of item.files) {
            const content = rewriteImports(
                file.content ?? (await readRegistryFile(source, file.path)),
                config
            )
            const target = resolve(targetDir, file.target)
            const result = await writeBlockFile(
                target,
                content,
                options.overwrite
            )
            const name = relative(options.cwd, target)
            if (result === 'written') console.log(`Added ${name}`)
            else if (result === 'unchanged')
                console.log(`${name} is already there`)
            else skipped.push(name)
            if (file.exports && file.exports.length > 0)
                barrel.push({
                    names: file.exports,
                    module: `./${file.target.replace(/\.tsx?$/, '')}`,
                })
        }
        if (item.block) blocks.push(item.block)
        // the components of a variant are used in the tree of the app
        if (item.variant)
            for (const file of item.files)
                for (const name of file.exports ?? []) components.push(name)
    }

    if (skippedItems.length > 0)
        console.log(`Skipped ${skippedItems.join('; ')}.`)
    if (skipped.length > 0)
        console.log(
            `Kept ${skipped.join(', ')}, they are different. Use --overwrite to write them again.`
        )

    const barrelPath = resolve(targetDir, 'index.ts')
    const barrelResult = await updateBarrel(barrelPath, barrel)
    if (barrelResult === 'updated')
        console.log(`Updated ${relative(options.cwd, barrelPath)}`)
    else if (barrelResult === 'unchanged')
        console.log(`${relative(options.cwd, barrelPath)} is already there`)
    else
        console.log(
            `Left ${relative(options.cwd, barrelPath)} alone, it is not a barrel of the command line.`
        )

    if (blocks.length === 0) return
    const classes = [...new Set(blocks)]
    const module = relative(options.cwd, targetDir)
    const path = module.startsWith('.') ? module : `./${module}`
    console.log('')
    console.log('Register the blocks on the canvas:')
    console.log('')
    console.log(`  import { ${classes.join(', ')} } from '${path}'`)
    console.log(`  canvas.registerBlocks(${classes.join(', ')})`)
    const parts = [...new Set(components)]
    if (parts.length === 0) return
    console.log('')
    console.log('The components of the blocks are used in the tree of the app:')
    console.log('')
    console.log(`  import { ${parts.join(', ')} } from '${path}'`)
}
