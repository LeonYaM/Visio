import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const distDir = path.join(rootDir, 'dist');
const wwwDir = path.join(rootDir, 'android-app', 'app', 'src', 'main', 'assets', 'www');
const resDir = path.join(rootDir, 'android-app', 'app', 'src', 'main', 'res');
const logoSvg = fs.readFileSync(path.join(rootDir, 'assets', 'brand', 'visio-logo-color.svg'));

function copyRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

const tvBannerSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="320" y2="180" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#111626"/>
      <stop offset="55%" stop-color="#090A0D"/>
      <stop offset="100%" stop-color="#071316"/>
    </linearGradient>
    <linearGradient id="eye" x1="62" y1="54" x2="148" y2="126" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#438AFF"/>
      <stop offset="100%" stop-color="#35D6C5"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#bg)"/>
  <rect x="0" y="176" width="320" height="4" fill="url(#eye)"/>
  <rect x="34" y="48" width="118" height="84" rx="42" fill="#090A0D" stroke="#292D35" stroke-width="3"/>
  <rect x="58" y="64" width="26" height="52" rx="13" fill="url(#eye)"/>
  <circle cx="75" cy="78" r="4.5" fill="#FFFFFF"/>
  <rect x="102" y="64" width="26" height="52" rx="13" fill="url(#eye)"/>
  <circle cx="119" cy="78" r="4.5" fill="#FFFFFF"/>
  <text x="172" y="92" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="6">VISIO</text>
  <text x="174" y="114" fill="#35D6C5" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" letter-spacing="2">ANDROID &amp; TV</text>
</svg>
`;

async function run() {
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ not found. Run vite build first.');
  }

  fs.rmSync(wwwDir, { recursive: true, force: true });
  copyRecursive(distDir, wwwDir);

  const mipmaps = [
    { dir: 'mipmap-mdpi', size: 48 },
    { dir: 'mipmap-hdpi', size: 72 },
    { dir: 'mipmap-xhdpi', size: 96 },
    { dir: 'mipmap-xxhdpi', size: 144 },
    { dir: 'mipmap-xxxhdpi', size: 192 },
  ];

  for (const m of mipmaps) {
    const outDir = path.join(resDir, m.dir);
    fs.mkdirSync(outDir, { recursive: true });
    await sharp(logoSvg)
      .resize(m.size, m.size)
      .png()
      .toFile(path.join(outDir, 'ic_launcher.png'));
  }

  const drawableDir = path.join(resDir, 'drawable');
  fs.mkdirSync(drawableDir, { recursive: true });
  await sharp(Buffer.from(tvBannerSvg, 'utf-8'))
    .resize(320, 180)
    .png()
    .toFile(path.join(drawableDir, 'tv_banner.png'));

  console.log('Android assets, launcher icons, and TV banner synced successfully.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
