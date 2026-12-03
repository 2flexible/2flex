import { resolve } from 'node:path'
import { add } from './add'
import { list } from './list'
import { type CliOptions } from './types'

const HELP = `
  Usage
    2flex add <item...>   Add blocks and templates of the registry to the project
    2flex list            List the items of the registry

  Options
    --overwrite           Write a file that is already there again
    --cwd <folder>        The folder the command runs in
    -h, --help            Print this text

  The registry and the folder of the blocks are read from the 2flex.json of
  the project, the defaults of the command line are used when it is missing.
  The registry is served by the website of the library.

  The items of the registry are named after the block and the framework of
  it, "checkbox" is the block and "checkbox-react" is the block with its
  react component. A template is a scene, it is written into the folder of
  the templates.
`

/**
 * Reads the options of a call of the command line.
 *
 * @param argv - The arguments of the call, without the node binary and the
 * script of the command line.
 * @returns The options of the call.
 */
export function parseArgs(argv: string[]): CliOptions {
    const options: CliOptions = {
        command: 'help',
        items: [],
        overwrite: false,
        cwd: process.cwd(),
    }
    const rest: string[] = []
    for (let i = 0; i < argv.length; i++) {
        const argument = argv[i]
        if (argument === '--help' || argument === '-h') {
            options.command = 'help'
            continue
        }
        if (argument === '--overwrite' || argument === '-f') {
            options.overwrite = true
            continue
        }
        if (argument === '--cwd') {
            const value = argv[i + 1]
            if (value) {
                options.cwd = resolve(value)
                i++
            }
            continue
        }
        if (argument.startsWith('--cwd=')) {
            options.cwd = resolve(argument.slice('--cwd='.length))
            continue
        }
        rest.push(argument)
    }
    const [command, ...items] = rest
    if (command === 'add') {
        options.command = 'add'
        options.items = items
    } else if (command === 'list') {
        options.command = 'list'
    }
    return options
}

/**
 * Runs the command line.
 *
 * @param argv - The arguments of the call, without the node binary and the
 * script of the command line.
 */
export async function run(argv: string[]): Promise<void> {
    const options = parseArgs(argv)
    try {
        if (options.command === 'add') {
            if (options.items.length === 0)
                throw new Error(
                    '[2flex] The command "add" needs the name of at least one item.'
                )
            await add(options)
            return
        }
        if (options.command === 'list') {
            await list(options)
            return
        }
        console.log(HELP.trim())
    } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause)
        console.error(message)
        process.exitCode = 1
    }
}
