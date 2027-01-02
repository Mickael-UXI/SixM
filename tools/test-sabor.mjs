import assert from 'node:assert/strict';

export async function testar(page) {
 const el=id=>page.locator('#'+id);
 const click=async selector=>{
  const loc=page.locator(selector);
  return page.viewportSize()?.width<=600?loc.tap():loc.click();
 };
 const verificar=async(id,centavos)=>{
  const texto=await el(id).innerText();
  assert.equal(Number(texto.replace(/\D/g,'')),centavos,'Valor em '+id+' incorreto');
 };
 const imagem=async produto=>{
  await el('foto').evaluate(img=>img.decode());
  assert.ok((await el('foto').getAttribute('src')).endsWith(produto+'.webp'));
  assert.equal(await el(produto).getAttribute('aria-pressed'),'true');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 };
 const inicial=new URL(page.url()).searchParams.get('produto')==='burger'?'burger':'matcha';
 await imagem(inicial);
 await click('#matcha');await imagem('matcha');
 await verificar('valor',1800);
 await click('#maior');await verificar('valor',2300);
 await click('#adicionar');await verificar('total',2300);
 await click('.quantidade button:last-child');await verificar('total',4600);
 await page.keyboard.press('Escape');
 await el('sacola').waitFor({state:'hidden'});
 await click('#burger');await imagem('burger');
 await verificar('valor',3200);
 await click('#maior');await verificar('valor',4100);
 await click('#adicionar');await verificar('total',8700);
 assert.equal(await el('numero').innerText(),'3');
 await click('.item:first-child .quantidade button:first-child');await verificar('total',6400);
 await click('.item:first-child .quantidade button:first-child');await verificar('total',4100);
 await click('#fechar');
 await click('#matcha');await verificar('valor',2300);
 await click('#abrir');await verificar('total',4100);
 await click('#concluir');await verificar('total',0);
 assert.ok(await el('concluir').isDisabled());
 assert.match(await el('mensagem').textContent(),/Simulação concluída/);
 await click('#fechar');
 await click('#'+inicial);
}
