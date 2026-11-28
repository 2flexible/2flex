/**
 * The types of the registry and of the configuration of the command line.
 */

/**
 * A file of a registry item.
 *
 * The path is the place of the file in the registry, the target is the place
 * of the file in the project. The exports are the names the file exports, they
 * are written into the barrel of the folder of the blocks.
 */
export interface RegistryFile {
    /**
     * The path of the file inside of the registry.
     */
    path: string
    /**
     * The path of the file inside of the folder of the blocks.
     */
    target: string
    /**
     * The names the file exports.
     */
    exports?: string[]
    /**
     * The content of the file.
     *
     * A registry that is served by a website holds the content of the file in
     * the item, a registry that is a folder of files does not.
     */
    content?: string
}

/**
 * An item of a registry.
 */
export interface RegistryItem {
    /**
     * The name of the item, it is the name it is added with.
     */
    name: string
    /**
     * The kind of the item.
     */
    type?: string
    /**
     * The title of the item.
     */
    title?: string
    /**
     * The description of the item.
     */
    description?: string
    /**
     * The packages the item needs.
     */
    dependencies?: string[]
    /**
     * The items of the registry the item needs.
     */
    itemDependencies?: string[]
    /**
     * The files of the item.
     */
    files: RegistryFile[]
    /**
     * The kind of the project the item is written for.
     *
     * An item without a kind is written into every project, an item with a
     * kind is only written into a project of that kind. The name of the item
     * carries the kind as well, so a block of react is added with
     * `checkbox-react`.
     */
    variant?: ProjectKind
    /**
     * The name of the class of the block, it is the class that has to be
     * registered on a canvas.
     */
    block?: string
}

/**
 * The index of a registry.
 */
export interface RegistryIndex {
    /**
     * The name of the registry.
     */
    name?: string
    /**
     * The page of the registry.
     */
    homepage?: string
    /**
     * The items of the registry.
     */
    items: RegistryItem[]
}

/**
 * The configuration of the command line.
 *
 * The configuration is read from the `2flex.json` of the project, every
 * value of it is optional.
 */
export interface CliConfig {
    /**
     * The registry the blocks are read from.
     *
     * The value is a url or a folder, a folder is read from the disk.
     */
    registry: string
    /**
     * The folder the blocks are written into, it is relative to the folder
     * of the configuration.
     */
    blocks: string
    /**
     * The package the blocks import the library from.
     */
    import: string
    /**
     * The package the blocks import the react bindings from.
     */
    reactImport: string
    /**
     * Whether the react items of the registry are written.
     *
     * The value is `auto`, the react items are written when the project has
     * react as a dependency.
     */
    react: boolean | 'auto'
}

/**
 * The kind of the project the blocks are written for.
 */
export type ProjectKind = 'core' | 'react'

/**
 * The options of a call of the command line.
 */
export interface CliOptions {
    /**
     * The command that is called.
     */
    command: 'add' | 'list' | 'help'
    /**
     * The items the command works on.
     */
    items: string[]
    /**
     * Whether a file that is already there is written again.
     */
    overwrite: boolean
    /**
     * The folder the command runs in.
     */
    cwd: string
}
