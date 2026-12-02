#!/usr/bin/env node
/**
 * Checks that a change has a changeset.
 *
 * The script reads the changesets of the repository and reports the notes
 * that are missing for a package. It exits with a failure while a change
 * has no note, so it can be used as the gate of the workflow.
 *
 * Run it with the name of the package:
 *
 * ```bash
 * node skills/release-changeset/scripts/check-changeset.mjs @2flexible/2flex
 * ```
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)))

const name = process.argv[2]

if (!name) {
    console.error(
        'Usage: node skills/release-changeset/scripts/check-changeset.mjs <package>'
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

const dir = join(root, '.changeset')
const files = existsSync(dir)
    ? readdirSync(dir).filter((file) => file.endsWith('.md'))
    : []

const changesets = files.map((file) => {
    const content = readFileSync(join(dir, file), 'utf8')
    const frontmatter = content.startsWith('---')
        ? content.slice(3, content.indexOf('\n---', 3))
        : ''
    const body = content.includes('\n---')
        ? content.slice(content.indexOf('\n---', 3) + 4).trim()
        : ''
    return { file, frontmatter, body }
})

// the name of the package is matched exactly, the name of a package is the
// beginning of the name of the package of a framework
const forPackage = changesets.filter((changeset) =>
    changeset.frontmatter.includes(`'${name}':`)
)

report(
    'a changeset names the package',
    forPackage.length > 0,
    'run pnpm run changeset and name the package in the frontmatter'
)

const levels = forPackage.filter((changeset) =>
    /:\s*(patch|minor|major)\s*$/m.test(changeset.frontmatter)
)
report(
    'the changeset holds a kind of the version',
    levels.length > 0,
    "write 'patch', 'minor' or 'major' in the frontmatter"
)

const withBody = forPackage.filter((changeset) => changeset.body !== '')
report(
    'the changeset holds a note of the change',
    withBody.length > 0,
    'write the note of the change in the body of the changeset'
)

const names = forPackage.map((changeset) => changeset.file)
report(
    'the name of the changeset is kebab-case',
    names.every((file) => /^[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(file)),
    'name the file of the changeset in kebab-case'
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
