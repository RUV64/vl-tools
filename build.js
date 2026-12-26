#!/usr/bin/env node
/**
 * Сборка плагина VL Tools.
 *
 * Раскладывает релиз версионированно — как в `rutypograph-ob`:
 *   release/vl-tools-v.<version>/vl-tools/{main.js, manifest.json, styles.css, versions.json}
 *   release/vl-tools-v.<version>.zip   (внутри — папка vl-tools)
 *
 * Запуск:
 *   node build.js                 # dev-сборка (без минификации и zip)
 *   node build.js --production    # релизная сборка (+ минификация, + zip)
 */
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const { zipSync } = require('fflate');

const root = __dirname;
const production = process.argv.includes('--production');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const version = manifest.version;

const releaseRoot = path.join(root, 'release');
const releaseDir = path.join(releaseRoot, `vl-tools-v.${version}`);
const pluginDir = path.join(releaseDir, 'vl-tools');
const zipPath = path.join(releaseRoot, `vl-tools-v.${version}.zip`);

/** Файлы, которые Obsidian кладёт рядом с main.js (копируются как есть). */
const STATIC_FILES = ['manifest.json', 'styles.css', 'versions.json'];

/** Рекурсивно собирает файлы каталога в { 'путь/в/zip': Uint8Array }. */
function collectFiles(dir, prefix) {
    const out = {};
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const rel = prefix ? `${prefix}/${name}` : name;
        if (fs.statSync(full).isDirectory()) {
            Object.assign(out, collectFiles(full, rel));
        } else {
            out[rel] = new Uint8Array(fs.readFileSync(full));
        }
    }
    return out;
}

/** Создаёт zip чисто на JS (fflate) — без внешних утилит `zip`/`python`. */
function createReleaseZip() {
    const files = collectFiles(pluginDir, 'vl-tools');
    fs.writeFileSync(zipPath, zipSync(files, { level: 6 }));
    console.log(`[release] zip → ${zipPath}`);
}

async function main() {
    // Чистим папку релиза до сборки, чтобы в неё не попадали файлы прошлых
    // сборок (например, удалённые модули).
    fs.rmSync(releaseDir, { recursive: true, force: true });
    fs.mkdirSync(pluginDir, { recursive: true });

    await esbuild.build({
        entryPoints: [path.join(root, 'src', 'main.ts')],
        bundle: true,
        external: ['obsidian'],
        platform: 'node',
        format: 'cjs',
        target: 'es2018',
        // charset utf8: каталог символов и русские подписи содержат кириллицу.
        // Иначе esbuild экранирует каждый не-ASCII символ в \uXXXX.
        charset: 'utf8',
        minify: production,
        sourcemap: false,
        outfile: path.join(pluginDir, 'main.js'),
        logLevel: 'info',
    });

    for (const file of STATIC_FILES) {
        const src = path.join(root, file);
        if (fs.existsSync(src)) {
            fs.copyFileSync(src, path.join(pluginDir, file));
            console.log(`[ok] ${file}`);
        } else {
            console.warn(`[skip] ${file} не найден`);
        }
    }

    if (production) createReleaseZip();

    console.log(`\nПлагин собран: ${pluginDir}`);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
