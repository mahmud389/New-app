/**
 * Aircimpco Organizations IDE — ICO Generator
 *
 * Converts the PNG app icon into a Windows .ico file.
 * The ICO format embeds PNG data (supported since Windows Vista),
 * which preserves the full color depth and transparency.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PNG_PATH = path.join(ROOT, 'resources', 'icons', 'aircimpco-icon.png');
const ICO_PATH = path.join(ROOT, 'resources', 'icons', 'aircimpco-icon.ico');

function generateIco() {
  const pngData = fs.readFileSync(PNG_PATH);
  const pngSize = pngData.length;

  // ICO file header (6 bytes)
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0);     // Reserved, must be 0
  icoHeader.writeUInt16LE(1, 2);     // Image type: 1 = ICO
  icoHeader.writeUInt16LE(1, 4);     // Number of images: 1

  // ICO directory entry (16 bytes)
  const dirEntry = Buffer.alloc(16);

  // Read PNG dimensions from IHDR chunk (offset 16 for width, 20 for height)
  const pngWidth = pngData.readUInt32BE(16);
  const pngHeight = pngData.readUInt32BE(20);

  // Cap dimensions at 256 for ICO (0 = 256)
  const icoWidth = pngWidth >= 256 ? 0 : pngWidth;
  const icoHeight = pngHeight >= 256 ? 0 : pngHeight;

  dirEntry.writeUInt8(icoWidth, 0);      // Width (0 means 256)
  dirEntry.writeUInt8(icoHeight, 1);     // Height (0 means 256)
  dirEntry.writeUInt8(0, 2);             // Color palette (0 for PNG)
  dirEntry.writeUInt8(0, 3);             // Reserved
  dirEntry.writeUInt16LE(1, 4);          // Color planes
  dirEntry.writeUInt16LE(32, 6);         // Bits per pixel
  dirEntry.writeUInt32LE(pngSize, 8);    // Image data size
  dirEntry.writeUInt32LE(22, 12);        // Image data offset (6 + 16 = 22)

  // Combine: header + entry + PNG data
  const icoData = Buffer.concat([icoHeader, dirEntry, pngData]);

  fs.writeFileSync(ICO_PATH, icoData);
  console.log('  ✓ Generated', path.relative(ROOT, ICO_PATH), '(' + icoData.length + ' bytes)');
}

try {
  if (!fs.existsSync(PNG_PATH)) {
    console.error('  ✗ Source PNG not found:', PNG_PATH);
    process.exit(1);
  }
  generateIco();
  console.log('  ✅ ICO generation complete.\n');
} catch (err) {
  console.error('  ✗ Error generating ICO:', err);
  process.exit(1);
}
