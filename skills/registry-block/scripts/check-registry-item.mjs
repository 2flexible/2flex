#!/usr/bin/env node
/**
 * Checks that a new block of the registry is complete.
 *
 * The script reads the files of the block, the manifest of the registry and
 * the tests of the registry and reports every step of the procedure that is
 * not done. It exits with a failure while a step is missing, so it can be
 * used as the gate of the workflow.
 *
 * Run it with the name of the item:
 *
 * ```bash
 * node skills/registry-block/scripts/check-registry-item.mjs switch
 * ```
 */
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)))

const name = process.argv[2]

if (!name) {
    console.error(
        'Usage: node skills/registry-block/scripts/check-registry-item.mjs <name>'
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

const block = `packages/registry/blocks/${name}/${name}.ts`
const content = read(block)

report('the file of the block exists', content !== '', `create ${block}`)
report(
    'the block exports a class',
    /export class \w+Block\b/.test(content),
    'export the class of the block'
)
report(
    'the block exports its options',
    /export interface \w+BlockOptions\b/.test(content),
    'export the options of the block'
)
report(
    'the block imports the library by its name',
    content.includes("from '@2flexible/2flex'"),
    "import the library with from '@2flexible/2flex'"
)

const component = `packages/registry/blocks/${name}/${name}.react.ts`
report(
    'the component of react exists',
    read(component) !== '',
    `create ${component}`
)

const manifest = read('packages/registry/registry.json')
let items = []
try {
    items = JSON.parse(manifest).items ?? []
} catch {
    items = []
}
const item = items.find((entry) => entry.name === name)
const react = items.find((entry) => entry.name === `${name}-react`)

report(
    'the block is an item of the registry',
    Boolean(item),
    `add the item ${name} to packages/registry/registry.json`
)
report(
    'the item of the block holds the class of the block',
    Boolean(item) && typeof item.block === 'string',
    'add the field block to the item'
)
report(
    'the item of the block holds the file of the block',
    Boolean(item) &&
        (item.files ?? []).some(
            (file) => file.path === `blocks/${name}/${name}.ts`
        ),
    `add the file blocks/${name}/${name}.ts to the item`
)
report(
    'the exports of the item are the names the file exports',
    Boolean(item) &&
        (item.files ?? []).every((file) =>
            (file.exports ?? []).every(
                (exported) =>
                    content.includes(`export ${exported}`) ||
                    content.includes(`export const ${exported}`) ||
                    content.includes(`export class ${exported}`)
            )
        ),
    'write the names the file exports into the exports of the item'
)
report(
    'the component of react is an item of the registry',
    Boolean(react),
    `add the item ${name}-react to packages/registry/registry.json`
)
report(
    'the item of the component needs the item of the block',
    Boolean(react) && (react.itemDependencies ?? []).includes(name),
    `add ${name} to the itemDependencies of the item ${name}-react`
)
report(
    'the item of the component holds the variant of react',
    Boolean(react) && react.variant === 'react',
    'add the field variant to the item'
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

const test = `packages/registry/tests/unit/${name}.test.ts`
report(
    'the test of the block exists',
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
