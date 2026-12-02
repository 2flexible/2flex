#!/usr/bin/env node
/**
 * Checks that a new mixin is wired into the library.
 *
 * The script reads the sources, the tests and the changesets of the
 * repository and reports every step of the procedure that is not done. It
 * exits with a failure while a step is missing, so it can be used as the
 * gate of the workflow.
 *
 * Run it with the name of the mixin:
 *
 * ```bash
 * node skills/add-mixin/scripts/check-mixin.mjs ShadowBlock
 * ```
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)))

const name = process.argv[2]

if (!name || !name.endsWith('Block')) {
    console.error(
        'Usage: node skills/add-mixin/scripts/check-mixin.mjs <Name>Block'
    )
    process.exit(2)
}

// the name of the options drops the word "Block", so the mixin
// "ShadowBlock" has the options "IShadowOptions"
const options = `I${name.slice(0, -'Block'.length)}Options`
const accessors = `${name}Accessors`
const camel = name.charAt(0).toLowerCase() + name.slice(1, -'Block'.length)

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

const file = `packages/2flex/src/mixins/${name}.ts`
const content = read(file)

report('the file of the mixin exists', content !== '', `create ${file}`)
report(
    'the options of the mixin are exported',
    content.includes(`export interface ${options}`),
    `export interface ${options} extends BaseBlockOptions`
)
report(
    'the options of the mixin extend the options of the base block',
    /export interface I\w+Options extends BaseBlockOptions/.test(content),
    `export interface ${options} extends BaseBlockOptions`
)
// a mixin that adds no options declares no accessors, the mixin of the
// animation is such a one
const hasAccessors = content.includes(`interface ${accessors}`)

report(
    'the accessors of the mixin are kept to themselves',
    !content.includes(`export interface ${accessors}`),
    `keep interface ${accessors} to itself`
)
report(
    'the mixin returns the class of the factory',
    content.includes(`return ${name}`) || /=>\s*class extends/.test(content),
    `return ${name}`
)
report(
    'the merge of the accessors is written',
    !hasAccessors ||
        content.includes(`interface ${name} extends ${accessors} {}`),
    `interface ${name} extends ${accessors} {}`
)

const block = read('packages/2flex/src/Block.ts')
report(
    'the options of the mixin are added to the options of the block',
    block.includes(options),
    `add ${options} to the options of the block in packages/2flex/src/Block.ts`
)
report(
    'the mixin is put into the chain of the mixins',
    block.includes(`import { ${name} }`) &&
        new RegExp(`${name}\\(`).test(block),
    `put ${name} into the chain of packages/2flex/src/Block.ts`
)

const test = `packages/2flex/src/tests/unit/${camel}Block.test.ts`
report(
    'the test of the mixin exists',
    existsSync(join(root, test)),
    `create ${test}`
)

const changesets = existsSync(join(root, '.changeset'))
    ? readdirSync(join(root, '.changeset')).filter((file) =>
          file.endsWith('.md')
      )
    : []
const mentioned = changesets.some((file) =>
    read(`.changeset/${file}`).includes(name)
)
report(
    'a changeset names the mixin',
    mentioned,
    'run pnpm run changeset and name the mixin in the body'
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
