/**
 * Aircimpco Organizations IDE — Resource Copy Script
 *
 * Copies branding resources into the dist/ output tree so they are available
 * at runtime. Called by `npm run copy-resources` during the build pipeline.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const COPY_PAIRS = [
  // App icons
  ['resources/icons/aircimpco-icon.png', 'dist/resources/icons/aircimpco-icon.png'],
  ['resources/icons/aircimpco-icon.ico', 'dist/resources/icons/aircimpco-icon.ico'],
  // Branding images
  ['resources/logo.png', 'dist/resources/logo.png'],
  ['resources/splash.png', 'dist/resources/splash.png'],
  ['resources/watermark.png', 'dist/resources/watermark.png'],
];

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyFile(src, dst) {
  const dstDir = path.dirname(dst);
  ensureDir(dstDir);
  fs.copyFileSync(src, dst);
  console.log('  ✓ ' + path.relative(ROOT, dst));
}

console.log('\n╔══════════════════════════════════════════╗');
console.log('║  Aircimpco IDE - Copy Resources          ║');
console.log('╚══════════════════════════════════════════╝\n');

COPY_PAIRS.forEach(function(pair) {
  const src = path.join(ROOT, pair[0]);
  const dst = path.join(ROOT, pair[1]);
  if (fs.existsSync(src)) {
    copyFile(src, dst);
  } else {
    console.log('  ⚠ Missing: ' + pair[0] + ' (skipped)');
  }
});

// Also copy renderer HTML/CSS/JS to dist
const rendererFiles = ['index.html', 'styles.css', 'renderer.js'];
const rendererSrcDir = path.join(ROOT, 'src', 'renderer');
const rendererDstDir = path.join(ROOT, 'dist', 'renderer');
ensureDir(rendererDstDir);

rendererFiles.forEach(function(file) {
  const src = path.join(rendererSrcDir, file);
  const dst = path.join(rendererDstDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    console.log('  ✓ renderer/' + file);
  }
});

console.log('\n  ✅ Resources copied successfully.\n');
