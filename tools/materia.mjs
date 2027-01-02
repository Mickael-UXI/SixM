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
  for(const name of ['sabor','burger','retrato','prisma','galeria']){
   const p=await browser.newPage({viewport:{width,height:width===360?800:width===390?844:900},hasTouch:width<600,locale:'pt-BR',reducedMotion:'reduce'});
   const id=motor+' '+width+' '+name;
   p.setDefaultTimeout(5000);
   p.on('pageerror',err=>errors.push(id+' '+err.message));
   try{
    const tipo=name==='burger'?'sabor':name;
    const url=name==='galeria'?'galeria.html':'estudio/'+tipo+'.html'+(name==='burger'?'?produto=burger':'');
    await p.goto(server.url+url);
    await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))});
    await p.screenshot({path:out+'/materia-'+name+'-'+width+'.png'});
    const largura=await p.evaluate(()=>document.documentElement.scrollWidth);
    assert.ok(largura<=width+1,'Largura '+largura);
    if(name==='galeria'){
     assert.equal(await p.locator('.look').count(),4);
     await p.locator('.top nav a[href="#colecao"]').click();
     await p.screenshot({path:out+'/materia-colecao-'+width+'.png'});
     await p.locator('[data-modelo="botica"]').click();
     assert.match(await p.locator('#open').getAttribute('href'),/modelos\/botica/);
     assert.equal(await p.locator('[data-modelo]').count(),30);
     await p.locator('#fonte').selectOption('tecnica');
     assert.match(await p.locator('#css').textContent(),/monospace/);
     await p.locator('#reset').click();assert.equal(await p.locator('#fonte').inputValue(),'');
     await p.goto(server.url+'galeria.html#colecao');
     assert.ok(p.url().endsWith('#colecao'));
     await p.locator('.look').last().click();
     await p.locator('a[href="../galeria.html#colecao"]').first().click();
     assert.ok(p.url().endsWith('#colecao'));
    }else await (await import('./test-'+tipo+'.mjs')).testar(p);
    console.log('OK '+id);
   }catch(e){console.error(id,e);errors.push(id+' '+e.message)}
   finally{await p.close()}
  }
 }
}finally{await browser.close();await server.close()}
assert.deepEqual(errors,[]);
