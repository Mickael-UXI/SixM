#!/usr/bin/env node
/** Análise local de PNG e comparação visual em viewports equivalentes. */
import { readFile, mkdir, writeFile, realpath, stat } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { decodePng, luminance } from './lib/png.mjs';
import { launch, openScene } from './lib/navegador.mjs';
import { serve } from './lib/servidor.mjs';
import { SKILL } from './lib/estatico.mjs';
import { insideOf } from './lib/conferir.mjs';

const hex = colors => '#'+colors.map(c=>Math.round(c).toString(16).padStart(2,'0')).join('');
const percent = (n,total) => Math.round(n*10000/total)/100;
async function read(path){
  if((await stat(path)).size>50000000) throw Error('Use PNG de até 50 MB.');
  return decodePng(await readFile(path));
}
function analyze({width,height,at}){
  const colors = new Map(), areas=Array.from({length:9},()=>({samples:0,sum:0,edges:0}));
  const step=Math.max(1,Math.ceil(Math.sqrt(width*height/220000)));
  let samples=0;
  for(let y=0;y<height;y+=step) for(let x=0;x<width;x+=step) {
    const color=at(x,y),key=color.map(c=>c>>5).join('-');
    const bucket=colors.get(key)??{n:0,sum:[0,0,0]};
    for(let i=0;i<3;i++) bucket.sum[i]+=color[i];
    bucket.n++; colors.set(key,bucket); samples++;
    const zone=areas[3*Math.floor(y*3/height)+Math.floor(x*3/width)];
    const lum=luminance(color);
    zone.samples++;zone.sum+=lum;
    if((x>=step&&Math.abs(lum-luminance(at(x-step,y)))>.12)||(y>=step&&Math.abs(lum-luminance(at(x,y-step)))>.12))zone.edges++;
  }
  return {largura:width,altura:height,amostras:samples,passo:step,
    cores:[...colors.values()].sort((a,b)=>b.n-a.n).slice(0,6).map(({n,sum})=>({cor:hex(sum.map(c=>c/n)),percentual:percent(n,samples)})),
    grade:areas.map((a,i)=>({linha:1+Math.floor(i/3),coluna:1+i%3,luz:a.samples?+(a.sum/a.samples).toFixed(3):null,bordasPercentual:a.samples?percent(a.edges,a.samples):null})),
    criterio:'Amostras RGB agrupadas em intervalos de 32, transparência sobre branco. A grade 3 por 3 mede luminância e mudanças locais acima de 0,12. Não identifica fonte, marca ou intenção.'};
}
function diff(a,b){
  if(a.width!==b.width||a.height!==b.height) throw Error('As dimensões precisam coincidir. Use capturas com o mesmo enquadramento.');
  let count=0,x1=a.width,x2=0,y1=a.height,y2=0;
  for(let y=0;y<a.height;y++) for(let x=0;x<a.width;x++){
    const ca=a.at(x,y),cb=b.at(x,y);
    if(ca.some((c,i)=>Math.abs(c-cb[i])>16)){
      count++;x1=Math.min(x,x1); y1=Math.min(y,y1);x2=Math.max(x,x2);y2=Math.max(y,y2);
    }
  }
  return {largura:a.width,altura:a.height,pixelsDiferentes:count,percentual:percent(count,a.width*a.height),retangulo:count?{x1,y1,x2,y2}:null,limiarPorCanal:16};
}
async function capture(first,second,output,engine='chromium'){
  const paths=await Promise.all([first,second].map(x=>realpath(x)));
  const target=join(await realpath(dirname(resolve(output))),resolve(output).split(/[\\/]/).at(-1));
  if([await realpath(SKILL),...paths].some(root=>insideOf(root,target))) throw Error('Use uma pasta nova externa aos projetos e à skill.');
  for(const path of paths) await stat(join(path,'index.html'));
  const {browser,reason}=await launch(engine);
  if(!browser){process.exitCode=2;console.error(reason);return;}
  const report=[];
  try {
    await mkdir(target);
    for(const [width,height] of [[390,844],[1440,900]]){
      const images=[], files=[];
      for(const [i,root] of paths.entries()){
        const server=await serve(root);
        let scene;
        try{
          scene=await openScene(browser,server.url,{engine,view:{width,height,touch:width<600},at:'2027-03-09T13:00:00Z',zone:'America/Sao_Paulo',reduced:true,
            prepare:context=>context.addInitScript(()=>{let seed=12;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);})});
          const file=(i?'depois-':'antes-')+width+'.png';
          const png=await scene.page.screenshot({path:join(target,file),animations:'disabled',caret:'hide'});
          files.push({arquivo:file,erros:scene.errors.length,externos:scene.outside.length});
          images.push(decodePng(png));
        } finally {try {await scene?.close();} finally {await server.close();}}
      }
      report.push({...diff(...images),capturas:files});
    }
    await writeFile(join(target,'comparacao.json'),JSON.stringify(report,null,2)+'\n');
    const rows=report.map(r=>`<section><h2>${r.largura} × ${r.altura} · ${r.percentual}% dos pixels mudaram</h2><div>${r.capturas.map(({arquivo,erros,externos},i)=>`<figure><figcaption>${i?'Depois':'Antes'} · ${erros} erros · ${externos} solicitações externas interceptadas</figcaption><a href="${arquivo}"><img src="${arquivo}" alt="${i?'Depois':'Antes'} da mudança na largura ${r.largura}"></a></figure>`).join('')}</div></section>`).join('\n');
    await writeFile(join(target,'index.html'),`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Comparação visual · SixM</title><style>body{font:1rem/1.5 system-ui;margin:4%;background:#faf9f5;color:#182321}div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:1.5rem}figure{margin:0}img{margin-top:1rem;max-width:100%;border:1px solid #ccd4cf}section{border-top:1px solid;padding-block:2rem}</style><main><h1>Antes e depois</h1><p>Primeira tela em movimento reduzido. O limiar é de 16 níveis por canal RGB. Mudança de pixels não indica melhoria. Abra a captura para conferir legibilidade e enquadramento.</p>${rows}</main></html>`);
    console.log(JSON.stringify(report,null,2));
    if(report.some(r=>r.capturas.some(c=>c.erros)))process.exitCode=1;
  } finally {await browser.close();}
}
const [action,...args]=process.argv.slice(2);
try{
  if(action==='referencia'&&args.length===1) console.log(JSON.stringify(analyze(await read(args[0])),null,2));
  else if(action==='diferenca'&&args.length===2) console.log(JSON.stringify(diff(...await Promise.all(args.map(read))),null,2));
  else if(action==='comparar'&&[3,4].includes(args.length)) await capture(...args);
  else throw Error('Uso: referencia imagem.png | diferenca antes.png depois.png | comparar pasta-antes pasta-depois pasta-nova [chromium|firefox|webkit]');
} catch(e){console.error(e.message);process.exitCode=1;}
