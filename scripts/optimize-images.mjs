import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const force = process.argv.includes('--force');
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function needsRebuild(srcPath, destPath) {
  if (force || !fs.existsSync(destPath)) return true;
  return fs.statSync(srcPath).mtimeMs > fs.statSync(destPath).mtimeMs;
}

async function processFolder({ srcDir, outputs }) {
  if (!fs.existsSync(srcDir)) return { processed: 0, skipped: 0, savedBytes: 0, origBytes: 0, outBytes: 0 };

  for (const out of outputs) ensureDir(out.dir);

  const entries = fs
    .readdirSync(srcDir, { withFileTypes: true })
    .filter((d) => d.isFile() && IMAGE_EXTS.has(path.extname(d.name).toLowerCase()));

  let processed = 0;
  let skipped = 0;
  let origBytes = 0;
  let outBytes = 0;

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const baseName = path.basename(entry.name, path.extname(entry.name));
    origBytes += fs.statSync(srcPath).size;

    for (const out of outputs) {
      const destPath = path.join(out.dir, `${baseName}.webp`);
      if (!needsRebuild(srcPath, destPath)) {
        skipped++;
        outBytes += fs.statSync(destPath).size;
        continue;
      }

      await sharp(srcPath)
        .rotate()
        .resize({
          width: out.maxWidth,
          height: out.maxHeight,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: out.quality, effort: 5 })
        .toFile(destPath);

      processed++;
      outBytes += fs.statSync(destPath).size;
    }
  }

  return { processed, skipped, origBytes, outBytes };
}

async function main() {
  const pubDir = path.join(root, 'public', 'images', 'publications');
  const pubRes = await processFolder({
    srcDir: pubDir,
    outputs: [
      { dir: path.join(pubDir, 'thumbs'), maxWidth: 480, quality: 80 },
      { dir: path.join(pubDir, 'detail'), maxWidth: 1400, quality: 82 },
    ],
  });

  const authorDir = path.join(root, 'public', 'images', 'authors');
  const authorRes = await processFolder({
    srcDir: authorDir,
    outputs: [{ dir: path.join(authorDir, 'thumbs'), maxWidth: 320, maxHeight: 320, quality: 80 }],
  });

  // Optimize placeholder-publication.png -> placeholder-publication.webp
  const phSrc = path.join(root, 'public', 'images', 'placeholder-publication.png');
  const phDest = path.join(root, 'public', 'images', 'placeholder-publication.webp');
  if (fs.existsSync(phSrc) && needsRebuild(phSrc, phDest)) {
    await sharp(phSrc)
      .resize({ width: 480, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 5 })
      .toFile(phDest);
  }

  const pubThumbsSize = fs
    .readdirSync(path.join(pubDir, 'thumbs'))
    .reduce((sum, f) => sum + fs.statSync(path.join(pubDir, 'thumbs', f)).size, 0);
  const pubDetailSize = fs
    .readdirSync(path.join(pubDir, 'detail'))
    .reduce((sum, f) => sum + fs.statSync(path.join(pubDir, 'detail', f)).size, 0);

  console.log('=== Image Optimization Summary ===');
  console.log(
    `Publications: originals ${(pubRes.origBytes / 1048576).toFixed(2)} MB -> thumbs ${(pubThumbsSize / 1048576).toFixed(2)} MB, detail ${(pubDetailSize / 1048576).toFixed(2)} MB (${pubRes.processed} generated, ${pubRes.skipped} skipped)`
  );
  console.log(
    `Authors:      originals ${(authorRes.origBytes / 1048576).toFixed(2)} MB -> thumbs ${(authorRes.outBytes / 1048576).toFixed(2)} MB (${authorRes.processed} generated, ${authorRes.skipped} skipped)`
  );
  if (fs.existsSync(phDest)) {
    console.log(
      `Placeholder:  ${Math.round(fs.statSync(phSrc).size / 1024)} KB -> ${Math.round(fs.statSync(phDest).size / 1024)} KB`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
