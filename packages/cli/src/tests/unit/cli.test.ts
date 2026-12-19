import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { add } from '../../add'
import {
    DEFAULT_BLOCKS,
    DEFAULT_IMPORT,
    DEFAULT_REGISTRY,
    DEFAULT_TEMPLATES,
    loadConfig,
} from '../../config'
import { parseBarrel, renderBarrel, rewriteImports } from '../../files'
import { resolveItems, type RegistrySource } from '../../registry'
import {
    type CliConfig,
    type RegistryIndex,
    type RegistryItem,
} from '../../types'

const folders: string[] = []

const createProject = async (files: Record<string, string>) => {
    const folder = await mkdtemp(join(tmpdir(), '2flex-cli-'))
    folders.push(folder)
    for (const [path, content] of Object.entries(files)) {
        const target = join(folder, path)
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, content, 'utf8')
    }
    return folder
}

const registryFiles = {
    'registry/registry.json': JSON.stringify({
        items: [
            {
                name: 'checkbox',
                block: 'CheckboxBlock',
                files: [
                    {
                        path: 'blocks/checkbox/checkbox.ts',
                        target: 'checkbox/checkbox.ts',
                        exports: ['CheckboxBlock'],
                    },
                ],
            },
            {
                name: 'checkbox-react',
                block: 'CheckboxBlock',
                variant: 'react',
                itemDependencies: ['checkbox'],
                files: [
                    {
                        path: 'blocks/checkbox/checkbox.react.ts',
                        target: 'checkbox/checkbox.react.ts',
                        exports: ['Checkbox'],
                    },
                ],
            },
        ],
    }),
    'registry/blocks/checkbox/checkbox.ts':
        "import { Block } from '@2flexible/2flex'\n",
    'registry/blocks/checkbox/checkbox.react.ts':
        "import { makeBlockComponent } from '@2flexible/2flex-react'\n",
}

/**
 * A registry that is served by a website, every item is a file of its own
 * with the content of the files of the block.
 */
const servedRegistryFiles = {
    'registry/index.json': JSON.stringify({
        items: [
            {
                name: 'checkbox',
                block: 'CheckboxBlock',
                files: [
                    {
                        path: 'blocks/checkbox/checkbox.ts',
                        target: 'checkbox/checkbox.ts',
                        exports: ['CheckboxBlock'],
                    },
                ],
            },
        ],
    }),
    'registry/checkbox.json': JSON.stringify({
        name: 'checkbox',
        block: 'CheckboxBlock',
        files: [
            {
                path: 'blocks/checkbox/checkbox.ts',
                target: 'checkbox/checkbox.ts',
                exports: ['CheckboxBlock'],
                content: "import { Block } from '@2flexible/2flex'\n",
            },
        ],
    }),
}

/**
 * A registry that holds a template beside the blocks.
 */
const templateRegistryFiles = {
    'registry/registry.json': JSON.stringify({
        items: [
            {
                name: 'boiler-scada',
                type: 'template',
                title: 'Boiler SCADA',
                blocks: ['ValveBlock'],
                files: [
                    {
                        path: 'templates/boiler-scada/BoilerScada.ts',
                        target: 'boiler-scada/BoilerScada.ts',
                        exports: ['createBoilerScada'],
                    },
                    {
                        path: 'templates/boiler-scada/shapes/ValveBlock.ts',
                        target: 'boiler-scada/shapes/ValveBlock.ts',
                        exports: ['ValveBlock'],
                    },
                ],
            },
        ],
    }),
    'registry/templates/boiler-scada/BoilerScada.ts':
        "import { ValveBlock } from './shapes/ValveBlock'\n",
    'registry/templates/boiler-scada/shapes/ValveBlock.ts':
        "import { ShapeBlock } from '@2flexible/2flex'\n",
}

const config = (overrides: Partial<CliConfig> = {}): CliConfig => ({
    registry: DEFAULT_REGISTRY,
    blocks: DEFAULT_BLOCKS,
    templates: DEFAULT_TEMPLATES,
    import: DEFAULT_IMPORT,
    reactImport: '@2flexible/2flex-react',
    react: 'auto',
    ...overrides,
})

