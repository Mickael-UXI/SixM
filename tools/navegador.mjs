#!/usr/bin/env node
import { join, resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { launch, openScene } from '../sixm-v4/scripts/lib/navegador.mjs';
import { checkSite } from '../sixm-v4/scripts/lib/conferir.mjs';
import { SKILL, registry } from '../sixm-v4/scripts/lib/estatico.mjs';
import { serve } from '../sixm-v4/scripts/lib/servidor.mjs';
import assert from 'node:assert/strict';

const out=resolve('provas-navegador');
const {browser,reason}=await launch();
if(!browser){console.error(reason);process.exit(2);}
const results={};
let failures=0;
try {
  await mkdir(out,{recursive:true});
  for(const name of Object.keys(registry.modelos)){
    try {
      const {report}=await checkSite(join(SKILL,'assets','modelos',name),{browser,parts:['roteiro'],out:join(out,name)});
      const errors=report.results.filter(r=>r.estado==='reprovado'||r.estado==='bloqueado');
      if(!report.results.some(r=>r.estado==='aprovado'))errors.push({causa:'Nenhuma interação confirmada'});
      results[name]=report.results;
      if(errors.length){failures++;console.error(name,JSON.stringify(errors).slice(0,2000));}
      else console.log('OK',name,report.results.length);
    } catch(e){failures++;console.error(name,e.message);results[name]={erro:e.message};}
  }
  const server=await serve(join(SKILL,'assets'));
  try{
    const scene=await openScene(browser,server.url,{path:'galeria.html',view:'computador grande'});
    try{
      const {page}=scene;
      await page.locator('[data-modelo="nuvem"]').click();
      await page.locator('#fonte').selectOption('tecnica');
      await page.locator('#raio').selectOption('18');
      await page.waitForFunction(()=>[...document.querySelectorAll('.frame iframe')].every(f=>{
        const doc=f.contentDocument;
        return doc?.querySelector('h1') && f.contentWindow.getComputedStyle(doc.querySelector('h1')).fontFamily.includes('monospace') && f.contentWindow.getComputedStyle(doc.querySelector('button')).borderRadius==='18px';
      }),null,{timeout:8000});
      assert.equal(await page.locator('.frame iframe').count(),2);
      await page.screenshot({path:join(out,'galeria.png'),fullPage:true});
      await page.locator('#reset').click();
      assert.equal(await page.locator('#raio').inputValue(),'-1');
      assert.equal(scene.errors.length,0,scene.errors.join('\n'));
      console.log('OK galeria');
    } finally {await scene.close();}
  } finally {await server.close();}
} finally {
  await browser.close();
  await writeFile(join(out,'resultados.json'),JSON.stringify(results,null,2));
}
if(failures) throw Error(failures+' modelos precisam de revisão.');
