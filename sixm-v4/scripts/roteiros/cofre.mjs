export default async function (t) {
  await t.visit('saída, devolução e reversão', {}, async s => {
    const item = s.find('#item option:checked');
    const saldo = Number(await item.getAttribute('data-saldo'));
    const total = Number(await item.getAttribute('data-total'));
    if (!t.need('equipamento disponível', saldo > 0)) return;
    await s.find('#qtd').fill('1.5');
    await s.press('#retirar');
    t.equal('ignora fração', Number(await s.text('#livres')), saldo);
    await s.find('#qtd').fill(String(saldo));
    await s.press('#retirar');
    t.equal('retira tudo', await s.text('#livres'), '0');
    await s.press('#retirar');
    t.equal('sem saldo negativo', await s.page.locator('#lista li').count(), 1);
    await s.find('#qtd').fill(String(total+1));
    await s.press('#devolver');
    t.equal('sem devolução excessiva', await s.text('#livres'), '0');
    await s.find('#qtd').fill('1');
    await s.press('#devolver');
    t.equal('devolução válida', await s.text('#livres'), '1');
    await t.keep(s, 'extrato');
    await s.press('#desfazer');
    t.equal('desfaz uma operação', await s.text('#livres'), '0');
    await s.press('#reset');
    t.equal('restaura o equipamento', Number(await s.text('#livres')), saldo);
    t.ok('histórico limpo', await s.shows('#vazio'));
  });
}
