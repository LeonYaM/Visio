import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const brandDir = path.join(rootDir, 'assets', 'brand');
const iconsDir = path.join(rootDir, 'assets', 'icons');
const buildDir = path.join(rootDir, 'build');

fs.mkdirSync(iconsDir, { recursive: true });
fs.mkdirSync(buildDir, { recursive: true });

const colorSvg = fs.readFileSync(path.join(brandDir, 'visio-logo-color.svg'));
const monoSvg = fs.readFileSync(path.join(brandDir, 'visio-logo-mono.svg'));

const sizes = [16, 32, 48, 64, 128, 256, 512];

/**
 * Write an uncompressed 24-bit Windows BMP (required by NSIS MUI_WELCOMEFINISHPAGE_BITMAP / MUI_HEADERIMAGE_BITMAP)
 */
async function svgToBmp24(svgString, width, height, outPath) {
  const raw = await sharp(Buffer.from(svgString, 'utf-8'))
    .resize(width, height)
    .flatten({ background: '#090A0D' })
    .removeAlpha()
    .raw()
    .toBuffer();

  const rowSize = Math.floor((24 * width + 31) / 32) * 4;
  const pixelArraySize = rowSize * height;
  const fileSize = 54 + pixelArraySize;
  const buf = Buffer.alloc(fileSize);

  // BITMAPFILEHEADER (14 bytes)
  buf.write('BM', 0, 2, 'ascii');
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt32LE(0, 6);
  buf.writeUInt32LE(54, 10);

  // BITMAPINFOHEADER (40 bytes)
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(width, 18);
  buf.writeInt32LE(height, 22); // positive = bottom-up
  buf.writeUInt16LE(1, 26); // planes
  buf.writeUInt16LE(24, 28); // 24-bit BGR
  buf.writeUInt32LE(0, 30); // BI_RGB (no compression)
  buf.writeUInt32LE(pixelArraySize, 34);
  buf.writeInt32LE(2835, 38); // 72 DPI
  buf.writeInt32LE(2835, 42);
  buf.writeUInt32LE(0, 46);
  buf.writeUInt32LE(0, 50);

  // Pixel data (bottom-up, BGR order)
  for (let y = 0; y < height; y++) {
    const srcRow = height - 1 - y;
    const dstOffset = 54 + y * rowSize;
    for (let x = 0; x < width; x++) {
      const srcIdx = (srcRow * width + x) * 3;
      const dstIdx = dstOffset + x * 3;
      buf[dstIdx] = raw[srcIdx + 2]; // B
      buf[dstIdx + 1] = raw[srcIdx + 1]; // G
      buf[dstIdx + 2] = raw[srcIdx]; // R
    }
  }

  fs.writeFileSync(outPath, buf);
}

const installerSidebarSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="164" height="314" viewBox="0 0 164 314">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="164" y2="314" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#111626"/>
      <stop offset="50%" stop-color="#090A0D"/>
      <stop offset="100%" stop-color="#071316"/>
    </linearGradient>
    <radialGradient id="glowTop" cx="50%" cy="32%" r="55%">
      <stop offset="0%" stop-color="#438AFF" stop-opacity="0.35"/>
      <stop offset="65%" stop-color="#35D6C5" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#090A0D" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="eyeGrad" x1="40" y1="88" x2="124" y2="146" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#438AFF"/>
      <stop offset="100%" stop-color="#35D6C5"/>
    </linearGradient>
    <linearGradient id="accentLine" x1="0" y1="0" x2="164" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#438AFF"/>
      <stop offset="100%" stop-color="#35D6C5"/>
    </linearGradient>
  </defs>

  <rect width="164" height="314" fill="url(#bg)"/>
  <circle cx="82" cy="108" r="90" fill="url(#glowTop)"/>

  <!-- Top accent bar -->
  <rect x="0" y="0" width="164" height="3" fill="url(#accentLine)"/>

  <!-- Capsule badge -->
  <rect x="26" y="76" width="112" height="72" rx="36" fill="#090A0D" stroke="#292D35" stroke-width="2"/>
  <rect x="46" y="92" width="24" height="40" rx="12" fill="url(#eyeGrad)"/>
  <circle cx="62" cy="104" r="4" fill="#FFFFFF" fill-opacity="0.92"/>
  <rect x="94" y="92" width="24" height="40" rx="12" fill="url(#eyeGrad)"/>
  <circle cx="110" cy="104" r="4" fill="#FFFFFF" fill-opacity="0.92"/>

  <!-- Brand title -->
  <text x="82" y="182" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="6">VISIO</text>
  <text x="82" y="202" text-anchor="middle" fill="#35D6C5" font-family="Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.5">DYNAMIC ISLAND</text>
  <text x="82" y="218" text-anchor="middle" fill="#9CA3AF" font-family="Segoe UI, Arial, sans-serif" font-size="9">para Windows 10 y 11</text>

  <!-- Subtle bottom pill decoration -->
  <rect x="34" y="266" width="96" height="22" rx="11" fill="#17191F" stroke="#292D35" stroke-width="1"/>
  <text x="82" y="280" text-anchor="middle" fill="#D1D5DB" font-family="Segoe UI, Arial, sans-serif" font-size="9" font-weight="600">Versión 1.3.0</text>

  <!-- Right hairline border -->
  <rect x="163" y="0" width="1" height="314" fill="#292D35"/>
