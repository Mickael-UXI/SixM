import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  const casas = await t.read(() => [...document.querySelectorAll('#list article')].map(n => ({
    nome: n.querySelector('h2').textContent.trim(), valor: Number(n.dataset.centavos), regiao: n.dataset.region
  })));
  if (!t.need('imóveis cadastrados', casas.length)) return;
  await t.visit('comparação e filtros', {}, async s => {
    const itens = s.page.locator('#list article button');
    for (let i=0; i<Math.min(3, casas.length); i++) await s.press(itens.nth(i));
    t.equal('máximo de dois', await s.all('#compare h3', a => a.map(n=>n.textContent.trim())), casas.slice(0,2).map(c=>c.nome));
    t.equal('valores comparados', (await s.all('#compare strong', a=>a.map(n=>n.textContent))).map(centsIn), casas.slice(0,2).map(c=>c.valor));
    if (casas.length > 2) t.ok('limite explicado', !!await s.text('#limit'));
    await s.find('#region').selectOption(casas[0].regiao);
    t.equal('filtro de região', await s.page.locator('#list article:visible').count(), casas.filter(c=>c.regiao===casas[0].regiao).length);
    await s.press('#clear');
    t.equal('restaurar catálogo', await s.page.locator('#list article:visible').count(), casas.length);
    await s.press('#compare button');
    t.equal('remover uma escolha', await s.page.locator('#compare h3').count(), Math.min(2,casas.length)-1);
    await t.keep(s, 'comparação');
  });
}
