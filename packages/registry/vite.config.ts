import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite-plus'
import { playwright } from 'vite-plus/test/browser-playwright'

export default defineConfig({
    // the react bindings are optimized while the tests run, the browser is
    // reloaded when it happens
    optimizeDeps: {
        include: ['react', 'react/jsx-dev-runtime'],
    },
    // the package name resolves to the built `lib` output by default, which is
    // stale while developing, so tests are pointed at the sources instead
    resolve: {
        alias: {
            '@2flexible/2flex': fileURLToPath(
                new URL('../2flex/src/index.ts', import.meta.url)
            ),
            '@2flexible/2flex-react': fileURLToPath(
                new URL('../2flex-react/src/index.ts', import.meta.url)
            ),
        },
    },
    test: {
        // every worker runs a browser, the default of one worker per cpu
        // starts far more browsers than a machine can hold
        maxWorkers: 4,
        coverage: {
            enabled: false,
            provider: 'v8',
            include: ['blocks/**/*'],
            exclude: ['**/node_modules/**', '**/dist/**', '**/tsbuild/**'],
        },
        projects: [
            {
                // the blocks are tested in a real browser, the canvas of the
                // library needs a real rendering context
                extends: true,
                test: {
                    name: 'unit',
                    include: [
                        'tests/unit/**/*.test.ts',
                        '../../.temp/boiler/tests/**/*.test.ts',
                    ],
                    browser: {
                        enabled: true,
                        provider: playwright(),
                        instances: [{ browser: 'chromium' }],
                        headless: true,
                        screenshotFailures: false,
                        // the screen of the boiler is drawn in a canvas of
                        // the size of the screen, so the browser holds it
                        viewport: { width: 1320, height: 560 },
                    },
                },
            },
        ],
    },
})
