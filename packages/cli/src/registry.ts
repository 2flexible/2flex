import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { type RegistryIndex, type RegistryItem } from './types'

/**
 * A registry that was read.
 */
export interface RegistrySource {
    /**
     * The base the files of the registry are read from.
     */
    base: string
    /**
     * Whether the base is a url.
     */
    remote: boolean
    /**
     * The index of the registry or a single item of it.
     */
    registry: RegistryIndex | RegistryItem
}

/**
 * Tells whether a source of a registry is a url.
 *
 * @param source - The source of the registry.
 * @returns Whether the source is a url.
 */
export function isRemote(source: string): boolean {
    return source.startsWith('http://') || source.startsWith('https://')
}

/**
 * Tells whether a registry holds a single item.
 *
 * @param registry - The registry.
 * @returns Whether the registry is a single item.
 */
export function isRegistryItem(
    registry: RegistryIndex | RegistryItem
): registry is RegistryItem {
    return Array.isArray((registry as RegistryItem).files)
}

/**
 * Tells whether an error is a file that is not there.
 *
 * @param cause - The error.
 * @returns Whether the file was not there.
 */
function isNotFound(cause: unknown): boolean {
    return (
        typeof cause === 'object' &&
        cause !== null &&
        'code' in cause &&
        (cause as { code?: string }).code === 'ENOENT'
    )
}

/**
 * Reads a file of a registry or of a url.
 *
 * @param path - The path of the file.
 * @param remote - Whether the path is a url.
 * @returns The content of the file, null when the file is not there.
 */
async function readSource(
    path: string,
    remote: boolean
): Promise<string | null> {
    if (!remote) {
        try {
            return await readFile(path, 'utf8')
        } catch (cause) {
            if (isNotFound(cause)) return null
            throw new Error(
                `[2flex] The registry could not be read, ${path}.`,
                {
                    cause,
                }
            )
        }
    }
    let response: Response
    try {
        response = await fetch(path)
    } catch (cause) {
        throw new Error(`[2flex] The registry could not be read, ${path}.`, {
            cause,
        })
    }
    if (response.status === 404) return null
    if (!response.ok)
        throw new Error(
            `[2flex] The registry could not be read, ${path} answered with ${response.status}.`
        )
    return response.text()
}

/**
 * Reads a registry.
 *
 * The source is a url or a folder. A source that ends with `.json` is the
 * index of a registry or a single item of it, the files of the registry are
 * read from the folder it is in. Every other source is the folder of the
 * registry, its index is the `index.json` of it, or the `registry.json` of it.
 *
 * @param source - The source of the registry.
 * @param cwd - The folder the command runs in.
 * @returns The registry that was read.
 */
export async function loadRegistry(
    source: string,
    cwd: string
): Promise<RegistrySource> {
    const remote = isRemote(source)
    const single = source.endsWith('.json')
    let base: string
    let candidates: string[]
    if (remote) {
        const trimmed = source.replace(/\/+$/, '')
        const slash = trimmed.lastIndexOf('/')
        base = single
            ? slash < 0
                ? trimmed
                : trimmed.slice(0, slash)
            : trimmed
        candidates = single
            ? [trimmed]
            : [`${trimmed}/index.json`, `${trimmed}/registry.json`]
    } else {
        const absolute = resolve(cwd, source)
        base = single ? dirname(absolute) : absolute
        candidates = single
            ? [absolute]
            : [join(absolute, 'index.json'), join(absolute, 'registry.json')]
    }
    let raw: string | null = null
    for (const candidate of candidates) {
        raw = await readSource(candidate, remote)
        if (raw !== null) break
    }
    if (raw === null)
        throw new Error(
            `[2flex] The registry could not be read, ${source} holds no index.`
        )
    let parsed: RegistryIndex | RegistryItem
    try {
        parsed = JSON.parse(raw) as RegistryIndex | RegistryItem
    } catch (cause) {
        throw new Error(
            `[2flex] The registry is not valid JSON, ${source} could not be read.`,
            { cause }
        )
    }
    if (!isRegistryItem(parsed) && !Array.isArray(parsed.items))
        throw new Error(
            `[2flex] The registry is empty, ${source} holds no items.`
        )
    return { base, remote, registry: parsed }
}

/**
 * Reads a file of a registry.
 *
 * @param source - The registry the file belongs to.
 * @param path - The path of the file inside of the registry.
 * @returns The content of the file.
 */
export async function readRegistryFile(
    source: RegistrySource,
    path: string
): Promise<string> {
    const target = source.remote
        ? `${source.base.replace(/\/+$/, '')}/${path}`
        : join(source.base, path)
    const content = await readSource(target, source.remote)
    if (content === null)
        throw new Error(
            `[2flex] The file ${path} could not be read from the registry.`
        )
    return content
}

/**
 * Reads an item of a registry with the content of its files.
 *
 * A registry that is served by a website holds an item of its own for every
 * item, with the content of the files of it. A registry that is a folder of
 * files holds the items in its index, and the files are read from the folder.
 *
 * @param source - The registry the item belongs to.
 * @param item - The item of the index.
 * @returns The item with the content of its files.
 */
export async function readRegistryItem(
    source: RegistrySource,
    item: RegistryItem
): Promise<RegistryItem> {
    if (isRegistryItem(source.registry)) return source.registry
    const target = source.remote
        ? `${source.base.replace(/\/+$/, '')}/${item.name}.json`
        : join(source.base, `${item.name}.json`)
    const raw = await readSource(target, source.remote)
    if (raw === null) return item
    try {
        const parsed = JSON.parse(raw) as RegistryIndex | RegistryItem
        if (isRegistryItem(parsed)) return { ...item, ...parsed }
    } catch {
        return item
    }
    return item
}

/**
 * Finds the items of a registry and the items they need.
 *
 * The items of the registry that are needed by an item are added before the
 * item itself, so a block is written before the block that uses it.
 *
 * @param source - The registry the items are searched in.
 * @param names - The names of the items.
 * @returns The items that were found.
 */
export async function resolveItems(
    source: RegistrySource,
    names: string[]
): Promise<RegistryItem[]> {
    const single = isRegistryItem(source.registry) ? source.registry : undefined
    if (single && !single.itemDependencies?.length) return [single]

    // A direct item URL or file can still require siblings from its registry.
    const catalog = single
        ? await loadRegistry(source.base, source.base)
        : source
    const items = isRegistryItem(catalog.registry)
        ? [catalog.registry]
        : catalog.registry.items
    const found: RegistryItem[] = []
    const seen = new Set<string>()
    const add = async (name: string, parent?: string) => {
        if (seen.has(name)) return
        seen.add(name)
        const item =
            name === single?.name
                ? single
                : items.find((candidate) => candidate.name === name)
        if (!item)
            throw new Error(
                parent
                    ? `[2flex] The item "${parent}" needs "${name}", the registry has no item with that name.`
                    : `[2flex] The registry has no item named "${name}". The items of the registry are ${items
                          .map((candidate) => `"${candidate.name}"`)
                          .join(', ')}.`
            )
        const resolved =
            item === single ? item : await readRegistryItem(catalog, item)
        for (const dependency of resolved.itemDependencies ?? []) {
            await add(dependency, name)
        }
        found.push(resolved)
    }
    for (const name of single ? [single.name] : names) {
        await add(name)
    }
    return found
}
