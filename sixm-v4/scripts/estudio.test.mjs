import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { SKILL } from './lib/estatico.mjs';
import { checkSite } from './lib/conferir.mjs';
const exec=promisify(execFile);
const cli=async(name,...args)=>(await exec(process.execPath,[join(SKILL,'scripts',name+'.mjs'),...args],{cwd:SKILL})).stdout;
const work=async(t)=>{
  const d=await mkdtemp(join(tmpdir(),'sixm-'));
  t.after(()=>rm(d,{recursive:true,force:true}));return d;
};
const brief=join(SKILL,'assets/estudio/brief.json');
const read=path=>readFile(path,'utf8');
test('12 direções autônomas, sem sobrescrita e com o briefing de demonstração identificado',async t=>{
  const dir=await work(t);
  const names=(await cli('original','--listar')).trim().split('\n').map(s=>s.split(' ')[0]);
  assert.equal(new Set(names).size,12);
  for(const name of names){
    const dest=join(dir,'sites',name);
    await cli('original',brief,dest,name);
    const {report}=await checkSite(dest,{parts:['estatico']});
    assert.deepEqual(report.results.filter(r=>r.estado==='reprovado'),[],name);
  }
  const folder=join(dir,'sites',names[0]),file=join(folder,'index.html');
  await assert.rejects(cli('original',brief,folder));
  await writeFile(file,(await read(file)).replace(' data-demo',''));
  const {report}=await checkSite(folder,{parts:['estatico'],final:true});
  assert.ok(report.results.some(r=>r.estado==='reprovado'&&r.causa?.includes('briefing autoral')));
});
test('escapa texto livre, recusa direção desconhecida e preserva o README',async t=>{
  const dir=await work(t), folder=join(dir,'site'),input=join(dir,'b.json');
  const data=JSON.parse(await read(brief));
  data.titulo='O futuro chegou <em>teste</em>';
  await writeFile(input,JSON.stringify(data));
  await assert.rejects(cli('original',input,folder,'desconhecida'));
  await cli('original',input,folder);
  assert.match(await read(join(folder,'index.html')),/&lt;em&gt;/);
  const file=join(dir,'README.md');
  const audit=JSON.parse(await cli('auditar',folder,'--comparar',folder,'--readme',file));
  assert.equal(audit.similaridade,100);
  assert.ok(audit.alertas.some(a=>a.area==='texto'));
  assert.ok(!(await read(file)).includes('<em>'));
  await assert.rejects(cli('auditar',folder,'--readme',file));
});
test('cópia de um modelo não inclui o controlador de prévia da galeria',async t=>{
  const d=join(await work(t),'site');
  await cli('criar','atelier',d,'lapis');
  const html=await read(join(d,'index.html'));
  assert.match(html,/<html [^>]*data-cores="lapis"/);
  assert.doesNotMatch(html,/data-sixm-preview|sixm:previa/);
});
function png(change){
  const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b;};
  function block(name,bytes){
    const data=Buffer.concat([Buffer.from(name),bytes]);
    let c=0xffffffff;
    for(const v of data){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}
    return Buffer.concat([u32(bytes.length),data,u32(~c)]);
  }
  const pixels=Buffer.alloc(30);pixels[4]=change;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),block('IHDR',Buffer.from([0,0,0,3,0,0,0,3,8,2,0,0,0])),block('IDAT',deflateSync(pixels)),block('IEND',Buffer.alloc(0))]);
}
test('PNG local, distribuição de cor, um pixel diferente, imagem inválida',async t=>{
  const dir=await work(t),a=join(dir,'a.png'),b=join(dir,'b.png');
  await writeFile(a,png(0));await writeFile(b,png(255));
  const result=JSON.parse(await cli('visual','referencia',a));
  assert.equal(result.cores[0].cor,'#000000');assert.equal(result.grade.length,9);
  const diff=JSON.parse(await cli('visual','diferenca',a,b));
  assert.equal(diff.pixelsDiferentes,1);assert.equal(diff.percentual,11.11);
  assert.deepEqual(diff.retangulo,{x1:1,y1:0,x2:1,y2:0});
  await assert.rejects(cli('visual','referencia',brief));
});

import { totalInMessage,serviceInMessage } from './lib/roteiro.mjs';
test('um preço dentro de uma mensagem é lido no campo certo',()=>{
  assert.equal(totalInMessage('1x café: R$ 4,50\nTotal dos produtos: R$ 4,50. Frete a combinar.'),450);
  assert.equal(totalInMessage('2 extras: R$ 5\nSubtotal: R$ 19.'),1900);
  assert.equal(totalInMessage('Total: 1.234,50 €.'),123450);
  assert.equal(totalInMessage('Total: R$ -45.'),-4500);
  assert.equal(totalInMessage('Total: R$ 1.2.3.'),null);
  assert.equal(serviceInMessage('Corte (1h10, R$ 70), segunda, às 13h.'),7000);
  assert.equal(serviceInMessage('Barba (30 min, 35 €), dia 17.'),3500);
});
