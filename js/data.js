// Reads the packed model. The two .png files are not pictures: each pixel is one byte of the model (corner positions, light).
export async function bytes(url, onProgress) { const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onProgress && onProgress(value.length); } const o = new Uint8Array(n); let p = 0; for (const a of parts) { o.set(a, p); p += a.length; } return o; }
export async function unpack(url, onProgress) {
  const b = await bytes(url, onProgress), v = new DataView(b.buffer), idat = []; let p = 8, w = 0, h = 0; while (p < b.length) { const n = v.getUint32(p), t = String.fromCharCode(...b.subarray(p + 4, p + 8)); if (t === 'IHDR') { w = v.getUint32(p + 8); h = v.getUint32(p + 12); } else if (t === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const raw = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) o.set(raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1)), y * w); return o;
}
export function decodeModel(g, l, S) {
  const { nv, ni } = S; let o = 0; const words = () => { const a = g.subarray(o, o + nv), b = g.subarray(o + nv, o + 2 * nv), r = new Uint16Array(nv); let p = 0; for (let i = 0; i < nv; i++) { const z = a[i] | b[i] << 8; p = (p + ((z >>> 1) ^ -(z & 1))) & 0xffff; r[i] = p; } o += 2 * nv; return r; };
  const pos = new Float32Array(nv * 3); for (let k = 0; k < 3; k++) { const a = words(); for (const m of S.meshes) for (let i = m[3]; i < m[3] + m[4]; i++) pos[i * 3 + k] = a[i] * m[11] + m[8 + k]; }
  const nor = new Int8Array(nv * 4); for (let k = 0; k < 3; k++) { let p = 0; for (let i = 0; i < nv; i++) { p = (p + g[o + i]) & 255; nor[i * 4 + k] = p; } o += nv; }
  const uv = new Float32Array(nv * 2); for (let k = 0; k < 2; k++) { const a = words(); for (const m of S.meshes) for (let i = m[3]; i < m[3] + m[4]; i++) uv[i * 2 + k] = ((a[i] << 16) >> 16) * m[7]; }
  const col = new Uint8Array(nv * 4); for (let k = 0; k < 3; k++) { for (let i = 0; i < nv; i++) { const s = g[o + i] / 255; col[i * 4 + k] = s * s * 255 + .5; } o += nv; }
  const idx = new Uint32Array(ni); let p = 0; for (let i = 0; i < ni; i++) { const z = g[o + i] | g[o + ni + i] << 8 | g[o + 2 * ni + i] << 16; p += (z >>> 1) ^ -(z & 1); idx[i] = p; }
  const light = [0, 1].map(s => { const r = new Float32Array(nv * 3), q = s * nv * 4, wb = s ? [.86, 1.02, 1.3] : [1, 1, 1]; let a = 0, b = 0, c = 0, e = 0; for (let i = 0; i < nv; i++) { a = (a + l[q + i]) & 255; b = (b + l[q + nv + i]) & 255; c = (c + l[q + 2 * nv + i]) & 255; e = (e + l[q + 3 * nv + i]) & 255; const f = 2 ** (e - 128) / 255; r[i * 3] = a * f * wb[0]; r[i * 3 + 1] = b * f * wb[1]; r[i * 3 + 2] = c * f * wb[2]; } return r; });
  return { pos, nor, uv, col, idx, day: light[0], eve: light[1] };
}