describe('the configuration', () => {
    afterEach(async () => {
        await Promise.all(
            folders.splice(0).map((folder) => rm(folder, { recursive: true }))
        )
    })

    it('should use the defaults when the project has no configuration', async () => {
        const folder = await createProject({})
        const { config: found, found: exists } = await loadConfig(folder)
        expect(exists).toBe(false)
        expect(found.registry).toBe(DEFAULT_REGISTRY)
        expect(found.blocks).toBe(DEFAULT_BLOCKS)
        expect(found.templates).toBe(DEFAULT_TEMPLATES)
        expect(found.import).toBe(DEFAULT_IMPORT)
    })

    it('should find the configuration in a parent folder', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({ blocks: 'app/blocks' }),
            'app/page.ts': '',
        })
        const {
            config: found,
            root,
            found: exists,
        } = await loadConfig(join(folder, 'app'))
        expect(exists).toBe(true)
        expect(found.blocks).toBe('app/blocks')
        expect(root).toBe(folder)
    })

    it('should fail when the configuration is not valid json', async () => {
        const folder = await createProject({ '2flex.json': '{' })
        await expect(loadConfig(folder)).rejects.toThrow(
            /2flex\.json.*not valid JSON/
        )
    })
})

describe('the imports of a block', () => {
    it('should keep the imports of the library', () => {
        const content = "import { Block } from '@2flexible/2flex'\n"
        expect(rewriteImports(content, config())).toBe(content)
    })

    it('should rewrite the import of the library', () => {
        const content = "import { Block } from '@2flexible/2flex'\n"
        expect(rewriteImports(content, config({ import: '@/lib/2flex' }))).toBe(
            "import { Block } from '@/lib/2flex'\n"
        )
    })

    it('should rewrite the import of the react bindings', () => {
        const content =
            "import { makeBlockComponent } from '@2flexible/2flex-react'\n"
        expect(
            rewriteImports(
                content,
                config({ reactImport: '@/lib/2flex-react' })
            )
        ).toBe("import { makeBlockComponent } from '@/lib/2flex-react'\n")
    })
})

describe('the barrel of the blocks', () => {
    it('should read the exports of a barrel', () => {
        const parsed = parseBarrel(
            "export { A } from './a'\nexport { B, C } from './b'\n"
        )
        expect(parsed).toEqual([
            { names: ['A'], module: './a' },
            { names: ['B', 'C'], module: './b' },
        ])
    })

    it('should not read a barrel that holds something else', () => {
        expect(parseBarrel('const a = 1\n')).toBeUndefined()
    })

    it('should write the exports in the order of their modules', () => {
        const content = renderBarrel([
            { names: ['B'], module: './b' },
            { names: ['A'], module: './a' },
        ])
        expect(content).toBe(
            "export { A } from './a'\nexport { B } from './b'\n"
        )
    })
})

describe('the items of a registry', () => {
    const source = (items: RegistryItem[]): RegistrySource => ({
        base: '/registry',
        remote: false,
        registry: { items },
    })

    it('should add the items a block needs before it', async () => {
        const items = await resolveItems(
            source([
                {
                    name: 'a',
                    files: [],
                    itemDependencies: ['b'],
                },
                { name: 'b', files: [] },
            ]),
            ['a']
        )
        expect(items.map((item) => item.name)).toEqual(['b', 'a'])
    })

    it('should fail when the registry has no item with that name', async () => {
        await expect(resolveItems(source([]), ['ghost'])).rejects.toThrow(
            /no item named "ghost"/
        )
    })

    it('should fail when an item needs an item that is not there', async () => {
        await expect(
            resolveItems(
                source([
                    {
                        name: 'a',
                        files: [],
                        itemDependencies: ['ghost'],
                    },
                ]),
                ['a']
            )
        ).rejects.toThrow(/needs "ghost"/)
    })

    it('should read the content of a file of an item', async () => {
        const items = await resolveItems(
            source([
                {
                    name: 'a',
                    files: [
                        {
                            path: 'blocks/a/a.ts',
                            target: 'a/a.ts',
                            content: 'my own block\n',
                        },
                    ],
                },
            ]),
            ['a']
        )
        expect(items[0].files[0].content).toBe('my own block\n')
    })
})

