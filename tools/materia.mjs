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

// Abra o mesmo arquivo que a pessoa recebe, com todos os acessos HTTP bloqueados.
const offline=await ({chromium,webkit,firefox})[motor].launch();
try{
 const {pathToFileURL}=await import('node:url');
 const {execFileSync}=await import('node:child_process');
 const {readFileSync}=await import('node:fs');
 const archive=resolve('SixM-Materia.html');
 const original=readFileSync(archive);
 execFileSync('python3',['tools/materia.py']);
 assert.ok(original.equals(readFileSync(archive)),'Recrie SixM-Materia.html com tools/materia.py');
 for(const width of [360,1440]){
  const p=await offline.newPage({viewport:{width,height:width===360?800:900},reducedMotion:'reduce'});
  const faults=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>faults.push(e.message));
  await p.route(/^https?:/,r=>{faults.push(r.request().url());return r.abort()});
  await p.goto(pathToFileURL(archive).href);
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))});
  await p.screenshot({path:out+'/offline-'+width+'.png'});
  for(const [key,selector] of [['matcha','#matcha[aria-pressed=true]'],['burger','#burger[aria-pressed=true]'],['retrato','#projetos'],['prisma','#anual'],['vertice','#scene']]){
    await p.locator('a[href="#'+key+'"]').click();
    const frame=p.frameLocator('#view iframe');
    await frame.locator(selector).first().waitFor({state:'attached'});
    await frame.locator('body').evaluate(async n=>{const doc=n.ownerDocument;await doc.fonts.ready;await Promise.all([...doc.images].map(img=>img.decode()))});
    if(key==='retrato'){
     await frame.locator('.down').click();
     await frame.locator('.open').first().click();
     assert.ok(await frame.locator('#detail').isVisible());
    }
    if(key==='prisma'){
     await frame.locator('#anual').click();
     assert.equal(await frame.locator('#anual').getAttribute('aria-pressed'),'true');
    }
    if(key==='vertice'){
     await frame.locator('#query').fill('003');await frame.locator('.tile').click();
     assert.equal(await frame.locator('#serial').innerText(),'003');
    }
    if(key==='burger'||key==='matcha'){
     await frame.locator('#adicionar').click();
     assert.ok(await frame.locator('#sacola').isVisible());
    }
    await p.locator('#view a').click();
    await p.locator('.look').first().waitFor();
  }
  assert.deepEqual(faults,[]);
  console.log('Offline OK',motor,width);
  await p.close();
 }
}finally{await offline.close()}
