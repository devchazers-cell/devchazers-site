// Makes the small WebP copies of the golf game's screenshots that the public site uses.
// Usage: node tools/optimise-golf-images.mjs <folder with the original files>
// The originals have a promotional frame around the game screen; the crop removes it.
import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
const src = process.argv[2], out = 'devchazers-pages-upload/img/games/multiplayer-golf';
await mkdir(out, { recursive: true });
for (const f of await readdir(src)) {
  const name = f.replace(/\.\w+$/, ''), im = sharp(path.join(src, f)), { width: w, height: h } = await im.metadata();
  if (/\.jpg$/.test(f)) { await sharp(path.join(src, f)).resize(256, 256).webp({ quality: 84 }).toFile(`${out}/${name}.webp`); console.log(f, w, h); continue; }
  const bw = w / 1.246, bh = bw * 860 / 1562;
  const box = { left: Math.round(bw * .124), top: Math.round(bh * .216), width: Math.floor(bw), height: Math.floor(Math.min(bh, h - bh * .216)) };
  for (const s of [640, 1280]) await sharp(path.join(src, f)).extract(box).resize(s).webp({ quality: 80 }).toFile(`${out}/${name}-${s}.webp`);
  console.log(f, w, h, box);
}
