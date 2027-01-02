import {chromium,firefox,webkit} from 'playwright';
import {serve} from '../sixm-v4/scripts/lib/servidor.mjs';
import {resolve} from 'node:path';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const motor=process.argv[2]||'chromium', out='provas-assinaturas';
await mkdir(out,{recursive:true});
const browser=await ({chromium,webkit,firefox})[motor].launch();
const server=await serve(resolve('sixm-v4/assets'));
const errors=[];
try {
 for(const width of [1440,360,390,768]){
  for(const name of ['sabor','burger','retrato','prisma']){
   const p=await browser.newPage({viewport:{width,height:width===360?800:width===390?844:900},hasTouch:width<600,locale:'pt-BR',reducedMotion:'reduce'});
   const id=motor+' '+width+' '+name;
   p.setDefaultTimeout(5000);
   p.on('pageerror',err=>errors.push(id+' '+err.message));
   try{
    const tipo=name==='burger'?'sabor':name;
    const url='estudio/'+tipo+'.html'+(name==='burger'?'?produto=burger':'');
    await p.goto(server.url+url);
    await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))});
    await p.screenshot({path:out+'/materia-'+name+'-'+width+'.png'});
    const largura=await p.evaluate(()=>document.documentElement.scrollWidth);
    assert.ok(largura<=width+1,'Largura '+largura);
    await (await import('./test-'+tipo+'.mjs')).testar(p);
    console.log('OK '+id);
   }catch(e){console.error(id,e);errors.push(id+' '+e.message)}
   finally{await p.close()}
  }
 }
}finally{await browser.close();await server.close()}
assert.deepEqual(errors,[]);