</svg>
`;

const installerHeaderSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="150" height="57" viewBox="0 0 150 57">
  <defs>
    <linearGradient id="hbg" x1="0" y1="0" x2="150" y2="57" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#090A0D"/>
      <stop offset="100%" stop-color="#17191F"/>
    </linearGradient>
    <linearGradient id="heye" x1="18" y1="12" x2="62" y2="44" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#438AFF"/>
      <stop offset="100%" stop-color="#35D6C5"/>
    </linearGradient>
  </defs>
  <rect width="150" height="57" fill="url(#hbg)"/>
  <rect x="0" y="55" width="150" height="2" fill="url(#heye)"/>
  <!-- Mini capsule eyes -->
  <rect x="16" y="13" width="46" height="30" rx="15" fill="#090A0D" stroke="#292D35" stroke-width="1.5"/>
  <rect x="26" y="19" width="9" height="18" rx="4.5" fill="url(#heye)"/>
  <circle cx="32" cy="24" r="1.5" fill="#FFFFFF"/>
  <rect x="43" y="19" width="9" height="18" rx="4.5" fill="url(#heye)"/>
  <circle cx="49" cy="24" r="1.5" fill="#FFFFFF"/>
  <!-- Text -->
  <text x="72" y="29" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="3">VISIO</text>
  <text x="72" y="42" fill="#35D6C5" font-family="Segoe UI, Arial, sans-serif" font-size="8" font-weight="600">DYNAMIC ISLAND</text>
</svg>
`;

async function run() {
  for (const size of sizes) {
    await sharp(colorSvg)
      .resize(size, size)
      .png()
      .toFile(path.join(iconsDir, `visio-${size}.png`));
  }

  // Tray icon (32x32 crisp)
  await sharp(colorSvg)
    .resize(32, 32)
    .png()
    .toFile(path.join(iconsDir, 'visio-tray.png'));

  // Monochrome icons
  await sharp(monoSvg)
    .resize(32, 32)
    .png()
    .toFile(path.join(iconsDir, 'visio-mono-32.png'));

  await sharp(monoSvg)
    .resize(256, 256)
    .png()
    .toFile(path.join(iconsDir, 'visio-mono-256.png'));

  // Multi-resolution Windows ICO (16, 32, 48, 256)
  const icoBuffer = await pngToIco([
    path.join(iconsDir, 'visio-16.png'),
    path.join(iconsDir, 'visio-32.png'),
    path.join(iconsDir, 'visio-48.png'),
    path.join(iconsDir, 'visio-256.png'),
  ]);

  fs.writeFileSync(path.join(iconsDir, 'visio.ico'), icoBuffer);
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer);

  // Custom dark-themed NSIS Installer 24-bit BMP artwork
  await svgToBmp24(installerSidebarSvg, 164, 314, path.join(buildDir, 'installerSidebar.bmp'));
  await svgToBmp24(installerHeaderSvg, 150, 57, path.join(buildDir, 'installerHeader.bmp'));

  console.log('VISIO icons and custom NSIS installer artwork generated successfully');
}

run().catch((err) => {
  console.error('Failed to generate VISIO icons:', err);
  process.exit(1);
});
