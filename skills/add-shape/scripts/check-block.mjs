#!/usr/bin/env node
/**
 * Checks that a new shape is wired into the library.
 *
 * The script reads the sources, the tests and the documentation of the
 * repository and reports every step of the procedure that is not done. It
 * exits with a failure while a step is missing, so it can be used as the
 * gate of the workflow.
 *
 * Run it with the name of the class:
 *
 * ```bash
 * node skills/add-shape/scripts/check-block.mjs TriangleBlock
 * ```
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)))

const name = process.argv[2]

if (!name || !name.endsWith('Block')) {
    console.error(
        'Usage: node skills/add-shape/scripts/check-block.mjs <Name>Block'
    )
    process.exit(2)
}

/**
 * Turns the name of a class into the slug of its page.
 *
 * @param {string} value - The name of the class.
 * @returns {string} The slug of the page of the class.
 */
function toKebab(value) {
    return value
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
        .toLowerCase()
}

const shape = name.slice(0, -'Block'.length)
const slug = toKebab(name)
const page = toKebab(shape)
const camel = shape.charAt(0).toLowerCase() + shape.slice(1)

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

const sources = [
    `packages/2flex/src/shapes/${name}.ts`,
    `packages/2flex/src/${name}.ts`,
]
const source = sources.find((path) => existsSync(join(root, path)))
const content = source ? readFileSync(join(root, source), 'utf8') : ''

report(
    'the file of the shape exists',
    Boolean(source),
    `create packages/2flex/src/shapes/${name}.ts`
)
report(
    'the class is exported',
    content.includes(`export class ${name}`),
    `export class ${name}`
)
report(
    'the options of the shape are exported',
    content.includes(`export interface ${name}Options`),
    `export interface ${name}Options`
)
report(
    'the accessors of the shape are kept to themselves',
    !content.includes(`export interface ${name}Accessors`),
    `keep interface ${name}Accessors to itself`
)

if (source?.includes('/shapes/')) {
    const barrel = read('packages/2flex/src/shapes/index.ts')
    report(
        'the shape is exported by the barrel of the shapes',
        barrel.includes(name),
        `export { ${name} } from './${name}'`
    )
}

const index = read('packages/2flex/src/index.ts')
report(
    'the shape is exported by the package',
    index.includes(name),
    `export { ${name} }`
)
report(
    'the options of the shape are exported by the package',
    index.includes(`${name}Options`),
    `export type { ${name}Options }`
)

const test = `packages/2flex/src/tests/unit/${camel}Block.test.ts`
report(
    'the test of the shape exists',
    existsSync(join(root, test)),
    `create ${test}`
)

const guide = `docs/${page}.md`
report(
    'the guide of the shape exists',
    existsSync(join(root, guide)),
    `create ${guide}`
)

const reference = `docs/api/${slug}.md`
report(
    'the reference of the shape is generated',
    existsSync(join(root, reference)),
    'run pnpm run generate-docs'
)

const manifest = read('docs/config.json')
const pages = []
try {
    for (const section of JSON.parse(manifest).sections ?? []) {
        for (const child of section.children ?? []) pages.push(child.to)
    }
} catch {
    pages.push('')
}
report(
    'the guide of the shape is listed in the navigation',
    pages.includes(page),
    `add { "label": "${shape}", "to": "${page}" } to docs/config.json`
)
report(
    'the reference of the shape is listed in the navigation',
    pages.includes(`api/${slug}`),
    `add { "label": "${shape}", "to": "api/${slug}" } to docs/config.json`
)

const indexPage = read('docs/api-index.md')
report(
    'the shape is listed in the index of the api',
    indexPage.includes(`### ${name}`),
    `add the section of ${name} to docs/api-index.md`
)

const changesets = existsSync(join(root, '.changeset'))
    ? readdirSync(join(root, '.changeset')).filter(
          (file) => file.endsWith('.md') && file !== 'README.md'
      )
    : []
const mentioned = changesets.some((file) =>
    read(`.changeset/${file}`).includes(name)
)
report(
    'a changeset names the shape',
    mentioned,
    'run pnpm run changeset and name the class in the body'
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
