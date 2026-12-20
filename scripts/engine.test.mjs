// The plugin draws with the engine published as @vithanco/vgraph, pinned to one
// release, so a new engine arrives as a reviewed change to package.json.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';
import { gzippedWasm } from './gzipped-wasm.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = (file) => JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'));
const VGL = 'vgraph t: IBIS "T" { node q1: Question "Which database?"; }';

test('package.json pins @vithanco/vgraph to one released engine', () => {
    const pin = json('package.json').dependencies?.['@vithanco/vgraph'];
    assert.match(pin ?? 'missing', /^\d+\.\d+\.\d+$/);
    assert.equal(json('node_modules/@vithanco/vgraph/package.json').version, pin, 'run npm ci');
});

test('the loader draws light and dark diagrams with the pinned engine', async () => {
    const outfile = path.join(mkdtempSync(path.join(tmpdir(), 'obsidian-vithanco-')), 'loader.mjs');
    await esbuild.build({
        entryPoints: [path.join(ROOT, 'src/vgraph-loader.ts')],
        bundle: true, format: 'esm', platform: 'node', target: 'es2020', outfile,
        plugins: [gzippedWasm], logLevel: 'silent',
    });
    const { initVithanco } = await import(pathToFileURL(outfile).href);
    const render = await initVithanco();
    for (const darkMode of [false, true]) {
        const svg = await render(VGL, darkMode);
        assert.match(svg, /<svg/);
        assert.doesNotMatch(svg, /@import|url\(['"]?https?:/, 'a note must not fetch anything to show a diagram');
    }
});
