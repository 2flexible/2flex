import { dirname, relative, resolve, sep } from 'node:path'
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
 * A template that was added to a project.
 */
interface AddedTemplate {
    /**
     * The name of the item of the template.
     */
    name: string
    /**
     * The name of the export that builds the scene.
     */
    entry?: string
}

function relativeImport(from: string, to: string): string {
    const module = relative(dirname(from), to)
        .split(sep)
        .join('/')
        .replace(/\.tsx?$/, '')
    return module.startsWith('.') ? module : `./${module}`
}

/**
 * Adds blocks of a registry to a project.
 *
 * The files of the blocks are written into the folder of the blocks, the
 * files of the templates are written into the folder of the templates. Every
 * folder gets a barrel of its own, and the classes of the blocks are printed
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
    const itemsByName = new Map(items.map((item) => [item.name, item]))
    const blocksDir = resolve(root, config.blocks)
    const templatesDir = resolve(root, config.templates)

    const barrel: BarrelExport[] = []
    const templateBarrel: BarrelExport[] = []
    const blocks: string[] = []
    const templateBlocks: string[] = []
    const components: string[] = []
    const templates: AddedTemplate[] = []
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
        const isTemplate = item.type === 'template'
        const targetDir = isTemplate ? templatesDir : blocksDir
        const target = isTemplate ? templateBarrel : barrel
        const dependencyFiles = (item.itemDependencies ?? []).flatMap(
            (name) => {
                const dependency = itemsByName.get(name)
                if (
                    !dependency ||
                    (dependency.variant && dependency.variant !== kind)
                )
                    return []
                const directory =
                    dependency.type === 'template' ? templatesDir : blocksDir
                return dependency.files.map((file) => ({
                    source: file.path,
                    destination: resolve(directory, file.target),
                }))
            }
        )
        let entry: string | undefined
        for (const file of item.files) {
            const path = resolve(targetDir, file.target)
            const dependencyImports = dependencyFiles.map(
                (dependency) =>
                    [
                        relativeImport(file.path, dependency.source),
                        relativeImport(path, dependency.destination),
                    ] as const
            )
            const content = rewriteImports(
                file.content ?? (await readRegistryFile(source, file.path)),
                config,
                dependencyImports
            )
            const result = await writeBlockFile(
                path,
                content,
                options.overwrite
            )
            const name = relative(options.cwd, path)
            if (result === 'written') console.log(`Added ${name}`)
            else if (result === 'unchanged')
                console.log(`${name} is already there`)
            else skipped.push(name)
            if (file.exports && file.exports.length > 0) {
                target.push({
                    names: file.exports,
                    module: `./${file.target.replace(/\.tsx?$/, '')}`,
                })
                // the first export of the first file of a template builds the
                // scene, it is the one the command line prints
                if (isTemplate && entry === undefined) entry = file.exports[0]
            }
        }
        if (isTemplate) {
            templates.push({ name: item.name, entry })
            // the classes of a template are registered on the canvas as well
            for (const name of item.blocks ?? []) templateBlocks.push(name)
            continue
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

    const blockBarrelPath = resolve(blocksDir, 'index.ts')
    const blockBarrelResult = await updateBarrel(blockBarrelPath, barrel)
    if (blockBarrelResult === 'updated')
        console.log(`Updated ${relative(options.cwd, blockBarrelPath)}`)
    else if (blockBarrelResult === 'unchanged')
        console.log(
            `${relative(options.cwd, blockBarrelPath)} is already there`
        )
    else
        console.log(
            `Left ${relative(options.cwd, blockBarrelPath)} alone, it is not a barrel of the command line.`
        )

    if (templateBarrel.length > 0) {
        const templateBarrelPath = resolve(templatesDir, 'index.ts')
        const templateBarrelResult = await updateBarrel(
            templateBarrelPath,
            templateBarrel
        )
        if (templateBarrelResult === 'updated')
            console.log(`Updated ${relative(options.cwd, templateBarrelPath)}`)
        else if (templateBarrelResult === 'unchanged')
            console.log(
                `${relative(options.cwd, templateBarrelPath)} is already there`
            )
        else
            console.log(
                `Left ${relative(options.cwd, templateBarrelPath)} alone, it is not a barrel of the command line.`
            )
    }

    if (templates.length > 0) {
        const module = relative(options.cwd, templatesDir)
        const path = module.startsWith('.') ? module : `./${module}`
        console.log('')
        for (const template of templates) {
            if (!template.entry) continue
            console.log(`Build the scene of ${template.name}:`)
            console.log('')
            console.log(`  import { ${template.entry} } from '${path}'`)
            console.log(`  const scene = ${template.entry}()`)
            console.log('  canvas.add(scene.root)')
            console.log('')
        }
        const classes = [...new Set(templateBlocks)].filter(
            (name) => !blocks.includes(name)
        )
        if (classes.length > 0) {
            console.log('Register the blocks of the template on the canvas:')
            console.log('')
            console.log(`  import { ${classes.join(', ')} } from '${path}'`)
            console.log(`  canvas.registerBlocks(${classes.join(', ')})`)
            console.log('')
        }
    }

    if (blocks.length === 0) return
    const classes = [...new Set(blocks)]
    const module = relative(options.cwd, blocksDir)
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
