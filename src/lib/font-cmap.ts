/** Read an sfnt cmap (format 4 or 12) and report code points whose glyph id is not 0. */

const u16 = (b: Buffer, o: number) => b.readUInt16BE(o);
const u32 = (b: Buffer, o: number) => b.readUInt32BE(o);

export function cmapCodePoints(font: Buffer): Set<number> {
  if (font.length < 12) throw new Error('font too small');
  const numTables = u16(font, 4);
  let cmapOff = -1;
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    if (font.toString('latin1', rec, rec + 4) === 'cmap') cmapOff = u32(font, rec + 8);
  }
  if (cmapOff < 0) throw new Error('cmap table missing');
  const numEnc = u16(font, cmapOff + 2);
  const slices: { platform: number; encoding: number; offset: number }[] = [];
  for (let i = 0; i < numEnc; i++) {
    const rec = cmapOff + 4 + i * 8;
    slices.push({ platform: u16(font, rec), encoding: u16(font, rec + 2), offset: cmapOff + u32(font, rec + 4) });
  }
  const prefer = (platform: number, encoding: number) => slices.find((s) => s.platform === platform && s.encoding === encoding);
  const chosen = prefer(3, 10) ?? prefer(0, 4) ?? prefer(3, 1) ?? prefer(0, 3) ?? slices[0];
  if (!chosen) throw new Error('cmap encoding missing');
  const format = u16(font, chosen.offset);
  const cps = new Set<number>();
  if (format === 12) readFormat12(font, chosen.offset, cps);
  else if (format === 4) readFormat4(font, chosen.offset, cps);
  else throw new Error(`unsupported cmap format ${format}`);
  return cps;
}

function readFormat12(b: Buffer, o: number, cps: Set<number>): void {
  const n = u32(b, o + 12);
  let p = o + 16;
  for (let i = 0; i < n; i++) {
    const start = u32(b, p);
    const end = u32(b, p + 4);
    const glyph = u32(b, p + 8);
    p += 12;
    for (let c = start; c <= end; c++) if (glyph + (c - start) !== 0) cps.add(c);
  }
}

function readFormat4(b: Buffer, o: number, cps: Set<number>): void {
  const segCount = u16(b, o + 6) / 2;
  const endCount = o + 14;
  const startCount = endCount + segCount * 2 + 2;
  const idDelta = startCount + segCount * 2;
  const idRangeOffset = idDelta + segCount * 2;
  for (let i = 0; i < segCount; i++) {
    const end = u16(b, endCount + i * 2);
    const start = u16(b, startCount + i * 2);
    const delta = u16(b, idDelta + i * 2);
    const rangeOff = u16(b, idRangeOffset + i * 2);
    for (let c = start; c <= end; c++) {
      if (c === 0xffff) continue;
      let glyph: number;
      if (rangeOff === 0) glyph = (c + delta) & 0xffff;
      else {
        glyph = u16(b, idRangeOffset + i * 2 + rangeOff + (c - start) * 2);
        if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
      }
      if (glyph !== 0) cps.add(c);
    }
  }
}

export function missingGlyphs(font: Buffer, text: string): string[] {
  const cps = cmapCodePoints(font);
  const missing: string[] = [];
  for (const ch of new Set(text)) if (!cps.has(ch.codePointAt(0)!)) missing.push(ch);
  return missing;
}
