export default async function (t) {
  await t.visit('situação, pesquisa, histórico e limpeza', {}, async s => {
    const artigos = s.page.locator('article:visible');
    const quantidade = await artigos.count();
    await s.press('#abertos');
    t.equal('somente casos em aberto', await artigos.count(), await s.page.locator('[data-estado="aberto"]').count());
    await s.press('#resolvidos');
    t.equal('somente resolvidos', await artigos.count(), await s.page.locator('[data-estado="resolvido"]').count());
    await s.press('#reset');
    const servico = await s.text('article h2');
    await s.find('#busca').fill(servico.toUpperCase());
    t.ok('pesquisa encontra o serviço', await s.shows('article'));
    await s.press('summary');
    t.ok('histórico aberto', await s.shows('details p'));
    await s.find('#busca').fill('zzzcodigo-inexistente');
    t.equal('sem ocorrência', await artigos.count(), 0);
    t.ok('estado vazio anunciado', (await s.text('#resumo')).includes('Nenhuma'));
    await t.keep(s, 'boletim vazio');
    await s.press('#reset');
    t.equal('todos os relatos de volta', await artigos.count(), quantidade);
  });
}
