#!/usr/bin/env node
/**
 * Деплой собранного плагина в vault Obsidian.
 *
 * Берёт release/vl-tools-v.<version>/vl-tools/ (main.js, manifest.json,
 * styles.css, versions.json) и копирует в <vault>/.obsidian/plugins/vl-tools/.
 *
 * Путь к vault:
 *   1. Первый аргумент: `pnpm run deploy -- /путь/к/vault`.
 *   2. Переменная окружения OBSIDIAN_VAULT.
 *   3. Дефолт: ~/Документы/vline.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'));
const releaseDir = path.join(__dirname, 'release', `vl-tools-v.${manifest.version}`, 'vl-tools');
const vaultArg = process.argv[2] || process.env.OBSIDIAN_VAULT;
const vault = vaultArg
    ? path.resolve(vaultArg)
    : path.join(os.homedir(), 'Документы', 'vline');
const target = path.join(vault, '.obsidian', 'plugins', 'vl-tools');

if (!fs.existsSync(releaseDir)) {
    console.error('Сначала соберите плагин: pnpm run build');
    process.exit(1);
}
if (!fs.existsSync(path.join(vault, '.obsidian'))) {
    console.error(`Vault Obsidian не найден: ${vault}`);
    console.error('Укажите путь: pnpm run deploy -- /путь/к/vault');
    process.exit(1);
}

fs.mkdirSync(target, { recursive: true });
for (const file of fs.readdirSync(releaseDir)) {
    fs.copyFileSync(path.join(releaseDir, file), path.join(target, file));
    console.log(`[ok] ${file}`);
}

console.log(`\nУстановлено в ${target}`);
console.log('Включите плагин: Настройки → Сторонние плагины → VL Tools.');