describe('the command that adds blocks', () => {
    beforeEach(() => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined)
    })

    afterEach(async () => {
        vi.restoreAllMocks()
        await Promise.all(
            folders.splice(0).map((folder) => rm(folder, { recursive: true }))
        )
    })

    it('should write the blocks into the folder of the blocks', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox'],
            overwrite: false,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'src/blocks/checkbox/checkbox.ts'),
            'utf8'
        )
        expect(written).toContain("from '@2flexible/2flex'")
    })

    it('should write the blocks of a registry that is served', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...servedRegistryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox'],
            overwrite: false,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'src/blocks/checkbox/checkbox.ts'),
            'utf8'
        )
        expect(written).toContain("from '@2flexible/2flex'")
    })

    it('should write the barrel of the blocks', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox'],
            overwrite: false,
            cwd: folder,
        })
        const barrel = await readFile(
            join(folder, 'src/blocks/index.ts'),
            'utf8'
        )
        expect(barrel).toBe(
            "export { CheckboxBlock } from './checkbox/checkbox'\n"
        )
    })

    it('should keep the react files out of a project without react', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox-react'],
            overwrite: false,
            cwd: folder,
        })
        await expect(
            readFile(
                join(folder, 'src/blocks/checkbox/checkbox.react.ts'),
                'utf8'
            )
        ).rejects.toThrow(/ENOENT/)
    })

    it('should write the base of a react block', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox-react'],
            overwrite: false,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'src/blocks/checkbox/checkbox.ts'),
            'utf8'
        )
        expect(written).toContain("from '@2flexible/2flex'")
    })

    it('should write the react files into a project of react', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            'package.json': JSON.stringify({
                dependencies: { react: '^19.0.0' },
            }),
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox-react'],
            overwrite: false,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'src/blocks/checkbox/checkbox.react.ts'),
            'utf8'
        )
        expect(written).toContain("from '@2flexible/2flex-react'")
        const barrel = await readFile(
            join(folder, 'src/blocks/index.ts'),
            'utf8'
        )
        expect(barrel).toContain(
            "export { Checkbox } from './checkbox/checkbox.react'"
        )
    })

    it('should keep a file that is different', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            'src/blocks/checkbox/checkbox.ts': 'my own block\n',
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox'],
            overwrite: false,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'src/blocks/checkbox/checkbox.ts'),
            'utf8'
        )
        expect(written).toBe('my own block\n')
    })

    it('should write a file that is different when it is told to', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            'src/blocks/checkbox/checkbox.ts': 'my own block\n',
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox'],
            overwrite: true,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'src/blocks/checkbox/checkbox.ts'),
            'utf8'
        )
        expect(written).toContain("from '@2flexible/2flex'")
    })

    it('should leave a barrel that holds something else alone', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            'src/blocks/index.ts': 'my own barrel\n',
            ...registryFiles,
        })
        await add({
            command: 'add',
            items: ['checkbox'],
            overwrite: false,
            cwd: folder,
        })
        const barrel = await readFile(
            join(folder, 'src/blocks/index.ts'),
            'utf8'
        )
        expect(barrel).toBe('my own barrel\n')
    })
})

