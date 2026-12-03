import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { type CliConfig, type ProjectKind } from './types'

/**
 * The name of the file the configuration is read from.
 */
export const CONFIG_FILE = '2flex.json'

/**
 * The registry the blocks are read from when the project has no
 * configuration.
 *
 * The website of the library serves the registry, the blocks are read from
 * there.
 */
export const DEFAULT_REGISTRY = 'https://2flexible-new.com/registry'

/**
 * The folder the blocks are written into when the project has no
 * configuration.
 */
export const DEFAULT_BLOCKS = 'src/blocks'

/**
 * The folder the templates are written into when the project has no
 * configuration.
 */
export const DEFAULT_TEMPLATES = 'src/templates'

/**
 * The package the blocks import the library from.
 */
export const DEFAULT_IMPORT = '@2flexible/2flex'

/**
 * The package the blocks import the react bindings from.
 */
export const DEFAULT_REACT_IMPORT = '@2flexible/2flex-react'

/**
 * The configuration of the command line and the folder it was found in.
 */
export interface LoadedConfig {
    /**
     * The configuration of the command line.
     */
    config: CliConfig
    /**
     * The folder the configuration was found in, the paths of the
     * configuration are relative to it.
     */
    root: string
    /**
     * Whether a configuration was found at all.
     */
    found: boolean
}

/**
 * Searches the folder of the configuration.
 *
 * The folder of the configuration is the folder the command runs in or one of
 * its parents.
 *
 * @param cwd - The folder the command runs in.
 * @returns The folder of the configuration, undefined when there is none.
 */
export function findConfigRoot(cwd: string): string | undefined {
    let folder = resolve(cwd)
    for (;;) {
        if (existsSync(join(folder, CONFIG_FILE))) return folder
        const parent = dirname(folder)
        if (parent === folder) return undefined
        folder = parent
    }
}

/**
 * Reads the configuration of the command line.
 *
 * The values of the configuration are the defaults of the command line when
 * they are not given.
 *
 * @param cwd - The folder the command runs in.
 * @returns The configuration and the folder it was found in.
 */
export async function loadConfig(cwd: string): Promise<LoadedConfig> {
    const root = findConfigRoot(cwd)
    const config: CliConfig = {
        registry: DEFAULT_REGISTRY,
        blocks: DEFAULT_BLOCKS,
        templates: DEFAULT_TEMPLATES,
        import: DEFAULT_IMPORT,
        reactImport: DEFAULT_REACT_IMPORT,
        react: 'auto',
    }
    if (!root) return { config, root: resolve(cwd), found: false }
    const raw = await readFile(join(root, CONFIG_FILE), 'utf8')
    let parsed: Partial<CliConfig>
    try {
        parsed = JSON.parse(raw) as Partial<CliConfig>
    } catch (cause) {
        throw new Error(
            `[2flex] The configuration ${CONFIG_FILE} is not valid JSON.`,
            { cause }
        )
    }
    if (typeof parsed.registry === 'string') config.registry = parsed.registry
    if (typeof parsed.blocks === 'string') config.blocks = parsed.blocks
    if (typeof parsed.templates === 'string')
        config.templates = parsed.templates
    if (typeof parsed.import === 'string') config.import = parsed.import
    if (typeof parsed.reactImport === 'string')
        config.reactImport = parsed.reactImport
    if (typeof parsed.react === 'boolean' || parsed.react === 'auto')
        config.react = parsed.react
    return { config, root, found: true }
}

/**
 * Reads the kind of the project.
 *
 * A project of react holds the react bindings, the react files of a registry
 * are written into it.
 *
 * @param root - The folder of the project.
 * @param react - Whether the react files are written, `auto` looks at the
 * dependencies of the project.
 * @returns The kind of the project.
 */
export async function detectProjectKind(
    root: string,
    react: CliConfig['react']
): Promise<ProjectKind> {
    if (react === true) return 'react'
    if (react === false) return 'core'
    const packagePath = join(root, 'package.json')
    if (!existsSync(packagePath)) return 'core'
    let parsed: {
        dependencies?: Record<string, string>
        devDependencies?: Record<string, string>
    }
    try {
        parsed = JSON.parse(await readFile(packagePath, 'utf8')) as {
            dependencies?: Record<string, string>
            devDependencies?: Record<string, string>
        }
    } catch {
        return 'core'
    }
    const dependencies = {
        ...parsed.dependencies,
        ...parsed.devDependencies,
    }
    return 'react' in dependencies ? 'react' : 'core'
}
