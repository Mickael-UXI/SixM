import { chromium,webkit,firefox } from 'playwright';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { serve } from '../sixm-v4/scripts/lib/servidor.mjs';
import { resolve } from 'node:path';
const engine=process.argv[2]??'chromium';
const out='provas-assinaturas';
await mkdir(out,{recursive:true});
const browser=await ({chromium,webkit,firefox})[engine].launch();
const server=await serve(resolve('sixm-v4/assets/estudio'));
const errors=[];
try {
  for(const width of [320,360,390,768,1440]){
    const p=await browser.newPage({viewport:{width,height:width>900?900:844},hasTouch:width<600,locale:'pt-BR'});
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(server.url+'assinaturas.html');
    for(const id of ['jmapp','nullstore','drav']){
      const radio=p.locator('input[value="'+id+'"]');
      await radio.check();
      assert.equal(await p.locator('body').getAttribute('data-assinatura'),id);
      await p.locator('#demo-'+id).waitFor();
      const click=async selector=>width<600?p.locator(selector).tap():p.locator(selector).click();
      if(id==='jmapp'){
        await click('#tarefas input:not(:checked) >> nth=0');
        assert.equal(await p.locator('#progresso').evaluate(el=>el.value),2);
      }else if(id==='nullstore'){
        await click('#sacola');
        assert.match(await p.locator('#subtotal').textContent(),/24,00/);
        await p.locator('#pacote').selectOption('4600');
        await click('#sacola');
        assert.match(await p.locator('#subtotal').textContent(),/46,00/);
      }else{
        await p.locator('#consulta').selectOption('teclado');
        assert.match(await p.locator('#orientacao').textContent(),/Tab/);
      }
      await p.screenshot({path:out+'/'+id+'-'+width+'.png',fullPage:true,animations:'disabled'});
      const extra=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      if(extra>1) errors.push(id+' a '+width+' excede '+extra+'px');
      console.log(engine,width,id,'· interação conferida');
    }
    await p.close();
  }
  const {outputFiles}=await build({stdin:{contents:"import {createRoot} from 'react-dom/client';import Caderno from './sixm-v4/assets/aplicacao/react/Caderno.tsx';createRoot(document.getElementById('root')).render(<Caderno/>);",loader:'tsx',resolveDir:process.cwd()},jsx:'automatic',bundle:true,format:'iife',write:false});
  const p=await browser.newPage();
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>errors.push(e.message));
  let attempts=0;
  await p.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/') return route.fulfill({contentType:'text/html',body:'<main id="root"></main>'});
    if(url.pathname==='/api/login')return route.fulfill({json:{usuario:'teste'}});
    if(url.pathname==='/api/briefings'&&++attempts>1)return route.fulfill({json:{itens:[]}});
    return route.fulfill({status:401,json:{erro:'Sessão trocada'}});
  });
  await p.goto(server.url);
  await p.addScriptTag({content:outputFiles[0].text});
  const submit=async()=>{
    await p.locator('[name=usuario]').fill('teste');
    await p.locator('[name=senha]').fill('somente-um-teste-local');
    await p.getByRole('button',{name:'Entrar',exact:true}).click();
  };
  await submit();
  await p.getByText('Sessão trocada',{exact:true}).waitFor();
  assert.equal(await p.locator('h2').count(),0);
  await submit();
  await p.getByText('Projetos de teste').waitFor();
  console.log('React · 401 após login e recuperação validados com respostas HTTP simuladas.');
  assert.deepEqual(errors,[]);
} finally { await server.close();await browser.close(); }
