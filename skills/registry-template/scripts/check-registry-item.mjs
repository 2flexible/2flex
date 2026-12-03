#!/usr/bin/env node
/**
 * Checks that a new template of the registry is complete.
 *
 * The script reads the files of the template, the manifest of the registry and
 * the tests of the registry and reports every step of the procedure that is
 * not done. It exits with a failure while a step is missing, so it can be
 * used as the gate of the workflow.
 *
 * Run it with the name of the item:
 *
 * ```bash
 * node skills/registry-template/scripts/check-registry-item.mjs boiler-scada
 * ```
 */
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)))

const name = process.argv[2]

if (!name) {
    console.error(
        'Usage: node skills/registry-template/scripts/check-registry-item.mjs <name>'
    )
    process.exit(2)
}

const results = []

/**
 * Records the state of a step of the procedure.
 *
 * @param {string} label - What the step does.
 * @param {boolean} ok - Whether the step is done.
 * @param {string} fix - What is missing.
 */
function report(label, ok, fix) {
    results.push({ label, ok, fix })
}

/**
 * Reads a file of the repository.
 *
 * @param {string} path - The path of the file, relative to the root.
 * @returns {string} The content of the file, an empty string when it is
 * missing.
 */
function read(path) {
    const file = join(root, path)
    return existsSync(file) ? readFileSync(file, 'utf8') : ''
}

/**
 * Turns the name of an item into a name of a file.
 *
 * @param {string} value - The name of the item.
 * @param {boolean} upper - Whether the name starts with a capital.
 * @returns The name of the file.
 */
function fileName(value, upper) {
    const parts = value.split('-')
    if (upper)
        return parts
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join('')
    return parts
        .map((part, index) =>
            index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)
        )
        .join('')
}

const folder = `packages/registry/templates/${name}`
const entryName = `${fileName(name, true)}.ts`
const entry = read(`${folder}/${entryName}`)

report(
    'the entry of the template exists',
    entry !== '',
    `create ${folder}/${entryName}`
)
report(
    'the entry exports the function that builds the scene',
    /export const create\w+\s*=/.test(entry),
    'export the function that builds the scene'
)
report(
    'the entry imports the library by its name',
    entry.includes("from '@2flexible/2flex'"),
    "import the library with from '@2flexible/2flex'"
)

const manifest = read('packages/registry/registry.json')
let items = []
try {
    items = JSON.parse(manifest).items ?? []
} catch {
    items = []
}
const item = items.find((entry) => entry.name === name)

report(
    'the template is an item of the registry',
    Boolean(item),
    `add the item ${name} to packages/registry/registry.json`
)
report(
    'the item of the template holds the kind of a template',
    Boolean(item) && item.type === 'template',
    'add the field type to the item'
)
report(
    'the item of the template holds the classes of the template',
    Boolean(item) && Array.isArray(item.blocks) && item.blocks.length > 0,
    'add the field blocks to the item'
)
report(
    'the item of the template holds the entry of the template',
    Boolean(item) &&
        (item.files ?? []).some(
            (file) => file.path === `templates/${name}/${entryName}`
        ),
    `add the file ${folder}/${entryName} to the item`
)
report(
    'the exports of the item are the names the files export',
    Boolean(item) &&
        (item.files ?? []).every((file) =>
            (file.exports ?? []).every((exported) => {
                const content = read(`packages/registry/${file.path}`)
                return (
                    content.includes(`export ${exported}`) ||
                    content.includes(`export const ${exported}`) ||
                    content.includes(`export class ${exported}`)
                )
            })
        ),
    'write the names the files export into the exports of the item'
)

for (const entry of items) {
    for (const file of entry.files ?? []) {
        report(
            `the file ${file.path} of the item ${entry.name} exists`,
            existsSync(join(root, 'packages/registry', file.path)),
            `create packages/registry/${file.path}`
        )
    }
}

const test = `packages/registry/tests/unit/${fileName(name, false)}.test.ts`
report(
    'the test of the template exists',
    existsSync(join(root, test)),
    `create ${test}`
)

const failed = results.filter((result) => !result.ok)

for (const result of results) {
    const mark = result.ok ? '✓' : '✗'
    console.log(`${mark} ${result.label}`)
    if (!result.ok) console.log(`  fix: ${result.fix}`)
}

console.log(
    `\n${results.length - failed.length}/${results.length} steps of ${name} are done.`
)

process.exit(failed.length === 0 ? 0 : 1)
