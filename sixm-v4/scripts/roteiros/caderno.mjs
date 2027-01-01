export default async function (t) {
  await t.visit('leitura e pesquisa', {}, async s => {
    const artigos=s.page.locator('article:visible');
    const total=await artigos.count();
    if (!t.need('artigos',total)) return;
    const termo=(await s.text('article h2')).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
    await s.find('#query').fill(termo);
    t.ok('busca sem acentos',await artigos.count()>0 && await s.shows('article h2'));
    await s.find('#query').fill('zz_sem_resultados_804512');
    t.equal('nenhum resultado',await artigos.count(),0);
    await s.press('#clear');
    t.equal('lista restaurada',await artigos.count(),total);
    await s.press('summary');
    t.ok('artigo aberto',await s.shows('details[open]'));
    await t.keep(s,'leitura');
  });
}
