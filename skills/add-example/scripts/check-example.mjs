#!/usr/bin/env node
/**
 * Checks that a new example is complete.
 *
 * The script reads the example, the index of the examples and the project of
 * the example and reports every step of the procedure that is not done. It
 * exits with a failure while a step is missing, so it can be used as the
 * gate of the workflow.
 *
 * Run it with the path of the example, relative to the folder of the
 * packages:
 *
 * ```bash
 * node skills/add-example/scripts/check-example.mjs 2flex/05-interaction/hover
 * ```
 */
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)))

const target = process.argv[2]

if (!target) {
    console.error(
        'Usage: node skills/add-example/scripts/check-example.mjs <package>/<group>/<example>'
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

const dir = `examples/${target}`
const meta = read(`${dir}/meta.json`)

report('the folder of the example exists', meta !== '', `create ${dir}`)
report('the meta of the example exists', meta !== '', `create ${dir}/meta.json`)

let parsed = {}
try {
    parsed = JSON.parse(meta)
} catch {
    parsed = {}
}
report(
    'the meta of the example holds a title',
    typeof parsed.title === 'string' && parsed.title !== '',
    'add a title to the meta of the example'
)
report(
    'the meta of the example holds a description',
    typeof parsed.description === 'string' && parsed.description !== '',
    'add a description to the meta of the example'
)

const project = read(`${dir}/package.json`)
report(
    'the project of the example is written',
    project !== '',
    'run pnpm run scaffold-examples'
)
report(
    'the project of the example depends on the library',
    project.includes('@2flexible/2flex'),
    'run pnpm run scaffold-examples'
)

const page = read(`${dir}/index.html`)
report(
    'the page of the example exists',
    page !== '',
    'run pnpm run scaffold-examples'
)
report(
    'the page of the example holds a canvas',
    /<canvas[^>]*id=["']canvas["']/.test(page),
    'add the canvas element to the page of the example'
)

const code = read(`${dir}/src/main.ts`)
report(
    'the code of the example exists',
    code !== '',
    `create ${dir}/src/main.ts`
)
report(
    'the code of the example imports the library by its name',
    code.includes("from '@2flexible/2flex'"),
    "import the library with from '@2flexible/2flex'"
)

const packageName = target.split('/')[0]
const index = read(`examples/${packageName}/README.md`)
const name = target.split('/').pop()
report(
    'the example is listed in the index of the examples',
    index.includes(name),
    'run pnpm run write-examples-index'
)

const failed = results.filter((result) => !result.ok)

for (const result of results) {
    const mark = result.ok ? '✓' : '✗'
    console.log(`${mark} ${result.label}`)
    if (!result.ok) console.log(`  fix: ${result.fix}`)
}

console.log(
    `\n${results.length - failed.length}/${results.length} steps of ${target} are done.`
)

process.exit(failed.length === 0 ? 0 : 1)