describe('the command that adds templates', () => {
    beforeEach(() => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined)
    })

    afterEach(async () => {
        vi.restoreAllMocks()
        await Promise.all(
            folders.splice(0).map((folder) => rm(folder, { recursive: true }))
        )
    })

    it('should write the template into the folder of the templates', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...templateRegistryFiles,
        })
        await add({
            command: 'add',
            items: ['boiler-scada'],
            overwrite: false,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'src/templates/boiler-scada/BoilerScada.ts'),
            'utf8'
        )
        expect(written).toContain("from './shapes/ValveBlock'")
    })

    it('should write the barrel of the templates', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...templateRegistryFiles,
        })
        await add({
            command: 'add',
            items: ['boiler-scada'],
            overwrite: false,
            cwd: folder,
        })
        const barrel = await readFile(
            join(folder, 'src/templates/index.ts'),
            'utf8'
        )
        expect(barrel).toContain(
            "export { createBoilerScada } from './boiler-scada/BoilerScada'"
        )
        expect(barrel).toContain(
            "export { ValveBlock } from './boiler-scada/shapes/ValveBlock'"
        )
    })

    it('should keep the templates out of the folder of the blocks', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...templateRegistryFiles,
        })
        await add({
            command: 'add',
            items: ['boiler-scada'],
            overwrite: false,
            cwd: folder,
        })
        await expect(
            readFile(join(folder, 'src/blocks/boiler-scada'), 'utf8')
        ).rejects.toThrow(/ENOENT/)
    })

    it('should write the template into the folder of the configuration', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
                templates: 'app/scenes',
            }),
            ...templateRegistryFiles,
        })
        await add({
            command: 'add',
            items: ['boiler-scada'],
            overwrite: false,
            cwd: folder,
        })
        const written = await readFile(
            join(folder, 'app/scenes/boiler-scada/BoilerScada.ts'),
            'utf8'
        )
        expect(written).toContain("from './shapes/ValveBlock'")
    })

    it('installs the assembled Boiler SCADA and its reusable blocks in configured folders', async () => {
        const registry = fileURLToPath(
            new URL('../../../../registry', import.meta.url)
        )
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry,
                blocks: 'shared/blocks',
                templates: 'app/scenes',
            }),
        })
        const log = vi.spyOn(console, 'log')
        await add({
            command: 'add',
            items: ['boiler-scada'],
            overwrite: false,
            cwd: folder,
        })

        const scene = await readFile(
            join(folder, 'app/scenes/boiler-scada/BoilerScada.ts'),
            'utf8'
        )
        const sceneBarrel = await readFile(
            join(folder, 'app/scenes/index.ts'),
            'utf8'
        )
        const blockBarrel = await readFile(
            join(folder, 'shared/blocks/index.ts'),
            'utf8'
        )
        await expect(
            readFile(
                join(folder, 'app/scenes/boiler-scada/BoilerScadaLayout.json'),
                'utf8'
            )
        ).rejects.toThrow(/ENOENT/)
        const partNames = [
            'BoilerDeaerator',
            'BoilerFeedwater',
            'BoilerSteam',
            'BoilerFuel',
            'BoilerExhaust',
            'BoilerScadaEquipment',
            'BoilerScadaConnections',
            'BoilerScadaAnnotations',
        ]
        const parts = await Promise.all(
            partNames.map((name) =>
                readFile(
                    join(folder, `app/scenes/boiler-scada/${name}.ts`),
                    'utf8'
                )
            )
        )
        const templateSource = [scene, ...parts].join('\n')
        expect(templateSource).toContain('new BoilerDrumBlock(')
        expect(templateSource).toContain('new StraightPipeBlock(')
        expect(templateSource).toContain('owner.joinEndpoint(')
        for (const name of [
            '90-degree-elbow',
            'boiler-drum',
            'capped-exhaust-pipe',
            'centrifugal-blower',
            'geared-valve',
            'green-handwheel-valve',
            'inline-gauge',
            'pressure-regulator',
            'red-handwheel-valve',
            'side-outlet-blower',
            'straight-pipe',
            'tapered-stack',
            'tee-junction',
            'top-cylinder-output',
            'vertical-drum',
        ]) {
            expect(templateSource).toContain(
                `from '../../../shared/blocks/${name}/${name}'`
            )
            await expect(
                readFile(
                    join(folder, `shared/blocks/${name}/${name}.ts`),
                    'utf8'
                )
            ).resolves.toBeTruthy()
        }
        expect(templateSource).toContain(
            "from '../../../shared/blocks/utilities/PipeEndpoints'"
        )
        expect(blockBarrel).toContain('export { BoilerDrumBlock }')
        expect(blockBarrel).toContain('export { TaperedStackBlock }')
        expect(blockBarrel).not.toContain('AirDamperBlock')
        expect(sceneBarrel).toContain('createBoilerScada')
        expect(sceneBarrel).not.toContain('createBoilerEditor')
        expect(sceneBarrel).not.toContain('createBoilerShapesGrid')
        expect(sceneBarrel).not.toContain('createBoilerPlant')
        const printed = log.mock.calls.map((call) => call.join(' ')).join('\n')
        expect(printed).toContain(
            "import { createBoilerScada } from './app/scenes'"
        )
        expect(printed.match(/canvas\.registerBlocks/g)).toHaveLength(1)
    })

    it.each(['index', 'item'])(
        'downloads all Boiler SCADA prerequisites from a hosted registry (%s)',
        async (source) => {
            const registry = fileURLToPath(
                new URL('../../../../registry', import.meta.url)
            )
            const manifest = JSON.parse(
                await readFile(join(registry, 'registry.json'), 'utf8')
            ) as RegistryIndex
            const scada = manifest.items.find(
                (item) => item.name === 'boiler-scada'
            )!
            const required = manifest.items.filter(
                (item) =>
                    item.name === scada.name ||
                    scada.itemDependencies?.includes(item.name)
            )
            const host = 'https://registry.example/registry'
            const fetchItem = vi
                .spyOn(globalThis, 'fetch')
                .mockImplementation(async (input) => {
                    if (typeof input !== 'string')
                        throw new Error('[2flex] Expected a registry URL.')
                    const url = input
                    if (url === `${host}/index.json`) {
                        // The hosted index can omit transitive dependency metadata.
                        return Response.json({
                            items: required.map(
                                ({
                                    itemDependencies: _dependencies,
                                    ...item
                                }) => item
                            ),
                        })
                    }
                    const item = required.find(
                        (item) => url === `${host}/${item.name}.json`
                    )
                    if (!item) return new Response(null, { status: 404 })
                    return Response.json({
                        ...item,
                        files: await Promise.all(
                            item.files.map(
                                async ({ path, target, exports }) => ({
                                    path,
                                    target,
                                    exports,
                                    content: await readFile(
                                        join(registry, path),
                                        'utf8'
                                    ),
                                })
                            )
                        ),
                    })
                })
            const folder = await createProject({
                '2flex.json': JSON.stringify({
                    registry:
                        source === 'index' ? host : `${host}/boiler-scada.json`,
                }),
            })
            await add({
                command: 'add',
                items: ['boiler-scada'],
                overwrite: false,
                cwd: folder,
            })

            expect(scada.itemDependencies).toHaveLength(15)
            for (const item of required) {
                expect(fetchItem).toHaveBeenCalledWith(
                    `${host}/${item.name}.json`
                )
                for (const file of item.files) {
                    const directory =
                        item.type === 'template'
                            ? DEFAULT_TEMPLATES
                            : DEFAULT_BLOCKS
                    const installed = join(folder, directory, file.target)
                    const content = await readFile(installed, 'utf8')
                    // Verify all sibling and dependency imports resolve from the installed tree.
                    for (const match of content.matchAll(
                        /from\s+['"](\.[^'"]+)['"]/g
                    )) {
                        const imported = resolve(
                            dirname(installed),
                            `${match[1]}.ts`
                        )
                        await expect(
                            readFile(imported, 'utf8')
                        ).resolves.toBeTruthy()
                    }
                }
            }
            const entry = await readFile(
                join(folder, 'src/templates/boiler-scada/BoilerScada.ts'),
                'utf8'
            )
            for (const name of [
                'straight-pipe',
                'tee-junction',
                'vertical-drum',
            ]) {
                expect(entry).toContain(`from '../../blocks/${name}/${name}'`)
            }
            const log = vi
                .mocked(console.log)
                .mock.calls.map((call) => call.join(' '))
            expect(
                log.indexOf('Added src/blocks/straight-pipe/straight-pipe.ts')
            ).toBeLessThan(
                log.indexOf('Added src/templates/boiler-scada/BoilerScada.ts')
            )
        }
    )

    it('should print how the scene of the template is built', async () => {
        const folder = await createProject({
            '2flex.json': JSON.stringify({
                registry: 'registry',
                blocks: 'src/blocks',
            }),
            ...templateRegistryFiles,
        })
        const log = vi.spyOn(console, 'log')
        await add({
            command: 'add',
            items: ['boiler-scada'],
            overwrite: false,
            cwd: folder,
        })
        const printed = log.mock.calls.map((call) => call.join(' ')).join('\n')
        expect(printed).toContain('createBoilerScada')
        expect(printed).toContain('canvas.add(scene.root)')
        expect(printed).toContain('canvas.registerBlocks(ValveBlock)')
    })
})
