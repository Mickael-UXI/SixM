/** Lê as capturas do navegador (PNG de 8 bits, RGB ou RGBA, sem entrelace) para medir pixels sem dependências. */
import { inflateSync } from 'node:zlib';

export function decodePng(buffer) {
  if (buffer.length < 33 || buffer.subarray(0,8).toString('hex')!=='89504e470d0a1a0a' || buffer.toString('latin1',12,16)!=='IHDR') throw Error('PNG inválido');
  const data = [];
  let width = 0;
  let height = 0;
  let channels = 4;
  for (let at = 8; at < buffer.length;) {
    const size = buffer.readUInt32BE(at);
    const type = buffer.toString('latin1', at + 4, at + 8);
    if(at+size+12>buffer.length) throw Error("bloco PNG incompleto");
    const body = buffer.subarray(at + 8, at + 8 + size);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || (body[9] !== 2 && body[9] !== 6) || body[12] !== 0) throw new Error('formato de PNG não previsto');
      channels = body[9] === 6 ? 4 : 3;
    } else if (type === 'IDAT') data.push(body);
    at += size + 12;
  }
  if(!width || !height || width*height>20000000) throw Error('PNG vazio ou acima de 20 megapixels');
  const expected=(width*channels+1)*height;
  const raw=inflateSync(Buffer.concat(data),{maxOutputLength:expected});
  if(raw.length!==expected) throw Error('dados PNG incompletos');
  const stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    if(filter>4) throw Error("filtro PNG desconhecido");
    const line = y * (stride + 1) + 1;
    const out = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? pixels[out + x - channels] : 0;
      const up = y ? pixels[out + x - stride] : 0;
      const corner = y && x >= channels ? pixels[out + x - stride - channels] : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner;
        const a = Math.abs(p - left);
        const b = Math.abs(p - up);
        const c = Math.abs(p - corner);
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      pixels[out + x] = (raw[line + x] + guess) & 255;
    }
  }
  return { width, height, at: (x, y) => { const i = y * stride + x * channels; const alpha=channels===4?pixels[i+3]/255:1; return [pixels[i],pixels[i+1],pixels[i+2]].map(c=>Math.round(c*alpha+255*(1-alpha))); } };
}

const channel = (value) => {
  const part = value / 255;
  return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
};
/** Millions of pixels go through here: the curve is computed once per level. */
const LEVELS = Float64Array.from({ length: 256 }, (_, value) => channel(value));
const level = (value) => LEVELS[Math.min(255, Math.max(0, Math.round(value)))];
export const luminance = ([r, g, b]) => 0.2126 * level(r) + 0.7152 * level(g) + 0.0722 * level(b);
export const contrast = (a, b) => {
  const one = luminance(a);
  const two = luminance(b);
  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
};
export const blend = (over, under, alpha) => over.map((value, i) => value * alpha + under[i] * (1 - alpha));
