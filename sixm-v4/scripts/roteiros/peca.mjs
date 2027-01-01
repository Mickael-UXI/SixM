export default async function (t) {
  await t.visit('paradas em ordem de sala', {}, async s => {
    const tempos = await s.all('article', els => els.map(el => Number(el.dataset.duracao)));
    const nome = await s.text('article h2');
    await s.press('article:last-child button');
    await s.press('article:first-child button');
    t.ok('ordena pelo acervo', (await s.text('#lista li')).includes(nome));
    t.ok('soma tempos', (await s.text('#estado')).includes((tempos[0]+tempos.at(-1))+' min'));
    await t.keep(s,'percurso');
    await s.press('article:last-child button');
    t.equal('parada única', await s.page.locator('#lista li').count(),1);
    await s.press('#limpar');
    t.ok('retorno ao estado vazio', !await s.shows('#lista'));
  });
}
