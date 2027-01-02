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

import { calcular } from './taxas.mjs';
import { revisar } from './revisar.mjs';
const dataset=async()=>JSON.parse(await read(join(SKILL,'assets/estudio/taxas.json')));
test('taxas agregadas ponderam a base e distinguem volume de conversão',async()=>{
  const data=await dataset(),r=calcular(data).consolidado;
  assert.equal(r.diferencaContagem,10);
  assert.equal(r.pontos,'−5,0 pp');
  assert.equal(r.variacaoRelativa,'−33,3%');
  assert.ok(r.sentidosOpostos);
  data.rows=[['A',1,1,1,10],['B',1,9,1,10]];
  assert.deepEqual(calcular(data).consolidado.taxas,['20,0%','10,0%']);
});
test('taxas sem base, dados incoerentes e grupos repetidos',async()=>{
  const data=await dataset();
  data.lang='pt-PT';
  data.rows=[['A',0,0,1,2],['B',0,1,2,2]];
  assert.equal(calcular(data).grupos[0].pontos,null);
  assert.equal(calcular(data).consolidado.variacaoRelativa,null);
  data.rows[1][0]='a';assert.throws(()=>calcular(data));
  data.rows[1]=['B',1,0,2,2];assert.throws(()=>calcular(data));
});
test('o revisor aponta o controle sem nome e reconhece o reparo em outra versão',async t=>{
  const dir=await work(t),a=join(dir,'a'),b=join(dir,'b');
  for(const folder of [a,b])await cli('original',brief,folder);
  const index=join(a,'index.html');
  await writeFile(index,(await read(index)).replace('</main>','<button></button><span role="button">Ativar</span></main>'));
  const r=await revisar(b,a);
  assert.ok(r.variacaoPorPrioridade.alta<=-2);
  assert.ok(r.naoDetectadosAgora.some(x=>x.area==='teclado'&&x.linha>0));
  assert.equal(r.novos.length,0);
});
test('a geração aplica somente as três assinaturas cadastradas',async t=>{
  const dir=await work(t);
  for(const skin of ['jmapp','nullstore','drav']){
    const folder=join(dir,skin);
    await cli('original',brief,folder,'editorial',skin);
    assert.ok((await read(join(folder,'index.html'))).includes('data-assinatura="'+skin+'"'));
    assert.ok((await read(join(folder,'assinaturas.css'))).includes('data-assinatura="'+skin+'"'));
    const {report}=await checkSite(folder,{parts:['estatico']});
    assert.deepEqual(report.results.filter(r=>r.estado==='reprovado'),[]);
  }
  await assert.rejects(cli('original',brief,join(dir,'x'),'loja','invalida'));
});

test('auditoria identifica as linhas das seis regras de CSS e o tamanho real da capa',async t=>{
  const dir=await work(t), folder=join(dir,'site');
  await cli('original',brief,folder);
  assert.deepEqual((await revisar(folder)).achados.filter(x=>x.regra),[]);
  await writeFile(join(folder,'capa.png'),png(0));
  await writeFile(join(folder,'falha.css'),[
    '.x{min-height:100vh}', '.x{font-weight:300;}', 'button{outline:none}',
    '.y{transition:all 2s}', '.z{box-shadow:0 0 1px black}', '.t{background:linear-gradient(red,blue)}'
  ].join('\n'));
  const r=await revisar(folder);
  for(const [i,n] of [14,5,15,12,3,2].entries())
    assert.ok(r.achados.some(x=>x.regra===n&&x.linha===i+1&&x.arquivo==='falha.css'));
  assert.ok(r.achados.some(x=>x.regra===16&&x.linha&&x.problema.includes('3 × 3')));
});
test('ação comprida, nome acessível e URL da capa em subpasta',async t=>{
  const dir=await work(t),folder=join(dir,'dest'),input=join(dir,'brief.json');
  const data={...JSON.parse(await read(brief)),acao:'Comparar os desenhos de todas as pranchas',urlPublica:'https://example.org/loja'};
  await writeFile(input,JSON.stringify(data));
  await cli('original',input,folder);
  const html=await read(join(folder,'index.html'));
  assert.ok(html.includes('>Ver guia<span')&&html.includes('Ver guia · '+data.acao));
  assert.ok(html.includes('https://example.org/loja/capa.png'));
  await writeFile(input,JSON.stringify({...data,urlPublica:'javascript:alert(1)'}));
  await assert.rejects(cli('original',input,join(dir,'ruim')));
  await writeFile(input,JSON.stringify({...data,acaoCurta:'WWWWWWWWWWWWWWWWWW'}));
  await assert.rejects(cli('original',input,join(dir,'largo')));
});
