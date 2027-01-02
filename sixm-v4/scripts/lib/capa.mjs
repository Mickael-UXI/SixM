/** Capa tipográfica das prévias. Rasteriza uma marca abreviada sem fontes externas. */
import {deflateSync} from 'node:zlib';
const glyphs={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
 G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f',0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e'
};
function u32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function block(tag,body){
 const data=Buffer.concat([Buffer.from(tag),body]);
 let crc=-1;
 for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return Buffer.concat([u32(body.length),data,u32(~crc)]);
}
export function capa(marca,hex='5231bb'){
 const rgb=Buffer.from(hex,'hex');
 if(rgb.length!==3)throw Error('Use seis dígitos hexadecimais para a cor da capa.');
 const label=marca.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase().replace(/[^A-Z0-9 ]/g,'').trim().replace(/ +/g,' ')||'SIXM';
 const stride=3601,bitmap=Buffer.alloc(stride*630);
 const mix=(base,f)=>Buffer.from([...rgb].map(n=>Math.round(base*(1-f)+n*f)));
 const paper=mix(255,.09),ink=mix(0,.39),accent=mix(30,.83);
 function rect(x,y,w,h,color){
  for(let i=y;i<y+h;i++)bitmap.fill(color,i*stride+1+3*x,i*stride+1+3*(x+w));
 }
 rect(0,0,1200,630,paper);
 rect(84,74,1032,4,ink);rect(84,553,1032,4,ink);
 const name=label.length<=26?label:(label.includes(' ')?label.split(' ').map(w=>w[0]).join(''):label).slice(0,6);
 const scale=Math.min(36,Math.floor(765/(name.length*6)));
 for(const [j,l] of [...name].entries()){
  if(l===' ')continue;
  const rows=Buffer.from(glyphs[l],'hex');
  for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(rows[y]&(16>>x))
   rect(85+(j*6+x)*scale,Math.floor(315-3.5*scale)+y*scale,scale,scale,ink);
 }
 for(let j=0;j<12;j++){
  const h=60+Math.round(235*(.5+.5*Math.sin(j*.47+label.charCodeAt(0))));
  rect(902+18*j,315-Math.floor(h/2),11,h,accent);
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),block('IHDR',Buffer.concat([u32(1200),u32(630),Buffer.from([8,2,0,0,0])])),block('IDAT',deflateSync(bitmap)),block('IEND',Buffer.alloc(0))]);
}
export function metadados(base){
 let url='capa.png';
 if(base!==undefined){
  const u=new URL(base);
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('Use a pasta pública HTTPS, sem credenciais, parâmetros ou fragmento.');
  if(!u.pathname.endsWith('/'))u.pathname+='/';
  url=new URL(url,u).href;
 }
 return `<meta property="og:image" content="${url.replaceAll('&','&amp;')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">`;
}

