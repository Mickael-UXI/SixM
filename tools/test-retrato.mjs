import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function testar(page) {
  const item=selector=>page.locator(selector);
  const largura=async()=>{
    const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('header,.stage,h1,.byline,section,.works,.open,footer,button,dialog[open]')]
      .filter(el=>el.getClientRects().length&&el.scrollWidth>el.clientWidth+1)
      .map(el=>el.id||el.className||el.tagName));
    assert.deepEqual(overflow,[]);
  };
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  assert.ok(await item('.portrait img').evaluate(img=>img.complete&&img.naturalWidth>0));
  assert.ok(await page.evaluate(()=>document.fonts.check('850 120px Ombro')));
  assert.equal(await item('.open').count(),3);
  assert.ok(await item('.open .art').evaluateAll(all=>all.every(svg=>svg.getBoundingClientRect().width>140)));
  await largura();
  await item('.down').click();
  assert.ok(page.url().endsWith('#projetos'));
  await item('.open').first().press('Enter');
  assert.ok(await item('#detail').isVisible());
  assert.equal(await item('#project-name').innerText(),'Orbe');
  await largura();
  for(const name of ['Série Nº 7','Casa Névoa','Orbe']){
    await item('#next').click();
    assert.equal(await item('#project-name').innerText(),name);
    await largura();
  }
  await page.keyboard.press('Escape');
  await item('#detail').waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('.open')===document.activeElement);
  await item('.open').last().click();
  assert.equal(await item('#project-name').innerText(),'Casa Névoa');
  await item('#detail [data-close]').click();
  await item('header [data-brief]').press('Enter');
  assert.ok(await item('#brief').isVisible());
  await largura();
  await item('textarea').fill('   ');
  await item('#download').click();
  assert.equal(await item('textarea').evaluate(el=>el.validity.valid),false);
  await item('select').selectOption({label:'Design editorial'});
  await item('textarea').fill('Livro de fotografias do sertão');
  const [file]=await Promise.all([page.waitForEvent('download',{timeout:6000}),item('#download').click()]);
  assert.equal(file.suggestedFilename(),'briefing.txt');
  assert.equal(await readFile(await file.path(),'utf8'),'Briefing de projeto\n\nDesign editorial\n\nLivro de fotografias do sertão\n');
  await item('#brief [data-close]').click();
  await item('#perfil [data-brief]').click();
  assert.equal(await item('textarea').inputValue(),'Livro de fotografias do sertão');
  await page.keyboard.press('Escape');
  await item('#brief').waitFor({state:'hidden'});
}
