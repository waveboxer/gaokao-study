/* 纯 Node 生成 PNG 图标（无第三方依赖）：蓝底 + 白色"理"字
 * 用 zlib 压缩，手写 PNG chunk。字形用 12x12 点阵近似。
 */
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

// "理" 12x12 简化点阵 (1=笔画)
const glyph = [
  '000000000000',
  '011111111110',
  '010010010010',
  '011111111110',
  '010010010010',
  '011111111110',
  '001000000100',
  '001111111100',
  '001001001000',
  '001111111100',
  '001000001000',
  '000000000000'
];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

function makePNG(size, out) {
  const rowBytes = size * 4;
  const raw = Buffer.alloc((rowBytes + 1) * size);
  const pad = Math.round(size * 0.18);
  const cell = (size - 2 * pad) / 12;
  for (let y = 0; y < size; y++) {
    const off = y * (rowBytes + 1);
    raw[off] = 0; // filter none
    for (let x = 0; x < size; x++) {
      // 圆角
      const r = size * 0.22;
      let inside = true;
      const cx = Math.min(Math.max(x, r), size - r), cy = Math.min(Math.max(y, r), size - r);
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) inside = false;
      let white = false;
      if (inside && x >= pad && x < size - pad && y >= pad && y < size - pad) {
        const gy = Math.floor((y - pad) / cell), gx = Math.floor((x - pad) / cell);
        white = glyph[gy] && glyph[gy][gx] === '1';
      }
      const p = off + 1 + x * 4;
      if (!inside) { raw[p] = 0; raw[p+1] = 0; raw[p+2] = 0; raw[p+3] = 0; }
      else if (white) { raw[p] = 255; raw[p+1] = 255; raw[p+2] = 255; raw[p+3] = 255; }
      else { raw[p] = 37; raw[p+1] = 99; raw[p+2] = 235; raw[p+3] = 255; }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  fs.writeFileSync(out, png);
  console.log(out + ' ' + size + 'x' + size + ' ' + (png.length / 1024).toFixed(1) + 'KB');
}

const assets = path.join(__dirname, '..', 'assets');
makePNG(192, path.join(assets, 'icon-192.png'));
makePNG(512, path.join(assets, 'icon-512.png'));
