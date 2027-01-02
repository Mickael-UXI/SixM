import {chromium} from 'playwright';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {SKILL,registry} from '../sixm-v4/scripts/lib/estatico.mjs';
import {medirTela} from '../sixm-v4/scripts/lib/acabamento.mjs';
import {serve} from '../sixm-v4/scripts/lib/servidor.mjs';

const tmp=await mkdtemp(join(tmpdir(),'sixm-16-'));
const out='provas-assinaturas';
await mkdir(out,{recursive:true});
const browser=await chromium.launch();
const generated=await serve(tmp),catalog=await serve(join(SKILL,'assets'));
const report={paginas:[],movimento:[],erros:[]};
try{
 const original=(...args)=>execFileSync(process.execPath,[join(SKILL,'scripts/original.mjs'),...args],{encoding:'utf8'});
 const names=original('--listar').trim().split('\n').map(l=>l.split(' ')[0]);
 assert.equal(names.length,12);
 for(const id of names)original(join(SKILL,'assets/estudio/brief.json'),join(tmp,id),id);
 for(const width of [360,390,1440]){
  const p=await browser.newPage({viewport:{width,height:width===360?800:width===390?844:900},hasTouch:width<600,locale:'pt-BR'});
  p.on('pageerror',e=>report.erros.push(e.message));
  p.setDefaultTimeout(6000);
  const links=[
   ...names.map(id=>[id,generated.url+id+'/index.html','estudio']),
   ...['jmapp','nullstore','drav'].map(id=>[id,catalog.url+'estudio/assinaturas.html?assinatura='+id,'assinatura']),
   ...Object.keys(registry.modelos).map(id=>[id,catalog.url+'modelos/'+id+'/index.html','catalogo'])
  ];
  for(const [id,url,tipo] of links){
   await p.goto(url);
   await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
   const info=await p.evaluate(medirTela);
   const item={id,tipo,...info};
   report.paginas.push(item);
   if(tipo==='catalogo')item.falhas=info.falhas.filter(x=>x.regra===13);
   if(item.falhas.length){
    report.erros.push([id,width,item.falhas]);
    item.detalhes=await p.evaluate(()=>[...document.querySelectorAll('body *')].map(n=>{
     const r=n.getBoundingClientRect();
     return [n.id||String(n.className),r.left,r.right,n.scrollWidth,n.clientWidth];
    }).filter(a=>a[2]>innerWidth+1||a[1]<-1||a[3]>a[4]+1&&a[4]>0).slice(0,40));
   }
   const og=await p.evaluate(async()=>{
    const get=k=>document.querySelector('meta[property="og:'+k+'"]')?.content;
    const im=new Image();im.src=get('image');await im.decode();
    return !!(get('title')&&get('description')&&im.naturalWidth===1200&&im.naturalHeight===630);
   });
   if(!og)report.erros.push([id,width,'capa ou metadado ausente']);
   if(id==='botica'&&width<600){
    const rail=p.locator('#rail');
    await rail.evaluate(n=>n.scrollTo({left:n.scrollWidth,behavior:'instant'}));
    await p.waitForFunction(()=>{
     const rail=document.querySelector('#rail');
     const b=rail.querySelector('li:last-child').getBoundingClientRect();
     return b.left>=-1&&b.right<=innerWidth+1&&window.scrollX===0;
    });
    item.ultimoProdutoVisivel=true;
   }
   if(tipo==='catalogo')continue;
   if(tipo==='assinatura')assert.equal(await p.locator('body').getAttribute('data-assinatura'),id);
   if(tipo==='assinatura'||id==='editorial')await p.screenshot({path:out+'/tela-'+id+'-'+width+'.png',fullPage:true,animations:'disabled'});
   item.tab=0;
   for(let j=0;j<20;j++){
    await p.keyboard.press('Tab');
    const f=await p.evaluate(()=>{
     const n=document.activeElement;
     if(!n||n===document.body)return 'fim';
     const s=getComputedStyle(n);
     return n.matches(':focus-visible')&&parseFloat(s.outlineWidth)>=2&&s.outlineStyle!=='none'?'ok':n.outerHTML.slice(0,100);
    });
    if(f==='fim')break;
    if(f!=='ok')report.erros.push([id,width,f]);
    item.tab++;
   }
   if(item.tab<2)report.erros.push([id,width,'percurso de foco incompleto']);
   if(tipo==='estudio'){
    await p.locator('.acao').click();
    await p.locator('summary').first().click();
    assert.ok(await p.locator('details[open]').count());
    const after=await p.evaluate(medirTela);
    if(after.falhas.length)report.erros.push([id,width,'aberto',after.falhas]);
   }
  }
  await p.goto(generated.url+'editorial/index.html');
  await p.evaluate(()=>{
   const group=document.querySelector('.texto');
   group.setAttribute('data-camadas','');
   group.getBoundingClientRect();
  });
  const stats=await p.evaluate(async()=>{
   const n=document.querySelector('[data-camadas]'),frames=[],states=[];
   for(let i=0;i<4;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    n.inert=!n.inert;
    const anim=n.getAnimations();
    states.push(anim.map(a=>[a.transitionProperty,a.effect.getTiming().duration]));
    const points=[];
    do{points.push(await new Promise(resolve=>requestAnimationFrame(resolve)))}while(anim.some(a=>a.playState==='running')&&points.length<100);
    frames.push(points);
   }
   const intervals=frames.flatMap(row=>row.slice(1).map((t,i)=>t-row[i]));
   return {states,amostras:intervals.length,fps:1000*intervals.length/intervals.reduce((a,b)=>a+b,0),maiorIntervalo:Math.max(...intervals)};
  });
  await p.emulateMedia({reducedMotion:'reduce'});
  const stopped=await p.evaluate(()=>{const n=document.querySelector('[data-camadas]');n.inert=true;return n.getAnimations().length===0&&getComputedStyle(n).transform==='none'});
  report.movimento.push({width,...stats,stopped});
  if(!(stats.fps>=24&&stopped&&stats.states.every(s=>s.length===2&&s.every(([k,d])=>['transform','opacity'].includes(k)&&d===180))))report.erros.push([width,'movimento',stats]);
  await p.close();
 }
}finally{
 await writeFile(out+'/acabamento.json',JSON.stringify(report,null,2));
 console.log(report.paginas.length,'páginas e larguras',report.movimento.map(s=>s.fps),JSON.stringify(report.erros).slice(0,2200));
 await browser.close();await generated.close();await catalog.close();await rm(tmp,{recursive:true,force:true});
}
assert.equal(report.paginas.length,135);
assert.equal(report.erros.length,0);
