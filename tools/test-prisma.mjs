import assert from 'node:assert/strict';

export async function testar(page) {
  const item=selector=>page.locator(selector);
  const plans=item('.plan');
  const prices=()=>item('.plan .price b').allTextContents();
  const amount=async (id,value)=>assert.equal((await item(id).textContent()).replace(/\D/g,''),String(value),id);
  const checkWidth=async()=>{
    const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('header,.cards,.plan,.period,.faq,dialog[open],button,footer')].filter(n=>n.getClientRects().length&&n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.className||n.tagName));
    assert.deepEqual(overflow,[]);
  };
  await checkWidth();
  assert.equal(await plans.count(),3);
  assert.deepEqual(await prices(),['R$ 0','R$ 45','R$ 120']);
  await item('#anual').press('Enter');
  assert.equal(await item('#anual').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await prices(),['R$ 0','R$ 36','R$ 96']);
  assert.match(await plans.nth(1).locator('.cost').textContent(),/432/);
  const open=async (index,cycle,total,discount)=>{
    const button=plans.nth(index).locator('button');
    await button.press('Enter');
    assert.ok(await item('#resumo').isVisible());
    assert.equal(await item('#nome').textContent(),'Plano '+await plans.nth(index).locator('h2').textContent());
    assert.equal(await item('#ciclo').textContent(),cycle);
    await amount('#total',total);
    await amount('#economia',discount);
    await checkWidth();
  };
  await open(1,'Anual',432,108);
  await page.keyboard.press('Escape');
  await item('#resumo').waitFor({state:'hidden'});
  assert.ok(await plans.nth(1).locator('button').evaluate(n=>n===document.activeElement));
  await open(2,'Anual',1152,288);
  await item('#resumo .action').click();
  await open(0,'Sem cobrança',0,0);
  await item('#resumo .close').click();
  await item('#mensal').click();
  assert.deepEqual(await prices(),['R$ 0','R$ 45','R$ 120']);
  await open(1,'Mensal',45,0);
  await item('#resumo .action').click();
  const faq=item('details').first();
  await faq.locator('summary').click();
  assert.ok(await faq.locator('p').isVisible());
  await checkWidth();
  await faq.locator('summary').press('Enter');
  assert.ok(await faq.locator('p').isHidden());
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await item('.rays').evaluate(el=>getComputedStyle(el).animationName),'none');
}
