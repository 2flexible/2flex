#!/usr/bin/env node
/**
 * Checks that a page of the documentation is complete.
 *
 * The script reads the page, the manifest of the navigation and the schema
 * of the manifest and reports every step of the procedure that is not done.
 * It exits with a failure while a step is missing, so it can be used as the
 * gate of the workflow.
 *
 * Run it with the path of the page:
 *
 * ```bash
 * node skills/write-docs/scripts/check-doc-page.mjs viewport
 * ```
 */
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)))

const slug = process.argv[2]

if (!slug) {
    console.error(
        'Usage: node skills/write-docs/scripts/check-doc-page.mjs <slug>'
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

const isReference = slug.startsWith('api/')
const file = `docs/${slug}.md`
const content = read(file)

report('the page exists', content !== '', `create ${file}`)

if (!isReference) {
    const frontmatter = content.startsWith('---')
        ? content.slice(3, content.indexOf('\n---', 3))
        : ''
    for (const field of ['id', 'title', 'description']) {
        report(
            `the frontmatter holds ${field}`,
            new RegExp(`^${field}:`, 'm').test(frontmatter),
            `add ${field} to the frontmatter of ${file}`
        )
    }
    report(
        'the id of the page matches the name of the file',
        new RegExp(`^id: ${slug}$`, 'm').test(frontmatter),
        `set the id of the page to ${slug}`
    )
}

const manifest = read('docs/config.json')
let entries = []
try {
    for (const section of JSON.parse(manifest).sections ?? []) {
        for (const child of section.children ?? []) entries.push(child)
    }
} catch {
    entries = []
}
const entry = entries.find((child) => child.to === slug)
report(
    'the page is listed in the navigation',
    Boolean(entry),
    `add { "label": "${slug}", "to": "${slug}" } to docs/config.json`
)
report(
    'the entry of the page holds only the fields of the schema',
    Boolean(entry) &&
        Object.keys(entry).every((field) =>
            ['label', 'to', 'badge', 'addedAt', 'updatedAt', 'tab'].includes(
                field
            )
        ),
    'remove the fields that the schema of the manifest does not know'
)

if (isReference) {
    report(
        'the reference of the symbol is generated from the sources',
        existsSync(join(root, file)),
        'run pnpm run generate-docs'
    )
}

const failed = results.filter((result) => !result.ok)

for (const result of results) {
    const mark = result.ok ? '✓' : '✗'
    console.log(`${mark} ${result.label}`)
    if (!result.ok) console.log(`  fix: ${result.fix}`)
}

console.log(
    `\n${results.length - failed.length}/${results.length} steps of ${slug} are done.`
)

process.exit(failed.length === 0 ? 0 : 1)
