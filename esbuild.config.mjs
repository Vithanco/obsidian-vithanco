import esbuild from 'esbuild';
import { gzippedWasm } from './scripts/gzipped-wasm.mjs';

const isProd = process.argv[2] === 'production';

const script = await esbuild.context({
    entryPoints: ['src/main.ts'],
    bundle: true,
    // Obsidian + Electron built-ins are provided at runtime; don't bundle them.
    external: [
        'obsidian',
        'electron',
        '@codemirror/*',
        '@lezer/*',
        'node:*',
    ],
    format: 'cjs',
    platform: 'browser',
    target: 'es2020',
    // Obsidian's installer only downloads main.js + manifest.json + styles.css,
    // so the WASM has to live in main.js.
    plugins: [gzippedWasm],
    logLevel: 'info',
    sourcemap: isProd ? false : 'inline',
    treeShaking: true,
    outfile: 'main.js',
});

const styles = await esbuild.context({
    entryPoints: ['src/styles.css'],
    bundle: true,
    loader: { '.woff2': 'dataurl' },
    logLevel: 'info',
    outfile: 'styles.css',
});

const contexts = [script, styles];

if (isProd) {
    await Promise.all(contexts.map((c) => c.rebuild()));
    await Promise.all(contexts.map((c) => c.dispose()));
    console.log('Build complete.');
} else {
    await Promise.all(contexts.map((c) => c.watch()));
    console.log('Watching for changes...');
}
