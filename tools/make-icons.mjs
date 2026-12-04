// Erzeugt die App-Icons (PNG) ohne externe Abhängigkeiten.
// Aufruf: node tools/make-icons.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [18, 20, 25];
const ACCENT = [45, 212, 196];
const DIM = [30, 110, 104];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x, y);
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Motiv in Einheitskoordinaten (-1..1): zwei Ringe + Bull, leicht nach oben versetzt
function shade(u, v) {
  const r = Math.hypot(u, v);
  const ring = (center, half) => Math.abs(r - center) <= half;
  if (r <= 0.13) return ACCENT;
  if (ring(0.38, 0.055)) return DIM;
  if (ring(0.64, 0.065)) return ACCENT;
  return BG;
}

function render(size, padding) {
  const S = 4; // Supersampling
  return png(size, (x, y) => {
    let acc = [0, 0, 0];
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
      const u = (((x + (sx + 0.5) / S) / size) * 2 - 1) / padding;
      const v = (((y + (sy + 0.5) / S) / size) * 2 - 1) / padding;
      const c = shade(u, v);
      acc = acc.map((a, i) => a + c[i]);
    }
    return acc.map((a) => Math.round(a / (S * S)));
  });
}

mkdirSync('icons', { recursive: true });
writeFileSync('icons/icon-180.png', render(180, 1));
writeFileSync('icons/icon-192.png', render(192, 1));
writeFileSync('icons/icon-512.png', render(512, 1));
writeFileSync('icons/icon-maskable-512.png', render(512, 0.8));
writeFileSync('icons/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="rgb(${BG})"/>
<circle cx="50" cy="50" r="32" fill="none" stroke="rgb(${ACCENT})" stroke-width="6.5"/>
<circle cx="50" cy="50" r="19" fill="none" stroke="rgb(${DIM})" stroke-width="5.5"/>
<circle cx="50" cy="50" r="6.5" fill="rgb(${ACCENT})"/>
</svg>
`);
console.log('Icons erzeugt');
