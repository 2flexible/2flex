import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { DEFAULT_IMPORT, DEFAULT_REACT_IMPORT } from './config'
import { type CliConfig } from './types'

/**
 * The result of a write.
 */
export type WriteResult = 'written' | 'updated' | 'unchanged' | 'skipped'

/**
 * The exports of a file of the barrel.
 */
export interface BarrelExport {
    /**
     * The names the file exports.
     */
    names: string[]
    /**
     * The path of the file, it is relative to the barrel.
     */
    module: string
}

const BARREL_LINE = /^export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?$/

/**
 * Reads a file when it is there.
 *
 * @param path - The path of the file.
 * @returns The content of the file, undefined when the file is not there.
 */
async function readIfExists(path: string): Promise<string | undefined> {
    try {
        return await readFile(path, 'utf8')
    } catch {
        return undefined
    }
}

/**
 * Writes a file of a block.
 *
 * A file that is already there is only written again when it is told to, so
 * the changes of a block are not lost.
 *
 * @param path - The path of the file.
 * @param content - The content of the file.
 * @param overwrite - Whether a file that is already there is written again.
 * @returns What happened to the file.
 */
export async function writeBlockFile(
    path: string,
    content: string,
    overwrite: boolean
): Promise<WriteResult> {
    const existing = await readIfExists(path)
    if (existing !== undefined) {
        if (existing === content) return 'unchanged'
        if (!overwrite) return 'skipped'
    }
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, content, 'utf8')
    return 'written'
}

/**
 * Replaces the module of an import.
 *
 * @param content - The content of the file.
 * @param from - The module that is replaced.
 * @param to - The module that takes its place.
 * @returns The content with the replaced module.
 */
function replaceSpecifier(content: string, from: string, to: string): string {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return content.replace(
        new RegExp(`(['"])${escaped}\\1`, 'g'),
        (_match: string, quote: string) => `${quote}${to}${quote}`
    )
}

/**
 * Rewrites the imports of a block.
 *
 * The blocks import the library by its name, a project that uses it under
 * another name gets the imports of its own name.
 *
 * @param content - The content of the file.
 * @param config - The configuration of the command line.
 * @param dependencyImports - Registry import paths and their installed paths.
 * @returns The content with the rewritten imports.
 */
export function rewriteImports(
    content: string,
    config: CliConfig,
    dependencyImports: Iterable<readonly [string, string]> = []
): string {
    let rewritten = content
    if (config.import !== DEFAULT_IMPORT)
        rewritten = replaceSpecifier(rewritten, DEFAULT_IMPORT, config.import)
    if (config.reactImport !== DEFAULT_REACT_IMPORT)
        rewritten = replaceSpecifier(
            rewritten,
            DEFAULT_REACT_IMPORT,
            config.reactImport
        )
    for (const [from, to] of dependencyImports) {
        if (from !== to) rewritten = replaceSpecifier(rewritten, from, to)
    }
    return rewritten
}

/**
 * Reads the exports of a barrel.
 *
 * A barrel that holds anything else than exports is not managed by the
 * command line, it is left alone.
 *
 * @param content - The content of the barrel.
 * @returns The exports of the barrel, undefined when the barrel is not
 * managed by the command line.
 */
export function parseBarrel(content: string): BarrelExport[] | undefined {
    const exports: BarrelExport[] = []
    for (const line of content.split('\n')) {
        const trimmed = line.trim()
        if (trimmed === '') continue
        const match = BARREL_LINE.exec(trimmed)
        if (!match) return undefined
        const names = match[1]
            .split(',')
            .map((name) => name.trim())
            .filter((name) => name !== '')
        exports.push({ names, module: match[2] })
    }
    return exports
}

/**
 * Writes the exports of a barrel.
 *
 * @param exports - The exports of the barrel.
 * @returns The content of the barrel.
 */
export function renderBarrel(exports: BarrelExport[]): string {
    const lines = [...exports]
        .sort((a, b) => a.module.localeCompare(b.module))
        .map(
            (entry) =>
                `export { ${entry.names.join(', ')} } from '${entry.module}'`
        )
    return `${lines.join('\n')}\n`
}

/**
 * Adds exports to the barrel of the blocks.
 *
 * @param path - The path of the barrel.
 * @param additions - The exports that are added.
 * @returns What happened to the barrel.
 */
export async function updateBarrel(
    path: string,
    additions: BarrelExport[]
): Promise<WriteResult> {
    const existing = await readIfExists(path)
    if (existing !== undefined) {
        const parsed = parseBarrel(existing)
        if (!parsed) return 'skipped'
        for (const addition of additions) {
            const known = parsed.find(
                (entry) => entry.module === addition.module
            )
            if (!known) {
                parsed.push(addition)
                continue
            }
            for (const name of addition.names)
                if (!known.names.includes(name)) known.names.push(name)
        }
        const content = renderBarrel(parsed)
        if (content === existing) return 'unchanged'
        await writeFile(path, content, 'utf8')
        return 'updated'
    }
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, renderBarrel(additions), 'utf8')
    return 'updated'
}
