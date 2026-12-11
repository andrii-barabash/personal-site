// A text label stored inside a PNG (an iTXt chunk, UTF-8). `npm run share-image`
// writes the text it drew into each page's share image, and the build reads it
// back to check the image still shows the page's current title.

import { crc32 } from 'node:zlib';

const SIGNATURE = 8;

/** Each chunk of a PNG: { type, data, start, end } (start and end in bytes). */
function chunks(buf) {
  const out = [];
  let i = SIGNATURE;
  while (i + 8 <= buf.length) {
    const length = buf.readUInt32BE(i);
    const type = buf.toString('latin1', i + 4, i + 8);
    out.push({ type, data: buf.subarray(i + 8, i + 8 + length), start: i, end: i + 12 + length });
    i += 12 + length;
  }
  return out;
}

/** The text stored under `keyword` in an iTXt chunk, or null. */
export function readPngText(buf, keyword) {
  for (const { type, data } of chunks(buf)) {
    if (type !== 'iTXt') continue;
    const nul = data.indexOf(0);
    if (data.toString('latin1', 0, nul) !== keyword || data[nul + 1] !== 0) continue;
    // keyword \0, compression flag, method, language \0, translated keyword \0, text
    const lang = data.indexOf(0, nul + 3);
    const translated = data.indexOf(0, lang + 1);
    return data.toString('utf8', translated + 1);
  }
  return null;
}

/** The PNG with `text` stored under `keyword` (replacing any earlier one), right after IHDR. */
export function writePngText(buf, keyword, text) {
  const all = chunks(buf);
  const data = Buffer.concat([Buffer.from(`${keyword}\0\0\0\0\0`, 'latin1'), Buffer.from(text, 'utf8')]);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write('iTXt', 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  const chunk = Buffer.concat([head, data, crc]);
  const kept = all.filter((c) => !(c.type === 'iTXt' && c.data.toString('latin1', 0, c.data.indexOf(0)) === keyword));
  const [ihdr, ...rest] = kept;
  return Buffer.concat([
    buf.subarray(0, SIGNATURE),
    buf.subarray(ihdr.start, ihdr.end),
    chunk,
    ...rest.map((c) => buf.subarray(c.start, c.end)),
  ]);
}

/** What a tracker's or answer's share image says, and its alt text: "Tracker: <title>". */
export const shareText = (kind, title) => `${kind}: ${title}`;
