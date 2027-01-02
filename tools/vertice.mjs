import {chromium,firefox,webkit} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {serve} from '../sixm-v4/scripts/lib/servidor.mjs';
const engine=process.argv[2]||'chromium',out='provas-assinaturas';
const server=await serve(resolve('sixm-v4/assets/estudio'));
const browser=await ({chromium,firefox,webkit})[engine].launch();
const runs=[];
try{
 await mkdir(out,{recursive:true});
 for(const width of [360,390,1440]){
  const p=await browser.newPage({viewport:{width,height:width===360?800:width===390?844:900},hasTouch:width<600,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const click=async selector=>width<600?p.locator(selector).tap():p.locator(selector).click();
  const measure=()=>p.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,header,section,.viewer,#scene,.controls,footer,button')].filter(n=>n.getClientRects().length&&n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.tagName));
  const signature=()=>p.locator('#art').evaluate(c=>c.toDataURL());
  await p.goto(server.url+'vertice.html');
  await p.locator('.tile').first().waitFor();
  await p.screenshot({path:out+'/vertice-'+width+'.png',fullPage:true});
  assert.deepEqual(await measure(),[]);
  assert.equal(await p.locator('.tile').count(),4);
  assert.ok(await p.locator('#poster').isHidden());
  const start=await signature();
  assert.ok(start.length>15000);
  await p.waitForTimeout(170);
  assert.ok(start===await signature(),'A cena se move com preferência por movimento reduzido.');
  // O Firefox com emulação de toque pode suprimir completamente eventos de mouse.
  // Valide o mouse em um contexto independente, com a mesma largura e sem emulação.
  const mousePage=await browser.newPage({viewport:p.viewportSize(),hasTouch:false,reducedMotion:'reduce'});
  mousePage.on('pageerror',e=>errors.push(e.message));
  await mousePage.goto(server.url+'vertice.html');
  const target=mousePage.locator('#scene');
  await target.scrollIntoViewIfNeeded();
  await target.hover();
  const mouseSignature=()=>mousePage.locator('#art').evaluate(c=>c.toDataURL());
  const initial=await mouseSignature();
  const box=await target.boundingBox();
  await mousePage.mouse.down();
  for(let i=1;i<=5;i++){
    await mousePage.mouse.move(box.x+box.width*(.5+i*.04),box.y+box.height/2);
    await mousePage.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
  }
  await mousePage.mouse.up();
  assert.ok(initial!==await mouseSignature(),'Arrasto de mouse em '+width+' px');
  await target.press('Home');assert.ok(initial===await mouseSignature());
  await mousePage.close();
  await p.bringToFront();
  const scene=p.locator('#scene');
  const {x,y}=await scene.boundingBox();
  if(width<600){
    const touch={pointerType:'touch',pointerId:8,isPrimary:true,clientX:x,clientY:y,button:0};
    await scene.dispatchEvent('pointerdown',touch);
    await scene.dispatchEvent('pointermove',{...touch,clientX:x+25});
    const moved=await signature();
    assert.ok(start!==moved,'Movimento de toque simulado');
    await scene.dispatchEvent('pointerup',{...touch,clientX:x+50});
    assert.ok(moved!==await signature(),'A última posição deve ser aplicada');
    assert.ok(start!==await signature(),'Deslocamento final no toque simulado');
    await scene.press('Home');assert.ok(start===await signature());
  }
  await p.locator('#scene').press('ArrowRight');
  assert.ok(start!==await signature(),'As setas devem alterar a orientação.');
  await click('#reset');assert.ok(start===await signature());
  await click('#next');assert.equal(await p.locator('#serial').innerText(),'002');
  await click('#prev');assert.equal(await p.locator('#serial').innerText(),'001');
  await p.fill('#query','orbita');assert.equal(await p.locator('.tile').count(),2);
  await p.fill('#query','000000');assert.ok(await p.locator('#empty').isVisible());
  await p.fill('#query','003');await p.locator('#query').press('Enter');
  await click('.tile');assert.equal(await p.locator('#serial').innerText(),'003');
  await click('#star');await click('#saved');assert.equal(await p.locator('.tile').count(),1);
  await p.reload();assert.equal(await p.locator('#count').innerText(),'1');
  await click('#saved');await click('.tile');await click('#star');
  assert.equal(await p.locator('#count').innerText(),'0');
  await click('#all');await click('.tile:first-child');assert.equal(await p.locator('.tile').count(),2);
  assert.deepEqual(await measure(),[]);
  await p.locator('#scene').scrollIntoViewIfNeeded();
  await p.emulateMedia({reducedMotion:'no-preference'});
  const paused=await signature();await click('#play');
  const times=await p.evaluate(async()=>{
    const a=[];while(a.length<28)a.push(await new Promise(r=>requestAnimationFrame(r)));return a;
  });
  assert.ok(paused!==await signature(),'A rotação não iniciou');
  const fps=1000*(times.length-1)/(times.at(-1)-times[0]);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>document.querySelector('#play').title==='Iniciar rotação');
  const stopped=await signature();await p.waitForTimeout(100);assert.ok(stopped===await signature());
  await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
  await p.reload();
  assert.ok(await p.locator('#poster').isVisible());
  assert.ok(await p.locator('#art').isHidden());
  assert.ok(await p.locator('#play').isDisabled());
  const points=()=>p.locator('#poster polyline').getAttribute('points');
  const first=await points();await click('#next');assert.ok(first!==await points());
  await p.fill('#query','mare');assert.equal(await p.locator('.tile svg').count(),1);
  assert.deepEqual(await measure(),[]);
  assert.deepEqual(errors,[]);
  console.log('Vértice',engine,width,'ok · callbacks/s',fps.toFixed(1));
  runs.push({engine,width,fps});
  await p.close();
 }
}finally{
 await writeFile(out+'/vertice.json',JSON.stringify(runs,null,2));
 await browser.close();await server.close();
}

await import('./materia.mjs');
