const fs = require('fs');
const path = require('path');

const releaseDir = path.join(__dirname, 'release', 'vl-tools');
const filesToCopy = ['manifest.json', 'styles.css', 'versions.json'];

fs.mkdirSync(releaseDir, { recursive: true });

for (const file of filesToCopy) {
    const src = path.join(__dirname, file);
    if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(releaseDir, file));
        console.log(`[ok] ${file}`);
    } else {
        console.warn(`[skip] ${file} не найден`);
    }
}

console.log(`\nПлагин собран: ${releaseDir}`);
