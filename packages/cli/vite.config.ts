import { defineConfig } from 'vite-plus'

export default defineConfig({
    test: {
        coverage: {
            enabled: false,
            provider: 'v8',
            include: ['src/**/*'],
            exclude: ['**/node_modules/**', '**/dist/**', '**/tsbuild/**'],
        },
        projects: [
            {
                // the command line runs in node, it does not touch the dom
                extends: true,
                test: {
                    name: 'unit',
                    include: ['src/tests/unit/**/*.test.ts'],
                },
            },
        ],
    },
    pack: {
        entry: ['src/index.ts'],
        sourcemap: true,
        clean: true,
        outDir: 'lib',
        dts: true,
        format: ['cjs', 'esm'],
        target: false,
        outExtensions: (context) => ({
            js: context.format === 'cjs' ? '.cjs' : '.js',
            dts: context.format === 'cjs' ? '.d.cts' : '.d.ts',
        }),
    },
})
